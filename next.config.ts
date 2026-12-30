import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  basePath: process.env.BASE_PATH || undefined,
  serverExternalPackages: ["pdfkit", "exceljs"],
};

export default nextConfig;
