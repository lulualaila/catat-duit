"use client";

import { useRef, useState, useTransition } from "react";
import { addEntries } from "@/app/actions";
import { rupiah, shortDay } from "@/lib/format";
import { parseEntry, splitEntries, type Category, type Entry, type Pocket, type Rule } from "@/lib/parser";
import { Celengan } from "./Art";

export function QuickAdd({ initial, categories, rules, pockets, pocketId, today, children }: {
  initial: string; categories: Category[]; rules: Rule[]; pockets: Pocket[]; pocketId: number; today: string; children: React.ReactNode;
}) {
  const [text, setText] = useState(initial);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [drops, setDrops] = useState(0);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const byId = new Map(categories.map((c) => [c.id, c]));
  const pocket = (id: number) => pockets.find((p) => p.id === id);
  const previews = splitEntries(text).map((entry) => parseEntry(entry, { categories, rules, pockets, pocketId, today }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    start(async () => {
      try {
        const r = await addEntries(text, pocketId);
        if (!r.ok) return setStatus({ ok: false, text: r.error });
        setText("");
        setDrops((n) => n + 1);
        setStatus({ ok: true, text: summary(r.added) });
        input.current?.focus();
      } catch {
        setStatus({ ok: false, text: "Gagal menyimpan. Teksmu masih ada, coba lagi." });
      }
    });
  }

  function summary(added: Entry[]): string {
    if (added.length > 1) return `${added.length} catatan tersimpan.`;
    const [a] = added;
    if (a.type === "transfer") return `${rupiah(a.amount)} pindah ke ${pocket(a.toId)?.name}.`;
    return a.matched
      ? `Tersimpan di ${byId.get(a.categoryId)?.name}.`
      : "Tersimpan di Lainnya. Ketuk transaksinya untuk pilih kategori, nanti aku ingat.";
  }

  return (
    <section className="hero kawung" aria-label="Catat transaksi">
      <div className="hello">{children}</div>
      <Celengan drops={drops} />
      <form onSubmit={submit}>
        <label htmlFor="entry">Habis jajan apa?</label>
        <div className="quick-line">
          <input
            id="entry" ref={input} value={text} placeholder="kopi 18rb" autoComplete="off" autoFocus={initial !== ""}
            enterKeyHint="done" maxLength={2000} aria-describedby="preview"
            onChange={(e) => { setText(e.target.value); setStatus(null); }}
          />
          <button className="primary" disabled={pending || !text.trim()}>{pending ? "Menyimpan" : "Catat"}</button>
        </div>
      </form>
      <div id="preview" className="preview" aria-live="polite">
        {status ? (
          <p className={status.ok ? "good" : "bad"}>{status.text}</p>
        ) : previews.length === 0 ? (
          <p>Kantong: {pocket(pocketId)?.emoji} {pocket(pocketId)?.name}. Bisa sekaligus: bensin 30rb, parkir 2rb</p>
        ) : previews.map((p, i) => p.ok ? p.value.type === "transfer" ? (
          <p key={i} className="hit">
            <b>Pindah ke {pocket(p.value.toId)?.emoji} {pocket(p.value.toId)?.name}</b>
            <span>dari {pocket(p.value.fromId)?.name}</span>
            <span className="num">{rupiah(p.value.amount)}</span>
            {p.value.date !== today && <span>{shortDay(p.value.date)}</span>}
          </p>
        ) : (
          <p key={i} className="hit">
            <b>{byId.get(p.value.categoryId)?.emoji} {byId.get(p.value.categoryId)?.name}</b>
            <span>{p.value.note}</span>
            <span>{pocket(p.value.pocketId)?.emoji} {pocket(p.value.pocketId)?.name}</span>
            <span className="num">{rupiah(p.value.amount)}</span>
            {p.value.date !== today && <span>{shortDay(p.value.date)}</span>}
          </p>
        ) : <p key={i}>{p.error}</p>)}
      </div>
    </section>
  );
}
