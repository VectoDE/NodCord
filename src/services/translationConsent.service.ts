import logger from '@/services/logger.service';
import prisma from '@/services/prisma.service';

/**
 * Einwilligung für /translate (Art. 6 Abs. 1 lit. a DSGVO).
 *
 * Gespeichert werden nur die Discord-User-ID, der Zeitpunkt und die Version
 * des Hinweistexts. Wird der Hinweistext geändert, CONSENT_VERSION erhöhen:
 * ältere Zustimmungen gelten dann nicht mehr und der Hinweis erscheint erneut.
 *
 * Widerruf löscht den Eintrag nicht sofort, sondern setzt `revokedAt`. So bleibt
 * nachweisbar, dass vor dem Widerruf eine Einwilligung vorlag (Art. 7 Abs. 1 DSGVO).
 * Widerrufene Einträge löscht der Aufbewahrungslauf nach
 * TRANSLATION_CONSENT_RETENTION_DAYS Tagen (Standard 1095, Frist anwaltlich bestätigen lassen).
 */
// 2: Hinweis nennt die Aufbewahrung des Widerrufs-Nachweises (Art. 7 Abs. 1 DSGVO).
export const TRANSLATION_CONSENT_VERSION = 2;

/** Standard-Aufbewahrung widerrufener Einträge: 1095 Tage (ca. 3 Jahre). */
export const DEFAULT_CONSENT_RETENTION_DAYS = 1095;
const MAX_CONSENT_RETENTION_DAYS = 36_500;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface TranslationConsentStore {
  /** true nur bei aktiver (nicht widerrufener) Einwilligung in mindestens `version`. */
  hasConsent(discordUserId: string, version: number): Promise<boolean>;
  /** Speichert die Einwilligung; hebt einen früheren Widerruf auf. */
  grant(discordUserId: string, version: number): Promise<void>;
  /** Markiert die Einwilligung als widerrufen. Liefert true, wenn eine aktive existierte. */
  revoke(discordUserId: string): Promise<boolean>;
  /** Löscht Einträge, deren Widerruf vor `cutoff` liegt. Liefert die Anzahl. */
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

type Env = Record<string, string | undefined>;

/** TRANSLATION_CONSENT_RETENTION_DAYS als ganze Zahl 1..36500, sonst der Standard. */
export function getConsentRetentionDays(env: Env = process.env): number {
  const raw = env['TRANSLATION_CONSENT_RETENTION_DAYS']?.trim() ?? '';
  if (!/^[0-9]+$/.test(raw)) return DEFAULT_CONSENT_RETENTION_DAYS;
  const days = Number(raw);
  if (!Number.isSafeInteger(days) || days < 1 || days > MAX_CONSENT_RETENTION_DAYS) {
    return DEFAULT_CONSENT_RETENTION_DAYS;
  }
  return days;
}

export interface ConsentRetentionJob {
  /** Ein Lauf; Fehler werden geloggt (nur Fehlername), nie geworfen. */
  run(): Promise<void>;
  stop(): void;
}

/**
 * Löscht widerrufene Einwilligungen nach Ablauf der Frist: einmal sofort,
 * danach täglich. Der Timer hält den Prozess nicht am Leben (unref).
 */
export function startConsentRetentionJob(
  options: {
    store?: TranslationConsentStore;
    env?: Env;
    now?: () => number;
  } = {},
): ConsentRetentionJob {
  const store = options.store ?? prismaTranslationConsentStore;
  const now = options.now ?? Date.now;
  const days = getConsentRetentionDays(options.env ?? process.env);

  const run = async (): Promise<void> => {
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
 * Einfache Abklingzeit pro Nutzer (In-Memory, wie bug.general.ts).
 * Abgelaufene Einträge werden beim Zugriff entfernt.
 */
export class UserCooldown {
  private readonly until = new Map<string, number>();

  constructor(
    private readonly durationMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  /** Verbleibende Millisekunden, 0 wenn frei. */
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
