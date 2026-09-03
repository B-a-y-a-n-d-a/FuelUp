# Google AI Studio prompt — FuelUp Mini App frontend

Paste everything below the line into Google AI Studio.

---

Build a production-quality **Mini App** web frontend called **FuelUp**, designed to run inside the MTN MoMo wallet. It must work as a **mobile web app (primary, 390×844)** and remain fully usable on a **laptop browser**. Mobile-first, responsive, no horizontal scrolling at any width.

Keep it to **6 screens total**. Do not invent extra screens — every additional state below is an inline state, a bottom sheet, or an overlay on one of these six.

## Non-negotiable priority: the backend integration must actually work

This matters more than anything else. A beautiful UI that doesn't talk to the API is a failure. The backend already exists, is running, and its contract is specified exactly below. Do not invent endpoints, field names, or response shapes.

- Put all HTTP calls in one module, `src/api.js`, using `axios`.
- Base URL from `import.meta.env.VITE_API_BASE_URL`, defaulting to `http://localhost:4000/api/v1`.
- Attach `Authorization: Bearer <token>` to every authenticated request via an axios interceptor. Persist the token in `localStorage`.
- On `401`, clear the token and return to login.
- Every screen handles **loading**, **error** (show the API's `message`), and **empty** explicitly.
- On app start call `GET /health`. If unreachable, show "Cannot reach the FuelUp API" with a Retry button — never a blank page or infinite spinner.
- Never fabricate placeholder data. Every number on screen comes from a real API response.

## The product

FuelUp lets someone send money that can **only** be spent on fuel. A sender buys fuel credit from their MoMo wallet; the value becomes a purpose-locked voucher held against the recipient's phone number; the recipient shows a QR code at a petrol station; the attendant scans it; the merchant is settled; the sender sees exactly where and when it was spent.

## Visual style — mirror the MTN MoMo app

The app must feel like a native screen inside the MoMo wallet, using MoMo's established layout patterns:

- **Yellow hero at the top.** The main screen opens with a large MTN-yellow `#FFCC00` hero area with near-black text on it, carrying the primary balance. This is MoMo's signature look — lead with it.
- **Balance is the loudest thing on the screen**, always. Large, near-black, with the `R` symbol and two decimals.
- **Circular quick-action buttons** in a row beneath the hero: a filled circular icon with a short label underneath, MoMo-style.
- **Transaction list below** on a light background: each row is a left circular icon, a title, a muted subtitle line, and a right-aligned amount.
- **Bottom navigation bar**, fixed, 3 items max, with the active item in yellow.

**Palette**
| Token | Value | Use |
|---|---|---|
| Primary | `#FFCC00` MTN yellow | Hero area, primary buttons, active nav |
| Ink | `#141414` near-black | Text, dark backdrops, text on yellow |
| Surface | `#FFFFFF` | Cards, sheets, rows |
| Muted | `#F4F4F4` warm grey | Page background, dividers |
| Success | `#0F766E` teal | Confirmations, redeemed badges |
| Danger | restrained red | Failures only |

**Rules:** near-black text on yellow (never white on yellow, never yellow on white). Rounded cards 12–16px. Touch targets ≥48px. High contrast — this is used at a petrol pump in daylight. Quick transitions (150–250ms); animate amounts counting up on success.

Show the hackathon slogan **"Build at Maximum Velocity"** only on the login screen, as a small letter-spaced lockup under the wordmark. Nowhere else.

On laptop widths, centre the app in a phone-width column (max ~420px) against a near-black backdrop so it reads as a Mini App, not a stretched mobile site.

## Roles — one login for everyone

There is **exactly one login screen**, identical for all users. Role is decided by the backend, not by the user picking anything. After `POST /auth/login`, branch on `user.role`:

- `MERCHANT` → go to the Scanner screen (screen 5). No bottom nav.
- anything else (`CONSUMER`, `FLEET_OWNER`) → go to Home (screen 2), with the bottom nav.

A consumer is both sender and recipient — same screens, no separate modes.

## API contract — implement exactly this

Base URL `http://localhost:4000/api/v1`. Money fields are **decimal Rand numbers** (`500`, `0.15`, `149.5`). JSON drops trailing zeros, so always display with `.toFixed(2)` and an `R` prefix → `R149.50`.

Errors are always `{ "error": "MACHINE_CODE", "message": "Human readable" }`.

### `POST /auth/login`
```json
// request
{ "msisdn": "0821234567", "full_name": "Nomsa Dlamini" }
// 200
{ "token": "eyJ...", "user": { "id": "uuid", "msisdn": "27821234567", "role": "CONSUMER" } }
```
Users may type any format (`082…`, `+2782…`, `2782…`) — the backend normalises. Don't reformat client-side beyond requiring digits.

### `GET /health`
```json
{ "api": "ok", "database": "ok", "momo": { "collection": "ok", "disbursement": "ok" } }
```

### `POST /vouchers` — buy and gift (auth)
```json
// request — omit holder_msisdn to buy for yourself
{ "holder_msisdn": "0829876543", "amount": 500.00, "message": "For your trip home" }
// 201
{ "voucher_id": "uuid", "status": "PENDING_PAYMENT", "momo_reference_id": "uuid", "poll_url": "/api/v1/vouchers/uuid" }
```
**`message` accepts only letters, numbers, spaces, hyphens, underscores** — MoMo rejects other punctuation. Enforce in the input with the hint "No commas or apostrophes".

### `GET /vouchers/:id` (auth)
```json
{
  "voucher_id": "uuid", "status": "ACTIVE",
  "amount": 500.00, "remaining": 300.00,
  "holder_msisdn": "27829876543", "message": "For your trip home",
  "locked_purpose": "FUEL",
  "redemption_token": "a1b2c3…",   // present ONLY for the holder; null for the sender
  "created_at": "…", "redeemed_at": null, "redeemed_merchant": null,
  "events": [ { "amount": 200.00, "merchant_name": "Engen Soweto", "redeemed_at": "…" } ]
}
```
`status` ∈ `PENDING_PAYMENT` | `ACTIVE` | `REDEEMED` | `EXPIRED` | `FAILED`.

### `GET /vouchers/received` (auth) — vouchers I hold
Only `ACTIVE` vouchers, each with its redemption token.
```json
{ "total_active": 300.00, "vouchers": [ {
  "voucher_id": "uuid", "amount": 500.00, "remaining": 300.00,
  "message": "For your trip home", "redemption_token": "a1b2c3…",
  "sender_name": "Nomsa Dlamini"
} ] }
```

### `GET /vouchers/sent` (auth) — what I've sent, with full draw history
```json
{ "vouchers": [ {
  "voucher_id": "uuid", "holder_msisdn": "27829876543",
  "amount": 500.00, "remaining": 0, "status": "REDEEMED",
  "redeemed_at": "…", "merchant_name": "Engen Soweto",
  "events": [ { "amount": 300.00, "merchant_name": "Engen Soweto", "redeemed_at": "…" } ]
} ] }
```

### `GET /merchant/me` (auth) — which merchant this device is
```json
{ "id": "uuid", "name": "Engen Soweto" }   // 404 { "error": "NOT_A_MERCHANT" } otherwise
```

### `POST /merchant/redeem` (auth)
```json
// request
{ "redemption_token": "a1b2c3…", "merchant_id": "uuid", "amount": 200.00 }
// 200 partial — balance remains
{ "status": "ACTIVE", "amount": 200.00, "remaining": 300.00, "merchant_name": "Engen Soweto", "redeemed_at": "…" }
// 200 exhausted
{ "status": "REDEEMED", "amount": 300.00, "remaining": 0, "merchant_name": "Engen Soweto", "redeemed_at": "…" }
// 404 { "error": "INVALID_TOKEN" }
// 409 { "error": "VOUCHER_ALREADY_REDEEMED", "redeemed_at": "…" }
// 422 { "error": "AMOUNT_EXCEEDS_BALANCE", "remaining": 300.00 }
```

## The 6 screens

### 1. Login — universal, one screen for every role
Near-black full screen. Centred **FuelUp** wordmark with a yellow fuel glyph; small letter-spaced **BUILD AT MAXIMUM VELOCITY** beneath it. A white sheet rising from the bottom with one phone-number input ("Your MoMo number") and a full-width yellow **Continue** button. Helper text: "No password needed for the demo."

### 2. Home — consumer (sender + recipient in one)
Yellow hero at the top: label "Fuel balance", then `total_active` from `GET /vouchers/received` in very large near-black type. Beneath the hero, a row of two circular quick actions: **Send fuel** (opens screen 3) and **My QR** (opens screen 4 for the first/selected voucher).

Below on warm grey, two lists in a single scroll:
- **"My fuel"** — one row per voucher from `/vouchers/received`: sender name, message as muted subtitle, `remaining` right-aligned. Tapping a row opens screen 4 for that voucher.
- **"Sent"** — one row per voucher from `/vouchers/sent`: recipient number, status, `amount` right-aligned. Expanding a row reveals its `events` as an inline nested timeline (merchant name · time · amount) — this is how the sender sees "Redeemed at Engen Soweto, 14:32".

Bottom nav: **Home**, **My QR**, **Activity** — all three scroll to or open sections of this same screen set; do not create extra pages.

### 3. Send fuel — bottom sheet over Home
Not a separate page. A sheet containing: recipient number input, a large amount display with quick-pick chips (R50 / R100 / R200 / R500), and a message input.

The sheet then handles all payment states **inline, without navigating away**:
- **Submitting** → `POST /vouchers`
- **Pending** → swap the sheet content to "Confirm on your phone", with a yellow progress ring, the amount, and a live countdown. Then **poll `GET /vouchers/:id` every 2s for up to 60s**. This is essential — the backend reconciles with MoMo only when the voucher is fetched, there are no webhooks. Never let it look frozen.
- **`ACTIVE`** → teal checkmark, amount counting up, "Fuel credit sent", buttons Send another / Done
- **`FAILED`** → red alert, "Payment not completed — no money left your wallet", Try again
- **60s timeout** → "Still waiting — check your phone", with manual Refresh

### 4. Voucher QR — full screen
The most important screen; it gets held up to an attendant in daylight.

Near-black backdrop, large white card holding a big high-contrast black-on-white QR with generous quiet-space margin. Generate it with `qrcode.react` from **exactly** this payload — the scanner depends on it byte for byte:
```
fuelup://redeem/<redemption_token>
```
Beneath the QR inside the card: "Available to redeem" and `remaining` in very large type. Under the card: "Show this to the attendant", a monospace chip with the token's last 6 characters as a typo-proof fallback, and a teal **FUEL ONLY** pill.

While open, poll `GET /vouchers/:id` every 5s so the balance visibly drops the instant the attendant charges it, and swap to a teal "Fully redeemed" state when `status` becomes `REDEEMED`. If the holder has several vouchers, allow horizontal swipe between them.

### 5. Merchant scanner
Entered automatically when `user.role === 'MERCHANT'`. No bottom nav anywhere in the merchant flow.

Call `GET /merchant/me` on entry; show the merchant name in a slim near-black header. Live camera viewfinder via `html5-qrcode` filling the screen, with a yellow rounded-corner reticle and the area outside it dimmed. Caption: "Scan the customer's FuelUp code". Ghost button at the bottom: **Enter code manually** (required fallback — laptops often have no usable camera, and denied permissions must not kill the demo).

Parse the token out of `fuelup://redeem/<token>`; if the string doesn't match, show "Not a FuelUp code" and keep scanning.

### 6. Merchant charge — bottom sheet over the scanner
After a successful scan, stop the camera and open a sheet: "Amount to charge", a large amount display, and a big numeric keypad. Full-width yellow button **Charge R200.00**.

All outcomes resolve **inline in this same sheet**:
- **200** → teal checkmark, amount charged, merchant name; then either "Remaining on voucher R300.00" (`status: ACTIVE`) or a teal **FULLY REDEEMED** pill (`status: REDEEMED`). Button: **Scan next**.
- **422** → "Only R{remaining} available on this voucher" with the amount still editable — do not force a rescan.
- **409** → "This voucher has already been fully redeemed." Button: **Scan next**.

## Tech

Vite + React (JavaScript, not TypeScript) + Tailwind CSS + axios + `qrcode.react` + `html5-qrcode` + React Router.

Structure: `src/api.js` (all HTTP), `src/auth.jsx` (token + user context), `src/screens/` (one file per screen), `src/components/` (shared UI). Small, readable components.

## Demo accounts

- Merchant attendant: log in as **`27820000001`** — the only seeded `MERCHANT` account ("Engen Soweto")
- Any other number logs in as a `CONSUMER`

Include a "Switch account" action that clears the token and returns to login — the demo runs across two devices and roles get swapped constantly.

## Deliver

A complete, runnable project with a `.env.example` containing `VITE_API_BASE_URL=http://localhost:4000/api/v1`, and a short README with install/run commands. `npm run dev` must work with no manual edits.
