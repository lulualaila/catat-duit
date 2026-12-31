import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Celengan, Street } from "@/components/Art";
import { LoginForm } from "@/components/LoginForm";
import { getAccount } from "@/lib/auth";

export function LoginScreen({ isNew }: { isNew: boolean }) {
  return (
    <div className="login">
      <main>
        <div className="login-art kawung"><b>Catat Duit</b><Celengan drops={0} /></div>
        <Suspense fallback={<p className="login-form empty">Sebentar…</p>}><Form isNew={isNew} /></Suspense>
      </main>
      <Street />
    </div>
  );
}

async function Form({ isNew }: { isNew: boolean }) {
  if (await getAccount()) redirect("/");
  return <LoginForm isNew={isNew} />;
}
