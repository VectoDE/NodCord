import { Collection, MessageFlags } from 'discord.js';

import achievementsCommand from '@/bot/commands/Community/achievements.community';
import activityCommand from '@/bot/commands/Community/activity.community';
import asciiCommand from '@/bot/commands/Community/ascii.community';
import challengeCommand from '@/bot/commands/Community/challenge.community';
import complimentCommand from '@/bot/commands/Community/compliment.community';
import roastCommand from '@/bot/commands/Community/roast.community';
import storyCommand from '@/bot/commands/Community/story.community';
import streakCommand from '@/bot/commands/Community/streak.community';
import suggestCommand from '@/bot/commands/Community/suggest.community';
import topicCommand from '@/bot/commands/Community/topic.community';
import avatarCommand from '@/bot/commands/Community/avatar.community';
import badgesCommand from '@/bot/commands/Community/badges.community';
import birthdayCommand from '@/bot/commands/Community/birthday.community';
import feedbackCommand from '@/bot/commands/Community/feedback.community';
import levelsCommand from '@/bot/commands/Community/levels.community';
import musicCommand from '@/bot/commands/Community/music.community';
import profileCommand from '@/bot/commands/Community/profile.community';
import quizCommand from '@/bot/commands/Community/quiz.community';
import quoteWallCommand from '@/bot/commands/Community/quoteWall.community';
import reputationCommand from '@/bot/commands/Community/reputation.community';
import { createTranslateConsentCommand } from '@/bot/commands/Community/translateConsent.community';
import prisma from '@/services/prisma.service';
import afkCommand from '@/bot/commands/Community/afk.community';
import aiChatCommand from '@/bot/commands/Community/aiChat.community';
import autoTranslateCommand from '@/bot/commands/Community/autoTranslate.community';
import countingCommand from '@/bot/commands/Community/counting.community';
import emojiCommand from '@/bot/commands/Community/emoji.community';
import giveawayCommand from '@/bot/commands/Community/giveaway.community';
import impersonateCommand from '@/bot/commands/Community/impersonate.community';
import marryCommand from '@/bot/commands/Community/marry.community';
import pollCommand from '@/bot/commands/Community/poll.community';
import { createTranslateCommand } from '@/bot/commands/Community/translator.community';
import { createAiChat } from '@/bot/services/aiChat.service';
import { fetchAfkStatus } from '@/bot/services/afk.service';
import type { NodCordClient } from '@/bot/types';

/**
 * Community commands answer from the message catalogs: English by default
 * and German for a German interaction locale, still as Components V2
 * payloads.
 */

jest.mock('@/bot/services/aiChat.service', () => ({
  AiServiceUnavailableError: class AiServiceUnavailableError extends Error {},
  createAiChat: jest.fn(),
  fetchAiSession: jest.fn(),
}));

jest.mock('@/bot/services/afk.service', () => ({
  AfkServiceError: class AfkServiceError extends Error {},
  setAfkStatus: jest.fn(),
  clearAfkStatus: jest.fn(),
  fetchAfkStatus: jest.fn(),
  setCacheEntry: jest.fn(),
}));

jest.mock('@/services/prisma.service', () => ({
  __esModule: true,
  default: {
    feedback: { create: jest.fn().mockResolvedValue({ id: 7 }) },
  },
}));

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
    user: { id: 'user-1', tag: 'tester#0001', username: 'tester', bot: false },
    guild: { id: 'guild-1', name: 'Test Guild' },
    inGuild: () => true,
    options: {
      getString: (name: string) => options.strings?.[name] ?? null,
      getUser: (name: string) => options.users?.[name] ?? null,
      getBoolean: () => null,
      getInteger: () => null,
      getSubcommand: () => options.subcommand ?? 'show',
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

  it('batch: eleven more Community commands answer in German for a German locale', async () => {
    (prisma.feedback.create as jest.Mock).mockResolvedValue({ id: 7 });
    const feedback = fakeInteraction('de', { strings: { text: 'Toll', category: null } });
    await feedbackCommand.execute(feedback.interaction, fakeClient);
    expect(v2Text(feedback.reply.mock.calls[0]?.[0])).toContain(
      'Danke für dein Feedback! Es wurde mit der ID `7` gespeichert.',
    );

    const badgeUser = {
      id: 'user-2',
      tag: 'other#0002',
      flags: null,
      displayAvatarURL: () => 'https://example.com/avatar.png',
      fetch: jest.fn().mockResolvedValue({
        id: 'user-2',
        tag: 'other#0002',
        flags: null,
        displayAvatarURL: () => 'https://example.com/avatar.png',
      }),
    };
    const badges = fakeInteraction('de', { users: { user: badgeUser } });
    await badgesCommand.execute(badges.interaction, fakeClient);
    expect(v2Text(badges.reply.mock.calls[0]?.[0])).toContain(
      'Dieser Nutzer hat keine Profil-Abzeichen.',
    );

    const levels = fakeInteraction('de', { subcommand: 'leaderboard' });
    (levels.interaction as { guild: { id: string } }).guild.id = 'guild-levels-de';
    await levelsCommand.execute(levels.interaction, fakeClient);
    const levelsText = v2Text(levels.reply.mock.calls[0]?.[0]);
    expect(levelsText).toContain('XP-Rangliste');
    expect(levelsText).toContain('Noch hat niemand XP verdient.');

    const avatarUser = {
      id: 'user-2',
      username: 'other',
      displayAvatarURL: () => 'https://example.com/avatar.png',
    };
    const avatar = fakeInteraction('de', { users: { user: avatarUser } });
    await avatarCommand.execute(avatar.interaction, fakeClient);
    const avatarText = v2Text(avatar.reply.mock.calls[0]?.[0]);
    expect(avatarText).toContain('Avatar-Vorschau');
    expect(avatarText).toContain('Angefragt von tester#0001');

    const profile = fakeInteraction('de');
    (profile.interaction as { guild: Record<string, unknown> }).guild['members'] = {
      fetch: jest.fn().mockResolvedValue(null),
    };
    await profileCommand.execute(profile.interaction, fakeClient);
    expect(v2Text(profile.reply.mock.calls[0]?.[0])).toContain(
      'Ich konnte dieses Mitglied auf diesem Server nicht finden.',
    );

    const quiz = fakeInteraction('de', { subcommand: 'answer' });
    await quizCommand.execute(quiz.interaction, fakeClient);
    expect(v2Text(quiz.reply.mock.calls[0]?.[0])).toContain('Hier läuft kein Quiz.');

    const quoteWall = fakeInteraction('de', { subcommand: 'list' });
    (quoteWall.interaction as { guild: { id: string } }).guild.id = 'guild-quotes-de';
    await quoteWallCommand.execute(quoteWall.interaction, fakeClient);
    expect(v2Text(quoteWall.reply.mock.calls[0]?.[0])).toContain('Die Zitatwand ist leer.');

    const consentCommand = createTranslateConsentCommand({
      hasConsent: jest.fn().mockResolvedValue(false),
      revoke: jest.fn().mockResolvedValue(false),
    } as never);
    const consent = fakeInteraction('de', { subcommand: 'status' });
    await consentCommand.execute(consent.interaction, fakeClient);
    expect(v2Text(consent.reply.mock.calls[0]?.[0])).toContain(
      'Du hast /translate nicht zugestimmt.',
    );

    const reputation = fakeInteraction('de', { subcommand: 'leaderboard' });
    (reputation.interaction as { guild: { id: string } }).guild.id = 'guild-rep-de';
    await reputationCommand.execute(reputation.interaction, fakeClient);
    const reputationText = v2Text(reputation.reply.mock.calls[0]?.[0]);
    expect(reputationText).toContain('Reputations-Rangliste');
    expect(reputationText).toContain('Noch keine Reputation vergeben.');

    const music = fakeInteraction('de', { subcommand: 'queue' });
    (music.interaction as { guild: { id: string } }).guild.id = 'guild-music-de';
    await musicCommand.execute(music.interaction, fakeClient);
    const musicText = v2Text(music.reply.mock.calls[0]?.[0]);
    expect(musicText).toContain('Hör-Warteschlange');
    expect(musicText).toContain('Die Warteschlange ist leer.');

    const birthday = fakeInteraction('de', {
      subcommand: 'set',
      strings: { date: 'kein-datum' },
    });
    await birthdayCommand.execute(birthday.interaction, fakeClient);
    expect(v2Text(birthday.reply.mock.calls[0]?.[0])).toContain(
      'Bitte nutze Tag.Monat, zum Beispiel `24.12`.',
    );
  });

  it('batch: English stays the default for the migrated Community commands', async () => {
    const music = fakeInteraction(undefined, { subcommand: 'queue' });
    (music.interaction as { guild: { id: string } }).guild.id = 'guild-music-en';
    await musicCommand.execute(music.interaction, fakeClient);
    expect(v2Text(music.reply.mock.calls[0]?.[0])).toContain('Listening queue');

    const birthday = fakeInteraction(undefined, {
      subcommand: 'upcoming',
    });
    (birthday.interaction as { guild: { id: string } }).guild.id = 'guild-birthday-en';
    await birthdayCommand.execute(birthday.interaction, fakeClient);
    expect(v2Text(birthday.reply.mock.calls[0]?.[0])).toContain('Upcoming birthdays');
  });

  it('batch 2: remaining Community commands answer in German for a German locale', async () => {
    const emoji = fakeInteraction('de', { strings: { input: 'kein-emoji' } });
    await emojiCommand.execute(emoji.interaction, fakeClient);
    expect(v2Text(emoji.reply.mock.calls[0]?.[0])).toContain('Ich kann nur eigene Server-Emojis');

    const autoTranslate = fakeInteraction('de', { subcommand: 'status' });
    (autoTranslate.interaction as { guild: { id: string } }).guild.id = 'guild-autotr-de';
    await autoTranslateCommand.execute(autoTranslate.interaction, fakeClient);
    expect(v2Text(autoTranslate.reply.mock.calls[0]?.[0])).toContain(
      'Auto-Translate ist für dich aus.',
    );

    const counting = fakeInteraction('de', { subcommand: 'status' });
    (counting.interaction as { guild: { id: string } }).guild.id = 'guild-counting-de';
    await countingCommand.execute(counting.interaction, fakeClient);
    expect(v2Text(counting.reply.mock.calls[0]?.[0])).toContain(
      'Counting ist noch nicht eingerichtet.',
    );

    const poll = fakeInteraction('de', {
      strings: { question: 'Frage?', option1: 'Ja', option2: 'ja' },
    });
    await pollCommand.execute(poll.interaction, fakeClient);
    expect(v2Text(poll.reply.mock.calls[0]?.[0])).toContain(
      'Umfrage-Optionen müssen sich voneinander unterscheiden.',
    );

    const marry = fakeInteraction('de', { subcommand: 'status' });
    (marry.interaction as { guild: { id: string } }).guild.id = 'guild-marry-de';
    await marryCommand.execute(marry.interaction, fakeClient);
    expect(v2Text(marry.reply.mock.calls[0]?.[0])).toContain(
      '**tester#0001** ist auf diesem Server nicht verheiratet.',
    );

    const impersonate = fakeInteraction('de', {
      strings: { message: 'Hallo' },
      users: { user: { id: 'user-2', username: 'other' } },
    });
    (impersonate.interaction as { guild: Record<string, unknown> }).guild['ownerId'] = 'user-1';
    (impersonate.interaction as { channel: unknown }).channel = {};
    await impersonateCommand.execute(impersonate.interaction, fakeClient);
    expect(v2Text(impersonate.reply.mock.calls[0]?.[0])).toContain(
      'Ich kann Nutzer nur in Textkanälen imitieren.',
    );

    const giveaway = fakeInteraction('de', { subcommand: 'status' });
    (giveaway.interaction as { guild: { id: string } }).guild.id = 'guild-giveaway-de';
    await giveawayCommand.execute(giveaway.interaction, fakeClient);
    expect(v2Text(giveaway.reply.mock.calls[0]?.[0])).toContain('Gerade läuft kein Gewinnspiel.');

    (createAiChat as jest.Mock).mockResolvedValue({
      messages: [{ role: 'ASSISTANT', content: 'Antwort' }],
      session: { id: 'session-1', updatedAt: new Date().toISOString() },
      provider: 'test',
      latencyMs: 12,
      usage: null,
    });
    const ai = fakeInteraction('de', { strings: { query: 'Frage?' } });
    const aiEdit = jest.fn().mockResolvedValue(undefined);
    (ai.interaction as Record<string, unknown>)['deferReply'] = jest
      .fn()
      .mockResolvedValue(undefined);
    (ai.interaction as Record<string, unknown>)['editReply'] = aiEdit;
    await aiChatCommand.execute(ai.interaction, fakeClient);
    const aiText = v2Text(aiEdit.mock.calls[0]?.[0]);
    expect(aiText).toContain('NodCord KI-Assistent');
    expect(aiText).toContain('Sitzungs-ID');
    expect(aiText).toContain('Nutze die Sitzungs-ID');

    (fetchAfkStatus as jest.Mock).mockResolvedValue(null);
    const afk = fakeInteraction('de', { subcommand: 'status' });
    (afk.interaction as Record<string, unknown>)['guildId'] = 'guild-1';
    const afkEdit = jest.fn().mockResolvedValue(undefined);
    (afk.interaction as Record<string, unknown>)['deferReply'] = jest
      .fn()
      .mockResolvedValue(undefined);
    (afk.interaction as Record<string, unknown>)['editReply'] = afkEdit;
    await afkCommand.execute(afk.interaction, fakeClient);
    expect(v2Text(afkEdit.mock.calls[0]?.[0])).toContain(
      'tester#0001 ist gerade nicht als AFK markiert.',
    );

    const translateCommand = createTranslateCommand({
      consentStore: {} as never,
      translate: jest.fn(),
      isConfigured: () => false,
      cooldown: { remaining: () => 0, start: jest.fn() } as never,
      consentTimeoutMs: 1000,
    });
    const translate = fakeInteraction('de', { strings: { text: 'Hallo', to: 'en' } });
    await translateCommand.execute(translate.interaction, fakeClient);
    expect(v2Text(translate.reply.mock.calls[0]?.[0])).toContain(
      'Übersetzung ist auf diesem Bot nicht konfiguriert.',
    );
  });
});
