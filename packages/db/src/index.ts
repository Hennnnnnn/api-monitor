import { PrismaClient } from "@prisma/client";

// Reuse satu instance PrismaClient (hindari kehabisan koneksi pas hot-reload dev).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

// Re-export tipe + enum dari client biar app lain gak perlu import @prisma/client langsung.
export * from "@prisma/client";
