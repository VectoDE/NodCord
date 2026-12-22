import {
  DEFAULT_CONSENT_RETENTION_DAYS,
  getConsentRetentionDays,
  startConsentRetentionJob,
  type TranslationConsentStore,
} from '@/services/translationConsent.service';

jest.mock('@/services/logger.service', () => ({
  __esModule: true,
  default: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));

// Der Prisma-Service wird hier nicht gebraucht: alle Tests injizieren einen Store.
jest.mock('@/services/prisma.service', () => ({ __esModule: true, prisma: {}, default: {} }));

const DAY_MS = 24 * 60 * 60 * 1000;

function storeWith(overrides: Partial<TranslationConsentStore> = {}): TranslationConsentStore {
  return {
    hasConsent: async () => false,
    grant: async () => undefined,
    revoke: async () => false,
    purgeRevokedBefore: async () => 0,
    ...overrides,
  };
}

describe('Aufbewahrung widerrufener /translate-Einwilligungen', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('nutzt den Standard, wenn die Umgebungsvariable fehlt oder ungueltig ist', () => {
    expect(getConsentRetentionDays({})).toBe(DEFAULT_CONSENT_RETENTION_DAYS);
    for (const raw of ['', '0', '-1', 'abc', '1.5', '36501']) {
      expect(getConsentRetentionDays({ TRANSLATION_CONSENT_RETENTION_DAYS: raw })).toBe(
        DEFAULT_CONSENT_RETENTION_DAYS,
      );
    }
  });

  it('akzeptiert eine ganze Zahl im erlaubten Bereich', () => {
    expect(getConsentRetentionDays({ TRANSLATION_CONSENT_RETENTION_DAYS: '30' })).toBe(30);
    expect(getConsentRetentionDays({ TRANSLATION_CONSENT_RETENTION_DAYS: '36500' })).toBe(36500);
  });

  it('loescht widerrufene Eintraege vor dem berechneten Stichtag', async () => {
    const purge = jest.fn().mockResolvedValue(0);
    const now = Date.UTC(2026, 0, 31);
    const job = startConsentRetentionJob({
      store: storeWith({ purgeRevokedBefore: purge }),
      env: { TRANSLATION_CONSENT_RETENTION_DAYS: '10' },
      now: () => now,
    });
    // Laeuft beim Start einmal sofort.
    expect(purge).toHaveBeenCalledWith(new Date(now - 10 * DAY_MS));
    await job.run();
    expect(purge).toHaveBeenCalledTimes(2);
    job.stop();
  });

  it('wiederholt den Lauf taeglich und stoppt auf Wunsch', async () => {
    jest.useFakeTimers();
    const purge = jest.fn().mockResolvedValue(0);
    const job = startConsentRetentionJob({
      store: storeWith({ purgeRevokedBefore: purge }),
      env: {},
    });
    expect(purge).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(DAY_MS);
    expect(purge).toHaveBeenCalledTimes(2);
    job.stop();
    jest.advanceTimersByTime(DAY_MS);
    expect(purge).toHaveBeenCalledTimes(2);
  });

  it('wirft nie, wenn der Lauf scheitert', async () => {
    const job = startConsentRetentionJob({
      store: storeWith({
        purgeRevokedBefore: async () => {
          throw new Error('db down');
        },
      }),
      env: {},
    });
    await expect(job.run()).resolves.toBeUndefined();
    job.stop();
  });
});
