import type { Metadata } from "next";
import { Suspense } from "react";
import { History } from "@/components/Calendar";
import { PocketFilter } from "@/components/PocketFilter";
import { Search } from "@/components/Search";
import { Transactions } from "@/components/Transactions";
import { requireLogin } from "@/lib/auth";
import { getCategories, getMonthTotals, getPockets, getTransactions, getTransfers, searchTransactions, today } from "@/lib/data";
import { isMonth, rupiah } from "@/lib/format";

export const metadata: Metadata = { title: "Riwayat · Catat Duit" };

export default function Page({ searchParams }: PageProps<"/riwayat">) {
  return (
    <Suspense fallback={<p className="empty">Membuka riwayat…</p>}>
      <Records searchParams={searchParams} />
    </Suspense>
  );
}

async function Records({ searchParams }: Pick<PageProps<"/riwayat">, "searchParams">) {
  await requireLogin();
  const { bulan, kantong, cari } = await searchParams;
  const now = today();
  const month = isMonth(bulan) ? bulan : now.slice(0, 7);
  const query = typeof cari === "string" ? cari.trim().slice(0, 100) : "";
  const [categories, pockets] = await Promise.all([getCategories(), getPockets()]);
  const pocketId = pockets.find((p) => String(p.id) === kantong)?.id ?? null;
  const shared = { categories, pockets, pocketId };

  return (
    <>
      <div className="page-head">
        <h1>Riwayat</h1>
        <PocketFilter path="/riwayat" params={{ bulan: isMonth(bulan) ? bulan : undefined, cari: query }} pockets={pockets} pocketId={pocketId} />
      </div>
      <Search query={query} />
      {query ? <Found query={query} {...shared} /> : <Month month={month} today={now} {...shared} />}
    </>
  );
}

type Shared = {
  categories: Awaited<ReturnType<typeof getCategories>>; pockets: Awaited<ReturnType<typeof getPockets>>; pocketId: number | null;
};

async function Month({ month, today, ...shared }: Shared & { month: string; today: string }) {
  const [items, transfers, totals] = await Promise.all([
    getTransactions(month, shared.pocketId), getTransfers(month, shared.pocketId), getMonthTotals(shared.pocketId),
  ]);
  return <History key={month} month={month} today={today} totals={totals} items={items} transfers={transfers} {...shared} />;
}

async function Found({ query, ...shared }: Shared & { query: string }) {
  const found = await searchTransactions(query, shared.pocketId);
  return (
    <Transactions title={`Hasil "${query}"`} items={found.items} transfers={[]} {...shared} withYear
      empty="Nggak ketemu. Coba kata yang lebih pendek, atau nama kategorinya.">
      {found.count > 0 && (
        <p className="found">
          <b>{found.count} transaksi</b>
          {found.expense > 0 && <span>Keluar {rupiah(found.expense)}</span>}
          {found.income > 0 && <span>Masuk {rupiah(found.income)}</span>}
          {found.count > found.items.length && <span>Yang tampil {found.items.length} terbaru</span>}
        </p>
      )}
    </Transactions>
  );
}
