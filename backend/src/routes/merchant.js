const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const momo = require('../momo');
const { resolveAmountCents, centsToRand } = require('../money');
const { requireAuth } = require('./auth');

const router = express.Router();

router.get('/list', requireAuth, async (req, res, next) => {
  try {
    const result = await db.query(`SELECT id, name FROM merchants ORDER BY name`);
    res.json({ merchants: result.rows });
  } catch (err) {
    next(err);
  }
});

// The merchant the logged-in account belongs to, so the scanner screen knows
// its own identity without picking from a list.
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const result = await db.query(`SELECT id, name FROM merchants WHERE user_id = $1`, [req.user.id]);
    if (!result.rows[0]) {
      return res.status(404).json({ error: 'NOT_A_MERCHANT', message: 'This account is not linked to a merchant.' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// Validates the token, disburses to the merchant, draws the amount down
// from the voucher's remaining balance. Supports full or partial draws
// against a single voucher (no pooling across vouchers).
//
// momo.transfer() is currently MOCKED (see MOMO_DISBURSEMENT_MODE) — the
// shared hackathon API credentials return 403 on real Disbursements calls,
// confirmed by testing the production Postman collection directly. This is
// disclosed openly, same as the other mocked pieces in CLAUDE.md. Everything
// downstream of the call (the atomic claim, the rollback-on-failure path,
// redemption_events) behaves identically either way.
//
// Idempotency AND the insufficient-balance check are enforced by the
// database, not application logic: the claiming UPDATE only matches a
// voucher that is still ACTIVE and still has enough remaining_cents, so a
// double scan (or a second scan that would overdraw) touches zero rows and
// falls through to a clean 409/422 below.
router.post('/redeem', requireAuth, async (req, res, next) => {
  try {
    const { redemption_token, merchant_id } = req.body;
    // Accepts either amount (decimal Rand, e.g. 143.50) or amount_cents
    // (integer) — same boundary conversion as POST /vouchers.
    const amount_cents = resolveAmountCents(req.body);
    if (!redemption_token || !merchant_id || amount_cents === null) {
      return res.status(400).json({
        error: 'INVALID_REQUEST',
        message: 'redemption_token, merchant_id, and either amount (decimal Rand) or amount_cents (positive integer) are required.',
      });
    }

    const merchantResult = await db.query(`SELECT * FROM merchants WHERE id = $1`, [merchant_id]);
    const merchant = merchantResult.rows[0];
    if (!merchant) {
      return res.status(404).json({ error: 'MERCHANT_NOT_FOUND', message: 'No such merchant.' });
    }

    const voucherResult = await db.query(`SELECT * FROM vouchers WHERE redemption_token = $1`, [redemption_token]);
    const voucher = voucherResult.rows[0];
    if (!voucher) {
      return res.status(404).json({ error: 'INVALID_TOKEN', message: 'No voucher matches this token.' });
    }

    if (voucher.status === 'REDEEMED') {
      return res.status(409).json({ error: 'VOUCHER_ALREADY_REDEEMED', redeemed_at: voucher.redeemed_at });
    }
    if (voucher.status !== 'ACTIVE') {
      return res.status(409).json({ error: 'VOUCHER_NOT_ACTIVE', message: `Voucher is ${voucher.status}.` });
    }
    if (amount_cents > Number(voucher.remaining_cents)) {
      return res.status(422).json({ error: 'AMOUNT_EXCEEDS_BALANCE', remaining: centsToRand(voucher.remaining_cents) });
    }

    // The atomic gate: draws down remaining_cents and flips to REDEEMED only
    // once it hits zero. A concurrent second scan that would overdraw loses
    // this race (WHERE remaining_cents >= $2 fails) and falls through below.
    const claimResult = await db.query(
      `UPDATE vouchers
          SET remaining_cents = remaining_cents - $2,
              status = CASE WHEN remaining_cents - $2 <= 0 THEN 'REDEEMED' ELSE 'ACTIVE' END
        WHERE id = $1 AND status = 'ACTIVE' AND remaining_cents >= $2
        RETURNING *`,
      [voucher.id, amount_cents]
    );

    if (claimResult.rowCount === 0) {
      const current = await db.query(`SELECT status, remaining_cents, redeemed_at FROM vouchers WHERE id = $1`, [voucher.id]);
      const now = current.rows[0];
      if (now.status !== 'ACTIVE') {
        return res.status(409).json({ error: 'VOUCHER_ALREADY_REDEEMED', redeemed_at: now.redeemed_at });
      }
      return res.status(422).json({ error: 'AMOUNT_EXCEEDS_BALANCE', remaining: centsToRand(now.remaining_cents) });
    }

    const claimed = claimResult.rows[0];
    const referenceId = uuidv4();
    await db.query(
      `INSERT INTO transactions (voucher_id, direction, amount_cents, momo_reference_id, status)
       VALUES ($1, 'DISBURSEMENT', $2, $3, 'PENDING')`,
      [voucher.id, amount_cents, referenceId]
    );

    let disbursementResult;
    try {
      disbursementResult = await momo.transfer({
        referenceId,
        amountCents: amount_cents,
        payeeMsisdn: merchant.payout_msisdn,
        externalId: voucher.id,
        payerMessage: 'FuelUp redemption',
        payeeNote: `FuelUp redemption at ${merchant.name}`,
      });
    } catch (momoErr) {
      console.error('MoMo transfer failed:', momoErr.response ? momoErr.response.data : momoErr.message);
      // Settlement failed — release the drawn amount back onto the voucher
      // (and back to ACTIVE if this draw had been the one to zero it out) so
      // a station outage can't swallow the customer's money.
      await db.query(
        `UPDATE transactions SET status = 'FAILED', updated_at = now() WHERE momo_reference_id = $1`,
        [referenceId]
      );
      await db.query(
        `UPDATE vouchers SET remaining_cents = remaining_cents + $2, status = 'ACTIVE' WHERE id = $1`,
        [voucher.id, amount_cents]
      );
      return res.status(502).json({ error: 'DISBURSEMENT_FAILED', message: 'Settlement failed, please rescan.' });
    }

    await db.query(
      `UPDATE transactions SET status = 'SUCCESSFUL', raw_response = $2, updated_at = now() WHERE momo_reference_id = $1`,
      [referenceId, disbursementResult]
    );

    const redeemedAt = new Date();
    await db.query(
      `UPDATE vouchers SET redeemed_at = $2, redeemed_merchant = $3 WHERE id = $1`,
      [voucher.id, redeemedAt, merchant_id]
    );
    await db.query(
      `INSERT INTO redemption_events (voucher_id, merchant_id, amount_cents, momo_reference_id, created_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [voucher.id, merchant_id, amount_cents, referenceId, redeemedAt]
    );

    res.json({
      status: claimed.status, // REDEEMED if this draw exhausted the voucher, ACTIVE if balance remains
      amount: centsToRand(amount_cents),
      remaining: centsToRand(claimed.remaining_cents),
      merchant_name: merchant.name,
      redeemed_at: redeemedAt,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
