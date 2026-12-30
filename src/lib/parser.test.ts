import { test } from "node:test";
import assert from "node:assert/strict";
import { categorize, parseEntry, parseOne, splitEntries, type Category } from "./parser.ts";
import { defaultCategories } from "./default-categories.ts";

const cats: Category[] = defaultCategories.map((c, i) => ({ ...c, id: i + 1 }));
const TODAY = "2026-12-24";
const name = (id: number) => cats.find((c) => c.id === id)!.name;
function parse(s: string, today = TODAY) {
  const r = parseOne(s, cats, [], today);
  assert.ok(r.ok, `${s}: ${r.ok ? "" : r.error}`);
  return r.value;
}

test("nominal", () => {
  const cases: [string, number][] = [
    ["kopi 18rb", 18000], ["kopi 18 ribu", 18000], ["kopi 18k", 18000], ["kopi 18.000", 18000],
    ["kopi Rp18.000", 18000], ["kopi rp 18000", 18000], ["kopi 18000", 18000], ["18rb kopi", 18000],
    ["gajian 5jt", 5_000_000], ["gajian 5,5 juta", 5_500_000], ["gajian 1.25jt", 1_250_000],
    ["laptop 1.250jt", 1_250_000], ["laptop 1.500rb", 1_500_000], ["kos 1jt 500rb", 1_500_000],
    ["kopi 2 36000", 36000], ["2 kopi 36rb", 36000], ["laptop 12.500.000", 12_500_000],
    ["kopi 2,5rb", 2500], ["parkir 500", 500], ["jajan 20rban", 20000],
  ];
  for (const [s, n] of cases) assert.equal(parse(s).amount, n, s);
});

test("kategori", () => {
  const cases: [string, string][] = [
    ["kopi 18rb", "Makan & Minum"], ["bensin 30rb", "Transportasi"], ["gajian 5jt", "Gaji"],
    ["grab ke kampus 15rb", "Transportasi"], ["grab food 40rb", "Makan & Minum"],
    ["token listrik 100rb", "Tagihan"], ["bayar kos 900rb", "Tempat Tinggal"],
    ["bensn 30rb", "Transportasi"], ["dapet dari om 100rb", "Pemasukan Lain"],
    ["print skripsi 25rb", "Pendidikan"],
  ];
  for (const [s, c] of cases) assert.equal(name(parse(s).categoryId), c, s);
  const unknown = parse("blabla 10rb");
  assert.equal(name(unknown.categoryId), "Lainnya");
  assert.equal(unknown.matched, false);
  assert.equal(parse("laptop bekas 10rb").matched, false);
  assert.equal(parse("pertamak 10rb").matched, true);
  // "teh" tidak boleh cocok di tengah kata lain
  assert.equal(parse("tehnisi 10rb").matched, false);
});

test("tanggal", () => {
  const cases: [string, string][] = [
    ["kopi 18rb", TODAY], ["kopi 18rb kemarin", "2026-12-23"], ["kopi kemarin lusa 18rb", "2026-12-22"],
    ["kopi 18rb 3 hari lalu", "2026-12-21"], ["kopi 18rb tgl 5", "2026-12-05"],
    ["kopi 18rb tgl 28", "2026-11-28"], ["kopi 18rb 5/12", "2026-12-05"],
    ["kopi 18rb 30/12", "2025-12-30"], ["kopi 18rb 5 des", "2026-12-05"], ["kopi 1/2/2026 18rb", "2026-02-01"],
  ];
  for (const [s, d] of cases) {
    const p = parse(s);
    assert.equal(p.date, d, s);
    assert.equal(p.amount, 18000, s);
    assert.equal(p.note, "kopi", s);
  }
  assert.equal(parse("kopi 18rb tgl 31", "2027-01-02").date, "2026-12-31");
  assert.equal(parse("kopi 18rb kemarin", "2027-01-01").date, "2026-12-31");
});

test("input yang belum lengkap ditolak dengan pesan", () => {
  for (const s of ["kopi", "18rb", "kopi 2", "kopi 18rb roti 10rb", ""]) {
    assert.equal(parseOne(s, cats, [], TODAY).ok, false, s);
  }
});

test("beberapa transaksi sekaligus", () => {
  assert.deepEqual(splitEntries("kopi 18rb, parkir 2rb\nkos 1,5jt"), ["kopi 18rb", "parkir 2rb", "kos 1,5jt"]);
});

test("koreksi pengguna mengalahkan kata kunci", () => {
  const hiburan = cats.find((c) => c.name === "Hiburan")!.id;
  const rules = [{ phrase: "kopi", categoryId: hiburan }];
  assert.equal(categorize("Kopi susu", cats, rules).categoryId, hiburan);
  assert.equal(name(categorize("nasi", cats, rules).categoryId), "Makan & Minum");
});

test("kantong", () => {
  const pockets = [
    { id: 1, name: "Sangu Kuliah", emoji: "", isMain: true },
    { id: 2, name: "Tabungan", emoji: "", isMain: false },
    { id: 3, name: "Dana Darurat", emoji: "", isMain: false },
  ];
  const entry = (s: string, pocketId = 1) => {
    const r = parseEntry(s, { categories: cats, rules: [], pockets, pocketId, today: TODAY });
    assert.ok(r.ok, `${s}: ${r.ok ? "" : r.error}`);
    return r.value;
  };
  const bought: [string, number, string][] = [
    ["kopi 18rb", 1, "kopi"], ["laptop 5jt pakai tabungan", 2, "laptop"], ["obat 50rb dari dana darurat", 3, "obat"],
    ["gajian 5jt ke tabungan", 2, "gajian"], ["ojek ke kuliah 15rb", 1, "ojek ke kuliah"],
    ["transfer 50rb ke ibu", 1, "transfer ke ibu"], ["sangu dari ibu 500rb", 1, "sangu dari ibu"],
    ["tabung gas 22rb", 1, "tabung gas"],
  ];
  for (const [s, pocket, note] of bought) {
    const e = entry(s);
    assert.ok(e.type === "transaction", s);
    assert.deepEqual([e.pocketId, e.note], [pocket, note], s);
  }
  assert.equal((entry("kopi 18rb", 2) as { pocketId: number }).pocketId, 2);
  const moved: [string, number, number, number][] = [
    ["nabung 100rb", 1, 1, 2], ["nabung 100rb", 2, 1, 2], ["pindah 50rb dari tabungan ke sangu", 1, 2, 1],
    ["pindahin 50rb ke dana darurat kemarin", 1, 1, 3], ["nabung 20rb ke dana darurat", 1, 1, 3],
    ["pindah 50rb dari tabungan", 1, 2, 1], ["transfer 50rb ke dompet tabungan", 1, 1, 2],
  ];
  for (const [s, open, from, to] of moved) {
    const e = entry(s, open);
    assert.ok(e.type === "transfer", s);
    assert.deepEqual([e.fromId, e.toId], [from, to], s);
  }
  const same = parseEntry("pindah 5rb dari tabungan ke tabungan", { categories: cats, rules: [], pockets, pocketId: 1, today: TODAY });
  assert.equal(same.ok, false);
});
