// Mengubah teks bebas ("kopi 18rb kemarin") menjadi transaksi.
// Fungsi murni tanpa akses database, jadi dipakai di browser (pratinjau) dan server (penyimpanan).

export type Kind = "expense" | "income";
export type Category = {
  id: number;
  name: string;
  emoji: string;
  kind: Kind;
  keywords: string[];
};
export type Rule = { phrase: string; categoryId: number };
export type Parsed = {
  note: string;
  amount: number;
  date: string; // YYYY-MM-DD
  categoryId: number;
  /** false = tidak ada kata yang dikenali, masuk ke "Lainnya" */
  matched: boolean;
};
export type ParseResult =
  | { ok: true; value: Parsed }
  | { ok: false; error: string };

export const MAX_AMOUNT = 1_000_000_000_000;

const UNITS: Record<string, number> = {
  rb: 1e3, rbu: 1e3, ribu: 1e3, k: 1e3,
  jt: 1e6, juta: 1e6,
  miliar: 1e9, milyar: 1e9,
};
const NUM = String.raw`\d+(?:[.,]\d+)*`;
const AMOUNT = new RegExp(
  String.raw`(?<![\p{L}\d.,/])(rp\.?\s*)?(${NUM})(?:\s*(ribu|rbu|rb|k|juta|jt|miliar|milyar)(?:-?an)?(?![\p{L}\d]))?(?![\p{L}\d/])`,
  "giu",
);
const MONTHS = ["jan", "feb", "mar", "apr", "mei", "jun", "jul", "agu", "sep", "okt", "nov", "des"];

export function normalize(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim();
}

function toNumber(raw: string, unit?: string): number {
  const mult = unit ? UNITS[unit.toLowerCase()] : 1;
  const groups = raw.split(/[.,]/);
  const thousands =
    groups.length > 1 && groups[0].length <= 3 && groups.slice(1).every((g) => g.length === 3);
  // "1.250jt" berarti 1,25 juta; "1.500rb" dan "18.000" memakai pemisah ribuan.
  if (thousands && !(mult >= 1e6 && groups.length === 2)) {
    return Number(groups.join("")) * mult;
  }
  const decimals = groups.length > 1 ? groups.pop()! : "";
  return Math.round(Number(`${groups.join("")}.${decimals || 0}`) * mult);
}

type Hit = { start: number; end: number; value: number; explicit: boolean };

function findAmount(text: string): { value: number; rest: string } | string {
  const hits: Hit[] = [];
  for (const m of text.matchAll(AMOUNT)) {
    const [all, rp, raw, unit] = m;
    const start = m.index;
    const end = start + all.length;
    const value = toNumber(raw, unit);
    const prev = hits.at(-1);
    // "1jt 500rb" dibaca sebagai satu nominal.
    if (unit && prev?.explicit && value < prev.value && prev.value >= 1e6 &&
        text.slice(prev.end, start).trim() === "") {
      prev.value += value;
      prev.end = end;
      continue;
    }
    hits.push({ start, end, value, explicit: Boolean(rp || unit || /[.,]\d{3}$/.test(raw)) });
  }
  const explicit = hits.filter((h) => h.explicit);
  if (explicit.length > 1) return "Ada lebih dari satu nominal. Pisahkan tiap transaksi dengan koma.";
  // Angka polos kecil biasanya jumlah barang ("2 kopi 36000").
  const hit = explicit[0] ?? hits.filter((h) => h.value >= 100).at(-1);
  if (!hit) return "Nominalnya belum ada. Contoh: kopi 18rb";
  if (hit.value <= 0 || hit.value > MAX_AMOUNT) return "Nominalnya di luar batas.";
  return { value: hit.value, rest: `${text.slice(0, hit.start)} ${text.slice(hit.end)}` };
}

export function shiftDate(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function isValidDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso;
}

function makeDate(y: number, m: number, d: number): string | null {
  const iso = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  return isValidDate(iso) ? iso : null;
}

function findDate(text: string, today: string): { date: string; rest: string } {
  const [ty, tm] = today.split("-").map(Number);
  // Tanggal tanpa tahun yang jatuh di masa depan dianggap tahun lalu.
  const dayMonth = (d: number, m: number) => {
    const iso = makeDate(ty, m, d);
    return iso && iso <= today ? iso : makeDate(ty - 1, m, d);
  };
  const patterns: [RegExp, (m: RegExpMatchArray) => string | null][] = [
    [/(?<![\p{L}\d])(?:kemarin|kemaren|kmrn)\s+lusa(?![\p{L}\d])/iu, () => shiftDate(today, -2)],
    [/(?<![\p{L}\d])(?:kemarin|kemaren|kmrn|semalam|tadi malam)(?![\p{L}\d])/iu, (m) =>
      shiftDate(today, m[0].toLowerCase() === "tadi malam" ? 0 : -1)],
    [/(?<![\p{L}\d])(\d{1,2})\s+hari\s+(?:yang\s+|yg\s+)?lalu(?![\p{L}\d])/iu, (m) => shiftDate(today, -Number(m[1]))],
    [/(?<![\p{L}\d])(?:hari ini|tadi)(?![\p{L}\d])/iu, () => today],
    [/(?<![\d/])(\d{1,2})\/(\d{1,2})\/(\d{4})(?![\d/])/u, (m) => makeDate(+m[3], +m[2], +m[1])],
    [/(?<![\d/])(?:(?:tgl|tanggal)\s*)?(\d{1,2})\/(\d{1,2})(?![\d/])/iu, (m) => dayMonth(+m[1], +m[2])],
    [/(?<![\p{L}\d])(?:(?:tgl|tanggal)\s*)?(\d{1,2})\s+(jan(?:uari)?|feb(?:ruari)?|mar(?:et)?|apr(?:il)?|mei|juni?|juli?|agu(?:stus)?|sep(?:tember)?|okt(?:ober)?|nov(?:ember)?|des(?:ember)?)(?![\p{L}\d])/iu,
      (m) => dayMonth(+m[1], MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1)],
    [/(?<![\p{L}\d])(?:tgl|tanggal)\s*(\d{1,2})(?![\p{L}\d.,/])/iu, (m) => {
      const iso = makeDate(ty, tm, +m[1]);
      if (iso && iso <= today) return iso;
      return tm === 1 ? makeDate(ty - 1, 12, +m[1]) : makeDate(ty, tm - 1, +m[1]);
    }],
  ];
  for (const [re, resolve] of patterns) {
    const m = text.match(re);
    const date = m && resolve(m);
    if (m && date) return { date, rest: text.replace(m[0], " ") };
  }
  return { date: today, rest: text };
}

/**
 * Kurang/lebih satu huruf atau dua huruf tertukar. Beda satu huruf hanya untuk kata panjang,
 * karena di kata pendek sering berarti kata lain: "bekas" bukan "beras".
 */
function isTypo(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return (a.length >= 7 && x.slice(1) === y.slice(1)) || x.slice(1) === y || x === y.slice(1) ||
    (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

export function categorize(
  note: string,
  categories: Category[],
  rules: Rule[],
): { categoryId: number; matched: boolean } {
  const text = ` ${normalize(note)} `;
  const has = (phrase: string) => phrase !== "" && text.includes(` ${phrase} `);

  // 1. Koreksi dari pengguna selalu menang; frasa terpanjang paling spesifik.
  const rule = rules
    .filter((r) => has(r.phrase) && categories.some((c) => c.id === r.categoryId))
    .sort((a, b) => b.phrase.length - a.phrase.length)[0];
  if (rule) return { categoryId: rule.categoryId, matched: true };

  // 2. Kata kunci kategori.
  const keywords = categories.flatMap((c) =>
    c.keywords.map((k) => ({ phrase: normalize(k), categoryId: c.id })));
  const exact = keywords.filter((k) => has(k.phrase))
    .sort((a, b) => b.phrase.length - a.phrase.length)[0];
  if (exact) return { categoryId: exact.categoryId, matched: true };

  // 3. Salah ketik ringan, hanya untuk kata yang cukup panjang.
  const words = text.trim().split(" ").filter((w) => w.length >= 5);
  const typo = keywords.find((k) => k.phrase.length >= 5 && words.some((w) => isTypo(w, k.phrase)));
  if (typo) return { categoryId: typo.categoryId, matched: true };

  const fallback = categories.find((c) => c.name === "Lainnya") ?? categories[0];
  return { categoryId: fallback.id, matched: false };
}

export function parseOne(
  input: string, categories: Category[], rules: Rule[], today: string,
): ParseResult {
  const dated = findDate(input, today);
  const amount = findAmount(dated.rest);
  if (typeof amount === "string") return { ok: false, error: amount };
  const note = amount.rest.replace(/\s+/g, " ").replace(/^[\s\-–:=+,.]+|[\s\-–:=+,.]+$/g, "").slice(0, 200);
  if (!note) return { ok: false, error: "Tambahkan keterangannya. Contoh: kopi 18rb" };
  return {
    ok: true,
    value: { note, amount: amount.value, date: dated.date, ...categorize(note, categories, rules) },
  };
}

/** Beberapa transaksi dipisah koma+spasi, titik koma, atau baris baru. "1,5jt" tetap utuh. */
export function splitEntries(input: string): string[] {
  return input.split(/,\s+|;|\n/).map((s) => s.trim()).filter(Boolean);
}

export type Pocket = { id: number; name: string; emoji: string; isMain: boolean };
export type Entry =
  | ({ type: "transaction"; pocketId: number } & Parsed)
  | { type: "transfer"; fromId: number; toId: number; amount: number; date: string };
export type EntryResult = { ok: true; value: Entry } | { ok: false; error: string };
export type Context = {
  categories: Category[];
  rules: Rule[];
  pockets: Pocket[];
  /** Kantong yang sedang dibuka; dipakai kalau teksnya tidak menyebut kantong. */
  pocketId: number;
  today: string;
};

/** Mencari "<kata depan> <nama kantong>"; kata pertama nama juga dikenali: "sangu" untuk Sangu Kuliah. */
function findPocket(text: string, prepositions: string, pockets: Pocket[]) {
  const firstWord = (p: Pocket) => normalize(p.name).split(" ")[0];
  const aliases = pockets.flatMap((p) => {
    const first = firstWord(p);
    const unique = first.length >= 4 && pockets.filter((o) => firstWord(o) === first).length === 1;
    return [normalize(p.name), ...(unique ? [first] : [])].filter(Boolean).map((alias) => ({ pocket: p, alias }));
  }).sort((a, b) => b.alias.length - a.alias.length);
  for (const { pocket, alias } of aliases) {
    const words = alias.split(" ").join(String.raw`[^\p{L}\d]+`);
    const m = text.match(new RegExp(
      String.raw`(?<![\p{L}\d])(?:${prepositions})\s+(?:(?:kantong|dompet)\s+)?${words}(?![\p{L}\d])`, "iu"));
    if (m) return { pocket, rest: text.replace(m[0], " ") };
  }
  return null;
}

const MOVE = /^\s*(pindah(?:in|kan)?|transfer|tf|geser|nabung|simpan)(?![\p{L}\d])/iu;

function parseTransfer(input: string, { pockets, pocketId, today }: Context): EntryResult | null {
  const verb = input.match(MOVE)?.[1].toLowerCase();
  if (!verb) return null;
  const to = findPocket(input, "ke|buat|untuk|di", pockets);
  const from = findPocket(to?.rest ?? input, "dari|pakai|pake", pockets);
  const saving = verb === "nabung" || verb === "simpan";
  const toId = to?.pocket.id
    ?? (saving ? pockets.find((p) => normalize(p.name).includes("tabungan"))?.id : undefined)
    ?? (from && from.pocket.id !== pocketId ? pocketId : undefined);
  // "transfer 50rb ke ibu" bukan pindah kantong.
  if (toId === undefined) return null;

  let fromId = from?.pocket.id ?? pocketId;
  if (!from && fromId === toId) fromId = pockets.find((p) => p.isMain)?.id ?? fromId;
  if (fromId === toId) return { ok: false, error: "Kantong asal dan tujuannya sama." };
  const dated = findDate(from?.rest ?? to?.rest ?? input, today);
  const amount = findAmount(dated.rest);
  if (typeof amount === "string") return { ok: false, error: amount };
  return { ok: true, value: { type: "transfer", fromId, toId, amount: amount.value, date: dated.date } };
}

/** Satu entri: transaksi biasa, atau pindah uang antar kantong. */
export function parseEntry(input: string, context: Context): EntryResult {
  const transfer = parseTransfer(input, context);
  if (transfer) return transfer;

  const { categories, rules, pockets, pocketId, today } = context;
  const source = findPocket(input, "dari|pakai|pake|via", pockets);
  const parsed = parseOne(source?.rest ?? input, categories, rules, today);
  if (!parsed.ok) return parsed;
  const isIncome = categories.find((c) => c.id === parsed.value.categoryId)?.kind === "income";
  // "ke" hanya berarti kantong untuk pemasukan, supaya "ojek ke kuliah" tetap ongkos ojek.
  const target = isIncome && !source ? findPocket(input, "masuk ke|masuk|ke", pockets) : null;
  const value = target ? parseOne(target.rest, categories, rules, today) : parsed;
  if (!value.ok) return value;
  return { ok: true, value: { type: "transaction", pocketId: (source ?? target)?.pocket.id ?? pocketId, ...value.value } };
}
