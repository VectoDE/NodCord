import { Collection, MessageFlags } from 'discord.js';

import achievementsCommand from '@/bot/commands/Community/achievements.community';
import avatarCommand from '@/bot/commands/Community/avatar.community';
import activityCommand from '@/bot/commands/Community/activity.community';
import asciiCommand from '@/bot/commands/Community/ascii.community';
import challengeCommand from '@/bot/commands/Community/challenge.community';
import feedbackCommand from '@/bot/commands/Community/feedback.community';
import levelsCommand from '@/bot/commands/Community/levels.community';
import profileCommand from '@/bot/commands/Community/profile.community';
import quizCommand from '@/bot/commands/Community/quiz.community';
import complimentCommand from '@/bot/commands/Community/compliment.community';
import roastCommand from '@/bot/commands/Community/roast.community';
import storyCommand from '@/bot/commands/Community/story.community';
import streakCommand from '@/bot/commands/Community/streak.community';
import suggestCommand from '@/bot/commands/Community/suggest.community';
import topicCommand from '@/bot/commands/Community/topic.community';
import type { NodCordClient } from '@/bot/types';

/**
 * Community commands answer from the message catalogs: English by default
 * and German for a German interaction locale, still as Components V2
 * payloads.
 */

interface FakeOptions {
  strings?: Record<string, string | null>;
  users?: Record<string, unknown>;
  subcommand?: string;
}

function fakeInteraction(locale: string | undefined, options: FakeOptions = {}) {
  const reply = jest.fn().mockResolvedValue({ react: jest.fn().mockResolvedValue(undefined) });
  const interaction = {
    locale,
    guildLocale: undefined,
    user: {
      id: 'user-1',
      tag: 'tester#0001',
      username: 'tester',
      bot: false,
      createdTimestamp: 1_600_000_000_000,
      displayAvatarURL: () => 'https://example.invalid/avatar.png',
    },
    guild: {
      id: 'guild-1',
      name: 'Test Guild',
      members: {
        fetch: jest.fn().mockResolvedValue({
          displayName: 'tester',
          displayColor: 0,
          joinedTimestamp: 1_700_000_000_000,
          roles: { cache: { size: 2 }, highest: { id: 'guild-1' } },
        }),
      },
    },
    channelId: 'channel-1',
    inGuild: () => true,
    options: {
      getString: (name: string) => options.strings?.[name] ?? null,
      getUser: (name: string) => options.users?.[name] ?? null,
      getSubcommand: () => options.subcommand ?? 'show',
      getBoolean: () => null,
      getInteger: () => 1,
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

describe('community commands i18n', () => {
  it('/ascii asks for a text in English by default and German for a German locale', async () => {
    const en = fakeInteraction(undefined, { strings: { text: '   ' } });
    await asciiCommand.execute(en.interaction, fakeClient);
    expect(v2Text(en.reply.mock.calls[0]?.[0])).toContain('Please provide a text.');

    const de = fakeInteraction('de', { strings: { text: '   ' } });
    await asciiCommand.execute(de.interaction, fakeClient);
    expect(v2Text(de.reply.mock.calls[0]?.[0])).toContain('Bitte gib einen Text an.');
  });

  it('/achievements uses German title and states for a German locale', async () => {
    const { interaction, reply } = fakeInteraction('de-DE');
    await achievementsCommand.execute(interaction, fakeClient);
    const text = v2Text(reply.mock.calls[0]?.[0]);
    expect(text).toContain('Erfolge von tester#0001');
    expect(text).toContain('Gesperrt: Erste Schritte');
    expect(text).not.toContain('Achievements of');
  });

  it('/suggest uses German title and footer for a German locale', async () => {
    const { interaction, reply } = fakeInteraction('de', {
      strings: { suggestion: 'Mehr Katzenbilder' },
    });
    await suggestCommand.execute(interaction, fakeClient);
    const text = v2Text(reply.mock.calls[0]?.[0]);
    expect(text).toContain('Vorschlag');
    expect(text).toContain('Vorgeschlagen von tester#0001');
  });

  it('/compliment answers in German for a German locale', async () => {
    const { interaction, reply } = fakeInteraction('de');
    await complimentCommand.execute(interaction, fakeClient);
    const text = v2Text(reply.mock.calls[0]?.[0]);
    expect(text).toMatch(/du |dein|deine/);
    expect(text).not.toContain('you ');
  });

  it('/streak show answers in German for a German locale', async () => {
    const { interaction, reply } = fakeInteraction('de', { subcommand: 'show' });
    await streakCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain('Deine Check-in-Serie:');
  });

  it('/topic uses the German title for a German locale', async () => {
    const { interaction, reply } = fakeInteraction('de');
    await topicCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain('Gesprächsstarter');
  });

  it('/activity uses German field names and footer for a German locale', async () => {
    const { interaction, reply } = fakeInteraction('de');
    await activityCommand.execute(interaction, fakeClient);
    const text = v2Text(reply.mock.calls[0]?.[0]);
    expect(text).toContain('Aktivität von tester#0001');
    expect(text).toContain('Nachrichten (diese Sitzung)');
    expect(text).not.toContain('Messages (this session)');
  });

  it('/challenge uses German title and footer for a German locale', async () => {
    const { interaction, reply } = fakeInteraction('de');
    await challengeCommand.execute(interaction, fakeClient);
    const text = v2Text(reply.mock.calls[0]?.[0]);
    expect(text).toContain('Challenge des Tages');
    expect(text).toContain('Jeden Tag erscheint eine neue Challenge (UTC).');
  });

  it('/roast refuses bots in German for a German locale', async () => {
    const { interaction, reply } = fakeInteraction('de', {
      users: { user: { id: 'bot-2', bot: true } },
    });
    await roastCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain('Bots sind immun gegen Roasts.');
  });

  it('/story uses the German prompt for a German locale', async () => {
    const { interaction, reply } = fakeInteraction('de');
    await storyCommand.execute(interaction, fakeClient);
    const text = v2Text(reply.mock.calls[0]?.[0]);
    expect(text).toContain('Story-Idee');
    expect(text).toContain('Schreibe eine kurze Geschichte über');
    expect(text).toContain('Die Wendung:');
  });

  it('/avatar uses German title and footer for a German locale', async () => {
    const { interaction, reply } = fakeInteraction('de');
    await avatarCommand.execute(interaction, fakeClient);
    const text = v2Text(reply.mock.calls[0]?.[0]);
    expect(text).toContain('Avatar-Vorschau');
    expect(text).toContain('Angefordert von tester#0001');
  });

  it('/levels leaderboard uses German title for a German locale', async () => {
    const { interaction, reply } = fakeInteraction('de', { subcommand: 'leaderboard' });
    await levelsCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain('XP-Rangliste');
  });

  it('/profile uses German field names for a German locale', async () => {
    const { interaction, reply } = fakeInteraction('de');
    await profileCommand.execute(interaction, fakeClient);
    const text = v2Text(reply.mock.calls[0]?.[0]);
    expect(text).toContain('Kontoalter');
    expect(text).toContain('Höchste Rolle');
  });

  it('/quiz start asks in German for a German locale', async () => {
    const { interaction, reply } = fakeInteraction('de', { subcommand: 'start' });
    await quizCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain('Antworte mit');
  });
});
