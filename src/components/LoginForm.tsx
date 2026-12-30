"use client";

import { useActionState, useState } from "react";
import { createAccount, login } from "@/app/masuk/actions";

export function LoginForm({ isNew }: { isNew: boolean }) {
  const [state, action, pending] = useActionState(isNew ? createAccount : login, {});
  const [name, setName] = useState("");
  const [visible, setVisible] = useState(false);
  return (
    <form action={action} className="login-form fields">
      <h1>{isNew ? "Kenalan dulu, yuk" : "Halo lagi!"}</h1>
      <p className="hint">{isNew ? "Buat password supaya cuma kamu yang bisa buka catatan ini." : "Masukkan password untuk buka catatanmu."}</p>
      {isNew
        ? <>
          <label htmlFor="l-name">Nama panggilan</label>
          <input id="l-name" name="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} autoComplete="nickname" required autoFocus />
        </>
        // Supaya pengelola password di browser tahu ini akun yang mana.
        : <input type="text" name="username" autoComplete="username" defaultValue="catat-duit" hidden readOnly />}
      <label htmlFor="l-pass">Password</label>
      <div className="reveal">
        <input id="l-pass" name="password" type={visible ? "text" : "password"} minLength={isNew ? 8 : undefined}
          autoComplete={isNew ? "new-password" : "current-password"} required autoFocus={!isNew} />
        <button type="button" aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? "Tutupi" : "Lihat"}</button>
      </div>
      {isNew && <p className="hint">Minimal 8 karakter. Jangan pakai password yang sama dengan akun lain.</p>}
      {state.error && <p className="bad" role="alert">{state.error}</p>}
      <button className="primary" disabled={pending}>{pending ? "Sebentar…" : isNew ? "Buat akun" : "Masuk"}</button>
    </form>
  );
}
