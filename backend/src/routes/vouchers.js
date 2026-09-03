const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const momo = require('../momo');
const { resolveAmountCents, centsToRand } = require('../money');
const { normalizeMsisdn } = require('../msisdn');
const { requireAuth } = require('./auth');

const router = express.Router();

function serializeVoucher(v, { includeToken, events = [] }) {
  return {
    voucher_id: v.id,
    status: v.status,
    amount: centsToRand(v.amount_cents),
    remaining: centsToRand(v.remaining_cents),
    holder_msisdn: v.holder_msisdn,
    message: v.message,
    locked_purpose: v.locked_purpose,
    redemption_token: includeToken ? v.redemption_token : null,
    created_at: v.created_at,
    redeemed_at: v.redeemed_at,
    redeemed_merchant: v.merchant_name || null,
    events,
  };
}

// Full draw history for a voucher — vouchers.redeemed_at/redeemed_merchant
// only ever hold the most recent one, so with partial redemption this table
// is the only place the whole story lives.
function serializeEvent(e) {
  return {
    amount: centsToRand(e.amount_cents),
    merchant_name: e.merchant_name,
    redeemed_at: e.created_at,
  };
}

async function fetchEvents(voucherId) {
  const result = await db.query(
    `SELECT re.amount_cents, re.created_at, m.name AS merchant_name
       FROM redemption_events re
       JOIN merchants m ON m.id = re.merchant_id
      WHERE re.voucher_id = $1
      ORDER BY re.created_at DESC`,
    [voucherId]
  );
  return result.rows.map(serializeEvent);
}

// Creates a voucher in PENDING_PAYMENT and kicks off a Collections request
// against the sender's own wallet.
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { holder_msisdn, message } = req.body;

    // Accepts either amount (decimal Rand, e.g. 809.87) or amount_cents
    // (integer) — converted to integer cents once, here, at the boundary.
    // amount_cents is the only representation used from this point on.
    const amount_cents = resolveAmountCents(req.body);
    if (amount_cents === null) {
      return res.status(400).json({
        error: 'INVALID_AMOUNT',
        message: 'Provide either amount (decimal Rand, e.g. 809.87) or amount_cents (positive integer).',
      });
    }

    // Stored canonical so the holder can be found regardless of how either
    // party typed their number (+27.., 082.., 2782..).
    const holder = holder_msisdn ? normalizeMsisdn(holder_msisdn) : req.user.msisdn;
    if (!holder) {
      return res.status(400).json({ error: 'INVALID_HOLDER', message: 'holder_msisdn must contain digits.' });
    }

    const voucherResult = await db.query(
      `INSERT INTO vouchers (sender_id, holder_msisdn, amount_cents, remaining_cents, message)
       VALUES ($1, $2, $3, $3, $4)
       RETURNING id`,
      [req.user.id, holder, amount_cents, message || null]
    );
    const voucherId = voucherResult.rows[0].id;

    // Fresh X-Reference-Id per MoMo call, written before the call — reusing one gives a 409.
    const referenceId = uuidv4();
    await db.query(
      `INSERT INTO transactions (voucher_id, direction, amount_cents, momo_reference_id, status)
       VALUES ($1, 'COLLECTION', $2, $3, 'PENDING')`,
      [voucherId, amount_cents, referenceId]
    );

    try {
      await momo.requestToPay({
        referenceId,
        amountCents: amount_cents,
        payerMsisdn: req.user.msisdn,
        externalId: voucherId,
        payerMessage: message || 'FuelUp voucher',
        payeeNote: 'FuelUp fuel credit purchase',
      });
    } catch (momoErr) {
      console.error('MoMo requestToPay failed:', momoErr.response ? momoErr.response.data : momoErr.message);
      await db.query(
        `UPDATE transactions SET status = 'FAILED', updated_at = now() WHERE momo_reference_id = $1`,
        [referenceId]
      );
      await db.query(`UPDATE vouchers SET status = 'FAILED' WHERE id = $1`, [voucherId]);
      return res.status(502).json({ error: 'MOMO_REQUEST_FAILED', message: 'Could not initiate payment.' });
    }

    res.status(201).json({
      voucher_id: voucherId,
      status: 'PENDING_PAYMENT',
      momo_reference_id: referenceId,
      poll_url: `/api/v1/vouchers/${voucherId}`,
    });
  } catch (err) {
    next(err);
  }
});

async function fetchVoucher(id) {
  const result = await db.query(
    `SELECT v.*, m.name AS merchant_name
       FROM vouchers v
       LEFT JOIN merchants m ON m.id = v.redeemed_merchant
      WHERE v.id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

// Reconciles PENDING_PAYMENT vouchers against MoMo on read — driven by the
// frontend's own polling loop. No background jobs.
router.get('/sent', requireAuth, async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT v.*, m.name AS merchant_name
         FROM vouchers v
         LEFT JOIN merchants m ON m.id = v.redeemed_merchant
        WHERE v.sender_id = $1
        ORDER BY v.created_at DESC`,
      [req.user.id]
    );

    // All draws across this sender's vouchers in one query, grouped in JS —
    // this is what powers the "Redeemed at Engen Soweto, 14:32" activity feed.
    const eventRows = await db.query(
      `SELECT re.voucher_id, re.amount_cents, re.created_at, m.name AS merchant_name
         FROM redemption_events re
         JOIN merchants m ON m.id = re.merchant_id
         JOIN vouchers v ON v.id = re.voucher_id
        WHERE v.sender_id = $1
        ORDER BY re.created_at DESC`,
      [req.user.id]
    );
    const eventsByVoucher = new Map();
    for (const e of eventRows.rows) {
      if (!eventsByVoucher.has(e.voucher_id)) eventsByVoucher.set(e.voucher_id, []);
      eventsByVoucher.get(e.voucher_id).push(serializeEvent(e));
    }

    res.json({
      vouchers: result.rows.map((v) => ({
        voucher_id: v.id,
        holder_msisdn: v.holder_msisdn,
        amount: centsToRand(v.amount_cents),
        remaining: centsToRand(v.remaining_cents),
        status: v.status,
        redeemed_at: v.redeemed_at,
        merchant_name: v.merchant_name || null,
        events: eventsByVoucher.get(v.id) || [],
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/received', requireAuth, async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT v.*, u.full_name AS sender_name
         FROM vouchers v
         JOIN users u ON u.id = v.sender_id
        WHERE v.holder_msisdn = $1 AND v.status = 'ACTIVE'
        ORDER BY v.created_at DESC`,
      [req.user.msisdn]
    );
    // Draw history for the holder's own vouchers, so the activity feed can show
    // what was spent as well as what was received.
    const eventRows = await db.query(
      `SELECT re.voucher_id, re.amount_cents, re.created_at, m.name AS merchant_name
         FROM redemption_events re
         JOIN merchants m ON m.id = re.merchant_id
         JOIN vouchers v ON v.id = re.voucher_id
        WHERE v.holder_msisdn = $1
        ORDER BY re.created_at DESC`,
      [req.user.msisdn]
    );
    const eventsByVoucher = new Map();
    for (const e of eventRows.rows) {
      if (!eventsByVoucher.has(e.voucher_id)) eventsByVoucher.set(e.voucher_id, []);
      eventsByVoucher.get(e.voucher_id).push(serializeEvent(e));
    }

    const vouchers = result.rows.map((v) => ({
      voucher_id: v.id,
      amount: centsToRand(v.amount_cents),
      remaining: centsToRand(v.remaining_cents),
      message: v.message,
      redemption_token: v.redemption_token,
      sender_name: v.sender_name,
      created_at: v.created_at,
      events: eventsByVoucher.get(v.id) || [],
    }));
    // Spendable balance is what's left, not the original gift amount. Summed in
    // integer cents and converted once — never by adding the decimal values.
    const totalCents = result.rows.reduce((sum, v) => sum + Number(v.remaining_cents), 0);
    res.json({ total_active: centsToRand(totalCents), vouchers });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    let voucher = await fetchVoucher(req.params.id);
    if (!voucher) {
      return res.status(404).json({ error: 'VOUCHER_NOT_FOUND', message: 'No such voucher.' });
    }

    const isSender = voucher.sender_id === req.user.id;
    const isHolder = voucher.holder_msisdn === req.user.msisdn;
    if (!isSender && !isHolder) {
      return res.status(403).json({ error: 'FORBIDDEN', message: 'Not your voucher.' });
    }

    if (voucher.status === 'PENDING_PAYMENT') {
      const txResult = await db.query(
        `SELECT * FROM transactions
          WHERE voucher_id = $1 AND direction = 'COLLECTION'
          ORDER BY created_at DESC LIMIT 1`,
        [voucher.id]
      );
      const tx = txResult.rows[0];
      if (tx && tx.status === 'PENDING') {
        try {
          const momoStatus = await momo.getRequestToPayStatus(tx.momo_reference_id);
          if (momoStatus.status === 'SUCCESSFUL') {
            await db.query(
              `UPDATE transactions SET status = 'SUCCESSFUL', raw_response = $2, updated_at = now() WHERE id = $1`,
              [tx.id, momoStatus]
            );
            await db.query(`UPDATE vouchers SET status = 'ACTIVE' WHERE id = $1`, [voucher.id]);
            voucher = await fetchVoucher(voucher.id);
          } else if (momoStatus.status === 'FAILED') {
            await db.query(
              `UPDATE transactions SET status = 'FAILED', raw_response = $2, updated_at = now() WHERE id = $1`,
              [tx.id, momoStatus]
            );
            await db.query(`UPDATE vouchers SET status = 'FAILED' WHERE id = $1`, [voucher.id]);
            voucher = await fetchVoucher(voucher.id);
          }
        } catch (momoErr) {
          // Leave PENDING_PAYMENT — the frontend will poll again.
        }
      }
    }

    const events = await fetchEvents(voucher.id);
    res.json(serializeVoucher(voucher, { includeToken: isHolder, events }));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
