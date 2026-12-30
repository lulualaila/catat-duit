import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({ variable: "--font", subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: "Catat Duit",
  description: "Ketik pengeluaranmu, kategorinya terisi sendiri.",
  appleWebApp: { capable: true, title: "Catat Duit" },
};
export const viewport: Viewport = {
  themeColor: "#2546d2",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={poppins.variable}>
      <head>
        <link rel="manifest" href={`${process.env.BASE_PATH ?? ""}/app.webmanifest`} crossOrigin="use-credentials" />
      </head>
      <body>{children}</body>
    </html>
  );
}
