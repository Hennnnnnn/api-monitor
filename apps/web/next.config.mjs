import { config } from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Muat .env dari root monorepo (satu sumber env buat web + worker + prisma).
const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, "../../.env") });

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Package db diimport sebagai TypeScript source, jadi harus di-transpile Next.
  transpilePackages: ["@api-monitor/db"],
};

export default nextConfig;
