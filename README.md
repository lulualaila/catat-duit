# Catat Duit

Pencatat keuangan pribadi biar engga lupa dan bingung duitnya kemana aja (kayak saya). Ketik `kopi 18rb`, lalu nominal, kategori, dan tanggalnya terisi sendiri.

| Ketik                               | Hasil                                 |
| ----------------------------------- | ------------------------------------- |
| `kopi 18rb`                       | Makan & Minum, Rp18.000, hari ini     |
| `bensin 30rb, parkir 2rb kemarin` | dua transaksi sekaligus               |
| `kos 1,5jt tgl 5`                 | Tempat Tinggal, tanggal 5 terakhir    |
| `gajian 5jt`                      | pemasukan                             |
| `nabung 100rb`                    | pindah dari kantong utama ke Tabungan |
| `laptop 5jt pakai tabungan`       | dibayar dari kantong Tabungan         |

Uang dibagi ke beberapa **kantong** (misalnya sangu kuliah dan tabungan) dengan saldo dan target masing-masing. Saldo selalu dihitung dari catatan, dan pindah antar kantong tidak dihitung sebagai pengeluaran. Semua transaksi bisa dicari lintas bulan.

Laporan tiap bulan bisa diunduh sebagai PDF atau Excel. Ilustrasinya digambar sebagai SVG di `src/components/Art.tsx`.

## Menjalankan

Butuh Node.js 24 dan Docker.

```bash
cp .env.example .env      # ganti kata sandi database di kedua baris
npm install
docker compose up -d --wait
npm run db:setup
npm run build && npm start
```

`npm run db:setup` juga menjalankan migrasi baru di `db/migrations`, jadi ulangi setelah memperbarui kode.

Buka [http://localhost:3000](http://localhost:3000). Kalau `BASE_PATH` diisi, tambahkan ke alamatnya, dan jalankan ulang `npm run build` setiap kali nilainya berubah.

## Cara kategori ditebak

Logikanya ada di `src/lib/parser.ts`, dengan urutan:

1. **Koreksi pengguna.** Mengganti kategori sebuah transaksi menyimpan frasanya untuk berikutnya.
2. **Kata kunci kategori.** Frasa terpanjang menang, jadi `grab food` masuk makanan dan `grab` masuk transportasi.
3. **Salah ketik ringan**, misalnya `bensn`.
4. Selain itu masuk ke **Lainnya**.

Parser memakai aturan, bukan LLM: hasilnya instan, gratis, bisa diuji, dan data keuangan tidak dikirim ke pihak ketiga. Fungsi yang sama dipakai untuk pratinjau di browser dan penyimpanan di server.

## Halaman

- **Beranda**: total uang, kolom catat, kantong, dan yang baru dicatat.
- **Riwayat**: kalender bulanan yang bisa diketuk per tanggal, daftar transaksi, dan pencarian.
- **Laporan**: ringkasan bulanan, budget kategori, grafik, serta unduhan PDF dan Excel.
- **Panduan**: contoh yang bisa langsung dicoba. Contohnya diuji di `src/lib/guide.test.ts`.

## Keamanan

Siapa pun bisa mendaftar, dan setiap akun hanya melihat datanya sendiri. Pemilik data selalu diambil dari sesi, dan foreign key di database menolak catatan yang menunjuk kantong atau kategori milik akun lain.

- Password disimpan sebagai hash scrypt. Setelah 5 kali salah, percobaan berikutnya untuk akun itu harus menunggu semenit.
- Pendaftaran dibatasi 20 akun per jam.
- Sesi berlaku 90 hari lewat cookie `HttpOnly`; database hanya menyimpan hash tokennya. Mengganti password mengeluarkan perangkat lain.
- Setiap halaman, aksi, dan unduhan memeriksa sesi sendiri di server.
- Lupa password: `npm run login:reset -- nama` memberi password sementara. Catatannya tidak disentuh.

## Mengganti ikon

Taruh gambar persegi di `assets/icon.png`, lalu jalankan `npm run icon`. Favicon dan ikon di layar HP dibuat dari situ.

## Pengembangan

`npm run dev`, `npm test`, `npm run lint`. Dibuat dengan Next.js, TypeScript, dan PostgreSQL.
