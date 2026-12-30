"use client";

import { useState, useTransition } from "react";
import { saveCategory } from "@/app/actions";
import type { BudgetedCategory } from "@/lib/data";
import { rupiah, short } from "@/lib/format";
import type { Kind } from "@/lib/parser";
import { Dialog, MoneyInput } from "./Dialog";

export function Categories({ categories, totals, showBudget }: {
  categories: BudgetedCategory[]; totals: Record<number, number>;
  /** Budget berlaku untuk semua kantong, jadi disembunyikan saat satu kantong dibuka. */
  showBudget: boolean;
}) {
  const [open, setOpen] = useState<BudgetedCategory | "new" | null>(null);
  const [showAll, setShowAll] = useState(false);
  const spent = (c: BudgetedCategory) => totals[c.id] ?? 0;
  const budgetOf = (c: BudgetedCategory) => (showBudget ? c.budget : null);
  const active = categories
    .filter((c) => c.kind === "expense" && (spent(c) > 0 || budgetOf(c)))
    .sort((a, b) => spent(b) - spent(a));
  const rest = categories.filter((c) => !active.includes(c));
  const max = Math.max(1, ...active.map(spent));

  return (
    <section className="cats panel">
      <h2>Per kategori</h2>
      {active.length === 0 && <p className="empty">Pengeluaranmu akan dikelompokkan di sini.</p>}
      <ul>
        {active.map((c) => {
          const budget = budgetOf(c);
          const over = budget !== null && spent(c) > budget;
          const width = Math.min(100, (spent(c) / (budget ?? max)) * 100);
          return (
            <li key={c.id}>
              <button onClick={() => setOpen(c)}>
                <span className="cat-top"><b>{c.emoji} {c.name}</b><span className="num">{rupiah(spent(c))}</span></span>
                <span className={`meter ${budget ? "budgeted" : ""} ${over ? "over" : ""}`}>
                  <i style={{ width: `${width}%` }} />
                </span>
                {budget !== null && (
                  <small className={over ? "bad" : ""}>
                    {over ? `Lewat ${short(spent(c) - budget)}` : `Sisa ${short(budget - spent(c))}`} dari {short(budget)}
                  </small>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {showAll && (
        <div className="chips">
          {rest.map((c) => <button key={c.id} onClick={() => setOpen(c)}>{c.emoji} {c.name}</button>)}
        </div>
      )}
      <div className="cat-actions">
        {rest.length > 0 && (
          <button aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
            {showAll ? "Sembunyikan kategori lain" : "Kategori lain"}
          </button>
        )}
        <button onClick={() => setOpen("new")}>Tambah kategori</button>
      </div>
      {open && (
        <CategoryDialog key={open === "new" ? "new" : open.id} category={open === "new" ? null : open}
          onClose={() => setOpen(null)} />
      )}
    </section>
  );
}

function CategoryDialog({ category, onClose }: { category: BudgetedCategory | null; onClose: () => void }) {
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("");
  const [kind, setKind] = useState<Kind>(category?.kind ?? "expense");
  const [keywords, setKeywords] = useState(category?.keywords.join(", ") ?? "");
  const [budget, setBudget] = useState<number | null>(category?.budget ?? null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function save(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      try {
        const r = await saveCategory({
          id: category?.id ?? null, name, emoji, kind, keywords, budget: kind === "expense" ? budget : null,
        });
        if (!r.ok) return setError(r.error);
        onClose();
      } catch { setError("Gagal menyimpan, coba lagi."); }
    });
  }

  return (
    <Dialog title={category ? `${category.emoji} ${category.name}` : "Tambah kategori"} onClose={onClose}>
      <form onSubmit={save} className="fields">
        {!category && <>
          <label htmlFor="c-name">Nama</label>
          <input id="c-name" value={name} maxLength={40} required placeholder="Kucing" onChange={(e) => setName(e.target.value)} />
          <label htmlFor="c-emoji">Emoji</label>
          <input id="c-emoji" value={emoji} maxLength={16} placeholder="🐈" onChange={(e) => setEmoji(e.target.value)} />
          <label htmlFor="c-kind">Jenis</label>
          <select id="c-kind" value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
            <option value="expense">Pengeluaran</option><option value="income">Pemasukan</option>
          </select>
        </>}
        {kind === "expense" && <>
          <label htmlFor="c-budget">Budget per bulan (Rp)</label>
          <MoneyInput id="c-budget" value={budget} onChange={setBudget} placeholder="Tanpa budget" />
        </>}
        <label htmlFor="c-key">Kata yang dikenali</label>
        <textarea id="c-key" rows={5} value={keywords} placeholder="whiskas, pasir kucing" onChange={(e) => setKeywords(e.target.value)} />
        <p className="hint">Pisahkan dengan koma.</p>
        {error && <p className="bad" role="alert">{error}</p>}
        <footer><button className="primary" disabled={pending}>Simpan</button></footer>
      </form>
    </Dialog>
  );
}
