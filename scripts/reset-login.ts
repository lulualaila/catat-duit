// Lupa password: hapus akun dan semua sesi. Catatan keuangan tidak disentuh.
import pg from "pg";

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query("BEGIN; DELETE FROM sessions; DELETE FROM account; COMMIT");
  console.log("Login direset. Buka aplikasinya dan buat password baru.");
} finally {
  await client.end();
}
