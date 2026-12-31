import "server-only";
import { requireLogin } from "./auth";
import { db } from "./db";
import type { Category, Pocket, Rule } from "./parser";

export type BudgetedCategory = Category & { budget: number | null };
export type Transaction = {
  id: number;
  note: string;
  amount: number;
  date: string;
  categoryId: number;
  pocketId: number;
};
export type Transfer = { id: number; fromId: number; toId: number; amount: number; date: string };
export type PocketBalance = Pocket & { opening: number; target: number | null; balance: number };
export type MonthTotal = { month: string; expense: number; income: number };

// Pemiliknya diambil dari sesi, bukan dari pemanggil, jadi tidak ada fungsi di sini yang bisa membaca data akun lain.
const owner = async () => (await requireLogin()).id;

export function today(): string {
  // Locale en-CA menghasilkan format YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: process.env.APP_TZ || "Asia/Jakarta" }).format(new Date());
}

/** Sapaan sesuai jam di zona waktu pengguna. */
export function greeting(): string {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: process.env.APP_TZ || "Asia/Jakarta", hour: "2-digit" }).format(new Date()));
  if (hour >= 4 && hour < 11) return "Selamat pagi";
  if (hour >= 11 && hour < 15) return "Selamat siang";
  return hour >= 15 && hour < 18 ? "Selamat sore" : "Selamat malam";
}

export async function getCategories(): Promise<BudgetedCategory[]> {
  const { rows } = await db.query(
    `SELECT id, name, emoji, kind, keywords, budget::float8 AS budget
     FROM categories WHERE account_id = $1 ORDER BY kind, name = 'Lainnya', id`,
    [await owner()],
  );
  return rows;
}

export async function getRules(): Promise<Rule[]> {
  const { rows } = await db.query(`SELECT phrase, category_id AS "categoryId" FROM rules WHERE account_id = $1`, [await owner()]);
  return rows;
}

const TRANSACTION = `t.id, t.note, t.amount::float8 AS amount, t.occurred_on::text AS date,
  t.category_id AS "categoryId", t.pocket_id AS "pocketId"`;

const TRANSFER = `id, from_id AS "fromId", to_id AS "toId", amount::float8 AS amount, occurred_on::text AS date`;

/** `pocketId` null berarti semua kantong. */
export async function getTransactions(month: string, pocketId: number | null): Promise<Transaction[]> {
  const { rows } = await db.query(
    `SELECT ${TRANSACTION} FROM transactions t
     WHERE t.occurred_on >= $1::date AND t.occurred_on < $1::date + interval '1 month'
       AND ($2::int IS NULL OR t.pocket_id = $2) AND t.account_id = $3
     ORDER BY t.occurred_on DESC, t.id DESC`,
    [`${month}-01`, pocketId, await owner()],
  );
  return rows;
}

export async function getTransfers(month: string, pocketId: number | null): Promise<Transfer[]> {
  const { rows } = await db.query(
    `SELECT ${TRANSFER} FROM transfers
     WHERE occurred_on >= $1::date AND occurred_on < $1::date + interval '1 month'
       AND ($2::int IS NULL OR $2 IN (from_id, to_id)) AND account_id = $3
     ORDER BY occurred_on DESC, id DESC`,
    [`${month}-01`, pocketId, await owner()],
  );
  return rows;
}

export const SEARCH_LIMIT = 200;

/** Mencari di semua bulan. Tiap kata harus ada di keterangan, kategori, atau kantong, atau sama dengan nominalnya. */
export async function searchTransactions(query: string, pocketId: number | null) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 8);
  const { rows } = await db.query(
    `SELECT ${TRANSACTION},
            count(*) OVER ()::int AS count,
            coalesce(sum(t.amount) FILTER (WHERE c.kind = 'expense') OVER (), 0)::float8 AS expense,
            coalesce(sum(t.amount) FILTER (WHERE c.kind = 'income') OVER (), 0)::float8 AS income
     FROM transactions t JOIN categories c ON c.id = t.category_id JOIN pockets p ON p.id = t.pocket_id
     WHERE t.account_id = $3 AND ($2::int IS NULL OR t.pocket_id = $2)
       AND NOT EXISTS (
         SELECT 1 FROM unnest($1::text[]) w
         WHERE position(w IN lower(concat_ws(' ', t.note, c.name, p.name))) = 0
           AND t.amount::text <> replace(w, '.', ''))
     ORDER BY t.occurred_on DESC, t.id DESC LIMIT ${SEARCH_LIMIT}`,
    [words, pocketId, await owner()],
  );
  const { count, expense, income } = rows[0] ?? { count: 0, expense: 0, income: 0 };
  return { items: rows as Transaction[], count: count as number, expense: expense as number, income: income as number };
}

/** Saldo dihitung dari catatan, tidak disimpan. `before` membatasi ke catatan sebelum tanggal itu. */
export async function getPockets(before: string | null = null): Promise<PocketBalance[]> {
  const { rows } = await db.query(
    `SELECT p.id, p.name, p.emoji, p.is_main AS "isMain", p.opening::float8 AS opening, p.target::float8 AS target,
            (p.opening
              + coalesce((SELECT sum(CASE c.kind WHEN 'income' THEN t.amount ELSE -t.amount END)
                          FROM transactions t JOIN categories c ON c.id = t.category_id
                          WHERE t.pocket_id = p.id AND ($1::date IS NULL OR t.occurred_on < $1)), 0)
              + coalesce((SELECT sum(CASE WHEN x.to_id = p.id THEN x.amount ELSE -x.amount END)
                          FROM transfers x
                          WHERE p.id IN (x.from_id, x.to_id) AND ($1::date IS NULL OR x.occurred_on < $1)), 0)
            )::float8 AS balance
     FROM pockets p WHERE p.account_id = $2 ORDER BY p.is_main DESC, p.id`,
    [before, await owner()],
  );
  return rows;
}

/** Total semua bulan yang punya transaksi, dari yang terlama. */
export async function getMonthTotals(pocketId: number | null): Promise<MonthTotal[]> {
  const { rows } = await db.query(
    `SELECT to_char(t.occurred_on, 'YYYY-MM') AS month,
            coalesce(sum(t.amount) FILTER (WHERE c.kind = 'expense'), 0)::float8 AS expense,
            coalesce(sum(t.amount) FILTER (WHERE c.kind = 'income'), 0)::float8 AS income
     FROM transactions t JOIN categories c ON c.id = t.category_id
     WHERE t.account_id = $2 AND ($1::int IS NULL OR t.pocket_id = $1)
     GROUP BY 1 ORDER BY 1`,
    [pocketId, await owner()],
  );
  return rows;
}

/** Yang terakhir dicatat, termasuk pindahan, berdasarkan waktu mencatatnya. */
export async function getRecent(pocketId: number | null, limit: number) {
  const me = await owner();
  const { rows } = await db.query(
    `SELECT 'item' AS type, id, created_at FROM transactions WHERE account_id = $3 AND ($1::int IS NULL OR pocket_id = $1)
     UNION ALL
     SELECT 'transfer', id, created_at FROM transfers WHERE account_id = $3 AND ($1::int IS NULL OR $1 IN (from_id, to_id))
     ORDER BY created_at DESC, id DESC LIMIT $2`,
    [pocketId, limit, me],
  );
  const ids = (type: string) => rows.filter((r) => r.type === type).map((r) => r.id);
  const [items, transfers] = await Promise.all([
    db.query(`SELECT ${TRANSACTION} FROM transactions t WHERE id = ANY ($1) AND account_id = $2 ORDER BY occurred_on DESC, id DESC`, [ids("item"), me]),
    db.query(`SELECT ${TRANSFER} FROM transfers WHERE id = ANY ($1) AND account_id = $2 ORDER BY occurred_on DESC, id DESC`, [ids("transfer"), me]),
  ]);
  return { items: items.rows as Transaction[], transfers: transfers.rows as Transfer[] };
}
