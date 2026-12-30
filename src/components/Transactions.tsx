"use client";

import { useState, useTransition } from "react";
import { deleteTransaction, deleteTransfer, updateTransaction } from "@/app/actions";
import type { Transaction, Transfer } from "@/lib/data";
import { dayLabel, fullDay, rupiah } from "@/lib/format";
import type { Category, Pocket } from "@/lib/parser";
import { EmptyArt } from "./Art";
import { Dialog, MoneyInput } from "./Dialog";

type Row = { key: string; date: string } & ({ item: Transaction } | { transfer: Transfer });

export function Transactions({ title, items, transfers, categories, pockets, pocketId, withYear = false, hideDay = false, empty, children }: {
  title: string; items: Transaction[]; transfers: Transfer[]; categories: Category[]; pockets: Pocket[];
  /** Kantong yang sedang dibuka, atau null untuk semua. */
  pocketId: number | null; withYear?: boolean; hideDay?: boolean; empty?: React.ReactNode; children?: React.ReactNode;
}) {
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [opened, setOpened] = useState<Transfer | null>(null);
  const [notice, setNotice] = useState("");
  const byId = new Map(categories.map((c) => [c.id, c]));
  const pocket = (id: number) => pockets.find((p) => p.id === id)!;
  const rows: Row[] = [
    ...items.map((item) => ({ key: `t${item.id}`, date: item.date, item })),
    ...transfers.map((transfer) => ({ key: `p${transfer.id}`, date: transfer.date, transfer })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const days = [...Map.groupBy(rows, (r) => r.date)];

  function row(r: Row) {
    if ("transfer" in r) {
      const t = r.transfer;
      const sign = pocketId === null ? "" : t.toId === pocketId ? "+" : "−";
      return (
        <button onClick={() => { setNotice(""); setOpened(t); }}>
          <span className="emoji" aria-hidden>{pocket(t.toId).emoji}</span>
          <span className="what"><b>Pindah ke {pocket(t.toId).name}</b><small>dari {pocket(t.fromId).name}</small></span>
          <span className="num moved">{sign}{rupiah(t.amount)}</span>
        </button>
      );
    }
    const t = r.item;
    const c = byId.get(t.categoryId)!;
    return (
      <button onClick={() => { setNotice(""); setEditing(t); }}>
        <span className="emoji" aria-hidden>{c.emoji}</span>
        <span className="what">
          <b>{t.note}</b>
          <small>{c.name}{pocketId === null && <span>{pocket(t.pocketId).emoji} {pocket(t.pocketId).name}</span>}</small>
        </span>
        <span className={`num ${c.kind}`}>{c.kind === "income" ? "+" : ""}{rupiah(t.amount)}</span>
      </button>
    );
  }

  return (
    <section className="ledger panel">
      <h2>{title}</h2>
      {children}
      <p className="good" aria-live="polite">{notice}</p>
      {days.length === 0 && (
        <div className="blank">
          <EmptyArt />
          <p>{empty ?? "Belum ada catatan di bulan ini."}</p>
        </div>
      )}
      {days.map(([date, list]) => (
        <div key={date} className="day">
          {!hideDay && <h3>{withYear ? fullDay(date) : dayLabel(date)}</h3>}
          <ul>{list.map((r) => <li key={r.key}>{row(r)}</li>)}</ul>
        </div>
      ))}
      {editing && (
        <EditDialog key={editing.id} item={editing} categories={categories} pockets={pockets}
          onClose={() => setEditing(null)}
          onDone={(message) => { setEditing(null); setNotice(message); }} />
      )}
      {opened && (
        <TransferDialog key={opened.id} item={opened} from={pocket(opened.fromId)} to={pocket(opened.toId)}
          onClose={() => setOpened(null)}
          onDone={(message) => { setOpened(null); setNotice(message); }} />
      )}
    </section>
  );
}

function TransferDialog({ item, from, to, onClose, onDone }: {
  item: Transfer; from: Pocket; to: Pocket; onClose: () => void; onDone: (message: string) => void;
}) {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  function remove() {
    start(async () => {
      try {
        const r = await deleteTransfer(item.id);
        if (!r.ok) return setError(r.error);
        onDone("Pindahan dibatalkan.");
      } catch { setError("Gagal membatalkan, coba lagi."); }
    });
  }
  return (
    <Dialog title="Pindah uang" onClose={onClose}>
      <p>{rupiah(item.amount)} dari {from.name} ke {to.name}, {fullDay(item.date)}.</p>
      {error && <p className="bad" role="alert">{error}</p>}
      <div className="fields"><footer>
        <button className="danger" disabled={pending} onClick={remove}>Batalkan, kembalikan ke {from.name}</button>
      </footer></div>
    </Dialog>
  );
}

function EditDialog({ item, categories, pockets, onClose, onDone }: {
  item: Transaction; categories: Category[]; pockets: Pocket[]; onClose: () => void; onDone: (message: string) => void;
}) {
  const [note, setNote] = useState(item.note);
  const [amount, setAmount] = useState<number | null>(item.amount);
  const [date, setDate] = useState(item.date);
  const [categoryId, setCategoryId] = useState(item.categoryId);
  const [pocketId, setPocketId] = useState(item.pocketId);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const options = (kind: Category["kind"]) =>
    categories.filter((c) => c.kind === kind).map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>);

  function save(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      try {
        const r = await updateTransaction(item.id, { note, amount: amount ?? 0, date, categoryId, pocketId });
        if (!r.ok) return setError(r.error);
        const name = categories.find((c) => c.id === categoryId)?.name;
        onDone(r.learned ? `Diingat: "${r.learned}" masuk ke ${name}.` : "Perubahan tersimpan.");
      } catch { setError("Gagal menyimpan, coba lagi."); }
    });
  }
  function remove() {
    if (!confirming) return setConfirming(true);
    start(async () => {
      try {
        const r = await deleteTransaction(item.id);
        if (!r.ok) return setError(r.error);
        onDone("Transaksi dihapus.");
      } catch { setError("Gagal menghapus, coba lagi."); }
    });
  }

  return (
    <Dialog title="Ubah transaksi" onClose={onClose}>
      <form onSubmit={save} className="fields">
        <label htmlFor="t-cat">Kategori</label>
        <select id="t-cat" value={categoryId} onChange={(e) => setCategoryId(Number(e.target.value))}>
          <optgroup label="Pengeluaran">{options("expense")}</optgroup>
          <optgroup label="Pemasukan">{options("income")}</optgroup>
        </select>
        {categoryId !== item.categoryId && <p className="hint">Catatan serupa berikutnya akan masuk ke kategori ini.</p>}
        <label htmlFor="t-pocket">Kantong</label>
        <select id="t-pocket" value={pocketId} onChange={(e) => setPocketId(Number(e.target.value))}>
          {pockets.map((p) => <option key={p.id} value={p.id}>{p.emoji} {p.name}</option>)}
        </select>
        <label htmlFor="t-note">Keterangan</label>
        <input id="t-note" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />
        <label htmlFor="t-amount">Nominal (Rp)</label>
        <MoneyInput id="t-amount" value={amount} onChange={setAmount} />
        <label htmlFor="t-date">Tanggal</label>
        <input id="t-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        {error && <p className="bad" role="alert">{error}</p>}
        <footer>
          <button type="button" className="danger" disabled={pending} onClick={remove}>
            {confirming ? "Yakin hapus?" : "Hapus"}
          </button>
          <button className="primary" disabled={pending}>Simpan</button>
        </footer>
      </form>
    </Dialog>
  );
}
