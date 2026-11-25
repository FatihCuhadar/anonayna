import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { customAlphabet } from "nanoid";

/** Karışabilecek karakterler (0/O, 1/l/I) çıkarıldı; 10 karakter ≈ 57 bit, tahmin edilemez. */
export const newSlug = customAlphabet("23456789abcdefghjkmnpqrstuvwxyz", 10);
export const newId = customAlphabet("23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ", 16);

export function newOwnerToken(): string {
  return randomBytes(32).toString("base64url");
}

function salt(): string {
  return process.env.HASH_SALT || "yerel-gelistirme-tuzu-degistir";
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function hashToken(token: string): string {
  return sha256(`token:${token}`);
}

/** IP ve cihaz kimliği yalnızca tuzlu hash olarak tutulur; ham değer saklanmaz. */
export function hashIdentifier(kind: "ip" | "device", value: string): string {
  return sha256(`${kind}:${salt()}:${value}`);
}

export function verifyToken(token: string | null | undefined, expectedHash: string): boolean {
  if (!token) return false;
  const a = Buffer.from(hashToken(token));
  const b = Buffer.from(expectedHash);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const SLUG_RE = /^[23456789abcdefghjkmnpqrstuvwxyz]{10}$/;
