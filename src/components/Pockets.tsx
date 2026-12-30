"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addTransfer, deletePocket, savePocket, type Result } from "@/app/actions";
import type { PocketBalance } from "@/lib/data";
import { pageUrl, rupiah, short } from "@/lib/format";
import { Dialog, MoneyInput } from "./Dialog";

export function Pockets({ pockets, opened }: {
  pockets: PocketBalance[]; opened: PocketBalance | null;
}) {
  const [dialog, setDialog] = useState<"new" | "edit" | "move" | null>(null);
  const router = useRouter();
  const close = () => setDialog(null);

  return (
    <section className="pockets" aria-label="Kantong">
      <header>
        <h2>Kantong</h2>
        <div>
          {opened && <button onClick={() => setDialog("edit")}>Atur {opened.name}</button>}
          {pockets.length > 1 && <button onClick={() => setDialog("move")}>Pindah uang</button>}
          <button onClick={() => setDialog("new")}>Tambah kantong</button>
        </div>
      </header>
      <ul>
        {pockets.map((p) => {
          const active = p.id === opened?.id;
          return (
            <li key={p.id} className={`tint-${p.id % 5}`}>
              {/* Ketuk lagi untuk kembali ke semua kantong. */}
              <Link href={pageUrl("/", { kantong: active ? null : p.id })} scroll={false}
                aria-current={active ? "true" : undefined}>
                <span className="name"><span aria-hidden>{p.emoji}</span> {p.name}</span>
                <b className="num">{rupiah(p.balance)}</b>
                {p.target !== null && <>
                  <span className="goal"><i style={{ width: `${Math.max(0, Math.min(100, (p.balance / p.target) * 100))}%` }} /></span>
                  <small>{p.balance >= p.target ? `Target ${short(p.target)} tercapai` : `Kurang ${short(p.target - p.balance)} dari ${short(p.target)}`}</small>
                </>}
              </Link>
            </li>
          );
        })}
      </ul>
      {dialog === "move" && <MoveDialog pockets={pockets} opened={opened} onClose={close} />}
      {(dialog === "new" || dialog === "edit") && (
        <PocketDialog pocket={dialog === "edit" ? opened : null} onClose={close}
          onDeleted={() => router.replace("/")} />
      )}
    </section>
  );
}

function useSave() {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const run = (action: () => Promise<Result>, done: () => void) => start(async () => {
    try {
      const r = await action();
      if (r.ok) done(); else setError(r.error);
    } catch { setError("Gagal menyimpan, coba lagi."); }
  });
  return { error, pending, run };
}

function MoveDialog({ pockets, opened, onClose }: {
  pockets: PocketBalance[]; opened: PocketBalance | null; onClose: () => void;
}) {
  const [fromId, setFrom] = useState((opened ?? pockets[0]).id);
  const [toId, setTo] = useState(pockets.find((p) => p.id !== fromId)!.id);
  const [amount, setAmount] = useState<number | null>(null);
  const { error, pending, run } = useSave();
  const options = pockets.map((p) => <option key={p.id} value={p.id}>{p.emoji} {p.name} ({rupiah(p.balance)})</option>);
  return (
    <Dialog title="Pindah uang" onClose={onClose}>
      <form className="fields" onSubmit={(e) => { e.preventDefault(); run(() => addTransfer({ fromId, toId, amount: amount ?? 0 }), onClose); }}>
        <label htmlFor="m-from">Dari</label>
        <select id="m-from" value={fromId} onChange={(e) => setFrom(Number(e.target.value))}>{options}</select>
        <label htmlFor="m-to">Ke</label>
        <select id="m-to" value={toId} onChange={(e) => setTo(Number(e.target.value))}>{options}</select>
        <label htmlFor="m-amount">Nominal (Rp)</label>
        <MoneyInput id="m-amount" value={amount} onChange={setAmount} />
        <p className="hint">Bisa juga diketik di atas: nabung 100rb</p>
        {error && <p className="bad" role="alert">{error}</p>}
        <footer><button className="primary" disabled={pending}>Pindahkan</button></footer>
      </form>
    </Dialog>
  );
}

function PocketDialog({ pocket, onClose, onDeleted }: {
  pocket: PocketBalance | null; onClose: () => void; onDeleted: () => void;
}) {
  const [name, setName] = useState(pocket?.name ?? "");
  const [emoji, setEmoji] = useState(pocket?.emoji ?? "");
  const [opening, setOpening] = useState<number | null>(pocket?.opening || null);
  const [target, setTarget] = useState<number | null>(pocket?.target ?? null);
  const [confirming, setConfirming] = useState(false);
  const { error, pending, run } = useSave();
  return (
    <Dialog title={pocket ? `Atur ${pocket.name}` : "Tambah kantong"} onClose={onClose}>
      <form className="fields" onSubmit={(e) => {
        e.preventDefault();
        run(() => savePocket({ id: pocket?.id ?? null, name, emoji, opening, target }), onClose);
      }}>
        <label htmlFor="p-name">Nama</label>
        <input id="p-name" value={name} maxLength={40} required placeholder="Dana Darurat" onChange={(e) => setName(e.target.value)} />
        <label htmlFor="p-emoji">Emoji</label>
        <input id="p-emoji" value={emoji} maxLength={16} placeholder="👛" onChange={(e) => setEmoji(e.target.value)} />
        <label htmlFor="p-opening">Saldo awal (Rp)</label>
        <MoneyInput id="p-opening" value={opening} onChange={setOpening} placeholder="0" />
        <p className="hint">Isi kantong ini sebelum kamu mulai mencatat.</p>
        <label htmlFor="p-target">Target (Rp)</label>
        <MoneyInput id="p-target" value={target} onChange={setTarget} placeholder="Tanpa target" />
        {error && <p className="bad" role="alert">{error}</p>}
        <footer>
          {pocket && !pocket.isMain && (
            <button type="button" className="danger" disabled={pending}
              onClick={() => confirming ? run(() => deletePocket(pocket.id), onDeleted) : setConfirming(true)}>
              {confirming ? "Yakin hapus?" : "Hapus"}
            </button>
          )}
          <button className="primary" disabled={pending}>Simpan</button>
        </footer>
      </form>
    </Dialog>
  );
}
