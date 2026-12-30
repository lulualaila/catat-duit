-- Aplikasi ini milik satu orang, jadi akunnya selalu satu baris.
CREATE TABLE account (
  id           integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  name         text NOT NULL,
  password     text NOT NULL,               -- scrypt: garam:hash
  failed       integer NOT NULL DEFAULT 0,  -- salah berturut-turut
  locked_until timestamptz
);

-- Token aslinya hanya ada di cookie; di sini cuma hash-nya.
CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  expires_at timestamptz NOT NULL
);
