-- FURIOUS DRIVE initial database structure.
-- Run this in Neon SQL Editor after connecting the project.

CREATE TABLE IF NOT EXISTS players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(24) NOT NULL UNIQUE,
  email TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS wallet_transactions (
  id BIGSERIAL PRIMARY KEY,
  player_id UUID NOT NULL REFERENCES players(id),
  currency VARCHAR(2) NOT NULL CHECK (currency IN ('GC', 'CC')),
  amount BIGINT NOT NULL CHECK (amount <> 0),
  reason TEXT NOT NULL,
  reference TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS redeem_codes (
  id BIGSERIAL PRIMARY KEY,
  code_hash TEXT NOT NULL UNIQUE,
  gc_amount INTEGER NOT NULL CHECK (gc_amount IN (100, 300, 500, 1200)),
  status TEXT NOT NULL DEFAULT 'unused' CHECK (status IN ('unused', 'redeemed', 'disabled')),
  redeemed_by UUID REFERENCES players(id),
  redeemed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS daily_checkins (
  id BIGSERIAL PRIMARY KEY,
  player_id UUID NOT NULL REFERENCES players(id),
  reward_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (player_id, reward_date)
);

CREATE INDEX IF NOT EXISTS wallet_transactions_player_created_idx
  ON wallet_transactions (player_id, created_at DESC);
