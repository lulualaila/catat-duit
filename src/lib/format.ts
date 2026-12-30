export const rupiah = (n: number) => `${n < 0 ? "−" : ""}Rp${Math.abs(n).toLocaleString("id-ID")}`;

/** 1.250.000 menjadi "1,3jt" untuk ruang sempit. */
export function short(n: number): string {
  const f = (x: number) => x.toLocaleString("id-ID", { maximumFractionDigits: 1 });
  if (n >= 999_950_000) return `${f(n / 1e9)}M`;
  if (n >= 999_950) return `${f(n / 1e6)}jt`;
  if (n >= 1e3) return `${f(n / 1e3)}rb`;
  return f(n);
}

/** Seperti short, tapi tanpa desimal di atas 100 supaya muat di kotak kalender. */
export function tiny(n: number): string {
  if (n < 1e3) return String(n);
  const unit = n >= 999_500_000 ? 1e9 : n >= 999_500 ? 1e6 : 1e3;
  return short(n / unit >= 100 ? Math.round(n / unit) * unit : n);
}

const fmt = (iso: string, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("id-ID", { ...o, timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

export const dayLabel = (iso: string) => fmt(iso, { weekday: "long", day: "numeric", month: "long" });
export const fullDay = (iso: string) => fmt(iso, { day: "numeric", month: "long", year: "numeric" });
export const shortDay = (iso: string) => fmt(iso, { day: "numeric", month: "short" });
export const monthLabel = (m: string) => fmt(`${m}-01`, { month: "long", year: "numeric" });
export const shortMonth = (m: string) => fmt(`${m}-01`, { month: "short" });

export function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
}

export const isMonth = (s: unknown): s is string => typeof s === "string" && /^20\d{2}-(0[1-9]|1[0-2])$/.test(s);

export type Path = "/" | "/riwayat" | "/laporan";

/** Alamat halaman; nilai kosong tidak ditulis. */
export function pageUrl(path: Path, params: { bulan?: string; kantong?: number | null; cari?: string; ketik?: string }): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) query.set(key, String(value));
  return query.size ? `${path}?${query}` : path;
}
