// Membuat semua ukuran ikon dari satu gambar: npm run icon
// Taruh gambarnya di assets/ikon.png (atau .jpg, .jpeg, .webp). ikon.svg dipakai kalau tidak ada yang lain.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const at = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const source = ["png", "jpg", "jpeg", "webp", "svg"].map((ext) => `assets/ikon.${ext}`).find((path) => existsSync(at(path)));
if (!source) throw new Error("Taruh gambarnya dulu di assets/ikon.png");

// Dibuat 1024px dulu supaya SVG tetap tajam. EXIF dari foto HP ikut diluruskan.
const clear = { r: 0, g: 0, b: 0, alpha: 0 };
const image = await sharp(at(source), { density: 300 }).rotate().ensureAlpha()
  .resize(1024, 1024, { fit: "contain", background: clear }).png().toBuffer();

// Ikon HP tidak boleh transparan. Warna latarnya mengikuti tepi gambar, atau putih kalau tepinya transparan.
const { data } = await sharp(at(source)).rotate().ensureAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
const background = data[3] === 255 ? { r: data[0], g: data[1], b: data[2] } : { r: 255, g: 255, b: 255 };

const save = async (path: string, size: number, scale = 1, solid = true) => {
  const inner = Math.round(size * scale);
  const pad = Math.floor((size - inner) / 2);
  const icon = await sharp(image).resize(inner, inner).toBuffer();
  const canvas = sharp({ create: { width: size, height: size, channels: 4, background: solid ? { ...background, alpha: 1 } : clear } });
  await canvas.composite([{ input: icon, left: pad, top: pad }]).png().toFile(at(path));
  console.log(`${path} (${size}px)`);
};
console.log(`Dari ${source}:`);
await save("src/app/icon.png", 96, 1, false);
await save("src/app/apple-icon.png", 180);
await save("public/icon-192.png", 192, 1, false);
await save("public/icon-512.png", 512, 1, false);
await save("public/icon-maskable-512.png", 512, 0.8); // Android memotong tepinya jadi bulat
