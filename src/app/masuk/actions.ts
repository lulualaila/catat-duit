"use server";

import { redirect } from "next/navigation";
import { requireLogin, startSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkPassword, hashPassword } from "@/lib/password";

export type FormState = { error?: string; done?: boolean };

const MIN = 8;
const MAX_TRIES = 5;
const field = (form: FormData, name: string) => String(form.get(name) ?? "").slice(0, 200);

/** Setelah beberapa kali salah, percobaan berikutnya harus menunggu semenit. */
async function verify(password: string): Promise<string | null> {
  // Jatah percobaan dipotong dulu, supaya banyak permintaan sekaligus tidak bisa melewati batas.
  const { rows } = await db.query(
    `UPDATE account SET failed = failed + 1,
            locked_until = CASE WHEN failed + 1 >= $1 THEN now() + interval '1 minute' END
     WHERE locked_until IS NULL OR locked_until < now() RETURNING password`, [MAX_TRIES]);
  if (!rows[0]) return "Terlalu banyak percobaan. Tunggu semenit, lalu coba lagi.";
  if (!(await checkPassword(password, rows[0].password))) return "Password-nya salah.";
  await db.query("UPDATE account SET failed = 0, locked_until = NULL");
  return null;
}

export async function createAccount(_: FormState, form: FormData): Promise<FormState> {
  const name = field(form, "name").trim().slice(0, 30);
  const password = field(form, "password");
  if (!name) return { error: "Isi nama panggilanmu dulu." };
  if (password.length < MIN) return { error: `Password minimal ${MIN} karakter.` };
  const { rowCount } = await db.query(
    "INSERT INTO account (name, password) VALUES ($1, $2) ON CONFLICT DO NOTHING", [name, await hashPassword(password)]);
  if (!rowCount) return { error: "Akunnya sudah ada. Muat ulang halaman, lalu masuk." };
  await startSession();
  redirect("/");
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const error = await verify(field(form, "password"));
  if (error) return { error };
  await startSession();
  redirect("/");
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  await requireLogin();
  const next = field(form, "next");
  if (next.length < MIN) return { error: `Password baru minimal ${MIN} karakter.` };
  const error = await verify(field(form, "password"));
  if (error) return { error: error === "Password-nya salah." ? "Password lamanya salah." : error };
  await db.query("UPDATE account SET password = $1", [await hashPassword(next)]);
  // Perangkat lain harus masuk lagi dengan password baru.
  await db.query("DELETE FROM sessions");
  await startSession();
  return { done: true };
}
