import { randomBytes } from 'node:crypto';

/**
 * Cryptographically secure random float in [0, 1), suitable as a drop-in
 * replacement for a non-cryptographic generator wherever the result must
 * not be predictable (identifiers, giveaway draws, shuffles, jitter).
 * Callers that need determinism in tests can still inject their own
 * generator.
 */
export function secureRng(): number {
  // Keep the top 53 bits and scale by an exact power of two, which maps
  // every value uniformly into [0, 1) without rounding bias.
  return Number(randomBytes(8).readBigUInt64BE() >> 11n) * 2 ** -53;
}
