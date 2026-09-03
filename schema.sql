-- FuelUp — PostgreSQL schema
-- Keep this small. Every table you add costs you an hour you don't have.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------
-- Users: consumers, fleet owners, and merchants all live here.
-- ---------------------------------------------------------------
CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    msisdn        TEXT UNIQUE NOT NULL,          -- canonical form: digits only, country code,
                                                 -- no plus, no leading 0 (e.g. 27821234567).
                                                 -- Normalised by src/msisdn.js on the way in.
    full_name     TEXT,
    role          TEXT NOT NULL DEFAULT 'CONSUMER'
                  CHECK (role IN ('CONSUMER', 'FLEET_OWNER', 'MERCHANT')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------
-- Merchants: fuel forecourts that can accept redemptions.
-- For the hackathon, seed exactly one.
-- ---------------------------------------------------------------
CREATE TABLE merchants (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id       UUID REFERENCES users(id),
    name          TEXT NOT NULL,                 -- 'Engen Soweto'
    payout_msisdn TEXT NOT NULL,                 -- where Disbursements sends funds
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------
-- Vouchers: the heart of the product.
-- A voucher is purpose-locked value with a one-time redemption token.
-- ---------------------------------------------------------------
CREATE TABLE vouchers (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id         UUID NOT NULL REFERENCES users(id),
    holder_msisdn     TEXT NOT NULL,             -- recipient; may not be a user yet
    amount_cents      BIGINT NOT NULL CHECK (amount_cents > 0),
    -- Remaining balance on THIS voucher. Starts equal to amount_cents and is
    -- drawn down by redemption_events; status flips to REDEEMED at zero.
    -- The atomic guard for both idempotency and partial-redemption is the
    -- same UPDATE ... WHERE status='ACTIVE' AND remaining_cents >= $amount.
    remaining_cents   BIGINT NOT NULL CHECK (remaining_cents >= 0),
    currency          TEXT NOT NULL DEFAULT 'ZAR',
    locked_purpose    TEXT NOT NULL DEFAULT 'FUEL'
                      CHECK (locked_purpose IN ('FUEL', 'TOLL')),
    message           TEXT,                      -- 'For your trip home, love Mom'
    status            TEXT NOT NULL DEFAULT 'PENDING_PAYMENT'
                      CHECK (status IN ('PENDING_PAYMENT', 'ACTIVE', 'REDEEMED',
                                        'EXPIRED', 'FAILED')),
    redemption_token  TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(16), 'hex'),
    driver_id         UUID,                      -- set if issued from a fleet budget
    expires_at        TIMESTAMPTZ,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    redeemed_at       TIMESTAMPTZ,               -- most recent redemption event
    redeemed_merchant UUID REFERENCES merchants(id) -- most recent redemption's merchant
);

CREATE INDEX idx_vouchers_holder ON vouchers (holder_msisdn, status);
CREATE INDEX idx_vouchers_sender ON vouchers (sender_id, created_at DESC);

-- ---------------------------------------------------------------
-- Transactions: every MoMo API call, in and out. Your audit trail
-- and your demo evidence. Idempotency lives here.
-- ---------------------------------------------------------------
CREATE TABLE transactions (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    voucher_id        UUID REFERENCES vouchers(id),
    direction         TEXT NOT NULL CHECK (direction IN ('COLLECTION', 'DISBURSEMENT')),
    amount_cents      BIGINT NOT NULL,
    momo_reference_id TEXT UNIQUE NOT NULL,      -- X-Reference-Id sent to MoMo
    momo_financial_id TEXT,                      -- returned on success
    status            TEXT NOT NULL DEFAULT 'PENDING'
                      CHECK (status IN ('PENDING', 'SUCCESSFUL', 'FAILED')),
    raw_response      JSONB,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------
-- Redemption events: one row per settled (partial or full) draw against
-- a voucher. This is the ledger — vouchers.redeemed_at/redeemed_merchant
-- only ever reflect the most recent event, this table has all of them.
-- ---------------------------------------------------------------
CREATE TABLE redemption_events (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    voucher_id        UUID NOT NULL REFERENCES vouchers(id),
    merchant_id       UUID NOT NULL REFERENCES merchants(id),
    amount_cents      BIGINT NOT NULL CHECK (amount_cents > 0),
    momo_reference_id TEXT REFERENCES transactions(momo_reference_id),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_redemption_events_voucher ON redemption_events (voucher_id, created_at DESC);

-- ---------------------------------------------------------------
-- Drivers: STRETCH FEATURE. Do not build until the core loop works.
-- ---------------------------------------------------------------
CREATE TABLE drivers (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fleet_owner_id        UUID NOT NULL REFERENCES users(id),
    name                  TEXT NOT NULL,
    msisdn                TEXT NOT NULL,
    vehicle_reg           TEXT,
    weekly_budget_cents   BIGINT NOT NULL DEFAULT 0,
    active                BOOLEAN NOT NULL DEFAULT true,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_drivers_owner ON drivers (fleet_owner_id, active);

-- ---------------------------------------------------------------
-- Seed data for the demo
-- ---------------------------------------------------------------
INSERT INTO users (msisdn, full_name, role)
VALUES ('27820000001', 'Demo Merchant', 'MERCHANT');

INSERT INTO merchants (user_id, name, payout_msisdn)
SELECT id, 'Engen Soweto', '27820000001' FROM users WHERE msisdn = '27820000001';
