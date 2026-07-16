import { createHash, randomBytes } from "node:crypto";

// API key project dipakai SDK buat ingest route. Format: `apim_` + 32 byte random (base64url).
// Plaintext HANYA ada sekali saat generate (dikirim ke user), server simpan hash-nya.
const PREFIX = "apim_";
const KEY_PREFIX_LEN = 12; // berapa char awal disimpan buat identifikasi di UI (bukan rahasia)

export type GeneratedKey = {
  plaintext: string; // tampilkan ke user sekali, jangan disimpan
  hash: string; // simpan ini
  keyPrefix: string; // simpan ini, buat tampil di UI
};

export function generateApiKey(): GeneratedKey {
  const plaintext = PREFIX + randomBytes(32).toString("base64url");
  return {
    plaintext,
    hash: hashApiKey(plaintext),
    keyPrefix: plaintext.slice(0, KEY_PREFIX_LEN),
  };
}

// SHA-256 deterministik. Key panjang & random, jadi tak perlu salt/bcrypt —
// lookup by hash harus cepat & exact (bukan verifikasi password low-entropy).
export function hashApiKey(plaintext: string): string {
  return createHash("sha256").update(plaintext).digest("hex");
}
