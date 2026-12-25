/**
 * Operator-tunable bot configuration (issue #203).
 *
 * Values are read from the environment at call time, so operators can change
 * them without code changes. Invalid or missing values fall back to the
 * documented defaults. Only operator-controlled environment variables are
 * read here; no secrets are loaded from other sources.
 */

export function envString(name: string, fallback: string): string {
  const value = process.env[name]?.trim();
  return value ? value : fallback;
}

export function envNumber(name: string, fallback: number, min = 0): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  return Number.isFinite(value) && value >= min ? value : fallback;
}

/** Base URL without trailing slashes, for building API URLs. */
export function envBaseUrl(name: string, fallback: string): string {
  return envString(name, fallback).replace(/\/+$/, '');
}
