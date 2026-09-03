const express = require('express');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { normalizeMsisdn } = require('../msisdn');

const router = express.Router();

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'UNAUTHORIZED', message: 'Missing bearer token.' });
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub, msisdn: payload.msisdn };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'UNAUTHORIZED', message: 'Invalid or expired token.' });
  }
}

// Hackathon shortcut: no OTP, no KYC. Number in, token out.
router.post('/login', async (req, res, next) => {
  try {
    const { msisdn, full_name } = req.body;
    if (!msisdn) {
      return res.status(400).json({ error: 'MSISDN_REQUIRED', message: 'msisdn is required.' });
    }

    // Normalised here so the JWT — and therefore every later lookup, including
    // the holder match in /vouchers/received — carries the canonical form.
    const canonical = normalizeMsisdn(msisdn);
    if (!canonical) {
      return res.status(400).json({ error: 'MSISDN_INVALID', message: 'msisdn must contain digits.' });
    }

    const result = await db.query(
      `INSERT INTO users (msisdn, full_name)
       VALUES ($1, $2)
       ON CONFLICT (msisdn) DO UPDATE
         SET full_name = COALESCE(EXCLUDED.full_name, users.full_name)
       RETURNING id, msisdn, role`,
      [canonical, full_name || null]
    );
    const user = result.rows[0];

    const token = jwt.sign({ sub: user.id, msisdn: user.msisdn }, process.env.JWT_SECRET, {
      expiresIn: '24h',
    });

    res.json({ token, user: { id: user.id, msisdn: user.msisdn, role: user.role } });
  } catch (err) {
    next(err);
  }
});

module.exports = { router, requireAuth };
