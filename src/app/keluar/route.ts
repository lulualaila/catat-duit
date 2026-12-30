import { endSession } from "@/lib/auth";

// Lewat form biasa, bukan navigasi di browser, supaya halaman yang sudah terbuka ikut terbuang.
export async function POST() {
  await endSession();
  return new Response(null, { status: 303, headers: { Location: `${process.env.BASE_PATH ?? ""}/masuk` } });
}
