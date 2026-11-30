/**
 * Password hashing utility for LocalAdapter mode using SubtleCrypto SHA-256 + salt.
 * Note: Real production security requires Firebase Auth (FirebaseAdapter).
 */

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fallbackHash(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export async function hashPassword(password: string, existingSalt?: string): Promise<string> {
  const salt = existingSalt ?? 'mess_salt_v1';
  const payload = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(payload);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return `${salt}$${toHex(digest)}`;
  }
  return `${salt}$${fallbackHash(payload)}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [salt] = storedHash.split('$');
  const computed = await hashPassword(password, salt || 'mess_salt_v1');
  return computed === storedHash;
}
