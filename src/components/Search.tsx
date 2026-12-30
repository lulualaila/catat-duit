"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

export function Search({ query }: { query: string }) {
  const [text, setText] = useState(query);
  const [seen, setSeen] = useState(query);
  const [sent, setSent] = useState(query);
  // Pencarian ditutup dari luar, misalnya lewat tombol bulan atau kantong.
  if (query !== seen) {
    setSeen(query);
    if (query === "" && sent !== "") { setText(""); setSent(""); }
  }
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  useEffect(() => () => clearTimeout(timer.current), []);

  function go(value: string) {
    clearTimeout(timer.current);
    setSent(value.trim());
    const next = new URLSearchParams(params);
    if (value.trim()) next.set("cari", value.trim()); else next.delete("cari");
    start(() => router.replace(next.size ? `${path}?${next}` : path, { scroll: false }));
  }

  return (
    <form role="search" className="search" aria-busy={pending} onSubmit={(e) => { e.preventDefault(); go(text); }}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
        <circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" />
      </svg>
      <input value={text} maxLength={100} aria-label="Cari transaksi" enterKeyHint="search" autoComplete="off"
        placeholder="Cari di semua bulan"
        onChange={(e) => {
          const value = e.target.value;
          setText(value);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => go(value), 300);
        }} />
      {text && <button type="button" onClick={() => { setText(""); go(""); }}>Hapus</button>}
    </form>
  );
}
