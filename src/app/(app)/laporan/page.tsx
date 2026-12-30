import type { Metadata } from "next";
import { Suspense } from "react";
import { YearCalendar } from "@/components/Calendar";
import { Categories } from "@/components/Categories";
import { MonthlyChart } from "@/components/MonthlyChart";
import { PocketFilter } from "@/components/PocketFilter";
import { requireLogin } from "@/lib/auth";
import { getCategories, getMonthTotals, getPockets, getTransactions, getTransfers, today } from "@/lib/data";
import { isMonth, monthLabel, rupiah, shiftMonth } from "@/lib/format";

export const metadata: Metadata = { title: "Laporan · Catat Duit" };

export default function Page({ searchParams }: PageProps<"/laporan">) {
  return (
    <Suspense fallback={<p className="empty">Menghitung laporan…</p>}>
      <Report searchParams={searchParams} />
    </Suspense>
  );
}

async function Report({ searchParams }: Pick<PageProps<"/laporan">, "searchParams">) {
  await requireLogin();
  const { bulan, kantong } = await searchParams;
  const now = today();
  const month = isMonth(bulan) ? bulan : now.slice(0, 7);
  const [categories, pockets] = await Promise.all([getCategories(), getPockets()]);
  const opened = pockets.find((p) => String(p.id) === kantong) ?? null;
  const pocketId = opened?.id ?? null;
  const [items, transfers, totals] = await Promise.all([
    getTransactions(month, pocketId), getTransfers(month, pocketId), getMonthTotals(pocketId),
  ]);
  const totalOf = (m: string) => totals.find((t) => t.month === m) ?? { month: m, expense: 0, income: 0 };
  const { expense, income } = totalOf(month);
  const recent = [-5, -4, -3, -2, -1, 0].map((by) => totalOf(shiftMonth(month, by)));
  // Untuk satu kantong, uang yang dipindah ikut memengaruhi isinya.
  const moved = opened ? transfers.reduce((n, t) => n + (t.toId === opened.id ? t.amount : -t.amount), 0) : 0;
  const perCategory: Record<number, number> = {};
  for (const t of items) perCategory[t.categoryId] = (perCategory[t.categoryId] ?? 0) + t.amount;
  const file = `${process.env.BASE_PATH ?? ""}/unduh?bulan=${month}${opened ? `&kantong=${opened.id}` : ""}`;

  return (
    <>
      <div className="page-head">
        <h1>Laporan</h1>
        <PocketFilter path="/laporan" params={{ bulan: isMonth(bulan) ? bulan : undefined }} pockets={pockets} pocketId={pocketId} />
      </div>
      <div className="columns report">
        <div className="side">
          <YearCalendar key={month} path="/laporan" month={month} today={now} pocketId={pocketId} totals={totals} />
          {recent.some((t) => t.expense > 0) && <MonthlyChart totals={recent} selected={month} pocketId={pocketId} />}
        </div>
        <div className="side">
          <section className="sums">
            <h2>Keluar {monthLabel(month)}</h2>
            <b className="num big">{rupiah(expense)}</b>
            <dl>
              <div><dt>Masuk</dt><dd className="num">{rupiah(income)}</dd></div>
              {moved !== 0 && <div><dt>Pindahan</dt><dd className="num">{moved > 0 ? "+" : ""}{rupiah(moved)}</dd></div>}
              <div><dt>Selisih</dt><dd className="num">{rupiah(income - expense + moved)}</dd></div>
            </dl>
          </section>
          <Categories categories={categories} totals={perCategory} showBudget={!opened} />
          <section className="download panel">
            <h2>Unduh laporan</h2>
            <p className="hint">{opened ? `Kantong ${opened.name}` : "Semua kantong"}, {monthLabel(month)}.</p>
            <div>
              <a href={`${file}&format=pdf`} download>PDF</a>
              <a href={`${file}&format=xlsx`} download>Excel</a>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
