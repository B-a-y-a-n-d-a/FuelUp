require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');

const db = require('./db');
const momo = require('./momo');
const { router: authRouter } = require('./routes/auth');
const vouchersRouter = require('./routes/vouchers');
const merchantRouter = require('./routes/merchant');

const app = express();
app.use(cors());
app.use(express.json());

// Serve the Stitch screens from the API server itself, so the frontend is
// same-origin (no CORS) and the demo runs as a single process.
app.use(express.static(path.join(__dirname, '..', '..', 'frontend')));
app.get('/', (req, res) => res.redirect('/fuelup_login/code.html'));

// Voucher QR target. The QR encodes this as a normal https URL so that a phone's
// built-in camera can open it — a custom fuelup:// scheme silently does nothing
// on a stock camera app, which makes the code look broken to anyone who tries.
app.get('/r/:token', (req, res) => {
  const token = String(req.params.token || '').replace(/[^0-9a-fA-F]/g, '');
  res.redirect(`/fuelup_charge_outcome_states/code.html?token=${token}`);
});

app.get('/api/v1/health', async (req, res) => {
  const health = { api: 'ok', database: 'error', momo: { collection: 'error', disbursement: 'error' } };
  try {
    await db.query('SELECT 1');
    health.database = 'ok';
  } catch (err) {
    health.database = 'error';
  }
  try {
    health.momo = await momo.health();
  } catch (err) {
    // leave as error
  }
  res.json(health);
});

// Webhooks are the optimisation, not the primary path — polling is (see
// vouchers.js / API_CONTRACT.md). Always return 200 fast, even for unknown
// references, or MoMo will retry into the logs.
async function handleCollectionWebhook(req, res) {
  try {
    const referenceId = req.body && req.body.referenceId;
    const status = req.body && req.body.status;
    if (referenceId && (status === 'SUCCESSFUL' || status === 'FAILED')) {
      const txResult = await db.query(
        `UPDATE transactions SET status = $2, raw_response = $3, updated_at = now()
          WHERE momo_reference_id = $1 AND status = 'PENDING' RETURNING voucher_id`,
        [referenceId, status, req.body]
      );
      if (txResult.rowCount > 0) {
        const voucherStatus = status === 'SUCCESSFUL' ? 'ACTIVE' : 'FAILED';
        await db.query(`UPDATE vouchers SET status = $2 WHERE id = $1`, [txResult.rows[0].voucher_id, voucherStatus]);
      }
    }
  } catch (err) {
    // swallow — this is best-effort, the poller is authoritative
  }
  res.sendStatus(200);
}

app.put('/api/v1/webhooks/momo/collection', handleCollectionWebhook);
app.put('/api/v1/webhooks/momo/disbursement', (req, res) => res.sendStatus(200));

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/vouchers', vouchersRouter);
app.use('/api/v1/merchant', merchantRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'NOT_FOUND', message: 'No such route.' });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'INTERNAL_ERROR', message: 'Something went wrong.' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`FuelUp API listening on :${PORT}`);
});
