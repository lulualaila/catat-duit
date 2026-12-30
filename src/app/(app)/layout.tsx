import { Suspense } from "react";
import { Street } from "@/components/Art";
import { Nav } from "@/components/Nav";
import { requireLogin } from "@/lib/auth";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<p className="empty opening">Membuka catatan…</p>}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

async function Shell({ children }: { children: React.ReactNode }) {
  const { name } = await requireLogin();
  return (
    <>
      <Nav name={name} base={process.env.BASE_PATH ?? ""} />
      <main>{children}</main>
      <Street />
    </>
  );
}
