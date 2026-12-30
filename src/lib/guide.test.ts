import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultCategories } from "./default-categories.ts";
import { rupiah } from "./format.ts";
import { groups } from "./guide.ts";
import { parseEntry, splitEntries } from "./parser.ts";

test("contoh di panduan", () => {
  const categories = defaultCategories.map((c, i) => ({ ...c, id: i + 1 }));
  const pockets = [
    { id: 1, name: "Sangu Kuliah", emoji: "🎓", isMain: true }, { id: 2, name: "Tabungan", emoji: "🐷", isMain: false },
  ];
  const parse = (text: string) => splitEntries(text).map((t) => {
    const r = parseEntry(t, { categories, rules: [], pockets, pocketId: 1, today: "2026-12-24" });
    assert.ok(r.ok, `${t}: ${r.ok ? "" : r.error}`);
    return r.value;
  });
  for (const { text, result, detail } of groups.flatMap((g) => g.examples)) {
    const [entry, ...more] = parse(text);
    if (result.startsWith("2 ")) { assert.equal(more.length, 1, text); continue; }
    const name = (id: number) => `${pockets[id - 1].emoji} ${pockets[id - 1].name}`;
    if (entry.type === "transfer") assert.ok(result.endsWith(name(entry.toId)), text);
    else if (result.startsWith("Dibayar")) assert.ok(result.endsWith(name(entry.pocketId)), text);
    else {
      const c = categories.find((c) => c.id === entry.categoryId)!;
      assert.equal(result, `${c.emoji} ${c.name}`, text);
    }
    const amount = detail.match(/Rp[\d.]+/)?.[0];
    if (amount) assert.equal(rupiah(entry.amount), amount, text);
  }
  assert.deepEqual(groups[1].examples.map((e) => parse(e.text)[0].date), ["2026-12-23", "2026-12-05", "2026-12-21"]);
});
