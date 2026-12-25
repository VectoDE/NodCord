/**
 * Makes user-controlled values safe for log lines (log injection, CWE-117).
 * Removes line breaks, control characters and bidi/zero-width characters
 * (U+200B-200F, U+202A-202E, U+2066-2069) and truncates long values, so
 * nobody can inject forged log lines.
 */
export function logSafe(value: unknown, maxLength = 200): string {
  const text = typeof value === 'string' ? value : String(value ?? '');
  // Remove line breaks completely first (CodeQL also recognises this as
  // sanitisation), then remaining control, bidi and zero-width characters.
  const cleaned = text
    .replace(/[\r\n]/g, '')
    .replace(/\p{Cc}/gu, '')
    .replace(/[\u200b-\u200f\u2028\u2029\u202a-\u202e\u2066-\u2069\ufeff]/gu, '');
  return cleaned.length > maxLength ? `${cleaned.slice(0, maxLength)}…` : cleaned;
}
