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

Accepts the amount as **either** `amount` (decimal Rand, e.g. `809.87`) **or** `amount_cents` (integer). Whichever is sent, it's converted to integer cents once at this boundary — integer cents stays the internal representation everywhere (DB, MoMo calls, comparisons), and responses convert back to decimal Rand on the way out. Never send both; `amount` wins if you do.

```json
// request — either of these
{
  "holder_msisdn": "+27829876543",   // omit or send own number to buy for yourself
  "amount": 500.00,
  "message": "For your trip home, love Mom"
}
{
  "holder_msisdn": "+27829876543",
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
  "amount": 500.00,                  // decimal Rand
  "remaining": 300.00,               // amount minus everything redeemed so far
  "holder_msisdn": "+27829876543",
  "message": "For your trip home, love Mom",
  "locked_purpose": "FUEL",
  "redemption_token": "a1b2c3...",   // ONLY returned to the holder, never the sender
  "created_at": "2026-09-02T11:04:00Z",
  "redeemed_at": null,               // timestamp of the most recent redemption event, if any
  "redeemed_merchant": null,         // merchant of the most recent redemption event, if any
  "events": [                        // full draw history, newest first; [] if never redeemed
    { "amount": 200.00, "merchant_name": "Engen Soweto", "redeemed_at": "2026-09-02T14:32:00Z" }
  ]
}
```

### `GET /vouchers/sent`
Sender's history — this powers the "Redeemed at Engen Soweto, 14:32" line that lands the demo.

```json
// 200
{ "vouchers": [ {
  "voucher_id": "uuid", "holder_msisdn": "27829876543",
  "amount": 500.00, "remaining": 0, "status": "REDEEMED",
  "redeemed_at": "2026-09-02T14:32:00Z", "merchant_name": "Engen Soweto",
  "events": [
    { "amount": 300.00, "merchant_name": "Engen Soweto", "redeemed_at": "2026-09-02T14:32:00Z" },
    { "amount": 200.00, "merchant_name": "Engen Soweto", "redeemed_at": "2026-09-02T14:05:00Z" }
  ]
} ] }
```

### `GET /vouchers/received`
Recipient's wallet. Returns `ACTIVE` vouchers with their `redemption_token` so the client can render the QR.

```json
// 200
{
  "total_active": 300.00,
  "vouchers": [ { "voucher_id": "uuid", "amount": 500.00, "remaining": 300.00, "message": "For your trip home, love Mom", "redemption_token": "a1b2c3...", "sender_name": "Nomsa Dlamini" } ]
}
```

**QR payload — fix this string now, both sides depend on it:**
```
fuelup://redeem/<redemption_token>
```

---

## 3. Merchant redemption

### `GET /merchant/me`
The merchant the logged-in account belongs to — the scanner screen uses this instead of picking from a list.

```json
// 200
{ "id": "uuid", "name": "Engen Soweto" }

// 404 — logged-in account isn't a merchant
{ "error": "NOT_A_MERCHANT", "message": "This account is not linked to a merchant." }
```

### `GET /merchant/list`
All participating merchants.

```json
// 200
{ "merchants": [ { "id": "uuid", "name": "Engen Soweto" } ] }
```

### `POST /merchant/redeem`
Called from the merchant scan screen. Validates the token, disburses the amount to the merchant, and draws it down from the voucher's own remaining balance. Supports full **or partial** draws against a single voucher — the amount no longer has to equal the voucher's original amount, only be `<=` what's left on it. **Must be idempotent** — a double scan (or a scan that would overdraw) cannot pay twice or pay more than what's left.

Same boundary conversion as `POST /vouchers`: accepts either `amount` (decimal Rand, e.g. `143.50`) or `amount_cents` (integer).

> **Note:** the actual MoMo Disbursement call is currently mocked (`MOMO_DISBURSEMENT_MODE=mock`) — the shared hackathon credentials return 403 on real Disbursements calls. The response shape below is unaffected either way; the frontend doesn't need to know or care.

```json
// request — either of these
{ "redemption_token": "a1b2c3...", "merchant_id": "uuid", "amount": 200.00 }
{ "redemption_token": "a1b2c3...", "merchant_id": "uuid", "amount_cents": 20000 }

// 200 — partial draw, balance remains
{ "status": "ACTIVE", "amount": 200.00, "remaining": 300.00, "merchant_name": "Engen Soweto", "redeemed_at": "2026-09-02T14:32:00Z" }

// 200 — draw exhausts the voucher
{ "status": "REDEEMED", "amount": 300.00, "remaining": 0, "merchant_name": "Engen Soweto", "redeemed_at": "2026-09-02T14:35:00Z" }

// 409 — voucher fully spent already
{ "error": "VOUCHER_ALREADY_REDEEMED", "redeemed_at": "2026-09-02T14:30:00Z" }

// 422 — amount exceeds what's left on the voucher
{ "error": "AMOUNT_EXCEEDS_BALANCE", "remaining": 300.00 }
```

> **Scope decision (updated):** partial redemption against a **single** voucher is supported — no pooling of balance across multiple vouchers, no static per-number QR. Idempotency and the insufficient-balance check are the same DB-level guard: the claiming `UPDATE` only matches a voucher that is still `ACTIVE` with `remaining_cents >= amount_cents`. Every redemption (partial or full) is also logged as a row in `redemption_events` — `vouchers.redeemed_at` / `redeemed_merchant` reflect only the most recent draw; the full history lives in that table.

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
3. **Redemption is idempotent.** The token is reusable across partial draws, but no single scan can redeem more than what's left on the voucher — enforced at the database level (`remaining_cents >= amount_cents` in the claiming `UPDATE`), not in application logic.
4. **Never return `redemption_token` to anyone but the holder.** A judge will ask.
5. **Two devices for the demo.** Test on them by hour 20, on venue wifi.
