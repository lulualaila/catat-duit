CREATE TABLE pockets (
  id      integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name    text NOT NULL UNIQUE,
  emoji   text NOT NULL,
  opening bigint NOT NULL DEFAULT 0,          -- saldo sebelum mulai mencatat
  target  bigint CHECK (target > 0),
  is_main boolean NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX pockets_one_main_idx ON pockets (is_main) WHERE is_main;
INSERT INTO pockets (name, emoji, is_main) VALUES ('Sangu Kuliah', '🎓', true), ('Tabungan', '🐷', false);

-- Catatan yang sudah ada masuk ke kantong utama.
ALTER TABLE transactions ADD COLUMN pocket_id integer REFERENCES pockets (id);
UPDATE transactions SET pocket_id = (SELECT id FROM pockets WHERE is_main);
ALTER TABLE transactions ALTER COLUMN pocket_id SET NOT NULL;
CREATE INDEX transactions_pocket_id_idx ON transactions (pocket_id);

-- Pindah uang antar kantong bukan pemasukan atau pengeluaran, jadi tabelnya terpisah.
CREATE TABLE transfers (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  from_id     integer NOT NULL REFERENCES pockets (id),
  to_id       integer NOT NULL REFERENCES pockets (id),
  amount      bigint NOT NULL CHECK (amount > 0),
  occurred_on date NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  CHECK (from_id <> to_id)
);
CREATE INDEX transfers_occurred_on_idx ON transfers (occurred_on);

UPDATE categories SET keywords = array_append(keywords, 'sangu')
WHERE name = 'Pemasukan Lain' AND NOT 'sangu' = ANY (keywords);
