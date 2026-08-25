# FuelUp — Purpose-Locked Fuel Credit on MoMo

**MoMo Mini App Hackathon 2026 · Johannesburg · Track 3: Travel and Mobility**

> Nomsa sends her son R500 for petrol. R200 reaches the tank.

FuelUp is a MoMo Mini App that lets you send money that can **only** be spent on fuel.

---

## The Problem

In South Africa, money is usually sent *for* something — but cash and card can't enforce that.

- A parent sending petrol money to a student has no way to ensure it reaches the tank.
- A business with two bakkies and three drivers hands out cash for fuel daily, then argues about receipts.
- Informal operators — delivery bakkies, driving schools, scholar transport, funeral parlours, small taxi owners — run their **single largest variable cost** on cash and trust: constant leakage, no records, no way to budget.

## The Solution

FuelUp issues **purpose-locked fuel credit**.

1. A sender buys fuel value through the **MoMo Collections API**.
2. The value is held as a voucher that can only be redeemed at a participating fuel merchant.
3. At the pump, the attendant scans the recipient's QR code.
4. The merchant is settled instantly via the **MoMo Disbursements API**.
5. The sender sees exactly where and when it was redeemed.

### Three core experiences

| Feature | What it does | Who it's for |
|---|---|---|
| **Gift Fuel** | Send fuel credit to any MoMo number with a message. Spendable on fuel only. | Families, parents, remitters |
| **Driver Wallets** | Create driver profiles, allocate weekly fuel budgets, get an automatic per-vehicle redemption log. | Small fleets (2–10 vehicles) |
| **Trip Prepay** | Plan a route, see estimated fuel + toll cost, pre-load before departure. | Long-distance drivers |

---

## Why This Model Works

FuelUp is not speculative — it is a localisation of two proven mobile-money businesses:

- **GCash (Philippines)** scaled in-app fuel payments and fuel vouchers with major retailers (Petron, Shell, Caltex), proving that high-frequency, high-anxiety expenses drive wallet adoption.
- **Fawry (Egypt)** became a national fintech by digitising *specific, named, recurring* payments rather than generic transfers.

FuelUp applies both lessons to South Africa's informal transport economy, where earmarked sending is already the cultural norm.

## Why It Belongs Inside MoMo

This cannot exist without payment rails. It requires collection, escrow-style holding, merchant settlement, and multi-party permissions.

- MoMo already has the wallet, the merchant network, and the trust.
- FuelUp adds a **high-frequency reason to open MoMo weekly**.
- It brings fuel merchants into the ecosystem as settlement partners.
- It generates rich spend data for future credit products (fuel advances repayable from the wallet).

## Business Model

- Convenience fee on gifted vouchers.
- Monthly subscription for **Driver Wallets** (small-fleet control and reporting).
- Merchant-funded discounts in exchange for guaranteed prepaid volume — the GCash playbook.

---

## Architecture

One backend, one database, two front-end surfaces (consumer + merchant scan).

```
React Mini App  ──►  Node/Express API  ──►  PostgreSQL (voucher ledger)
                            │
                            ├──► MoMo Collections API   (buy fuel credit)
                            └──► MoMo Disbursements API (settle merchant)
```

The voucher is a single ledger row with a `locked_purpose` of `FUEL` and a one-time `redemption_token`. Buying creates it on Collections webhook confirmation. Redemption validates it, disburses to the merchant, and marks it spent. Everything else is UI.

See [`API_CONTRACT.md`](./API_CONTRACT.md) and [`schema.sql`](./schema.sql).

## Tech Stack

- **Frontend:** React, Tailwind CSS, `html5-qrcode`
- **Backend:** Node.js, Express, JWT auth
- **Database:** PostgreSQL
- **Payments:** MoMo Collections API, MoMo Disbursements API (sandbox)
- **Deploy:** Render / Railway

## Running Locally

```bash
git clone https://github.com/B-a-y-a-n-d-a/FuelUp.git
cd FuelUp

# Backend
cd backend && npm install
cp .env.example .env    # add your MoMo sandbox keys
npm run migrate
npm run dev

# Frontend
cd ../frontend && npm install
npm run dev
```

### Environment variables

```
MOMO_COLLECTIONS_SUBSCRIPTION_KEY=
MOMO_DISBURSEMENTS_SUBSCRIPTION_KEY=
MOMO_API_USER_ID=
MOMO_API_KEY=
MOMO_TARGET_ENVIRONMENT=sandbox
MOMO_CALLBACK_HOST=
DATABASE_URL=
JWT_SECRET=
```

## Hackathon Scope

**Built:** buy fuel credit, gift to another number, recipient voucher + QR, merchant scan and settlement, sender redemption log.

**Stretch:** Driver Wallets with weekly budget allocation.

**Deliberately mocked (and stated openly in our pitch):** the fuel merchant network (one test merchant), toll pricing (static route table), SMS notifications (shown in-app), KYC.

## Roadmap

1. Merchant pilot with an independent forecourt group.
2. Toll integration.
3. Fuel advances — micro-credit underwritten by FuelUp spend history, repaid from the MoMo wallet.

## Team

| Name | Role |
|---|---|
| | Backend / MoMo integration |
| | Frontend |
| | Integration + pitch |
| | QA / devices |

## License

MIT
