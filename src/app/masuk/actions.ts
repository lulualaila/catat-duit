"use server";

import { redirect } from "next/navigation";
import { requireLogin, startSession } from "@/lib/auth";
import { db, transaction } from "@/lib/db";
import { defaultCategories } from "@/lib/default-categories";
import { checkPassword, hashPassword } from "@/lib/password";

export type FormState = { error?: string; done?: boolean };

const MIN = 8;
const MAX_TRIES = 5;
const SIGNUPS_PER_HOUR = 20;
const WRONG = "Nama pengguna atau password salah.";
const field = (form: FormData, name: string) => String(form.get(name) ?? "").slice(0, 200);

/** Setelah beberapa kali salah, percobaan berikutnya untuk akun itu harus menunggu semenit. */
async function verify(name: string, password: string): Promise<{ id: number } | { error: string }> {
  // Jatah percobaan dipotong dulu, supaya banyak permintaan sekaligus tidak bisa melewati batas.
  const { rows } = await db.query(
    `UPDATE account SET failed = failed + 1,
            locked_until = CASE WHEN failed + 1 >= $2 THEN now() + interval '1 minute' END
     WHERE lower(name) = lower($1) AND (locked_until IS NULL OR locked_until < now()) RETURNING id, password`,
    [name, MAX_TRIES]);
  if (!rows[0]) {
    const { rowCount } = await db.query("SELECT 1 FROM account WHERE lower(name) = lower($1)", [name]);
    return { error: rowCount ? "Terlalu banyak percobaan. Tunggu semenit, lalu coba lagi." : WRONG };
  }
  if (!(await checkPassword(password, rows[0].password))) return { error: WRONG };
  await db.query("UPDATE account SET failed = 0, locked_until = NULL WHERE id = $1", [rows[0].id]);
  return { id: rows[0].id };
}

export async function createAccount(_: FormState, form: FormData): Promise<FormState> {
  const name = field(form, "username").trim();
  const password = field(form, "password");
  if (!/^[a-z0-9._-]{3,20}$/i.test(name)) return { error: "Nama pengguna 3 sampai 20 karakter: huruf, angka, titik, atau strip, tanpa spasi." };
  if (password.length < MIN) return { error: `Password minimal ${MIN} karakter.` };

  const result = await transaction(async (client): Promise<{ id: number } | { error: string }> => {
    // Pendaftaran antre satu per satu supaya batas per jam tidak bisa dilewati bersamaan.
    await client.query("SELECT pg_advisory_xact_lock(4004)");
    const { rows: [now] } = await client.query(
      `SELECT count(*) FILTER (WHERE created_at > now() - interval '1 hour')::int AS recent,
              coalesce(bool_or(lower(name) = lower($1)), false) AS taken FROM account`, [name]);
    if (now.taken) return { error: "Nama pengguna itu sudah dipakai. Coba yang lain." };
    if (now.recent >= SIGNUPS_PER_HOUR) return { error: "Pendaftaran lagi ramai. Coba sejam lagi, ya." };
    const { rows: [account] } = await client.query(
      "INSERT INTO account (name, password) VALUES ($1, $2) RETURNING id", [name, await hashPassword(password)]);
    for (const c of defaultCategories) {
      await client.query("INSERT INTO categories (account_id, name, emoji, kind, keywords) VALUES ($1, $2, $3, $4, $5)",
        [account.id, c.name, c.emoji, c.kind, c.keywords]);
    }
    await client.query(
      `INSERT INTO pockets (account_id, name, emoji, is_main) VALUES ($1, 'Dompet', '👛', true), ($1, 'Tabungan', '🐷', false)`,
      [account.id]);
    return account;
  });
  if ("error" in result) return result;
  await startSession(result.id);
  redirect("/");
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const result = await verify(field(form, "username").trim(), field(form, "password"));
  if ("error" in result) return result;
  await startSession(result.id);
  redirect("/");
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const { name } = await requireLogin();
  const next = field(form, "next");
  if (next.length < MIN) return { error: `Password baru minimal ${MIN} karakter.` };
  const result = await verify(name, field(form, "password"));
  if ("error" in result) return { error: result.error === WRONG ? "Password lamanya salah." : result.error };
  await db.query("UPDATE account SET password = $2 WHERE id = $1", [result.id, await hashPassword(next)]);
  // Perangkat lain harus masuk lagi dengan password baru.
  await db.query("DELETE FROM sessions WHERE account_id = $1", [result.id]);
  await startSession(result.id);
  return { done: true };
}
