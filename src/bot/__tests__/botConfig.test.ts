import {
  loadBotSettings,
  setBotSetting,
  setBotSettingsCacheForTests,
  settingBaseUrl,
  settingBoolean,
  settingNumber,
  settingString,
  type BotSettingStore,
} from '../services/botConfig.service';
import { fetchDefinition, fetchWeather, recordMessage } from '../services/guildFeatures.service';

describe('database-backed bot settings (#203)', () => {
  afterEach(() => {
    setBotSettingsCacheForTests({});
  });

  it('falls back to documented defaults when rows are missing or invalid', () => {
    expect(settingString('weatherLanguage')).toBe('en');
    expect(settingNumber('xpCooldownMs')).toBe(60_000);
    expect(settingBoolean('evalEnabled')).toBe(false);
    expect(settingString('defaultLocale')).toBe('en');
    expect(settingString('defaultPrefix')).toBe('!');
    expect(settingNumber('guildPrefixCacheTtlMs')).toBe(60_000);
    setBotSettingsCacheForTests({ xpCooldownMs: 'not-a-number', weatherLanguage: '   ' });
    expect(settingNumber('xpCooldownMs')).toBe(60_000);
    expect(settingString('weatherLanguage')).toBe('en');
  });

  it('loads settings from the database store and applies runtime changes', async () => {
    const rows = new Map<string, unknown>([
      ['ownerId', 'owner-9'],
      ['evalEnabled', true],
      ['apiBaseUrl', 'https://api.example.test///'],
    ]);
    const store: BotSettingStore = {
      findMany: async () => [...rows.entries()].map(([key, value]) => ({ key, value })),
      upsert: async ({ where, create, update }) => {
        rows.set(where.key, rows.has(where.key) ? update.value : create.value);
        return {};
      },
    };
    await loadBotSettings(store);
    expect(settingString('ownerId')).toBe('owner-9');
    expect(settingBoolean('evalEnabled')).toBe(true);
    expect(settingBaseUrl('apiBaseUrl')).toBe('https://api.example.test');

    await setBotSetting('evalEnabled', false);
    expect(settingBoolean('evalEnabled')).toBe(false);
    expect(settingString('defaultLocale')).toBe('en');
    expect(settingString('defaultPrefix')).toBe('!');
    expect(settingNumber('guildPrefixCacheTtlMs')).toBe(60_000);
    expect(rows.get('evalEnabled')).toBe(false);
  });

  it('dictionary and weather base URLs come from settings', async () => {
    setBotSettingsCacheForTests({
      dictionaryApiBaseUrl: 'https://dict.example.test/entries',
      weatherGeocodingApiBaseUrl: 'https://geo.example.test/search',
      weatherLanguage: 'de',
    });
    const seen: string[] = [];
    const fetchImpl = async (url: string) => {
      seen.push(url);
      return { ok: false, status: 404, json: async () => ({}) };
    };
    await fetchDefinition('hello', fetchImpl);
    expect(seen[0]).toBe('https://dict.example.test/entries/hello');
    await fetchWeather('Berlin', fetchImpl);
    expect(seen[1]).toContain('https://geo.example.test/search?name=Berlin');
    expect(seen[1]).toContain('language=de');
  });

  it('XP cooldown and amount come from settings', () => {
    setBotSettingsCacheForTests({ xpCooldownMs: 0, xpPerMessage: 5 });
    const firstXp = recordMessage('config-guild', 'config-user', 1_000).xp;
    const secondXp = recordMessage('config-guild', 'config-user', 1_001).xp;
    expect(secondXp - firstXp).toBe(5);
  });
});
