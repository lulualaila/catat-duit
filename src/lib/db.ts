import "server-only";
import { Pool } from "pg";

// Disimpan di globalThis supaya hot reload tidak membuka pool baru terus-menerus.
const store = globalThis as unknown as { pool?: Pool };
export const db = (store.pool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 5 }));
