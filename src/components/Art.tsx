// Ilustrasi digambar langsung sebagai SVG: tajam di semua layar dan tanpa file tambahan.

/** Celengan ayam. Setiap `drops` bertambah, koinnya jatuh ke lubang celengan. */
export function Celengan({ drops }: { drops: number }) {
  return (
    <svg className="celengan" viewBox="0 0 330 262" aria-hidden>
      <ellipse cx="172" cy="244" rx="120" ry="12" fill="#142a8f" />
      <g key={drops} className={drops ? "coin drop" : "coin"}>
        <circle cx="197" cy="40" r="23" fill="#f2a900" />
        <circle cx="197" cy="37" r="23" fill="#ffd84d" />
        <circle cx="197" cy="37" r="16" fill="none" stroke="#f2a900" strokeWidth="3" />
        <text x="197" y="43" textAnchor="middle" fontSize="15" fontWeight="700" fill="#b97900">Rp</text>
      </g>
      <path d="M128 208h92l12 34H116z" fill="#c9431f" />
      {/* ekor */}
      <path d="M236 128c-4-52 26-88 72-92-10 18-8 30-14 48 12-2 20 0 28 6-20 10-22 60-58 78z" fill="#17996a" />
      <path d="M244 134c2-38 20-62 46-74-6 24-4 60-34 90z" fill="#ffd84d" />
      {/* jengger dan pial */}
      <path d="M80 46c-8-22 8-30 16-18 0-20 20-20 21-3 9-12 25-2 14 21z" fill="#e5342b" />
      <path d="M66 86c-12 8-12 30 0 32 12-2 14-22 6-32z" fill="#e5342b" />
      <path d="M69 62 40 76l29 12z" fill="#ffd84d" />
      {/* badan */}
      <path d="M66 84c-4-28 12-50 40-50 32 0 46 26 56 62 20 14 52 14 72 0 12-6 34-2 40 24 0 62-42 100-102 100-62 0-102-36-106-84-1-18 2-34 0-52z" fill="#ff8a3d" />
      <path d="M67 140c6 46 44 80 105 80 50 0 88-28 99-72-26 34-60 48-104 46-46-2-78-18-100-54z" fill="#e86a1f" />
      {/* lubang koin */}
      <rect x="174" y="101" width="46" height="8" rx="4" fill="#7a2c0c" />
      {/* sayap */}
      <path d="M142 136c30-14 74-12 98 6-6 6-14 9-22 10 2 6 0 8-4 12-8 2-14 2-20 0-2 6-8 10-16 10-22-2-36-18-36-38z" fill="#2546d2" />
      <path d="M158 142c20-6 42-5 58 2M164 154c12-3 22-3 32 0" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" />
      {/* lukisan bunga dan titik */}
      <g fill="#fff">
        <circle cx="104" cy="126" r="7" /><circle cx="117" cy="135" r="7" /><circle cx="112" cy="150" r="7" />
        <circle cx="96" cy="150" r="7" /><circle cx="91" cy="135" r="7" />
        <circle cx="126" cy="186" r="4" /><circle cx="146" cy="196" r="4" /><circle cx="168" cy="200" r="4" />
        <circle cx="190" cy="198" r="4" /><circle cx="212" cy="191" r="4" /><circle cx="231" cy="179" r="4" />
      </g>
      <circle cx="104" cy="139" r="7" fill="#e5342b" />
      <path d="M84 104c18 8 44 6 62-6" stroke="#ffd84d" strokeWidth="6" strokeLinecap="round" fill="none" />
      {/* mata dan pipi */}
      <circle cx="94" cy="66" r="9" fill="#fff" /><circle cx="92" cy="67" r="5.5" fill="#1b2036" />
      <circle cx="90" cy="65" r="1.8" fill="#fff" /><circle cx="108" cy="82" r="6" fill="#ff6a4d" />
    </svg>
  );
}

/** Kopi dan struk kosong untuk bulan yang belum ada catatannya. */
export function EmptyArt() {
  return (
    <svg className="empty-art" viewBox="0 0 260 180" aria-hidden>
      <ellipse cx="130" cy="164" rx="112" ry="10" fill="var(--rule)" />
      <g transform="rotate(7 184 96)">
        <path d="M144 28h80v128l-10-8-10 8-10-8-10 8-10-8-10 8-10-8-10 8z" fill="#fff" stroke="#c4cde8" strokeWidth="2" />
        <path d="M158 50h36M158 68h52M158 86h44M158 104h52" stroke="#c4cde8" strokeWidth="6" strokeLinecap="round" />
        <path d="M158 126h52" stroke="#2546d2" strokeWidth="8" strokeLinecap="round" />
      </g>
      <path d="M72 46c-10-12 10-18 0-32M94 46c-10-12 10-18 0-32" stroke="var(--muted)" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M112 78h14c22 0 22 42-4 42h-14" fill="none" stroke="#a9b8ee" strokeWidth="9" />
      <path d="M46 60h74l-8 98H54z" fill="#dfe6fb" /><path d="M48 80h70l-6 78H54z" fill="#6b3a1e" />
      <path d="M48 80h70l-1 12H49z" fill="#a8683c" />
      <ellipse cx="83" cy="160" rx="50" ry="7" fill="#ff8a3d" />
    </svg>
  );
}

/** Deretan warung di bagian bawah halaman. */
export function Street() {
  const awning = ["#e5342b", "#fff", "#e5342b", "#fff", "#e5342b", "#fff", "#e5342b", "#fff"];
  const flags = ["#e5342b", "#ffd84d", "#17996a", "#2546d2", "#ff8a3d"];
  return (
    <svg className="street" viewBox="0 0 1080 230" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <path d="M0 210V150l60-34 60 34v-22h90v30l70-42 80 42v52zM720 210v-66l70-38 70 38v-30h100v36l60-34 60 34v60z" fill="var(--far)" />
      {/* umbul-umbul */}
      <path d="M90 60Q300 118 510 54Q760 122 1000 58" fill="none" stroke="var(--muted)" strokeWidth="2" />
      {[150, 210, 270, 330, 390, 450, 580, 640, 700, 760, 820, 880, 940].map((x, i) => {
        const left = x < 510;
        const t = left ? (x - 90) / 420 : (x - 510) / 490;
        const [a, b, c] = left ? [60, 118, 54] : [54, 122, 58];
        const y = (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c;
        return <path key={x} d={`M${x - 11} ${y}h22l-11 22z`} fill={flags[i % flags.length]} />;
      })}
      {/* pohon */}
      {[[368, 0.9], [712, 1.15], [70, 1.1], [1010, 1]].map(([x, s]) => (
        <g key={x} transform={`translate(${x} 210) scale(${s})`}>
          <path d="M-5 0v-60h10V0z" fill="#8a4f2a" />
          <circle cx="0" cy="-78" r="30" fill="#17996a" /><circle cx="-20" cy="-60" r="20" fill="#17996a" />
          <circle cx="20" cy="-60" r="20" fill="#0f7d55" />
        </g>
      ))}
      {/* warung */}
      <path d="M424 104h232v106H424z" fill="#ffd84d" />
      <path d="M440 134h132v46H440z" fill="#1b2036" />
      <path d="M592 134h48v76h-48z" fill="#2546d2" /><circle cx="600" cy="174" r="3" fill="#ffd84d" />
      <path d="M432 180h148v10H432z" fill="#c9431f" />
      {[454, 480, 506].map((x, i) => (
        <g key={x}><rect x={x} y="156" width="18" height="24" rx="4" fill={["#ff8a3d", "#a9b8ee", "#5fd19c"][i]} /><rect x={x + 1} y="151" width="16" height="6" rx="2" fill="#fff" /></g>
      ))}
      <path d="M534 134v14M552 134v20" stroke="#fff" strokeWidth="2" /><circle cx="534" cy="152" r="5" fill="#e5342b" /><circle cx="552" cy="158" r="5" fill="#ffd84d" />
      {awning.map((c, i) => <path key={i} d={`M${412 + i * 32} 96h32v22a16 14 0 0 1-32 0z`} fill={c} />)}
      <rect x="474" y="66" width="132" height="30" rx="6" fill="#2546d2" />
      <text x="540" y="87" textAnchor="middle" fontSize="16" fontWeight="700" fill="#fff" letterSpacing="2">WARUNG</text>
      {/* gerobak */}
      <path d="M214 98h10v70h-10zM290 98h10v70h-10z" fill="#8a4f2a" />
      <path d="M198 98l12-22h94l12 22z" fill="#17996a" />
      <path d="M206 142h102v46H206z" fill="#ff8a3d" /><path d="M216 152h50v26h-50z" fill="#fff" />
      <text x="241" y="170" textAnchor="middle" fontSize="12" fontWeight="700" fill="#e5342b">BAKSO</text>
      <path d="M270 124h28v18h-28z" fill="#c4cde8" /><path d="M308 150h22" stroke="#8a4f2a" strokeWidth="6" strokeLinecap="round" />
      <circle cx="232" cy="194" r="16" fill="#1b2036" /><circle cx="232" cy="194" r="7" fill="#c4cde8" />
      <circle cx="286" cy="194" r="16" fill="#1b2036" /><circle cx="286" cy="194" r="7" fill="#c4cde8" />
      {/* motor */}
      <g transform="translate(792 0)">
        <circle cx="20" cy="194" r="16" fill="#1b2036" /><circle cx="20" cy="194" r="6" fill="#c4cde8" />
        <circle cx="100" cy="194" r="16" fill="#1b2036" /><circle cx="100" cy="194" r="6" fill="#c4cde8" />
        <path d="M6 172c4-14 20-18 40-16l8 22h18l12-44h10l12 46-14 2-6-16-8 28H40c0-14-14-22-34-22z" fill="#e5342b" />
        <path d="M14 150h40c4 0 4 9 0 9H14z" fill="#1b2036" /><path d="M78 132h20" stroke="#1b2036" strokeWidth="5" strokeLinecap="round" />
        <path d="M4 120h32v30H4z" fill="#17996a" />
      </g>
      <path d="M0 209h1080v21H0z" fill="var(--ground)" />
    </svg>
  );
}
