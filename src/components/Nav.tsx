"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState, useState } from "react";
import { changePassword } from "@/app/masuk/actions";
import { Dialog } from "./Dialog";

const pages = [
  { href: "/", label: "Beranda", icon: "M4 11l8-7 8 7v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19zM9.5 20v-6h5v6" },
  { href: "/riwayat", label: "Riwayat", icon: "M5.5 5.5h13A1.5 1.5 0 0 1 20 7v11.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5V7a1.5 1.5 0 0 1 1.5-1.5zM4 10.5h16M8 3v4M16 3v4" },
  { href: "/laporan", label: "Laporan", icon: "M5 20v-7M12 20V4M19 20v-10" },
  { href: "/panduan", label: "Panduan", icon: "M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13" },
] as const;

export function Nav({ name, base }: { name: string; base: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="bar">
      <Link href="/" className="brand">Catat Duit</Link>
      <nav aria-label="Menu utama">
        {pages.map((p) => (
          <Link key={p.href} href={p.href} aria-current={path === p.href ? "page" : undefined}>
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={p.icon} /></svg>
            {p.label}
          </Link>
        ))}
      </nav>
      <button className="avatar" aria-label={`Akun ${name}`} onClick={() => setOpen(true)}>{[...name][0].toUpperCase()}</button>
      {open && <AccountDialog name={name} base={base} onClose={() => setOpen(false)} />}
    </header>
  );
}

function AccountDialog({ name, base, onClose }: { name: string; base: string; onClose: () => void }) {
  const [state, action, pending] = useActionState(changePassword, {});
  return (
    <Dialog title={`Akun ${name}`} onClose={onClose}>
      <form action={action} className="fields">
        <input type="text" name="username" autoComplete="username" defaultValue="catat-duit" hidden readOnly />
        <label htmlFor="a-old">Password lama</label>
        <input id="a-old" name="password" type="password" autoComplete="current-password" required />
        <label htmlFor="a-new">Password baru</label>
        <input id="a-new" name="next" type="password" autoComplete="new-password" minLength={8} required />
        <p className="hint">Minimal 8 karakter. Perangkat lain harus masuk lagi.</p>
        {state.error && <p className="bad" role="alert">{state.error}</p>}
        {state.done && <p className="good" role="status">Password sudah diganti.</p>}
        <footer><button className="primary" disabled={pending}>Ganti password</button></footer>
      </form>
      <form action={`${base}/keluar`} method="post" className="logout"><button className="danger">Keluar</button></form>
    </Dialog>
  );
}
