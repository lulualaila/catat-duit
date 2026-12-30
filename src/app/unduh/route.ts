import type { NextRequest } from "next/server";
import { getAccount } from "@/lib/auth";
import { getCategories, getPockets, getTransactions, getTransfers } from "@/lib/data";
import { isMonth, shiftMonth } from "@/lib/format";
import { toExcel, toPdf } from "@/lib/report";

const formats = {
  pdf: { build: toPdf, type: "application/pdf" },
  xlsx: { build: toExcel, type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
};

export async function GET(request: NextRequest) {
  if (!(await getAccount())) return new Response("Masuk dulu untuk mengunduh laporan.", { status: 401 });
  const month = request.nextUrl.searchParams.get("bulan");
  const format = request.nextUrl.searchParams.get("format");
  if (!isMonth(month) || (format !== "pdf" && format !== "xlsx")) {
    return new Response("Permintaan tidak valid.", { status: 400 });
  }
  const pockets = await getPockets(`${shiftMonth(month, 1)}-01`);
  const pocketId = pockets.find((p) => String(p.id) === request.nextUrl.searchParams.get("kantong"))?.id ?? null;
  const [categories, items, transfers] = await Promise.all([
    getCategories(), getTransactions(month, pocketId), getTransfers(month, pocketId),
  ]);
  const { build, type } = formats[format];
  return new Response(await build({ month, categories, items, transfers, pockets, pocketId }), {
    headers: {
      "Content-Type": type,
      "Content-Disposition": `attachment; filename="catat-duit-${month}.${format}"`,
      "Cache-Control": "no-store",
    },
  });
}
