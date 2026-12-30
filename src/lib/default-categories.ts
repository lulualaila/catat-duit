import type { Category } from "./parser";

const list = (s: string) => s.split(",").map((k) => k.trim());

export const defaultCategories: Omit<Category, "id">[] = [
  { name: "Makan & Minum", emoji: "🍜", kind: "expense", keywords: list("makan, makanan, minum, sarapan, kopi, ngopi, teh, es teh, jajan, cemilan, camilan, snack, nasi, ayam, geprek, bakso, mie, mi ayam, indomie, sate, soto, seblak, martabak, gorengan, roti, kue, boba, warteg, padang, restoran, cafe, kafe, kantin, gofood, grabfood, shopeefood, go food, grab food, shopee food, mcd, kfc, starbucks, mixue, kenangan, galon") },
  { name: "Transportasi", emoji: "🛵", kind: "expense", keywords: list("bensin, pertalite, pertamax, solar, gojek, goride, gocar, grab, maxim, ojek, ojol, angkot, bus, busway, transjakarta, krl, mrt, lrt, kereta, tiket kereta, pesawat, tiket pesawat, taksi, travel, parkir, tol, etoll, e toll, servis motor, service motor, servis mobil, ganti oli, oli, tambal ban, ban") },
  { name: "Belanja", emoji: "🛍️", kind: "expense", keywords: list("belanja, shopee, tokopedia, lazada, tiktok shop, indomaret, alfamart, supermarket, pasar, sayur, beras, telur, minyak goreng, sabun, sampo, shampoo, odol, tisu, deterjen, skincare, baju, celana, kaos, jaket, sepatu, sandal, tas") },
  { name: "Tagihan", emoji: "🧾", kind: "expense", keywords: list("tagihan, listrik, token, token listrik, pln, pdam, air pdam, wifi, internet, indihome, pulsa, kuota, paket data, bpjs, cicilan, kartu kredit, paylater, pajak, asuransi, hosting, domain, vps") },
  { name: "Tempat Tinggal", emoji: "🏠", kind: "expense", keywords: list("kos, kost, kosan, kontrakan, sewa kamar, sewa rumah, laundry, gas, gas elpiji, elpiji, perabot, kasur, lampu") },
  { name: "Kesehatan", emoji: "💊", kind: "expense", keywords: list("obat, apotek, apotik, dokter, klinik, rumah sakit, vitamin, periksa, gigi, masker, gym, fitness") },
  { name: "Hiburan", emoji: "🎬", kind: "expense", keywords: list("nonton, bioskop, film, netflix, spotify, youtube premium, disney, game, topup, top up, diamond, steam, konser, karaoke, liburan, wisata, hotel, futsal, badminton") },
  { name: "Pendidikan", emoji: "📚", kind: "expense", keywords: list("buku, kursus, les, kuliah, ukt, spp, sekolah, fotokopi, fotocopy, print, ngeprint, jilid, alat tulis, pulpen, skripsi, seminar, wisuda") },
  { name: "Sosial", emoji: "🤝", kind: "expense", keywords: list("sedekah, infaq, infak, zakat, donasi, kondangan, kado, hadiah, patungan, iuran, traktir") },
  { name: "Lainnya", emoji: "📦", kind: "expense", keywords: [] },
  { name: "Gaji", emoji: "💼", kind: "income", keywords: list("gaji, gajian, upah, honor, thr, bonus, uang lembur") },
  { name: "Pemasukan Lain", emoji: "💰", kind: "income", keywords: list("freelance, dapat, dapet, dikasih, terima, transferan, uang saku, sangu, kiriman, refund, cashback, jual, jualan, beasiswa, hadiah lomba, bunga bank, dividen") },
];
