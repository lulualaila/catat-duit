import type { Metadata } from "next";
import { LoginScreen } from "@/components/LoginScreen";

export const metadata: Metadata = { title: "Daftar · Catat Duit" };

export default function Page() {
  return <LoginScreen isNew={true} />;
}
