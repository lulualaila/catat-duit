// Lupa password: npm run login:reset -- nama. Memberi password sementara; catatannya tidak disentuh.
import { randomBytes } from "node:crypto";
import pg from "pg";
import { hashPassword } from "../src/lib/password.ts";

const name = process.argv[2];
if (!name) {
  console.error("Tulis nama penggunanya. Contoh: npm run login:reset -- lulu");
  process.exit(1);
}
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  const password = randomBytes(9).toString("base64url");
  const { rows } = await client.query(
    "UPDATE account SET password = $2, failed = 0, locked_until = NULL WHERE lower(name) = lower($1) RETURNING id, name",
    [name, await hashPassword(password)]);
  if (rows[0]) {
    await client.query("DELETE FROM sessions WHERE account_id = $1", [rows[0].id]);
    console.log(`Password sementara untuk ${rows[0].name}: ${password}\nSetelah masuk, ganti lewat tombol akun di pojok kanan atas.`);
  } else {
    console.error(`Tidak ada akun bernama ${name}.`);
    process.exitCode = 1;
  }
} finally {
  await client.end();
}
