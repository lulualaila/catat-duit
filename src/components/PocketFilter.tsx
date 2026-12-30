import Link from "next/link";
import { pageUrl, type Path } from "@/lib/format";
import type { Pocket } from "@/lib/parser";

export function PocketFilter({ path, params, pockets, pocketId }: {
  path: Path; params: { bulan?: string; cari?: string }; pockets: Pocket[]; pocketId: number | null;
}) {
  if (pockets.length < 2) return null;
  const all = [{ id: null, label: "Semua kantong" }, ...pockets.map((p) => ({ id: p.id, label: `${p.emoji} ${p.name}` }))];
  return (
    <nav className="filter" aria-label="Pilih kantong">
      {all.map((p) => (
        <Link key={p.id} href={pageUrl(path, { ...params, kantong: p.id })} scroll={false}
          aria-current={p.id === pocketId ? "true" : undefined}>{p.label}</Link>
      ))}
    </nav>
  );
}
