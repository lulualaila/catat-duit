import Link from "next/link";
import type { MonthTotal } from "@/lib/data";
import { monthLabel, pageUrl, rupiah, short, shortMonth } from "@/lib/format";

export function MonthlyChart({ totals, selected, pocketId }: {
  totals: MonthTotal[]; selected: string; pocketId: number | null;
}) {
  const max = Math.max(1, ...totals.map((t) => t.expense));
  return (
    <section className="chart panel">
      <h2>Pengeluaran 6 bulan</h2>
      <ol>
        {totals.map((t) => (
          <li key={t.month}>
            <Link href={pageUrl("/laporan", { bulan: t.month, kantong: pocketId })} aria-current={t.month === selected ? "date" : undefined}
              aria-label={`${monthLabel(t.month)}: keluar ${rupiah(t.expense)}, masuk ${rupiah(t.income)}`}>
              <span className="plot">
                {t.month === selected && <span className="value">{short(t.expense)}</span>}
                <i style={{ height: `${(t.expense / max) * 100}%` }} />
              </span>
              <span className="month">{shortMonth(t.month)}</span>
              <span className="tip" aria-hidden>
                <b>{rupiah(t.expense)}</b>{monthLabel(t.month)}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
