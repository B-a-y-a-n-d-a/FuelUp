# FuelUp API Contract

**Agree this before hour one. Frontend builds against it with mocks; backend fills it in. Nobody waits.**

Base URL: `/api/v1` · All amounts in **cents** (integers only — never floats for money) · All auth via `Authorization: Bearer <jwt>`

---

## 1. Auth

### `POST /auth/login`
Hackathon shortcut: no OTP, no KYC. Number in, token out.

```json
// request
{ "msisdn": "+27821234567", "full_name": "Nomsa Dlamini" }

// 200
{ "token": "eyJ...", "user": { "id": "uuid", "msisdn": "+27821234567", "role": "CONSUMER" } }
```

---

## 2. Buying and gifting fuel credit

### `POST /vouchers`
Creates a voucher in `PENDING_PAYMENT` and initiates a MoMo Collections request against the sender's wallet.

```json
// request
{
  "holder_msisdn": "+27829876543",   // omit or send own number to buy for yourself
  "amount_cents": 50000,
  "message": "For your trip home, love Mom"
}

// 201
{
  "voucher_id": "uuid",
  "status": "PENDING_PAYMENT",
  "momo_reference_id": "uuid",
  "poll_url": "/api/v1/vouchers/uuid"
}
```

**Frontend behaviour:** on 201, show a "Confirm on your phone" screen and poll `GET /vouchers/:id` every 2s for up to 60s. When `status` becomes `ACTIVE`, show success. On `FAILED`, show retry.

### `GET /vouchers/:id`
```json
// 200
{
  "voucher_id": "uuid",
  "status": "ACTIVE",
  "amount_cents": 50000,
  "holder_msisdn": "+27829876543",
  "message": "For your trip home, love Mom",
  "locked_purpose": "FUEL",
  "redemption_token": "a1b2c3...",   // ONLY returned to the holder, never the sender
  "created_at": "2026-09-02T11:04:00Z",
  "redeemed_at": null,
  "redeemed_merchant": null
}
```

### `GET /vouchers/sent`
Sender's history — this powers the "Redeemed at Engen Soweto, 14:32" line that lands the demo.

```json
// 200
{ "vouchers": [ { "voucher_id": "uuid", "holder_msisdn": "+27829876543", "amount_cents": 50000, "status": "REDEEMED", "redeemed_at": "2026-09-02T14:32:00Z", "merchant_name": "Engen Soweto" } ] }
```

### `GET /vouchers/received`
Recipient's wallet. Returns `ACTIVE` vouchers with their `redemption_token` so the client can render the QR.

```json
// 200
{
  "total_active_cents": 50000,
  "vouchers": [ { "voucher_id": "uuid", "amount_cents": 50000, "message": "For your trip home, love Mom", "redemption_token": "a1b2c3...", "sender_name": "Nomsa Dlamini" } ]
}
```

**QR payload — fix this string now, both sides depend on it:**
```
fuelup://redeem/<redemption_token>
```

---

## 3. Merchant redemption

### `POST /merchant/redeem`
Called from the merchant scan screen. Validates the token, disburses to the merchant, marks the voucher spent. **Must be idempotent** — a double scan cannot pay twice.

```json
// request
{ "redemption_token": "a1b2c3...", "merchant_id": "uuid", "amount_cents": 50000 }

// 200
{ "status": "REDEEMED", "amount_cents": 50000, "merchant_name": "Engen Soweto", "redeemed_at": "2026-09-02T14:32:00Z" }

// 409 — already used
{ "error": "VOUCHER_ALREADY_REDEEMED", "redeemed_at": "2026-09-02T14:30:00Z" }

// 422 — partial redemption not supported in MVP
{ "error": "AMOUNT_MISMATCH", "expected_cents": 50000 }
```

> **Scope decision:** the MVP redeems the **full** voucher amount. Partial redemption (fill R300 of a R500 voucher) means a balance ledger and split disbursements — do not build it on Saturday.

---

## 4. MoMo webhooks

### `PUT /webhooks/momo/collection`
MoMo calls this when a collection resolves. Look up the transaction by `externalId`, mark it, and flip the voucher to `ACTIVE` or `FAILED`. Always return `200` fast, even on unknown references, or MoMo will retry into your logs.

### `PUT /webhooks/momo/disbursement`
Same pattern for merchant settlement.

**Sandbox reality check:** if callbacks don't reach your machine at the venue, fall back to polling MoMo's `GET .../requesttopay/{referenceId}` status endpoint from a 3-second interval. Build the poller as your primary path and treat webhooks as the optimisation — venue networking eats webhooks alive.

---

## 5. Driver Wallets — STRETCH ONLY

Do not touch until the full buy → gift → scan → settle loop works end to end.

### `POST /drivers`
```json
{ "name": "Sipho M", "msisdn": "+27825551234", "vehicle_reg": "CA 123-456", "weekly_budget_cents": 200000 }
```

### `POST /drivers/:id/allocate`
Issues a voucher to the driver from the fleet owner's budget. Reuses the exact same voucher flow — no new payment logic.

### `GET /drivers/:id/log`
Per-vehicle redemption history. This is the screen that replaces the shoebox of receipts.

---

## Error format

Every error, everywhere, same shape. Agree it once.

```json
{ "error": "MACHINE_READABLE_CODE", "message": "Human readable for the toast." }
```

---

## Non-negotiables

1. **Money is integer cents.** No floats, ever.
2. **Every MoMo call gets a fresh `X-Reference-Id` UUID**, stored before the call, not after.
3. **Redemption is idempotent.** Token is single-use, enforced at the database level, not in application logic.
4. **Never return `redemption_token` to anyone but the holder.** A judge will ask.
5. **Two devices for the demo.** Test on them by hour 20, on venue wifi.
