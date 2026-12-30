"use client";

import Link from "next/link";
import { useState } from "react";
import type { MonthTotal, Transaction, Transfer } from "@/lib/data";
import { dayLabel, monthLabel, pageUrl, rupiah, shiftMonth, shortMonth, tiny, type Path } from "@/lib/format";
import type { Category, Pocket } from "@/lib/parser";
import { Transactions } from "./Transactions";

type MonthsProps = {
  path: Path; month: string; today: string; pocketId: number | null;
  /** Bulan yang punya transaksi, dari yang terlama. */
  totals: MonthTotal[];
};

const lastMonth = ({ today, totals }: Pick<MonthsProps, "today" | "totals">) =>
  [today.slice(0, 7), totals.at(-1)?.month ?? ""].sort().at(-1)!;

/** Kalender dinding setahun: tiap kotak satu bulan beserta pengeluarannya. */
export function YearCalendar(props: MonthsProps) {
  const { path, month, today, pocketId, totals } = props;
  const [year, setYear] = useState(Number(month.slice(0, 4)));
  const last = lastMonth(props);
  const first = Math.min(Number(totals[0]?.month.slice(0, 4) ?? year), Number(today.slice(0, 4))) - 1;
  const spent = new Map(totals.map((t) => [t.month, t.expense]));
  return (
    <section className="cal" aria-label="Pilih bulan">
      <header>
        <button aria-label="Tahun sebelumnya" disabled={year <= first} onClick={() => setYear(year - 1)}><Chevron left /></button>
        <h2 aria-live="polite">{year}</h2>
        <button aria-label="Tahun berikutnya" disabled={year >= Number(last.slice(0, 4))} onClick={() => setYear(year + 1)}><Chevron /></button>
      </header>
      <ol className="months">
        {Array.from({ length: 12 }, (_, i) => {
          const m = `${year}-${String(i + 1).padStart(2, "0")}`;
          const amount = spent.get(m) ?? 0;
          const body = <><b>{shortMonth(m)}</b><small>{amount ? tiny(amount) : ""}</small></>;
          return (
            <li key={m} className={m === today.slice(0, 7) ? "now" : undefined}>
              {m > last ? <span>{body}</span> : (
                <Link href={pageUrl(path, { bulan: m, kantong: pocketId })} prefetch={false} scroll={false}
                  aria-current={m === month ? "date" : undefined}
                  aria-label={`${monthLabel(m)}, keluar ${rupiah(amount)}`}>{body}</Link>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Kalender sebulan di samping daftar transaksinya. Ketuk tanggal untuk menyaring daftarnya. */
export function History({ items, transfers, categories, pockets, ...months }: Omit<MonthsProps, "path"> & {
  items: Transaction[]; transfers: Transfer[]; categories: Category[]; pockets: Pocket[];
}) {
  const { month, today, pocketId } = months;
  const [picking, setPicking] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  const kind = new Map(categories.map((c) => [c.id, c.kind]));
  const days = new Map<string, { expense: number; income: number; count: number }>();
  const at = (date: string) => days.get(date) ?? days.set(date, { expense: 0, income: 0, count: 0 }).get(date)!;
  for (const t of items) {
    const d = at(t.date);
    d[kind.get(t.categoryId)!] += t.amount;
    d.count++;
  }
  for (const t of transfers) at(t.date).count++;
  // Berdasarkan peringkat, supaya satu hari bayar kos tidak membuat hari lain tampak sama semua.
  const ranked = [...days.values()].map((d) => d.expense).filter(Boolean).sort((a, b) => a - b);
  const length = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate();
  const offset = new Date(`${month}-01T00:00:00Z`).getUTCDay();
  const url = (by: number) => pageUrl("/riwayat", { bulan: shiftMonth(month, by), kantong: pocketId });
  const shown = <T extends { date: string }>(list: T[]) => (day ? list.filter((t) => t.date === day) : list);
  const picked = day ? days.get(day) : undefined;

  return (
    <div className="columns history">
      <div className="side">
        {picking ? (
          <>
            <YearCalendar path="/riwayat" {...months} />
            <button className="flip" onClick={() => setPicking(false)}>Kembali ke {monthLabel(month)}</button>
          </>
        ) : (
          <section className="cal" aria-label={`Kalender ${monthLabel(month)}`}>
            <header>
              <Link href={url(-1)} aria-label="Bulan sebelumnya"><Chevron left /></Link>
              <h2><button aria-label={`${monthLabel(month)}, pilih bulan lain`} onClick={() => setPicking(true)}>
                {monthLabel(month)} <Chevron down />
              </button></h2>
              {month < lastMonth(months)
                ? <Link href={url(1)} aria-label="Bulan berikutnya"><Chevron /></Link>
                : <button disabled aria-label="Bulan berikutnya"><Chevron /></button>}
            </header>
            <ol className="week" aria-hidden>{["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((d) => <li key={d}>{d}</li>)}</ol>
            <ol className="days">
              {Array.from({ length }, (_, i) => {
                const date = `${month}-${String(i + 1).padStart(2, "0")}`;
                const d = days.get(date);
                const level = d?.expense ? Math.ceil(((ranked.lastIndexOf(d.expense) + 1) / ranked.length) * 4) : 0;
                return (
                  <li key={date} style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}>
                    <button className={`heat-${level}${date === today ? " now" : ""}`} disabled={!d && date > today}
                      aria-pressed={date === day} onClick={() => setDay(date === day ? null : date)}
                      aria-label={`${dayLabel(date)}${d?.expense ? `, keluar ${rupiah(d.expense)}` : ""}${d?.income ? `, masuk ${rupiah(d.income)}` : ""}`}>
                      <b>{i + 1}</b>
                      <small>{d?.expense ? tiny(d.expense) : ""}</small>
                      {Boolean(d?.income) && <i />}
                    </button>
                  </li>
                );
              })}
            </ol>
            <p className="legend">Makin biru, makin boros. <span><i /> Ada uang masuk</span></p>
          </section>
        )}
      </div>
      <Transactions title={day ? dayLabel(day) : monthLabel(month)} items={shown(items)} transfers={shown(transfers)}
        categories={categories} pockets={pockets} pocketId={pocketId} hideDay={day !== null}
        empty={day ? "Nggak ada catatan di tanggal ini." : undefined}>
        {day && (
          <p className="found">
            {Boolean(picked?.expense) && <span>Keluar {rupiah(picked!.expense)}</span>}
            {Boolean(picked?.income) && <span>Masuk {rupiah(picked!.income)}</span>}
            <button onClick={() => setDay(null)}>Tampilkan sebulan</button>
          </p>
        )}
      </Transactions>
    </div>
  );
}

function Chevron({ left = false, down = false }: { left?: boolean; down?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="3"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={left ? "M15 5l-7 7 7 7" : down ? "M5 9l7 7 7-7" : "M9 5l7 7-7 7"} />
    </svg>
  );
}
