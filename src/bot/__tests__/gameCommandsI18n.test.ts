import { Collection, MessageFlags } from 'discord.js';

import rpsCommand from '@/bot/commands/Game/rps.game';
import shipCommand from '@/bot/commands/Game/ship.game';
import triviaCommand from '@/bot/commands/Game/trivia.game';
import type { NodCordClient } from '@/bot/types';

/**
 * Game commands answer from the message catalogs: English by default and
 * German for a German interaction locale, still as Components V2 payloads.
 */

interface FakeOptions {
  strings?: Record<string, string | null>;
  users?: Record<string, unknown>;
}

function fakeInteraction(locale: string | undefined, options: FakeOptions = {}) {
  const reply = jest.fn().mockResolvedValue({ react: jest.fn().mockResolvedValue(undefined) });
  const interaction = {
    locale,
    guildLocale: undefined,
    user: { id: 'user-1', tag: 'tester#0001', username: 'tester', bot: false },
    guild: { id: 'guild-1', name: 'Test Guild' },
    inGuild: () => true,
    options: {
      getString: (name: string) => options.strings?.[name] ?? null,
      getUser: (name: string) => options.users?.[name] ?? null,
    },
    reply,
  };
  return { interaction: interaction as never, reply };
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

describe('game commands i18n', () => {
  it('/rps answers in English by default', async () => {
    const { interaction, reply } = fakeInteraction(undefined, { strings: { choice: 'rock' } });
    await rpsCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain('chose **rock**');
  });

  it('/rps answers in German for a German locale', async () => {
    const { interaction, reply } = fakeInteraction('de', { strings: { choice: 'rock' } });
    await rpsCommand.execute(interaction, fakeClient);
    const text = v2Text(reply.mock.calls[0]?.[0]);
    expect(text).toContain('hat **Stein** gewählt');
    expect(text).not.toContain('chose');
  });

  it('/trivia uses the German catalog texts for a German locale', async () => {
    const { interaction, reply } = fakeInteraction('de-DE');
    await triviaCommand.execute(interaction, fakeClient);
    const text = v2Text(reply.mock.calls[0]?.[0]);
    expect(text).toContain('Quizfrage');
    expect(text).toContain('Antwort:');
  });

  it('/ship rejects the same member twice in German', async () => {
    const member = { id: 'user-2', bot: false };
    const { interaction, reply } = fakeInteraction('de', {
      users: { first: member, second: member },
    });
    await shipCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain('zwei verschiedene Mitglieder');
  });
});
