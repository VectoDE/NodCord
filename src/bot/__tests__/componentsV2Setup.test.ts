import { MessageFlags } from 'discord.js';

import { V2CardBuilder, v2EditPayload, v2Payload, validateV2Components } from '@/bot/components/v2';
import { patchForSetupAction } from '@/bot/commands/General/setup.general';
import {
  applyGuildSettingsPatch,
  parseStoredGuildSettings,
  setupMessage,
  validateGuildSettingsPatch,
  DEFAULT_GUILD_SETTINGS,
  type GuildSettings,
  type GuildSettingsRepository,
} from '@/bot/settings/guildSettings';
import { parseSetupForm } from '@/client/routers/dashboard/setup.router';

jest.mock('@/services/prisma.service', () => ({
  __esModule: true,
  default: {},
  prisma: {},
}));

jest.mock('@/services/logger.service', () => ({
  __esModule: true,
  default: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));

function memoryRepository(): GuildSettingsRepository & { rows: Map<string, GuildSettings> } {
  const rows = new Map<string, GuildSettings>();
  return {
    rows,
    load: async (guildId) => rows.get(guildId) ?? { ...DEFAULT_GUILD_SETTINGS },
    save: async (guildId, settings) => {
      rows.set(guildId, settings);
    },
  };
}

describe('Components V2 payloads', () => {
  it('sets the IsComponentsV2 flag and sends no content/embeds', () => {
    const payload = v2Payload(new V2CardBuilder().setTitle('Hi').setDescription('There'), {
      ephemeral: true,
    });
    expect(payload.flags & MessageFlags.IsComponentsV2).toBe(MessageFlags.IsComponentsV2);
    expect(payload.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(payload).not.toHaveProperty('content');
    expect(payload).not.toHaveProperty('embeds');
    const json = payload.components[0]?.toJSON() as { type: number };
    expect(json.type).toBe(17);
  });

  it('clears content and embeds when editing into V2', () => {
    const payload = v2EditPayload('Updated');
    expect(payload.content).toBeNull();
    expect(payload.embeds).toEqual([]);
    expect(payload.flags & MessageFlags.IsComponentsV2).toBe(MessageFlags.IsComponentsV2);
  });

  it('rejects more than 40 components in total', () => {
    const container = {
      type: 17,
      components: Array.from({ length: 40 }, () => ({ type: 10, content: 'x' })),
    };
    expect(() => validateV2Components([container])).toThrow(/40 components in total/);
  });

  it('rejects more than 10 top-level components', () => {
    const many = Array.from({ length: 11 }, () => ({ type: 10, content: 'x' }));
    expect(() => validateV2Components(many)).toThrow(/10 top-level/);
  });

  it('rejects more than 4000 text characters', () => {
    expect(() => validateV2Components([{ type: 10, content: 'x'.repeat(4001) }])).toThrow(/4000/);
  });

  it('rejects more than 5 buttons in an action row', () => {
    const row = {
      type: 1,
      components: Array.from({ length: 6 }, () => ({ type: 2, style: 1, label: 'b' })),
    };
    expect(() => validateV2Components([row])).toThrow(/5 buttons/);
  });

  it('rejects more than 25 select options', () => {
    const row = {
      type: 1,
      components: [{ type: 3, options: Array.from({ length: 26 }, () => ({})) }],
    };
    expect(() => validateV2Components([row])).toThrow(/25 options/);
  });

  it('truncates card text to the Discord limit instead of failing', () => {
    const card = new V2CardBuilder().setDescription('x'.repeat(9000));
    expect(card.toText().length).toBeLessThanOrEqual(4000);
    expect(() => v2Payload(card)).not.toThrow();
  });
});

describe('guild settings (shared source)', () => {
  it('validates locale, prefix and snowflakes', () => {
    expect(validateGuildSettingsPatch({ locale: 'de', prefix: '?' })).toEqual([]);
    expect(validateGuildSettingsPatch({ prefix: 'has space' })).toHaveLength(1);
    expect(validateGuildSettingsPatch({ welcomeChannelId: 'abc' })).toHaveLength(1);
    expect(validateGuildSettingsPatch({ logChannelId: null })).toEqual([]);
  });

  it('falls back to defaults for invalid stored values', () => {
    const settings = parseStoredGuildSettings({ locale: 'xx', prefix: '!!' }, '!');
    expect(settings.locale).toBe('en');
    expect(settings.prefix).toBe('!!');
  });

  it('applies the /setup pathway through the shared write path', async () => {
    const repository = memoryRepository();
    const patch = patchForSetupAction('toggle-antilink', DEFAULT_GUILD_SETTINGS);
    const result = await applyGuildSettingsPatch(repository, '123456789012345678', patch ?? {});
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('expected settings patch to succeed');
    expect(result.settings.antiLinkEnabled).toBe(true);
    expect(repository.rows.get('123456789012345678')?.antiLinkEnabled).toBe(true);
  });

  it('applies the dashboard pathway through the same write path', async () => {
    const repository = memoryRepository();
    const patch = parseSetupForm({
      locale: 'de',
      prefix: '?',
      welcomeEnabled: 'on',
      welcomeChannelId: '123456789012345678',
      logChannelId: '',
      antiLinkEnabled: 'on',
      joinRoleId: '',
    });
    const result = await applyGuildSettingsPatch(repository, '123456789012345678', patch);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('expected settings patch to succeed');
    expect(result.settings.locale).toBe('de');
    expect(result.settings.prefix).toBe('?');
    expect(result.settings.welcomeEnabled).toBe(true);
    expect(result.settings.logChannelId).toBeNull();
  });

  it('rejects invalid dashboard input without saving', async () => {
    const repository = memoryRepository();
    const result = await applyGuildSettingsPatch(
      repository,
      '123456789012345678',
      parseSetupForm({ locale: 'en', prefix: 'way too long prefix' }),
    );
    expect(result.ok).toBe(false);
    expect(repository.rows.size).toBe(0);
  });

  it('provides en and de setup texts', () => {
    expect(setupMessage('en', 'title')).toBe('Server setup');
    expect(setupMessage('de', 'title')).toBe('Server-Einrichtung');
  });
});
