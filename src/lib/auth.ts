import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";

const COOKIE = "catat_sesi";
const DAYS = 90;
const path = process.env.BASE_PATH || "/";
const digest = (token: string) => createHash("sha256").update(token).digest("hex");

/** Pemilik sesi ini, atau null kalau belum masuk. */
export const getAccount = cache(async (): Promise<{ name: string } | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const { rows } = await db.query(
    "SELECT a.name FROM sessions s, account a WHERE s.token_hash = $1 AND s.expires_at > now()", [digest(token)]);
  return rows[0] ?? null;
});

/** Wajib dipanggil di setiap halaman, aksi, dan unduhan yang menyentuh data. */
export async function requireLogin() {
  return (await getAccount()) ?? redirect("/masuk");
}

export async function hasAccount(): Promise<boolean> {
  return (await db.query("SELECT 1 FROM account")).rowCount === 1;
}

export async function startSession() {
  const token = randomBytes(32).toString("base64url");
  await db.query("DELETE FROM sessions WHERE expires_at < now()");
  await db.query("INSERT INTO sessions VALUES ($1, now() + $2 * interval '1 day')", [digest(token), DAYS]);
  // Di belakang proxy, Origin memberi tahu apakah browser memakai HTTPS.
  const secure = (await headers()).get("origin")?.startsWith("https:") ?? false;
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure, path, maxAge: DAYS * 86400 });
}

export async function endSession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await db.query("DELETE FROM sessions WHERE token_hash = $1", [digest(token)]);
  store.delete({ name: COOKIE, path });
}
