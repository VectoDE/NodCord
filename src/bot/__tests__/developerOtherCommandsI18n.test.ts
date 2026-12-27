import { Collection, MessageFlags } from 'discord.js';

import { validateReadOnlyQuery } from '@/bot/commands/Developer/database.developer';
import statusCommand from '@/bot/commands/Developer/status.developer';
import uptimeCommand from '@/bot/commands/Developer/uptime.developer';
import buttonsCommand from '@/bot/commands/Other/buttons.other';
import modalBuilderCommand from '@/bot/commands/Other/modalBuilder.other';
import type { NodCordClient } from '@/bot/types';

/**
 * Developer and Other commands answer from the message catalogs: English by
 * default and German for a German interaction locale, still as Components
 * V2 payloads.
 */

function fakeInteraction(locale: string | undefined) {
  const reply = jest.fn().mockResolvedValue(undefined);
  const showModal = jest.fn().mockResolvedValue(undefined);
  const interaction = {
    locale,
    guildLocale: undefined,
    user: { id: 'user-1', tag: 'tester#0001', username: 'tester', bot: false },
    guild: { id: 'guild-1', name: 'Test Guild' },
    inGuild: () => true,
    memberPermissions: { has: () => true },
    options: { getString: () => null },
    reply,
    showModal,
  };
  return { interaction: interaction as never, reply, showModal };
}

function v2Text(payload: unknown): string {
  const like = payload as {
    components?: Array<{ toJSON: () => unknown }>;
    flags?: number;
  };
  expect((like.flags ?? 0) & MessageFlags.IsComponentsV2).toBe(MessageFlags.IsComponentsV2);
  return JSON.stringify(like.components?.map((component) => component.toJSON()) ?? []);
}

const fakeClient = {
  commands: new Collection(),
  guilds: { cache: new Collection() },
  ws: { ping: 42, shards: new Collection() },
  uptime: 60_000,
  user: { id: 'bot-1', tag: 'bot#0001' },
} as unknown as NodCordClient;

describe('developer and other commands i18n', () => {
  it('/status answers in English by default', async () => {
    const { interaction, reply } = fakeInteraction(undefined);
    await statusCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain('Bot status');
  });

  it('/status answers in German for a German locale', async () => {
    const { interaction, reply } = fakeInteraction('de');
    await statusCommand.execute(interaction, fakeClient);
    const text = v2Text(reply.mock.calls[0]?.[0]);
    expect(text).toContain('Bot-Status');
    expect(text).toContain('Mitglieder (zwischengespeichert)');
  });

  it('/buttons labels the preview buttons in German', async () => {
    const { interaction, reply } = fakeInteraction('de-DE');
    await buttonsCommand.execute(interaction, fakeClient);
    const text = v2Text(reply.mock.calls[0]?.[0]);
    expect(text).toContain('Beispiel-Buttons');
    expect(text).toContain('Primär');
    expect(text).toContain('Deaktiviert');
  });

  it('/uptime answers in German for a German locale', async () => {
    const { interaction, reply } = fakeInteraction('de');
    await uptimeCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain('Online seit');
  });

  it('/modal-builder opens a German modal for a German locale', async () => {
    const { interaction, showModal } = fakeInteraction('de');
    await modalBuilderCommand.execute(interaction, fakeClient);
    const modal = showModal.mock.calls[0]?.[0] as { toJSON: () => unknown };
    const text = JSON.stringify(modal.toJSON());
    expect(text).toContain('Karte erstellen');
    expect(text).toContain('Farbe (Hex');
  });

  it('database query validation returns catalog keys', () => {
    expect(validateReadOnlyQuery('SELECT id FROM user LIMIT 5')).toBeNull();
    expect(validateReadOnlyQuery('')).toBe('bot.database.queryEmpty');
    expect(validateReadOnlyQuery('DELETE FROM user')).toBe('bot.database.querySelectOnly');
  });
});
