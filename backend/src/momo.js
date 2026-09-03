const axios = require('axios');

const BASE_URL = process.env.MOMO_BASE_URL;
const TARGET_ENV = process.env.MOMO_TARGET_ENVIRONMENT;
const CURRENCY = process.env.MOMO_CURRENCY;
const CALLBACK_URL = process.env.MOMO_CALLBACK_URL;
// The shared hackathon API user/key returns 403 on real Disbursements calls
// (confirmed by testing the production Postman collection — only Authorization
// and Get Paid/Collections are authorized for this shared account). Mocked so
// merchant settlement still demos end to end; flip to 'real' with no other
// code changes if Disbursements access is ever granted.
const DISBURSEMENT_MODE = process.env.MOMO_DISBURSEMENT_MODE || 'mock';

// Sandbox rejects ZAR with a vague 500 — MoMo calls always use MOMO_CURRENCY (EUR in sandbox).
// MOMO_DISPLAY_CURRENCY is what we show the user; the two are deliberately decoupled.
function centsToUnits(cents) {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  return `${sign}${whole}.${frac}`;
}

// MoMo MSISDNs are digits only, no leading plus, no leading 0 after the
// country code — which is exactly our canonical form, so this just defends
// against anything that reached the DB before normalisation existed.
const { normalizeMsisdn } = require('./msisdn');

function toMomoMsisdn(msisdn) {
  return normalizeMsisdn(msisdn);
}

// payerMessage/payeeNote are validated against ^[ 0-9a-zA-Z\-_]+$ (confirmed
// against the production Postman collection) — no commas, apostrophes, or
// other punctuation. Voucher messages are free text, so strip anything that
// isn't a space, alphanumeric, hyphen, or underscore before sending to MoMo.
function sanitizeMomoText(text, fallback) {
  const cleaned = String(text || '').replace(/[^ 0-9a-zA-Z\-_]/g, '').trim();
  return cleaned || fallback;
}

const PRODUCTS = {
  collection: {
    path: 'collection',
    subscriptionKey: () => process.env.MOMO_COLLECTION_SUBSCRIPTION_KEY,
    apiUser: () => process.env.MOMO_COLLECTION_API_USER,
    apiKey: () => process.env.MOMO_COLLECTION_API_KEY,
  },
  disbursement: {
    path: 'disbursement',
    subscriptionKey: () => process.env.MOMO_DISBURSEMENT_SUBSCRIPTION_KEY,
    apiUser: () => process.env.MOMO_DISBURSEMENT_API_USER,
    apiKey: () => process.env.MOMO_DISBURSEMENT_API_KEY,
  },
};

// token cache: expires hourly, fetched on demand, never hardcoded.
const tokenCache = { collection: null, disbursement: null };

async function getToken(product) {
  const cfg = PRODUCTS[product];
  const cached = tokenCache[product];
  if (cached && cached.expiresAt > Date.now() + 30_000) {
    return cached.token;
  }

  const apiUser = cfg.apiUser();
  const apiKey = cfg.apiKey();
  const subscriptionKey = cfg.subscriptionKey();
  if (!apiUser || !apiKey || !subscriptionKey) {
    throw new Error(`MoMo ${product}: missing api user/key/subscription key — run provision.js`);
  }

  const basicAuth = Buffer.from(`${apiUser}:${apiKey}`).toString('base64');
  const res = await axios.post(
    `${BASE_URL}/${cfg.path}/token/`,
    null,
    {
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Ocp-Apim-Subscription-Key': subscriptionKey,
        'X-Target-Environment': TARGET_ENV,
      },
    }
  );

  const { access_token, expires_in } = res.data;
  tokenCache[product] = {
    token: access_token,
    expiresAt: Date.now() + Number(expires_in) * 1000,
  };
  return access_token;
}

async function authHeaders(product) {
  const cfg = PRODUCTS[product];
  const token = await getToken(product);
  return {
    Authorization: `Bearer ${token}`,
    'Ocp-Apim-Subscription-Key': cfg.subscriptionKey(),
    'X-Target-Environment': TARGET_ENV,
    'Content-Type': 'application/json',
  };
}

// referenceId must be generated and persisted by the caller BEFORE this is called —
// reusing a referenceId gives MoMo a 409.
async function requestToPay({ referenceId, amountCents, payerMsisdn, externalId, payerMessage, payeeNote }) {
  const headers = await authHeaders('collection');
  await axios.post(
    `${BASE_URL}/collection/v1_0/requesttopay`,
    {
      amount: centsToUnits(amountCents),
      currency: CURRENCY,
      externalId,
      payer: { partyIdType: 'MSISDN', partyId: toMomoMsisdn(payerMsisdn) },
      payerMessage: sanitizeMomoText(payerMessage, 'FuelUp voucher'),
      payeeNote: sanitizeMomoText(payeeNote, 'FuelUp fuel credit purchase'),
    },
    {
      headers: {
        ...headers,
        'X-Reference-Id': referenceId,
        ...(CALLBACK_URL ? { 'X-Callback-Url': CALLBACK_URL } : {}),
      },
    }
  );
}

async function getRequestToPayStatus(referenceId) {
  const headers = await authHeaders('collection');
  const res = await axios.get(
    `${BASE_URL}/collection/v1_0/requesttopay/${referenceId}`,
    { headers }
  );
  return res.data; // { status: 'PENDING' | 'SUCCESSFUL' | 'FAILED', ... }
}

// Same referenceId contract as requestToPay. Returns the raw MoMo response
// (real or mocked) so callers can log it for traceability.
async function transfer({ referenceId, amountCents, payeeMsisdn, externalId, payerMessage, payeeNote }) {
  if (DISBURSEMENT_MODE !== 'real') {
    console.log(
      `[MOCK DISBURSEMENT] ${referenceId}: ${centsToUnits(amountCents)} ${CURRENCY} to ${toMomoMsisdn(payeeMsisdn)} (externalId=${externalId})`
    );
    return { mocked: true, status: 'SUCCESSFUL', financialTransactionId: `mock-${referenceId}` };
  }

  const headers = await authHeaders('disbursement');
  const res = await axios.post(
    `${BASE_URL}/disbursement/v1_0/transfer`,
    {
      amount: centsToUnits(amountCents),
      currency: CURRENCY,
      externalId,
      payee: { partyIdType: 'MSISDN', partyId: toMomoMsisdn(payeeMsisdn) },
      payerMessage: sanitizeMomoText(payerMessage, 'FuelUp redemption'),
      payeeNote: sanitizeMomoText(payeeNote, 'FuelUp redemption'),
    },
    {
      headers: {
        ...headers,
        'X-Reference-Id': referenceId,
        ...(CALLBACK_URL ? { 'X-Callback-Url': CALLBACK_URL } : {}),
      },
    }
  );
  return res.data;
}

async function getTransferStatus(referenceId) {
  const headers = await authHeaders('disbursement');
  const res = await axios.get(
    `${BASE_URL}/disbursement/v1_0/transfer/${referenceId}`,
    { headers }
  );
  return res.data;
}

async function health() {
  const result = { collection: 'error', disbursement: 'error' };
  await Promise.all(
    Object.keys(PRODUCTS).map(async (product) => {
      try {
        await getToken(product);
        result[product] = 'ok';
      } catch (err) {
        result[product] = 'error';
      }
    })
  );
  return result;
}

module.exports = {
  centsToUnits,
  toMomoMsisdn,
  requestToPay,
  getRequestToPayStatus,
  transfer,
  getTransferStatus,
  health,
};
