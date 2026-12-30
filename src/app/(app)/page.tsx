import Link from "next/link";
import { Suspense } from "react";
import { Pockets } from "@/components/Pockets";
import { QuickAdd } from "@/components/QuickAdd";
import { Transactions } from "@/components/Transactions";
import { requireLogin } from "@/lib/auth";
import { getCategories, getPockets, getRecent, getRules, getTransactions, greeting, today } from "@/lib/data";
import { monthLabel, pageUrl, rupiah } from "@/lib/format";

export default function Page({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<p className="empty">Membuka catatan…</p>}>
      <Home searchParams={searchParams} />
    </Suspense>
  );
}

async function Home({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { name } = await requireLogin();
  const { kantong, ketik } = await searchParams;
  const now = today();
  const month = now.slice(0, 7);
  const draft = typeof ketik === "string" ? ketik.slice(0, 200) : "";
  const [categories, rules, pockets] = await Promise.all([getCategories(), getRules(), getPockets()]);
  const opened = pockets.find((p) => String(p.id) === kantong) ?? null;
  const pocketId = opened?.id ?? null;
  const [recent, items] = await Promise.all([getRecent(pocketId, 5), getTransactions(month, pocketId)]);
  const kind = new Map(categories.map((c) => [c.id, c.kind]));
  const sum = (list: typeof items, k: string) =>
    list.reduce((n, t) => n + (kind.get(t.categoryId) === k ? t.amount : 0), 0);

  return (
    <>
      <QuickAdd key={draft} initial={draft} categories={categories} rules={rules} pockets={pockets} today={now}
        pocketId={(opened ?? pockets.find((p) => p.isMain) ?? pockets[0]).id}>
        <h1>{greeting()}, {name}</h1>
        <p>Total uangmu</p>
        <b className="num total">{rupiah(pockets.reduce((n, p) => n + p.balance, 0))}</b>
      </QuickAdd>
      <Pockets pockets={pockets} opened={opened} />
      <div className="columns home">
        <Transactions title={opened ? `Baru dicatat di ${opened.name}` : "Baru dicatat"} items={recent.items} transfers={recent.transfers}
          categories={categories} pockets={pockets} pocketId={pocketId}
          empty={<>Belum ada catatan di sini. Bingung mulai dari mana? <Link href="/panduan">Lihat panduannya</Link>.</>}>
          <Link className="more" href={pageUrl("/riwayat", { kantong: pocketId })}>Lihat semua</Link>
        </Transactions>
        <aside>
          <section className="sums" aria-label={`Ringkasan ${monthLabel(month)}`}>
            <h2>Keluar bulan ini</h2>
            <b className="num big">{rupiah(sum(items, "expense"))}</b>
            <dl>
              <div><dt>Keluar hari ini</dt><dd className="num">{rupiah(sum(items.filter((t) => t.date === now), "expense"))}</dd></div>
              <div><dt>Masuk bulan ini</dt><dd className="num">{rupiah(sum(items, "income"))}</dd></div>
            </dl>
            <Link href={pageUrl("/laporan", { kantong: pocketId })}>Lihat laporan {monthLabel(month)}</Link>
          </section>
        </aside>
      </div>
    </>
  );
}
