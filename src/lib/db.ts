import "server-only";
import { Pool, type PoolClient } from "pg";

// Disimpan di globalThis supaya hot reload tidak membuka pool baru terus-menerus.
const store = globalThis as unknown as { pool?: Pool };
export const db = (store.pool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 5 })
  // Database online bisa memutus koneksi yang menganggur; tanpa ini prosesnya ikut mati.
  .on("error", (e) => console.error("Koneksi database terputus:", e.message)));

export async function transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}
