import { randomBytes } from 'node:crypto';

/**
 * Cryptographically secure random float in [0, 1), suitable as a drop-in
 * replacement for a non-cryptographic generator wherever the result must not be
 * predictable (identifiers, giveaway draws, shuffles, jitter). Callers
 * that need determinism in tests can still inject their own generator.
 */
export function secureRng(): number {
  // 48 bits of entropy match the precision of a double mantissa step here
  // and keep the result strictly below 1.
  return randomBytes(6).readUIntBE(0, 6) / 2 ** 48;
}
