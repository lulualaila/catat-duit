import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Celengan, Street } from "@/components/Art";
import { LoginForm } from "@/components/LoginForm";
import { getAccount, hasAccount } from "@/lib/auth";

export const metadata: Metadata = { title: "Masuk · Catat Duit" };

export default function Page() {
  return (
    <div className="login">
      <main>
        <div className="login-art kawung"><b>Catat Duit</b><Celengan drops={0} /></div>
        <Suspense fallback={<p className="login-form empty">Sebentar…</p>}><Form /></Suspense>
      </main>
      <Street />
    </div>
  );
}

async function Form() {
  if (await getAccount()) redirect("/");
  return <LoginForm isNew={!(await hasAccount())} />;
}
