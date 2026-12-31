-- Dari satu akun menjadi banyak akun: setiap data punya pemilik.
ALTER TABLE account DROP CONSTRAINT account_id_check;
ALTER TABLE account ALTER COLUMN id DROP DEFAULT;
ALTER TABLE account ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY;
SELECT setval(pg_get_serial_sequence('account', 'id'), coalesce(max(id), 1), max(id) IS NOT NULL) FROM account;
ALTER TABLE account ADD COLUMN created_at timestamptz NOT NULL DEFAULT now();
CREATE UNIQUE INDEX account_name_idx ON account (lower(name));

-- Tanpa akun, catatan lama tidak bisa diberi pemilik. Lebih baik berhenti daripada menghapusnya.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM account) THEN
    IF EXISTS (SELECT 1 FROM transactions) OR EXISTS (SELECT 1 FROM transfers) THEN
      RAISE EXCEPTION 'Sudah ada catatan tapi belum ada akun. Buat akun dulu dengan versi sebelumnya, lalu ulangi.';
    END IF;
    DELETE FROM categories;  -- isi bawaan; sekarang dibuat untuk tiap akun baru
    DELETE FROM pockets;
  END IF;
END $$;

ALTER TABLE sessions     ADD COLUMN account_id integer REFERENCES account (id) ON DELETE CASCADE;
ALTER TABLE categories   ADD COLUMN account_id integer REFERENCES account (id) ON DELETE CASCADE;
ALTER TABLE pockets      ADD COLUMN account_id integer REFERENCES account (id) ON DELETE CASCADE;
ALTER TABLE transactions ADD COLUMN account_id integer REFERENCES account (id) ON DELETE CASCADE;
ALTER TABLE transfers    ADD COLUMN account_id integer REFERENCES account (id) ON DELETE CASCADE;
ALTER TABLE rules        ADD COLUMN account_id integer REFERENCES account (id) ON DELETE CASCADE;

-- Sampai di sini paling banyak ada satu akun, jadi semua data lama miliknya.
UPDATE sessions     SET account_id = (SELECT id FROM account);
UPDATE categories   SET account_id = (SELECT id FROM account);
UPDATE pockets      SET account_id = (SELECT id FROM account);
UPDATE transactions SET account_id = (SELECT id FROM account);
UPDATE transfers    SET account_id = (SELECT id FROM account);
UPDATE rules        SET account_id = (SELECT id FROM account);

ALTER TABLE sessions     ALTER COLUMN account_id SET NOT NULL;
ALTER TABLE categories   ALTER COLUMN account_id SET NOT NULL;
ALTER TABLE pockets      ALTER COLUMN account_id SET NOT NULL;
ALTER TABLE transactions ALTER COLUMN account_id SET NOT NULL;
ALTER TABLE transfers    ALTER COLUMN account_id SET NOT NULL;
ALTER TABLE rules        ALTER COLUMN account_id SET NOT NULL;

-- Nama cukup unik di dalam satu akun.
ALTER TABLE categories DROP CONSTRAINT categories_name_key, ADD UNIQUE (account_id, name), ADD UNIQUE (account_id, id);
ALTER TABLE pockets    DROP CONSTRAINT pockets_name_key,    ADD UNIQUE (account_id, name), ADD UNIQUE (account_id, id);
ALTER TABLE rules      DROP CONSTRAINT rules_pkey,          ADD PRIMARY KEY (account_id, phrase);
DROP INDEX pockets_one_main_idx;
CREATE UNIQUE INDEX pockets_one_main_idx ON pockets (account_id) WHERE is_main;

-- Database ikut menolak catatan yang menunjuk kategori atau kantong milik akun lain.
ALTER TABLE transactions
  DROP CONSTRAINT transactions_category_id_fkey, DROP CONSTRAINT transactions_pocket_id_fkey,
  ADD FOREIGN KEY (account_id, category_id) REFERENCES categories (account_id, id),
  ADD FOREIGN KEY (account_id, pocket_id) REFERENCES pockets (account_id, id);
ALTER TABLE transfers
  DROP CONSTRAINT transfers_from_id_fkey, DROP CONSTRAINT transfers_to_id_fkey,
  ADD FOREIGN KEY (account_id, from_id) REFERENCES pockets (account_id, id),
  ADD FOREIGN KEY (account_id, to_id) REFERENCES pockets (account_id, id);
ALTER TABLE rules
  DROP CONSTRAINT rules_category_id_fkey,
  ADD FOREIGN KEY (account_id, category_id) REFERENCES categories (account_id, id) ON DELETE CASCADE;

DROP INDEX transactions_occurred_on_idx, transfers_occurred_on_idx;
CREATE INDEX transactions_account_date_idx ON transactions (account_id, occurred_on);
CREATE INDEX transfers_account_date_idx ON transfers (account_id, occurred_on);
CREATE INDEX sessions_account_idx ON sessions (account_id);
