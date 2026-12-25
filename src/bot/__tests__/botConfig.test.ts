import { envBaseUrl, envNumber, envString } from '../services/botConfig.service';
import { fetchDefinition, fetchWeather, recordMessage } from '../services/guildFeatures.service';

describe('botConfig env helpers (#203)', () => {
  const names = [
    'TEST_STRING',
    'TEST_NUMBER',
    'TEST_URL',
    'DICTIONARY_API_BASE_URL',
    'WEATHER_GEOCODING_API_BASE_URL',
    'BOT_XP_COOLDOWN_MS',
    'BOT_XP_PER_MESSAGE',
  ];

  afterEach(() => {
    for (const name of names) delete process.env[name];
  });

  it('falls back when unset, empty or invalid', () => {
    expect(envString('TEST_STRING', 'fallback')).toBe('fallback');
    process.env['TEST_STRING'] = '   ';
    expect(envString('TEST_STRING', 'fallback')).toBe('fallback');
    expect(envNumber('TEST_NUMBER', 42)).toBe(42);
    process.env['TEST_NUMBER'] = 'not-a-number';
    expect(envNumber('TEST_NUMBER', 42)).toBe(42);
    process.env['TEST_NUMBER'] = '-5';
    expect(envNumber('TEST_NUMBER', 42)).toBe(42);
  });

  it('uses env overrides read at call time', () => {
    process.env['TEST_STRING'] = 'configured';
    process.env['TEST_NUMBER'] = '7';
    process.env['TEST_URL'] = 'https://example.test/api///';
    expect(envString('TEST_STRING', 'fallback')).toBe('configured');
    expect(envNumber('TEST_NUMBER', 42)).toBe(7);
    expect(envBaseUrl('TEST_URL', 'https://default.test')).toBe('https://example.test/api');
  });

  it('dictionary and weather base URLs are configurable', async () => {
    process.env['DICTIONARY_API_BASE_URL'] = 'https://dict.example.test/entries';
    const seen: string[] = [];
    const fetchImpl = async (url: string) => {
      seen.push(url);
      return { ok: false, status: 404, json: async () => ({}) };
    };
    await fetchDefinition('hello', fetchImpl);
    expect(seen[0]).toBe('https://dict.example.test/entries/hello');

    process.env['WEATHER_GEOCODING_API_BASE_URL'] = 'https://geo.example.test/search';
    await fetchWeather('Berlin', fetchImpl);
    expect(seen[1]).toContain('https://geo.example.test/search?name=Berlin');
  });

  it('XP cooldown and amount are configurable', () => {
    process.env['BOT_XP_COOLDOWN_MS'] = '0';
    process.env['BOT_XP_PER_MESSAGE'] = '5';
    const firstXp = recordMessage('config-guild', 'config-user', 1_000).xp;
    const secondXp = recordMessage('config-guild', 'config-user', 1_001).xp;
    expect(secondXp - firstXp).toBe(5);
  });
});
