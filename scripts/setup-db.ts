// Menjalankan migrasi yang belum pernah jalan. Aman diulang.
import { readdir, readFile } from "node:fs/promises";
import pg from "pg";

const dir = new URL("../db/migrations/", import.meta.url);
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query("CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY)");
  const { rows } = await client.query("SELECT name FROM migrations");
  const applied = new Set(rows.map((r) => r.name));
  for (const name of (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort()) {
    if (applied.has(name)) continue;
    await client.query("BEGIN");
    await client.query(await readFile(new URL(name, dir), "utf8"));
    await client.query("INSERT INTO migrations VALUES ($1)", [name]);
    await client.query("COMMIT");
    console.log(`Migrasi ${name} selesai.`);
  }
  console.log("Database siap.");
} finally {
  await client.end(); // transaksi yang gagal otomatis dibatalkan saat koneksi ditutup
}
