import "server-only";
import path from "node:path";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";
import type { BudgetedCategory, PocketBalance, Transaction, Transfer } from "./data";
import { monthLabel, rupiah, shortDay } from "./format";

export type Report = {
  month: string;
  categories: BudgetedCategory[];
  items: Transaction[];
  transfers: Transfer[];
  /** Semua kantong, dengan saldo akhir bulan laporan. */
  pockets: PocketBalance[];
  /** Kantong yang dilaporkan, atau null untuk semua. */
  pocketId: number | null;
};

const pocketName = (report: Report, id: number) => report.pockets.find((p) => p.id === id)?.name ?? "";
const shown = (report: Report) => report.pockets.filter((p) => report.pocketId === null || p.id === report.pocketId);
const title = (report: Report) =>
  `${monthLabel(report.month)}${report.pocketId === null ? "" : `, ${pocketName(report, report.pocketId)}`}`;

function summarize({ categories, items }: Report) {
  const totals = new Map<number, number>();
  for (const t of items) totals.set(t.categoryId, (totals.get(t.categoryId) ?? 0) + t.amount);
  const rows = categories
    .filter((c) => totals.has(c.id))
    .map((c) => ({ ...c, total: totals.get(c.id)! }))
    .sort((a, b) => b.total - a.total);
  const sum = (kind: string) => rows.filter((r) => r.kind === kind).reduce((n, r) => n + r.total, 0);
  return { rows, expense: sum("expense"), income: sum("income") };
}

const kindLabel = (kind: string) => (kind === "income" ? "Pemasukan" : "Pengeluaran");

export async function toExcel(report: Report): Promise<Uint8Array<ArrayBuffer>> {
  const { rows, expense, income } = summarize(report);
  const byId = new Map(report.categories.map((c) => [c.id, c]));
  const items = [...report.items].reverse();
  const book = new ExcelJS.Workbook();
  const money = '"Rp"#,##0;-"Rp"#,##0';
  const header = (row: ExcelJS.Row) => row.eachCell((cell) => {
    cell.font = { name: "Poppins", bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF2546D2" } };
  });

  const list = book.addWorksheet("Transaksi", { views: [{ state: "frozen", ySplit: 1 }] });
  list.columns = [
    { header: "Tanggal", key: "date", width: 14, style: { numFmt: "dd/mm/yyyy", alignment: { horizontal: "left" } } },
    { header: "Keterangan", key: "note", width: 36 },
    { header: "Kategori", key: "category", width: 20 },
    { header: "Jenis", key: "kind", width: 16 },
    { header: "Nominal", key: "amount", width: 18, style: { numFmt: money } },
    { header: "Kantong", key: "pocket", width: 20 },
  ];
  for (const t of items) {
    const c = byId.get(t.categoryId)!;
    list.addRow({ date: new Date(`${t.date}T00:00:00Z`), note: t.note, category: c.name, kind: kindLabel(c.kind), amount: t.amount, pocket: pocketName(report, t.pocketId) });
  }
  header(list.getRow(1));
  list.autoFilter = "A1:F1";

  const last = Math.max(2, items.length + 1);
  const recap = book.addWorksheet("Ringkasan");
  recap.columns = [{ width: 24 }, { width: 16 }, { width: 18 }, { width: 18 }];
  recap.getColumn(3).numFmt = money;
  recap.getColumn(4).numFmt = money;
  recap.addRow([`Catat Duit, ${title(report)}`]).font = { bold: true, size: 14 };
  recap.addRow([]);
  // Memakai rumus supaya ikut berubah kalau baris transaksinya diedit di Excel.
  const byKind = (kind: string, result: number) =>
    ({ formula: `SUMIFS(Transaksi!E2:E${last},Transaksi!D2:D${last},"${kind}")`, result });
  recap.addRow(["Pemasukan", null, byKind("Pemasukan", income)]);
  recap.addRow(["Pengeluaran", null, byKind("Pengeluaran", expense)]);
  recap.addRow(["Selisih", null, { formula: "C3-C4", result: income - expense }]).font = { bold: true };
  recap.addRow([]);
  header(recap.addRow(["Kategori", "Jenis", "Total", "Budget"]));
  for (const r of rows) {
    const n = recap.rowCount + 1;
    recap.addRow([r.name, kindLabel(r.kind), {
      formula: `SUMIFS(Transaksi!E2:E${last},Transaksi!C2:C${last},A${n})`, result: r.total,
    }, r.budget]);
  }

  const pockets = book.addWorksheet("Kantong");
  pockets.columns = [{ header: "Kantong", width: 24 }, { header: `Saldo akhir ${monthLabel(report.month)}`, width: 32 }, { header: "Target", width: 18 }];
  for (const n of [2, 3]) pockets.getColumn(n).numFmt = money;
  for (const p of shown(report)) pockets.addRow([p.name, p.balance, p.target]);
  header(pockets.getRow(1));
  if (report.transfers.length > 0) {
    const moves = book.addWorksheet("Pindahan");
    moves.columns = [
      { header: "Tanggal", width: 14, style: { numFmt: "dd/mm/yyyy", alignment: { horizontal: "left" } } },
      { header: "Dari", width: 22 }, { header: "Ke", width: 22 }, { header: "Nominal", width: 18, style: { numFmt: money } },
    ];
    for (const t of [...report.transfers].reverse()) {
      moves.addRow([new Date(`${t.date}T00:00:00Z`), pocketName(report, t.fromId), pocketName(report, t.toId), t.amount]);
    }
    header(moves.getRow(1));
  }
  return new Uint8Array(await book.xlsx.writeBuffer());
}

export async function toPdf(report: Report): Promise<Uint8Array<ArrayBuffer>> {
  const { rows, expense, income } = summarize(report);
  const byId = new Map(report.categories.map((c) => [c.id, c]));
  const font = (weight: number) => path.join(process.cwd(), "assets/fonts", `poppins-latin-${weight}-normal.woff`);
  // Poppins tidak punya emoji; tanpa ini yang tercetak kotak kosong.
  const clean = (s: string) => s.replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, "").replace(/\s+/g, " ").trim() || "(emoji)";
  const doc = new PDFDocument({
    size: "A4", bufferPages: true, font: font(400),
    margins: { top: 48, bottom: 40, left: 48, right: 48 },
    info: { Title: `Catat Duit ${monthLabel(report.month)}` },
  });
  const chunks: Buffer[] = [];
  const done = new Promise<void>((resolve, reject) => {
    doc.on("data", (c: Buffer) => chunks.push(c)).on("end", resolve).on("error", reject);
  });
  doc.registerFont("regular", font(400)).registerFont("semi", font(600)).registerFont("bold", font(700));

  const L = 48, W = doc.page.width - 96, R = L + W;
  const INK = "#1b2036", MUTED = "#5b6380", RULE = "#d5dcee", PEN = "#2546d2";
  const text = (s: string, x: number, y: number, o: {
    font?: string; size?: number; color?: string; width?: number; align?: "left" | "right";
  } = {}) => {
    const size = o.size ?? 10;
    doc.font(o.font ?? "regular").fontSize(size).fillColor(o.color ?? INK)
      .text(s, x, y, { width: o.width ?? W, height: size * 1.5, ellipsis: true, align: o.align });
  };

  doc.rect(0, 0, doc.page.width, 110).fill(PEN);
  text("Catat Duit", L, 32, { font: "bold", size: 22, color: "#ffffff" });
  text(`Laporan ${title(report)}`, L, 64, { size: 12, color: "#ffffff" });

  let y = 134;
  ([["Keluar", expense], ["Masuk", income], ["Selisih", income - expense]] as const).forEach(([label, n], i) => {
    const x = L + (W / 3) * i;
    text(label, x, y, { color: MUTED, width: W / 3 - 8 });
    text(rupiah(n), x, y + 15, { font: "bold", size: 15, width: W / 3 - 8 });
  });
  y += 62;

  const ensure = (space: number, onBreak?: () => void) => {
    if (y + space <= doc.page.height - 60) return;
    doc.addPage();
    y = 48;
    onBreak?.();
  };
  const heading = (s: string) => { ensure(70); text(s, L, y, { font: "bold", size: 13 }); y += 26; };

  const spending = rows.filter((r) => r.kind === "expense");
  if (spending.length > 0) {
    heading("Pengeluaran per kategori");
    for (const r of spending) {
      ensure(22);
      text(clean(r.name), L, y, { width: 130 });
      doc.roundedRect(L + 140, y + 4, Math.max(3, (W - 260) * (r.total / spending[0].total)), 7, 2).fill(PEN);
      text(rupiah(r.total), R - 110, y, { font: "semi", width: 110, align: "right" });
      y += 22;
    }
    y += 16;
  }

  heading("Saldo kantong akhir bulan");
  for (const p of shown(report)) {
    ensure(22);
    text(clean(p.name), L, y, { width: 200 });
    if (p.target) text(`Target ${rupiah(p.target)}`, L + 210, y, { color: MUTED, width: 170 });
    text(rupiah(p.balance), R - 110, y, { font: "semi", width: 110, align: "right" });
    y += 22;
  }
  y += 16;
  if (report.transfers.length > 0) {
    heading("Pindah antar kantong");
    for (const t of [...report.transfers].reverse()) {
      ensure(22);
      text(shortDay(t.date), L, y, { width: 58 });
      text(clean(`${pocketName(report, t.fromId)} ke ${pocketName(report, t.toId)}`), L + 62, y, { width: 310 });
      text(rupiah(t.amount), R - 110, y, { font: "semi", width: 110, align: "right" });
      y += 22;
    }
    y += 16;
  }

  heading("Transaksi");
  const cols = () => {
    text("Tanggal", L, y, { color: MUTED, size: 9 });
    text("Keterangan", L + 62, y, { color: MUTED, size: 9, width: 130 });
    text("Kategori", L + 200, y, { color: MUTED, size: 9, width: 95 });
    text("Kantong", L + 300, y, { color: MUTED, size: 9, width: 90 });
    text("Nominal", R - 110, y, { color: MUTED, size: 9, width: 110, align: "right" });
    y += 18;
  };
  cols();
  if (report.items.length === 0) text("Belum ada transaksi di bulan ini.", L, y, { color: MUTED });
  for (const t of [...report.items].reverse()) {
    ensure(23, cols);
    const c = byId.get(t.categoryId)!;
    doc.moveTo(L, y - 3).lineTo(R, y - 3).lineWidth(0.5).stroke(RULE);
    text(shortDay(t.date), L, y + 1, { width: 58 });
    text(clean(t.note), L + 62, y + 1, { width: 130 });
    text(clean(c.name), L + 200, y + 1, { color: MUTED, width: 95 });
    text(clean(pocketName(report, t.pocketId)), L + 300, y + 1, { color: MUTED, width: 90 });
    text(`${c.kind === "income" ? "+" : ""}${rupiah(t.amount)}`, R - 110, y + 1, {
      font: "semi", width: 110, align: "right", color: c.kind === "income" ? "#0b7247" : INK,
    });
    y += 23;
  }

  const { count } = doc.bufferedPageRange();
  for (let i = 0; i < count; i++) {
    doc.switchToPage(i);
    doc.page.margins.bottom = 0; // supaya nomor halaman tidak memicu halaman baru
    text(`Halaman ${i + 1} dari ${count}`, L, doc.page.height - 36, { size: 8, color: MUTED, align: "right" });
  }
  doc.end();
  await done;
  return new Uint8Array(Buffer.concat(chunks));
}
