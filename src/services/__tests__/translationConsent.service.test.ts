import { setBotSettingsCacheForTests } from '@/bot/services/botConfig.service';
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

// The Prisma service is not needed here: every test injects a store.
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

describe('retention of revoked /translate consents (database setting)', () => {
  afterEach(() => {
    jest.useRealTimers();
    setBotSettingsCacheForTests({});
  });

  it('uses the default when the setting is missing or invalid', () => {
    setBotSettingsCacheForTests({});
    expect(getConsentRetentionDays()).toBe(DEFAULT_CONSENT_RETENTION_DAYS);
    for (const raw of ['', 0, -1, 'abc', 1.5, '1.5', 36501, null, true]) {
      setBotSettingsCacheForTests({ translationConsentRetentionDays: raw });
      expect(getConsentRetentionDays()).toBe(DEFAULT_CONSENT_RETENTION_DAYS);
    }
  });

  it('accepts an integer in the allowed range (number or numeric string)', () => {
    setBotSettingsCacheForTests({ translationConsentRetentionDays: 30 });
    expect(getConsentRetentionDays()).toBe(30);
    setBotSettingsCacheForTests({ translationConsentRetentionDays: '36500' });
    expect(getConsentRetentionDays()).toBe(36500);
  });

  it('deletes revoked entries before the computed cutoff', async () => {
    setBotSettingsCacheForTests({ translationConsentRetentionDays: 10 });
    const purge = jest.fn().mockResolvedValue(0);
    const now = Date.UTC(2026, 0, 31);
    const job = startConsentRetentionJob({
      store: storeWith({ purgeRevokedBefore: purge }),
      now: () => now,
    });
    // Runs once immediately on start.
    expect(purge).toHaveBeenCalledWith(new Date(now - 10 * DAY_MS));
    await job.run();
    expect(purge).toHaveBeenCalledTimes(2);
    job.stop();
  });

  it('re-reads the setting on every run', async () => {
    setBotSettingsCacheForTests({ translationConsentRetentionDays: 10 });
    const purge = jest.fn().mockResolvedValue(0);
    const now = Date.UTC(2026, 0, 31);
    const job = startConsentRetentionJob({
      store: storeWith({ purgeRevokedBefore: purge }),
      now: () => now,
    });
    setBotSettingsCacheForTests({ translationConsentRetentionDays: 20 });
    await job.run();
    expect(purge).toHaveBeenLastCalledWith(new Date(now - 20 * DAY_MS));
    job.stop();
  });

  it('repeats daily and stops on request', async () => {
    jest.useFakeTimers();
    const purge = jest.fn().mockResolvedValue(0);
    const job = startConsentRetentionJob({
      store: storeWith({ purgeRevokedBefore: purge }),
    });
    expect(purge).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(DAY_MS);
    expect(purge).toHaveBeenCalledTimes(2);
    job.stop();
    jest.advanceTimersByTime(DAY_MS);
    expect(purge).toHaveBeenCalledTimes(2);
  });

  it('never throws when a run fails', async () => {
    const job = startConsentRetentionJob({
      store: storeWith({
        purgeRevokedBefore: async () => {
          throw new Error('db down');
        },
      }),
    });
    await expect(job.run()).resolves.toBeUndefined();
    job.stop();
  });
});
