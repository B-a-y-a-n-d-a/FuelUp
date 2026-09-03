// One-time MoMo API user + API key creation, per product.
//
//   node scripts/provision.js collection
//   node scripts/provision.js disbursement
//
// Paste the printed API user + API key into backend/.env before /health will
// report momo.collection / momo.disbursement as "ok".
require('dotenv').config();
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');

const BASE_URL = process.env.MOMO_BASE_URL;
const CALLBACK_HOST = process.env.MOMO_CALLBACK_HOST;

const PRODUCTS = {
  collection: { subscriptionKey: process.env.MOMO_COLLECTION_SUBSCRIPTION_KEY, path: 'collection' },
  disbursement: { subscriptionKey: process.env.MOMO_DISBURSEMENT_SUBSCRIPTION_KEY, path: 'disbursement' },
};

async function main() {
  const product = process.argv[2];
  if (!PRODUCTS[product]) {
    console.error('Usage: node scripts/provision.js <collection|disbursement>');
    process.exit(1);
  }

  const { subscriptionKey, path } = PRODUCTS[product];
  if (!subscriptionKey) {
    console.error(`Missing MOMO_${product.toUpperCase()}_SUBSCRIPTION_KEY in .env`);
    process.exit(1);
  }
  if (!CALLBACK_HOST) {
    console.error('Missing MOMO_CALLBACK_HOST in .env');
    process.exit(1);
  }

  const apiUser = uuidv4();

  console.log(`Creating API user for ${product}...`);
  await axios.post(
    `${BASE_URL}/v1_0/apiuser`,
    { providerCallbackHost: CALLBACK_HOST },
    {
      headers: {
        'X-Reference-Id': apiUser,
        'Ocp-Apim-Subscription-Key': subscriptionKey,
        'Content-Type': 'application/json',
      },
    }
  );

  console.log('Creating API key...');
  const keyRes = await axios.post(
    `${BASE_URL}/v1_0/apiuser/${apiUser}/apikey`,
    null,
    { headers: { 'Ocp-Apim-Subscription-Key': subscriptionKey } }
  );
  const apiKey = keyRes.data.apiKey;

  console.log('Verifying by fetching a bearer token...');
  const basicAuth = Buffer.from(`${apiUser}:${apiKey}`).toString('base64');
  await axios.post(`${BASE_URL}/${path}/token/`, null, {
    headers: { Authorization: `Basic ${basicAuth}`, 'Ocp-Apim-Subscription-Key': subscriptionKey },
  });

  const prefix = product.toUpperCase();
  console.log('\nSuccess. Paste into backend/.env:\n');
  console.log(`MOMO_${prefix}_API_USER=${apiUser}`);
  console.log(`MOMO_${prefix}_API_KEY=${apiKey}`);
}

main().catch((err) => {
  console.error('Provisioning failed:', err.response ? err.response.data : err.message);
  process.exit(1);
});
