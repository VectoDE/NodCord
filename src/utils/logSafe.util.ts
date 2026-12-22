/**
 * Macht nutzerkontrollierte Werte für Logzeilen unschädlich (Log-Injection, CWE-117).
 * Entfernt Zeilenumbrüche, Steuerzeichen sowie Bidi-/Zero-Width-Zeichen
 * (U+200B-200F, U+202A-202E, U+2066-2069) und kürzt lange Werte,
 * damit niemand gefälschte Logzeilen einschleusen kann.
 */
export function logSafe(value: unknown, maxLength = 200): string {
  const text = typeof value === 'string' ? value : String(value ?? '');
  // Zeilenumbrüche zuerst vollständig entfernen (erkennt auch die CodeQL-Analyse als Sanitisierung an),
  // danach verbleibende Steuer-, Bidi- und Zero-Width-Zeichen.
  // eslint-disable-next-line no-control-regex
  const cleaned = text.replace(/[\r\n]/g, '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028\u2029\u202a-\u202e\u2066-\u2069\ufeff]/g, '');
  return cleaned.length > maxLength ? `${cleaned.slice(0, maxLength)}…` : cleaned;
}
