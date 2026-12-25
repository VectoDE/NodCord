import {
  accountAgeDays,
  achievementsFor,
  capsRatio,
  checkIn,
  connect4Drop,
  connect4Winner,
  containsInvite,
  containsToken,
  createShortLink,
  createVerifyChallenge,
  checkVerifyChallenge,
  fetchDefinition,
  fetchWeather,
  getMemberStats,
  giveReputation,
  hangmanGuess,
  isRaidJoin,
  isSpamming,
  levelForXp,
  modRiskScore,
  newConnect4Board,
  parseBirthday,
  pickWinner,
  recordMessage,
  redactSecrets,
  resetGuildFeatures,
  resolveShortLink,
  startHangman,
  ticTacToeBotMove,
  ticTacToeWinner,
  upcomingBirthdays,
  setBirthday,
  weatherDescription,
} from '@/bot/services/guildFeatures.service';

beforeEach(() => resetGuildFeatures());

describe('guildFeatures logic (planned-commands batch 2)', () => {
  it('grants XP at most once per cooldown and levels up', () => {
    recordMessage('g', 'u', 0);
    recordMessage('g', 'u', 1_000);
    expect(getMemberStats('g', 'u').messages).toBe(2);
    expect(getMemberStats('g', 'u').xp).toBe(15);
    recordMessage('g', 'u', 61_000);
    expect(getMemberStats('g', 'u').xp).toBe(30);
    expect(levelForXp(0).level).toBe(1);
    expect(levelForXp(100).level).toBe(2);
    expect(levelForXp(300).level).toBe(3);
  });

  it('tracks streaks across consecutive days only', () => {
    expect(checkIn('g', 'u', new Date('2026-01-01T10:00:00Z')).streakDays).toBe(1);
    expect(checkIn('g', 'u', new Date('2026-01-01T20:00:00Z')).alreadyCheckedIn).toBe(true);
    expect(checkIn('g', 'u', new Date('2026-01-02T10:00:00Z')).streakDays).toBe(2);
    expect(checkIn('g', 'u', new Date('2026-01-05T10:00:00Z')).streakDays).toBe(1);
  });

  it('reputation cannot be self-given and has a cooldown', () => {
    expect(giveReputation('g', 'u', 'u', 0)).toContain('yourself');
    expect(giveReputation('g', 'u', 'v', 0)).toBeNull();
    expect(giveReputation('g', 'u', 'v', 1_000)).toContain('12 hours');
    expect(getMemberStats('g', 'v').reputation).toBe(1);
  });

  it('achievements reflect stats', () => {
    const stats = getMemberStats('g', 'u');
    stats.messages = 100;
    const earned = achievementsFor(stats).filter((entry) => entry.earned);
    expect(earned.map((entry) => entry.id)).toEqual(['first-steps', 'chatter']);
  });

  it('parses birthdays and sorts upcoming ones', () => {
    expect(parseBirthday('24.12')).toBe('12-24');
    expect(parseBirthday('31.02')).toBeNull();
    expect(parseBirthday('hello')).toBeNull();
    setBirthday('g', 'a', '01-02');
    setBirthday('g', 'b', '12-31');
    const upcoming = upcomingBirthdays('g', new Date('2026-12-30T00:00:00Z'));
    expect(upcoming[0]?.userId).toBe('b');
    expect(upcoming[0]?.inDays).toBe(1);
  });

  it('content checks detect caps, invites and tokens', () => {
    expect(capsRatio('THIS IS SHOUTING AT EVERYONE')).toBeGreaterThan(0.8);
    expect(capsRatio('This is a normal sentence.')).toBeLessThan(0.8);
    expect(containsInvite('join discord.gg/example now')).toBe(true);
    expect(containsInvite('see example.com')).toBe(false);
    expect(
      containsToken('leak abcdefghijklmnopqrstuvwx.abcdef.abcdefghijklmnopqrstuvwxyz0123456789ABC'),
    ).toBe(true);
    expect(containsToken('a normal message')).toBe(false);
  });

  it('spam and raid windows trip after the limit', () => {
    for (let i = 0; i < 5; i += 1) expect(isSpamming('g', 'u', i * 100)).toBe(false);
    expect(isSpamming('g', 'u', 600)).toBe(true);
    for (let i = 0; i < 5; i += 1) expect(isRaidJoin('g', i * 100)).toBe(false);
    expect(isRaidJoin('g', 600)).toBe(true);
    expect(accountAgeDays(new Date('2026-01-01T00:00:00Z'), new Date('2026-01-08T00:00:00Z'))).toBe(
      7,
    );
  });

  it('mod risk score names its reasons', () => {
    const risky = modRiskScore('kys, join discord.gg/example');
    expect(risky.score).toBeGreaterThanOrEqual(50);
    expect(risky.reasons).toContain('server invite');
    expect(modRiskScore('have a nice day everyone').score).toBe(0);
  });

  it('tic-tac-toe winner and bot blocking work', () => {
    expect(ticTacToeWinner(['X', 'X', 'X', null, 'O', null, 'O', null, null])).toBe('X');
    expect(ticTacToeWinner(['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X'])).toBe('draw');
    expect(ticTacToeBotMove(['X', 'X', null, null, 'O', null, null, null, null])).toBe(2);
  });

  it('connect four drops and detects a vertical win', () => {
    const board = newConnect4Board();
    for (let i = 0; i < 4; i += 1) connect4Drop(board, 0, 'R');
    expect(connect4Winner(board)).toBe('R');
    const full = newConnect4Board();
    for (let i = 0; i < 6; i += 1) connect4Drop(full, 3, i % 2 ? 'R' : 'Y');
    expect(connect4Drop(full, 3, 'R')).toBe(-1);
  });

  it('hangman guesses, misses and wins', () => {
    const game = startHangman('c', 'discord');
    expect(hangmanGuess(game, 'd')).toBe('hit');
    expect(hangmanGuess(game, 'd')).toBe('repeat');
    expect(hangmanGuess(game, 'x')).toBe('miss');
    for (const letter of ['i', 's', 'c', 'o', 'r']) hangmanGuess(game, letter);
    expect(hangmanGuess(game, 'd')).toBe('repeat');
    const game2 = startHangman('c2', 'ab');
    hangmanGuess(game2, 'a');
    expect(hangmanGuess(game2, 'b')).toBe('won');
  });

  it('short links, verify codes, winner picking and redaction', () => {
    const code = createShortLink('https://example.com/page');
    expect(resolveShortLink(code)).toBe('https://example.com/page');
    expect(resolveShortLink('nope')).toBeNull();
    const challenge = createVerifyChallenge('g', 'u');
    expect(checkVerifyChallenge('g', 'u', '000000')).toBe(challenge === '000000');
    expect(checkVerifyChallenge('g', 'u', challenge)).toBe(challenge !== '000000');
    expect(pickWinner([], () => 0)).toBeNull();
    expect(pickWinner(['a', 'a', 'b'], () => 0.99)).toBe('b');
    expect(redactSecrets('token=abc123 password: hunter2')).not.toContain('hunter2');
  });

  it('dictionary and weather lookups parse API responses', async () => {
    const definition = await fetchDefinition('hello', async () => ({
      ok: true,
      status: 200,
      json: async () => [
        {
          word: 'hello',
          phonetic: 'həˈləʊ',
          meanings: [{ partOfSpeech: 'exclamation', definitions: [{ definition: 'A greeting.' }] }],
        },
      ],
    }));
    expect(definition?.meanings[0]?.definition).toBe('A greeting.');
    expect(
      await fetchDefinition('nope', async () => ({ ok: false, status: 404, json: async () => [] })),
    ).toBeNull();

    const weather = await fetchWeather('Berlin', async (url) =>
      url.includes('geocoding')
        ? {
            ok: true,
            status: 200,
            json: async () => ({
              results: [{ name: 'Berlin', country: 'Germany', latitude: 52.5, longitude: 13.4 }],
            }),
          }
        : {
            ok: true,
            status: 200,
            json: async () => ({
              current: { temperature_2m: 3.5, wind_speed_10m: 12, weather_code: 61 },
            }),
          },
    );
    expect(weather?.place).toBe('Berlin');
    expect(weatherDescription(61)).toBe('Rain');
    expect(weatherDescription(0)).toBe('Clear sky');
  });
});

describe('guild feature settings persistence (the language-standard and Components V2 work)', () => {
  it('hydrates from the store and writes mutations through', async () => {
    const {
      configureGuildFeatureSettingsStore,
      flushGuildFeatureSettings,
      getGuildSettings,
      hydrateGuildFeatureSettings,
    } = await import('@/bot/services/guildFeatures.service');
    const saved = new Map<string, unknown>();
    configureGuildFeatureSettingsStore({
      loadAll: async () => [
        {
          guildId: 'guild-9',
          settings: { antiSpam: true, welcomeChannelId: '111222333444555666', countingCurrent: 41 },
        },
        { guildId: 'guild-bad', settings: { antiSpam: 'yes', countingCurrent: -5 } },
      ],
      save: async (guildId, settings) => {
        saved.set(guildId, { ...settings });
      },
    });

    await expect(hydrateGuildFeatureSettings()).resolves.toBe(2);
    const settings = getGuildSettings('guild-9');
    expect(settings.antiSpam).toBe(true);
    expect(settings.welcomeChannelId).toBe('111222333444555666');
    expect(settings.countingCurrent).toBe(41);
    // Invalid stored values fall back to defaults.
    expect(getGuildSettings('guild-bad').antiSpam).toBe(false);
    expect(getGuildSettings('guild-bad').countingCurrent).toBe(0);

    settings.raidProtect = true;
    settings.countingCurrent = 42;
    await flushGuildFeatureSettings();
    expect(saved.get('guild-9')).toMatchObject({ raidProtect: true, countingCurrent: 42 });
  });

  it('works without a configured store (defaults, no persistence)', async () => {
    const { flushGuildFeatureSettings, getGuildSettings, hydrateGuildFeatureSettings } =
      await import('@/bot/services/guildFeatures.service');
    await expect(hydrateGuildFeatureSettings()).resolves.toBe(0);
    getGuildSettings('guild-x').antiCaps = true;
    await expect(flushGuildFeatureSettings()).resolves.toBeUndefined();
    expect(getGuildSettings('guild-x').antiCaps).toBe(true);
  });
});
