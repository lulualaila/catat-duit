CREATE TABLE IF NOT EXISTS categories (
  id       integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name     text NOT NULL UNIQUE,
  emoji    text NOT NULL,
  kind     text NOT NULL CHECK (kind IN ('expense', 'income')),
  keywords text[] NOT NULL DEFAULT '{}',
  budget   bigint CHECK (budget > 0)
);

CREATE TABLE IF NOT EXISTS transactions (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  note        text NOT NULL,
  amount      bigint NOT NULL CHECK (amount > 0),
  category_id integer NOT NULL REFERENCES categories (id),
  occurred_on date NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS transactions_occurred_on_idx ON transactions (occurred_on);

-- Koreksi pengguna: catatan yang mengandung frasa ini masuk ke kategori ini.
CREATE TABLE IF NOT EXISTS rules (
  phrase      text PRIMARY KEY,
  category_id integer NOT NULL REFERENCES categories (id) ON DELETE CASCADE
);
