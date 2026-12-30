"use server";

// Setiap fungsi di sini bisa dipanggil langsung dari luar, jadi semuanya diawali requireLogin().

import { refresh } from "next/cache";
import { requireLogin } from "@/lib/auth";
import { db } from "@/lib/db";
import type { Pool, PoolClient } from "pg";
import { getCategories, getPockets, getRules, today } from "@/lib/data";
import { isValidDate, MAX_AMOUNT, normalize, parseEntry, splitEntries, type Entry, type Kind } from "@/lib/parser";

export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });

const isId = (n: unknown): n is number => Number.isInteger(n) && (n as number) > 0 && (n as number) < 2 ** 31;
const isAmount = (n: unknown): n is number => Number.isInteger(n) && (n as number) > 0 && (n as number) <= MAX_AMOUNT;

async function transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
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

const insertTransfer = (client: Pool | PoolClient, t: { fromId: number; toId: number; amount: number; date: string }) =>
  client.query("INSERT INTO transfers (from_id, to_id, amount, occurred_on) VALUES ($1, $2, $3, $4)",
    [t.fromId, t.toId, t.amount, t.date]);

export async function addEntries(text: string, pocketId: number): Promise<Result<{ added: Entry[] }>> {
  await requireLogin();
  const entries = splitEntries(String(text).slice(0, 2000));
  if (entries.length === 0) return fail("Ketik dulu transaksinya. Contoh: kopi 18rb");
  const [categories, rules, pockets] = await Promise.all([getCategories(), getRules(), getPockets()]);
  if (!pockets.some((p) => p.id === pocketId)) return fail("Kantongnya sudah tidak ada. Muat ulang halaman.");
  const added: Entry[] = [];
  for (const entry of entries) {
    const r = parseEntry(entry, { categories, rules, pockets, pocketId, today: today() });
    // Semua atau tidak sama sekali, supaya tidak ada yang tersimpan setengah.
    if (!r.ok) return fail(entries.length > 1 ? `"${entry}": ${r.error}` : r.error);
    added.push(r.value);
  }
  await transaction(async (client) => {
    for (const e of added) {
      if (e.type === "transfer") await insertTransfer(client, e);
      else await client.query(
        "INSERT INTO transactions (note, amount, category_id, pocket_id, occurred_on) VALUES ($1, $2, $3, $4, $5)",
        [e.note, e.amount, e.categoryId, e.pocketId, e.date],
      );
    }
  });
  refresh();
  return { ok: true, added };
}

export async function updateTransaction(
  id: number, input: { note: string; amount: number; date: string; categoryId: number; pocketId: number },
): Promise<Result<{ learned: string | null }>> {
  await requireLogin();
  const note = String(input.note).trim().slice(0, 200);
  if (!note) return fail("Keterangan tidak boleh kosong.");
  if (!isAmount(input.amount)) return fail("Nominal harus lebih dari nol.");
  if (!isValidDate(String(input.date))) return fail("Tanggalnya tidak valid.");
  if (!isId(id) || !isId(input.categoryId) || !isId(input.pocketId)) return fail("Data tidak valid.");

  const result = await transaction(async (client): Promise<Result<{ learned: string | null }>> => {
    const { rows } = await client.query(
      `SELECT category_id FROM transactions WHERE id = $1
         AND EXISTS (SELECT 1 FROM categories WHERE id = $2) AND EXISTS (SELECT 1 FROM pockets WHERE id = $3)
       FOR UPDATE`,
      [id, input.categoryId, input.pocketId],
    );
    if (!rows[0]) return fail("Transaksi, kategori, atau kantongnya sudah tidak ada.");
    await client.query(
      `UPDATE transactions SET note = $2, amount = $3, occurred_on = $4, category_id = $5, pocket_id = $6 WHERE id = $1`,
      [id, note, input.amount, input.date, input.categoryId, input.pocketId],
    );
    const phrase = normalize(note);
    if (rows[0].category_id === input.categoryId || !phrase) return { ok: true, learned: null };
    await client.query(
      `INSERT INTO rules (phrase, category_id) VALUES ($1, $2)
       ON CONFLICT (phrase) DO UPDATE SET category_id = excluded.category_id`,
      [phrase, input.categoryId],
    );
    return { ok: true, learned: phrase };
  });
  if (result.ok) refresh();
  return result;
}

export async function addTransfer(input: { fromId: number; toId: number; amount: number }): Promise<Result> {
  await requireLogin();
  if (!isId(input.fromId) || !isId(input.toId)) return fail("Data tidak valid.");
  if (input.fromId === input.toId) return fail("Kantong asal dan tujuannya sama.");
  if (!isAmount(input.amount)) return fail("Nominal harus lebih dari nol.");
  const pockets = await getPockets();
  if (![input.fromId, input.toId].every((id) => pockets.some((p) => p.id === id))) return fail("Kantongnya sudah tidak ada.");
  await insertTransfer(db, { ...input, date: today() });
  refresh();
  return { ok: true };
}

export async function deleteTransfer(id: number): Promise<Result> {
  await requireLogin();
  if (!isId(id)) return fail("Data tidak valid.");
  await db.query("DELETE FROM transfers WHERE id = $1", [id]);
  refresh();
  return { ok: true };
}

export async function savePocket(input: {
  id: number | null; name: string; emoji: string; opening: number | null; target: number | null;
}): Promise<Result> {
  await requireLogin();
  const name = String(input.name).trim().slice(0, 40);
  const emoji = String(input.emoji).trim().slice(0, 16) || "👛";
  const opening = input.opening || 0;
  const target = input.target || null;
  if (!normalize(name)) return fail("Nama kantong harus berisi huruf atau angka.");
  if ((opening !== 0 && !isAmount(opening)) || (target !== null && !isAmount(target))) return fail("Nominalnya tidak valid.");
  if (input.id !== null && !isId(input.id)) return fail("Data tidak valid.");
  try {
    if (input.id === null) {
      await db.query("INSERT INTO pockets (name, emoji, opening, target) VALUES ($1, $2, $3, $4)", [name, emoji, opening, target]);
    } else {
      await db.query("UPDATE pockets SET name = $2, emoji = $3, opening = $4, target = $5 WHERE id = $1",
        [input.id, name, emoji, opening, target]);
    }
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return fail("Kantong dengan nama itu sudah ada.");
    throw e;
  }
  refresh();
  return { ok: true };
}

export async function deletePocket(id: number): Promise<Result> {
  await requireLogin();
  if (!isId(id)) return fail("Data tidak valid.");
  try {
    const { rowCount } = await db.query("DELETE FROM pockets WHERE id = $1 AND NOT is_main", [id]);
    if (!rowCount) return fail("Kantong utama tidak bisa dihapus.");
  } catch (e) {
    if ((e as { code?: string }).code === "23503") return fail("Kantong ini masih punya catatan, jadi belum bisa dihapus.");
    throw e;
  }
  refresh();
  return { ok: true };
}

export async function deleteTransaction(id: number): Promise<Result> {
  await requireLogin();
  if (!isId(id)) return fail("Data tidak valid.");
  await db.query("DELETE FROM transactions WHERE id = $1", [id]);
  refresh();
  return { ok: true };
}

export async function saveCategory(input: {
  id: number | null; name: string; emoji: string; kind: Kind; keywords: string; budget: number | null;
}): Promise<Result> {
  await requireLogin();
  const keywords = [...new Set(String(input.keywords).split(/[,\n]/).map(normalize).filter(Boolean))].slice(0, 200);
  const budget = input.budget || null;
  if (budget !== null && !isAmount(budget)) return fail("Budget tidak valid.");

  if (input.id !== null) {
    if (!isId(input.id)) return fail("Data tidak valid.");
    await db.query("UPDATE categories SET keywords = $2, budget = $3 WHERE id = $1", [input.id, keywords, budget]);
  } else {
    const name = String(input.name).trim().slice(0, 40);
    if (!name) return fail("Nama kategori tidak boleh kosong.");
    if (input.kind !== "expense" && input.kind !== "income") return fail("Data tidak valid.");
    const { rowCount } = await db.query(
      `INSERT INTO categories (name, emoji, kind, keywords, budget) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (name) DO NOTHING`,
      [name, String(input.emoji).trim().slice(0, 16) || "🏷️", input.kind, keywords, budget],
    );
    if (!rowCount) return fail("Kategori dengan nama itu sudah ada.");
  }
  refresh();
  return { ok: true };
}
