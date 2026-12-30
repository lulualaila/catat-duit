/** Contoh di halaman panduan. guide.test.ts memastikan hasilnya benar-benar begitu. */
export type Example = { text: string; result: string; detail: string };

export const groups: { title: string; tint: number; examples: Example[] }[] = [
  {
    title: "Sehari-hari", tint: 0, examples: [
      { text: "kopi 18rb", result: "🍜 Makan & Minum", detail: "Rp18.000" },
      { text: "bensin 30rb, parkir 2rb", result: "2 catatan sekaligus", detail: "Pisahkan dengan koma dan spasi" },
      { text: "gajian 5jt", result: "💼 Gaji", detail: "Uang masuk Rp5.000.000" },
    ],
  },
  {
    title: "Lupa nyatet", tint: 3, examples: [
      { text: "bakso 15rb kemarin", result: "🍜 Makan & Minum", detail: "Masuk ke tanggal kemarin" },
      { text: "kos 900rb tgl 5", result: "🏠 Tempat Tinggal", detail: "Masuk ke tanggal 5 terakhir" },
      { text: "print 10rb 3 hari lalu", result: "📚 Pendidikan", detail: "Masuk ke 3 hari lalu" },
    ],
  },
  {
    title: "Main kantong", tint: 2, examples: [
      { text: "nabung 100rb", result: "Pindah ke 🐷 Tabungan", detail: "Dari kantong utama" },
      { text: "laptop 5jt pakai tabungan", result: "Dibayar dari 🐷 Tabungan", detail: "Rp5.000.000" },
      { text: "pindah 50rb dari tabungan ke sangu", result: "Balik ke 🎓 Sangu Kuliah", detail: "Rp50.000" },
    ],
  },
];
