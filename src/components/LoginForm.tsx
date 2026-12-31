"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { createAccount, login } from "@/app/masuk/actions";

export function LoginForm({ isNew }: { isNew: boolean }) {
  const [state, action, pending] = useActionState(isNew ? createAccount : login, {});
  const [name, setName] = useState("");
  const [visible, setVisible] = useState(false);
  return (
    <form action={action} className="login-form fields">
      <h1>{isNew ? "Kenalan dulu, yuk" : "Halo lagi!"}</h1>
      <p className="hint">{isNew ? "Bikin akun gratis. Catatanmu cuma bisa dibuka lewat akunmu." : "Masuk untuk buka catatanmu."}</p>
      <label htmlFor="l-name">Nama pengguna</label>
      <input id="l-name" name="username" value={name} onChange={(e) => setName(e.target.value)} minLength={isNew ? 3 : undefined}
        maxLength={isNew ? 20 : 30} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required autoFocus />
      <label htmlFor="l-pass">Password</label>
      <div className="reveal">
        <input id="l-pass" name="password" type={visible ? "text" : "password"} minLength={isNew ? 8 : undefined}
          autoComplete={isNew ? "new-password" : "current-password"} required />
        <button type="button" aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? "Tutupi" : "Lihat"}</button>
      </div>
      {isNew && <p className="hint">Minimal 8 karakter. Jangan pakai password yang sama dengan akun lain.</p>}
      {state.error && <p className="bad" role="alert">{state.error}</p>}
      <button className="primary" disabled={pending}>{pending ? "Sebentar…" : isNew ? "Daftar" : "Masuk"}</button>
      <p className="switch">
        {isNew ? "Sudah punya akun?" : "Baru di sini?"} <Link href={isNew ? "/masuk" : "/daftar"}>{isNew ? "Masuk" : "Daftar dulu"}</Link>
      </p>
    </form>
  );
}
