# FuelUp — Project Context

> This file is the handoff from a planning conversation on claude.ai.
> Read it fully before making changes. It contains scope decisions that
> exist for a reason — a 24-hour deadline.

## Situation

**MoMo Mini App Hackathon 2026**, Johannesburg, in-person, 24 hours, running
2–3 September 2026. We are mid-event. The deliverable is a Mini App running
inside the MTN MoMo wallet, built on MoMo APIs, plus a live demo and pitch.

Repo: https://github.com/B-a-y-a-n-d-a/FuelUp
Local path: `C:\Users\bayan\OneDrive\Documents\BayandaTheeDev\FuelUp`

**Note:** the project sits inside OneDrive, which grabs file locks during npm
installs. Sync should be paused. If file operations fail with "Access is
denied", that is the cause.

## The product

FuelUp lets someone send money that can **only** be spent on fuel.

A sender buys fuel credit with their MoMo wallet. The value becomes a
purpose-locked voucher held against the recipient's phone number. The
recipient shows a QR code at a petrol station; the attendant scans it; the
merchant is settled instantly. The sender sees where and when it was redeemed.

**Track:** Track 3 — Travel and Mobility.

**Why it wins:** it is impossible without payment rails (collection, escrow-
style holding, merchant settlement, multi-party permissions), it solves real
leakage for families and small informal fleets, and it is a localisation of
two proven mobile-money businesses — GCash fuel partnerships in the
Philippines and Fawry's named-payment model in Egypt.

**Three experiences:** Gift Fuel (send fuel credit to a phone number),
Driver Wallets (small fleet owner allocates weekly fuel budgets per driver —
STRETCH ONLY), Trip Prepay (route fuel + toll estimate — mocked).

## Scope decisions — do not relitigate these

**Must work end to end:** login, buy fuel credit via Collections, gift to
another number, recipient voucher screen with QR, merchant scan triggering
Disbursements, sender's redemption log.

**Stretch, only after the above is solid:** Driver Wallets.

**Deliberately mocked, and stated openly in the pitch:** the fuel merchant
network (one seeded merchant, "Engen Soweto"), toll pricing (static route
table), SMS notifications (shown in-app), KYC, and — **added 2026-09-02** —
merchant settlement itself: the shared hackathon MoMo credentials return 403
on real Disbursements calls (only Authorization and Get Paid/Collections are
authorized for this shared account), confirmed by testing the production
Postman collection directly. `momo.transfer()` simulates a successful
disbursement instead (`MOMO_DISBURSEMENT_MODE=mock`); every mocked
transaction is logged and marked `"mocked": true` in `transactions.raw_response`
for an honest audit trail. Collections (buying fuel credit) is fully real.

**Do not build:** real-time location, maps, cross-station price comparison,
admin dashboard, dark mode, marketing landing page, a static per-MSISDN QR
code or a balance pooled *across* vouchers (would need cross-voucher
allocation and split disbursements to multiple original senders — a real
time sink, and a bigger fraud surface since a reusable QR is a standing
bearer credential instead of a one-time token).

**Revised 2026-09-02:** partial redemption against a **single** voucher *is*
built — see "Non-negotiable implementation rules" below. This was judged
low-risk because the same atomic-guard pattern used for full redemption
(`UPDATE ... WHERE status='ACTIVE'`) extends to a remaining-balance check
(`WHERE remaining_cents >= amount_cents`) without new state machinery.

**Freeze rule:** no new features after hour 20 of 24.

## Architecture

```
React Mini App  ──►  Node/Express API  ──►  Postgres (Neon, voucher ledger)
                            │
                            ├──► MoMo Collections API   (buy fuel credit)
                            └──► MoMo Disbursements API (settle merchant)
```

```
backend/
  package.json          scripts: dev, start, provision
  .env                  gitignored
  scripts/provision.js  one-time MoMo API user + key creation, per product
  src/
    index.js            app entry, webhooks, /health, error handler
    momo.js             MoMo client: token cache, requestToPay, transfer
    db.js               pg pool
    routes/
      auth.js           phone-number login, JWT, requireAuth middleware
      vouchers.js       buy/gift, lazy status reconciliation, sent/received
      merchant.js       redemption with DB-level idempotency
schema.sql              5 tables + seed merchant
API_CONTRACT.md         endpoint shapes — frontend builds against this
```

Database is Neon Postgres, branch `production`, project `cold-fire-44566072`.
Use the **pooled** connection string. The whole team shares one database,
which is required because the merchant scan runs on a second device.

## Non-negotiable implementation rules

1. **Money is integer cents.** Never floats. `momo.centsToUnits()` converts
   to the decimal string MoMo expects.
2. **Every MoMo call gets a fresh `X-Reference-Id` UUID**, written to the
   `transactions` table *before* the call, not after. Reusing one gives 409.
3. **Redemption supports partial draws against a single voucher, and both
   idempotency and the insufficient-balance check are enforced by the
   database**, not application logic: the claiming UPDATE only matches a
   voucher still `ACTIVE` with `remaining_cents >= amount_cents`, decrements
   `remaining_cents`, and flips to `REDEEMED` only once it hits zero. A
   double scan, or a scan that would overdraw, touches zero rows and returns
   a clean 409/422. Do not move this into JS. Every successful draw is also
   logged as a row in `redemption_events` (the full history — `vouchers`
   only keeps the *most recent* `redeemed_at`/`redeemed_merchant`).
4. **`redemption_token` is only ever returned to the voucher holder**, never
   the sender. A judge will ask about this.
5. A draw's `remaining_cents` is deducted *before* disbursing and **added
   back (with status reset to `ACTIVE`) if settlement fails**, so a station
   outage cannot swallow a customer's money.

## MoMo API notes learned the hard way

**We are on PRODUCTION, not sandbox** (decided 2026-09-02 — real credentials
obtained at the venue from MTN). `MOMO_BASE_URL=https://proxy.momoapi.mtn.com`,
`MOMO_TARGET_ENVIRONMENT=mtnsouthafrica`, `MOMO_CURRENCY=ZAR` — all confirmed
directly, not guessed. This means **`requesttopay`/`transfer` calls move real
money.** Claude does not execute those calls itself, ever — only the human
at the keyboard triggers a live one (via the app or Postman). Everything
else (token fetch, `/health`, wiring, DB logic) is safe to test freely.

Four auth layers: subscription key (per product, permanent) → API user (UUID,
permanent, shared across both products) → API key (permanent, unretrievable,
save it) → bearer token (**expires hourly**, fetched on demand, never
hardcoded).

Every business call needs the bearer token **and** the subscription key.
Missing the subscription key gives a confusing 401 despite a valid token.
`X-Target-Environment` is required even on the token request itself, not
just business calls — easy to miss since some docs only show it on
`requesttopay`/`transfer`.

**Everything is asynchronous.** `requesttopay` returns 202 = "message
received", not "money moved". The payer approves on their handset. We poll
`GET /collection/v1_0/requesttopay/{referenceId}`; status goes PENDING →
SUCCESSFUL or FAILED. **Polling is the primary path, not webhooks** — venue
networks and NAT silently swallow inbound callbacks. `vouchers.js` reconciles
lazily on GET, driven by the frontend's own polling loop. No background jobs.
Production still requires an `X-Callback-Url` header on every
`requesttopay`/`transfer` call (sandbox only needs a callback host registered
once at API-user creation) — confirmed it doesn't need to be reachable, the
header just needs to be present.

Two different IDs: `X-Reference-Id` is our per-request UUID and idempotency
key; `externalId` is our business reference (we use the voucher id).

**Production quirks:** currency is `ZAR` (sandbox forces `EUR` — see
`MOMO_DISPLAY_CURRENCY` if you ever run against sandbox instead). Amounts
are decimal strings, not numbers. MSISDNs are digits only, no plus sign, no
leading `0` after the country code (`27630861942`, not `270630861942`).
**`payerMessage`/`payeeNote` must match `^[ 0-9a-zA-Z\-_]+$`** — no commas,
apostrophes, or punctuation, confirmed against MTN's own production Postman
collection — `momo.sanitizeMomoText()` strips anything else before a voucher
message reaches MoMo. For a safe non-real-money test against production, MTN
publishes go-live certification MSISDNs: `56733123453` → guaranteed
SUCCESSFUL, `46733123450` → guaranteed FAILED (useful for the graceful-
failure demo state).

## Current status (updated 2026-09-02)

Backend built and placed into the directory structure; `schema.sql` (plus the
`remaining_cents` column and `redemption_events` table for partial
redemption) applied to the live Neon DB. `DATABASE_URL` is set in `.env` and
`/health` reports `database: "ok"`. Login/JWT verified end to end against
the live DB.

MoMo is **provisioned against production** — real API user/key and both
subscription keys are in `.env`, `MOMO_BASE_URL`/`MOMO_TARGET_ENVIRONMENT`/
`MOMO_CURRENCY` are confirmed (not guessed), and `/health` reports
`momo: { collection: "ok", disbursement: "ok" }`. No `provision.js` run was
needed — MTN gave the API user/key directly rather than us generating them.

The merchant redemption logic (full **and** partial draws against a single
voucher, insufficient-balance rejection, double-redeem 409, rollback on a
failed disbursement) has been verified against the live DB with a seeded
voucher and a stubbed MoMo transfer — the DB-level guard and rollback logic
are confirmed correct. What's **not** yet verified is a real MoMo round trip
(Collections requesttopay and Disbursements transfer) — because that moves
real money, only the human at the keyboard runs that call, not Claude.

**Immediate next step:** the human operator runs the actual proof loop
(Claude should not execute the `requesttopay`/`transfer` steps itself), in
this order: login as sender → POST /vouchers with a holder_msisdn → poll GET
/vouchers/:id until ACTIVE (approve the MoMo PIN prompt, or use go-live test
MSISDN `56733123453` for a no-real-money success / `46733123450` for a
guaranteed failure) → login as recipient to get `redemption_token` → GET
/merchant/list for the merchant id → POST /merchant/redeem for a **partial**
amount (confirm `status: ACTIVE` and reduced `remaining_cents`) → POST
/merchant/redeem again for the rest (confirm `status: REDEEMED`) → **run
redeem a third time and confirm a 409**. When that passes, commit and tag
it. That tag is the fallback demo.

## Frontend

Not started. Being designed in **Google Stitch** (MoMo visual identity: MTN
yellow #FFCC00, near-black #141414, white surfaces, warm grey #F4F4F4, teal
#0F766E for success states; 390x844 mobile screens; large touch targets,
readable in sunlight; money is the loudest element on every screen).

Stitch produces design/HTML, not a wired app — budget an hour to port into
React and connect to the API. Planned stack: Vite + React, Tailwind, axios,
`qrcode.react` for generating the voucher QR, `html5-qrcode` for the
attendant scanner.

QR payload format is fixed and both sides depend on it:
`fuelup://redeem/<redemption_token>`

## Demo script (90 seconds, two devices)

Nomsa in Joburg buys R500 fuel credit → gifts it to Sipho with the message
"For your trip home" → Sipho's device shows the QR → the "attendant" scans it
→ merchant settles → Nomsa's activity feed shows "Redeemed at Engen Soweto,
14:32". Record a backup video of this working by hour 20, on venue wifi, on
the actual devices.

Neon tip: the free tier autosuspends when idle and the first query after a nap
is slow. Hit /health right before presenting so the database is warm.

## Judge questions we have answers for

*Why wouldn't the recipient just want cash?* — It is the sender's money and
the sender's anxiety. The lock is the feature; the sender is the customer.

*What stops redemption for cash with a friendly attendant?* — Settlement is
merchant-side, not consumer cash-out. Fraud surfaces as merchant volume
anomalies and dies at pump-level reconciliation.

*Isn't this a gift card?* — A gift card is single-merchant, single-use. This
is wallet-native, works across any participating merchant, supports recurring
budgets and multi-party permissions, and produces spend history MoMo can lend
against (fuel advances are the roadmap).

*Business model?* — Fee on gifted vouchers; subscription for Driver Wallets;
merchant-funded discounts for guaranteed prepaid volume, per the GCash playbook.

*What stops someone screenshotting the recipient's QR code?* — Today the QR is
a bearer credential: whoever holds it can draw against that voucher until the
balance hits zero. It is already far narrower than a standing per-number code
(it dies with the voucher, and it is only ever returned to the holder, never
the sender). The roadmap answer is **rotating tokens — the QR regenerates
every ~5 minutes**, so a screenshot goes stale almost immediately. Deliberately
not built for the 24-hour scope: it needs token versioning plus clock-skew
tolerance between the holder's and the attendant's devices.