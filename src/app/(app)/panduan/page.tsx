import type { Metadata } from "next";
import Link from "next/link";
import { Celengan } from "@/components/Art";
import { requireLogin } from "@/lib/auth";
import { pageUrl } from "@/lib/format";
import { groups } from "@/lib/guide";

export const metadata: Metadata = { title: "Panduan · Catat Duit" };

const parts = [
  { text: "kopi susu", label: "Beli apa", tip: "Kategorinya ditebak dari sini", tint: 0 },
  { text: "18rb", label: "Berapa", tip: "Bisa juga 18k, 18.000, atau 1,5jt", tint: 1 },
  { text: "kemarin", label: "Kapan", tip: "Kosongkan kalau hari ini", tint: 3 },
  { text: "pakai tabungan", label: "Dari mana", tip: "Kosongkan kalau dari kantong utama", tint: 2 },
];

export default async function Page() {
  await requireLogin();
  return (
    <div className="guide">
      <section className="guide-hero kawung">
        <h1>Nyatet duit semudah chat ke teman</h1>
        <p>Ketik apa yang kamu beli dan harganya. Sisanya diisi sendiri.</p>
        <Celengan drops={0} />
      </section>

      <section className="anatomy panel">
        <h2>Satu kalimat, semuanya kebaca</h2>
        <ol>
          {parts.map((p) => (
            <li key={p.label} className={`tint-${p.tint}`}><b>{p.text}</b><span><strong>{p.label}</strong>{p.tip}</span></li>
          ))}
        </ol>
        <p className="hint">Yang wajib cuma dua yang pertama. Urutannya bebas.</p>
      </section>

      <section>
        <h2>Tinggal tiru</h2>
        <p className="hint">Ketuk salah satu untuk mencobanya. Belum tersimpan sebelum kamu tekan Catat.</p>
        <div className="examples">
          {groups.map((g) => (
            <div key={g.title} className={`tint-${g.tint}`}>
              <h3>{g.title}</h3>
              <ul>
                {g.examples.map((e) => (
                  <li key={e.text}>
                    <Link href={pageUrl("/", { ketik: e.text })} prefetch={false}>
                      <span className="bubble">{e.text}</span>
                      <b>{e.result}</b><small>{e.detail}</small>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2>Yang lain di aplikasi ini</h2>
        <ul className="tour">
          <li>
            <PocketsArt />
            <div><h3>Pisahkan uang pakai kantong</h3>
              <p>Ketuk kantong di Beranda, lalu Atur, untuk mengisi saldo awal dan target. Selama kantongnya terbuka, catatan baru masuk ke situ. Ketuk lagi untuk menutup.</p>
              <Link href="/">Buka Beranda</Link></div>
          </li>
          <li>
            <CalendarArt />
            <div><h3>Lihat hari paling boros</h3>
              <p>Di Riwayat, ketuk tanggal untuk melihat isinya. Ketuk nama bulannya untuk loncat ke bulan lain.</p>
              <Link href="/riwayat">Buka Riwayat</Link></div>
          </li>
          <li>
            <FixArt />
            <div><h3>Salah kategori? Betulkan sekali</h3>
              <p>Ketuk transaksinya, ganti kategorinya, lalu Simpan. Berikutnya kata yang sama langsung masuk ke kategori yang benar.</p>
              <Link href="/riwayat">Pilih transaksi</Link></div>
          </li>
          <li>
            <ReportArt />
            <div><h3>Pasang budget, unduh laporan</h3>
              <p>Di Laporan, ketuk kategori untuk memberi budget bulanan. Di bagian bawah ada unduhan PDF dan Excel.</p>
              <Link href="/laporan">Buka Laporan</Link></div>
          </li>
        </ul>
      </section>

      <section className="install">
        <PhoneArt />
        <div>
          <h2>Pasang di HP</h2>
          <p><b>Android:</b> buka di Chrome, ketuk titik tiga, lalu Tambahkan ke layar utama.</p>
          <p><b>iPhone:</b> buka di Safari, ketuk tombol Bagikan, lalu Tambah ke Layar Utama.</p>
        </div>
      </section>
    </div>
  );
}

const art = { viewBox: "0 0 200 130", "aria-hidden": true } as const;

function PocketsArt() {
  return (
    <svg {...art}>
      {[[14, "#ffb583", "#e86a1f"], [106, "#86dcb2", "#17996a"]].map(([x, fill, line], i) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <circle cx="40" cy={i ? 34 : 26} r="19" fill="#ffd84d" stroke="#f2a900" strokeWidth="3" />
          <path d="M0 44h80v44a28 28 0 0 1-28 28H28A28 28 0 0 1 0 88z" fill={String(fill)} />
          <path d="M7 58h66v29a22 22 0 0 1-22 22H29A22 22 0 0 1 7 87z" fill="none" stroke={String(line)} strokeWidth="2.5" strokeDasharray="6 5" />
        </g>
      ))}
    </svg>
  );
}
function CalendarArt() {
  const heat = [0, 1, 0, 2, 0, 1, 3, 0, 1, 0, 1, 2, 0, 0, 1];
  return (
    <svg {...art}>
      <rect x="30" y="16" width="140" height="106" rx="14" fill="#fff" /><path d="M30 44V30a14 14 0 0 1 14-14h112a14 14 0 0 1 14 14v14z" fill="#2546d2" />
      {[56, 86, 114, 144].map((x) => <rect key={x} x={x - 3} y="8" width="6" height="18" rx="3" fill="#ffd84d" />)}
      {heat.map((h, i) => (
        <rect key={i} x={42 + (i % 5) * 24} y={52 + Math.floor(i / 5) * 22} width="20" height="17" rx="5" fill={["#e6e9f3", "#c8d1f4", "#8fa1ea", "#2546d2"][h]} />
      ))}
    </svg>
  );
}
function FixArt() {
  return (
    <svg {...art}>
      <rect x="18" y="14" width="128" height="42" rx="14" fill="#fff" /><rect x="54" y="74" width="128" height="42" rx="14" fill="#fff" />
      <rect x="26" y="22" width="26" height="26" rx="8" fill="#ffb9c6" /><path d="M33 29l12 12M45 29L33 41" stroke="#bd2c1c" strokeWidth="4" strokeLinecap="round" />
      <rect x="62" y="82" width="26" height="26" rx="8" fill="#86dcb2" /><path d="M69 96l5 5 9-11" fill="none" stroke="#0b7247" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M62 35h66M98 95h66" stroke="#c4cde8" strokeWidth="8" strokeLinecap="round" />
      <path d="M158 34c18 0 20 14 20 26M170 52l8 9 8-9" fill="none" stroke="#2546d2" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function ReportArt() {
  return (
    <svg {...art}>
      <path d="M52 10h72l26 26v84a8 8 0 0 1-8 8H52a8 8 0 0 1-8-8V18a8 8 0 0 1 8-8z" fill="#fff" /><path d="M124 10l26 26h-26z" fill="#c4cde8" />
      <path d="M60 32h40M60 46h26" stroke="#c4cde8" strokeWidth="7" strokeLinecap="round" />
      {[[62, 28, "#ffd84d"], [84, 46, "#ff8a3d"], [106, 20, "#17996a"], [128, 36, "#2546d2"]].map(([x, h, c]) => (
        <rect key={x} x={Number(x) - 4} y={114 - Number(h)} width="15" height={h} rx="4" fill={String(c)} />
      ))}
    </svg>
  );
}
function PhoneArt() {
  return (
    <svg viewBox="0 0 120 150" aria-hidden>
      <rect x="22" y="6" width="76" height="138" rx="14" fill="#1b2036" /><rect x="28" y="14" width="64" height="122" rx="8" fill="#dfe6fb" />
      <rect x="44" y="50" width="32" height="32" rx="9" fill="#2546d2" /><circle cx="60" cy="66" r="9" fill="#ffd84d" />
      {[[36, 26, "#ffb583"], [54, 26, "#86dcb2"], [72, 26, "#ffb9c6"], [36, 100, "#b5c4ff"], [54, 100, "#ffe07a"], [72, 100, "#ffb583"]].map(([x, y, c]) => (
        <rect key={`${x}${y}`} x={x} y={y} width="13" height="13" rx="4" fill={String(c)} />
      ))}
    </svg>
  );
}
