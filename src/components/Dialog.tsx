"use client";

import { useEffect, useRef } from "react";

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title}
      onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
      <div className="dialog-body">
        <header><h2>{title}</h2><button type="button" onClick={() => ref.current?.close()}>Tutup</button></header>
        {children}
      </div>
    </dialog>
  );
}

/** Kolom rupiah: menerima angka saja dan menampilkannya dengan pemisah ribuan. */
export function MoneyInput({ value, onChange, ...rest }: {
  value: number | null; onChange: (n: number | null) => void; id: string; placeholder?: string;
}) {
  return (
    <input {...rest} inputMode="numeric" value={value === null ? "" : value.toLocaleString("id-ID")}
      onChange={(e) => {
        const digits = e.target.value.replace(/\D/g, "").slice(0, 13);
        onChange(digits ? Number(digits) : null);
      }} />
  );
}
