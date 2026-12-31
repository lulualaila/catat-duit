// Bukan manifest.ts bawaan Next.js, karena <link>-nya perlu crossOrigin="use-credentials"
// (lihat layout.tsx) supaya tetap terbaca di belakang proxy yang memakai login.
const base = process.env.BASE_PATH ?? "";
const icon = (size: number) => ({
  src: `${base}/icon-${size}.png`, sizes: `${size}x${size}`, type: "image/png", purpose: "any",
});

export function GET() {
  return Response.json({
    id: `${base}/`,
    name: "Catat Duit",
    short_name: "Catat Duit",
    lang: "id",
    start_url: base || "/",
    scope: base || "/",
    display: "standalone",
    background_color: "#f4f6fb",
    theme_color: "#2546d2",
    icons: [icon(192), icon(512), { ...icon(512), src: `${base}/icon-maskable-512.png`, purpose: "maskable" }],
  }, { headers: { "Content-Type": "application/manifest+json" } });
}
