// Mengecilkan assets/icon.png ke ukuran yang dipakai browser dan HP: npm run icon
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const at = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const clear = { r: 0, g: 0, b: 0, alpha: 0 };

// Tepi kosong dibuang supaya gambarnya tidak terlihat kekecilan.
const trimmed = await sharp(at("assets/icon.png")).ensureAlpha().trim({ background: clear, threshold: 40 }).png().toBuffer();
const image = await sharp(trimmed).resize(1024, 1024, { fit: "contain", background: clear }).png().toBuffer();

// Ikon HP tidak boleh transparan, jadi latarnya diisi warna gambar di dekat tepi atas.
const [r, g, b] = await sharp(image).extract({ left: 512, top: 30, width: 1, height: 1 }).removeAlpha().raw().toBuffer();

const save = async (path: string, size: number, { solid = false, scale = 1 } = {}) => {
  const inner = Math.round(size * scale);
  const pad = Math.floor((size - inner) / 2);
  const icon = await sharp(image).resize(inner, inner).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: solid ? { r, g, b, alpha: 1 } : clear } })
    .composite([{ input: icon, left: pad, top: pad }]).png({ palette: true, quality: 90 }).toFile(at(path));
};
await save("src/app/icon.png", 96);
await save("src/app/apple-icon.png", 180, { solid: true });
await save("public/icon-192.png", 192);
await save("public/icon-512.png", 512);
await save("public/icon-maskable-512.png", 512, { solid: true, scale: 0.86 }); // Android memotong tepinya jadi bulat
console.log("Ikon selesai dibuat dari assets/icon.png.");
