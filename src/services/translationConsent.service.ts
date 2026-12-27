import { settingValue } from '@/bot/services/botConfig.service';
import logger from '@/services/logger.service';
import prisma from '@/services/prisma.service';

/**
 * Consent for /translate (Art. 6(1)(a) GDPR).
 *
 * Only the Discord user ID, the timestamp and the version of the notice
 * text are stored. If the notice text changes, raise CONSENT_VERSION:
 * older consents then no longer count and the notice appears again.
 *
 * Revocation does not delete the entry immediately, it sets `revokedAt`,
 * so it stays provable that consent existed before revocation
 * (Art. 7(1) GDPR). The retention run deletes revoked entries after
 * the `translationConsentRetentionDays` database bot setting
 * (default 1095 days; have the period confirmed by a lawyer).
 */
// 2: notice mentions retention of the revocation record (Art. 7(1) GDPR).
export const TRANSLATION_CONSENT_VERSION = 2;

/** Default retention of revoked entries: 1095 days (about 3 years). */
export const DEFAULT_CONSENT_RETENTION_DAYS = 1095;
const MAX_CONSENT_RETENTION_DAYS = 36_500;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface TranslationConsentStore {
  /** True only with active (not revoked) consent of at least `version`. */
  hasConsent(discordUserId: string, version: number): Promise<boolean>;
  /** Stores the consent; clears an earlier revocation. */
  grant(discordUserId: string, version: number): Promise<void>;
  /** Marks the consent as revoked. Returns true if an active one existed. */
  revoke(discordUserId: string): Promise<boolean>;
  /** Deletes entries revoked before `cutoff`. Returns the count. */
  purgeRevokedBefore(cutoff: Date): Promise<number>;
}

interface ConsentRow {
  version?: unknown;
  revokedAt?: unknown;
}

const countOf = (result: unknown): number => {
  const count = (result as { count?: unknown } | undefined)?.count;
  return typeof count === 'number' ? count : 0;
};

export const prismaTranslationConsentStore: TranslationConsentStore = {
  async hasConsent(discordUserId, version) {
    const row = (await prisma.translationConsent.findUnique({
      where: { discordUserId },
      select: { version: true, revokedAt: true },
    })) as ConsentRow | null | undefined;
    if (!row || row.revokedAt != null) return false;
    return typeof row.version === 'number' && row.version >= version;
  },

  async grant(discordUserId, version) {
    const now = new Date();
    await prisma.translationConsent.upsert({
      where: { discordUserId },
      create: { discordUserId, version, consentedAt: now, revokedAt: null },
      update: { version, consentedAt: now, revokedAt: null },
    });
  },

  async revoke(discordUserId) {
    const result = await prisma.translationConsent.updateMany({
      where: { discordUserId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return countOf(result) > 0;
  },

  async purgeRevokedBefore(cutoff) {
    const result = await prisma.translationConsent.deleteMany({
      where: { revokedAt: { lt: cutoff } },
    });
    return countOf(result);
  },
};

/**
 * Retention in days from the `translationConsentRetentionDays`
 * database bot setting, read at call time: an integer 1..36500
 * (number or numeric string), anything else falls back to the
 * default. Operators who previously set the environment variable
 * copy its value into the row once.
 */
export function getConsentRetentionDays(): number {
  const raw = settingValue('translationConsentRetentionDays');
  const days =
    typeof raw === 'number'
      ? raw
      : typeof raw === 'string' && /^[0-9]+$/.test(raw.trim())
        ? Number(raw.trim())
        : Number.NaN;
  if (!Number.isSafeInteger(days) || days < 1 || days > MAX_CONSENT_RETENTION_DAYS) {
    return DEFAULT_CONSENT_RETENTION_DAYS;
  }
  return days;
}

export interface ConsentRetentionJob {
  /** One run; errors are logged (error name only), never thrown. */
  run(): Promise<void>;
  stop(): void;
}

/**
 * Deletes revoked consents after the retention period: once immediately,
 * then daily. The timer does not keep the process alive (unref).
 */
export function startConsentRetentionJob(
  options: {
    store?: TranslationConsentStore;
    now?: () => number;
  } = {},
): ConsentRetentionJob {
  const store = options.store ?? prismaTranslationConsentStore;
  const now = options.now ?? Date.now;

  const run = async (): Promise<void> => {
    // Read per run so a database change applies without a restart.
    const days = getConsentRetentionDays();
    try {
      const removed = await store.purgeRevokedBefore(new Date(now() - days * DAY_MS));
      if (removed > 0) {
        logger.info('[BOT] Removed withdrawn /translate consents after retention period', {
          removed,
          retentionDays: days,
        });
      }
    } catch (error) {
      logger.warn('[BOT] /translate consent retention run failed', {
        error: error instanceof Error ? error.name : 'unknown',
      });
    }
  };

  void run();
  const timer = setInterval(() => void run(), DAY_MS);
  if (typeof timer.unref === 'function') timer.unref();

  return { run, stop: () => clearInterval(timer) };
}

/**
 * Simple per-user cooldown (in memory, as in bug.general.ts). Expired
 * entries are removed on access.
 */
export class UserCooldown {
  private readonly until = new Map<string, number>();

  constructor(
    private readonly durationMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  /** Remaining milliseconds, 0 when free. */
  remaining(userId: string): number {
    const expires = this.until.get(userId);
    if (expires === undefined) return 0;
    const left = expires - this.now();
    if (left <= 0) {
      this.until.delete(userId);
      return 0;
    }
    return left;
  }

  start(userId: string): void {
    this.prune();
    this.until.set(userId, this.now() + this.durationMs);
  }

  private prune(): void {
    const current = this.now();
    for (const [userId, expires] of this.until) {
      if (expires <= current) this.until.delete(userId);
    }
  }
}
