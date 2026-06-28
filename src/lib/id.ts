import { randomBytes } from "node:crypto";

const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyz";

/**
 * Generates a short, collision-resistant, URL-safe identifier.
 * Time-prefixed so rows sort roughly by creation order, with random suffix.
 */
export function createId(prefix = "c"): string {
  const time = Date.now().toString(36);
  const bytes = randomBytes(8);
  let random = "";
  for (const byte of bytes) {
    random += ALPHABET[byte % ALPHABET.length];
  }
  return `${prefix}${time}${random}`;
}
