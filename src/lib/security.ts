/**
 * Security utilities: SHA-256 PIN hashing, secure OTP generation,
 * safe URL validation, and CSV formula injection protection.
 */

const PIN_SALT = 'saleshub-pin-v3:';

export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`${PIN_SALT}${pin.trim()}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyPin(pin: string, expectedHash: string | null | undefined): Promise<boolean> {
  if (!expectedHash) return false;
  const computed = await hashPin(pin);
  return computed === expectedHash;
}

/**
 * Generates a cryptographically strong 6-digit One-Time PIN.
 */
export function generateOneTimePin(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  const num = (buf[0] % 900000) + 100000;
  return String(num);
}

/**
 * Allows only safe http/https URLs for external links to prevent javascript: injection.
 */
export function isSafeHttpUrl(raw: string): boolean {
  if (!raw) return false;
  try {
    const u = new URL(raw);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Protects exported CSV/Excel cells against spreadsheet formula injection.
 */
export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const trimmed = str.replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t\r]/.test(trimmed)) {
    return `'${trimmed}`;
  }
  return trimmed;
}
