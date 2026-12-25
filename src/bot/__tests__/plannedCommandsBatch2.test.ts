import { Collection, MessageFlags, PermissionsBitField } from 'discord.js';

import achievementsCommand from '@/bot/commands/Community/achievements.community';
import activityCommand from '@/bot/commands/Community/activity.community';
import autoTranslateCommand from '@/bot/commands/Community/autoTranslate.community';
import birthdayCommand from '@/bot/commands/Community/birthday.community';
import countingCommand from '@/bot/commands/Community/counting.community';
import giveawayCommand from '@/bot/commands/Community/giveaway.community';
import levelsCommand from '@/bot/commands/Community/levels.community';
import marryCommand from '@/bot/commands/Community/marry.community';
import musicCommand from '@/bot/commands/Community/music.community';
import quizCommand from '@/bot/commands/Community/quiz.community';
import quoteWallCommand from '@/bot/commands/Community/quoteWall.community';
import reputationCommand from '@/bot/commands/Community/reputation.community';
import streakCommand from '@/bot/commands/Community/streak.community';
import apiCommand from '@/bot/commands/Developer/api.developer';
import logsCommand from '@/bot/commands/Developer/logs.developer';
import membershipCommand from '@/bot/commands/Developer/membership.developer';
import connect4Command from '@/bot/commands/Game/connect4.game';
import hangmanCommand from '@/bot/commands/Game/hangman.game';
import memeWarCommand from '@/bot/commands/Game/memeWar.game';
import tictactoeCommand from '@/bot/commands/Game/tictactoe.game';
import defineCommand from '@/bot/commands/General/define.general';
import latestCommand from '@/bot/commands/General/latest.general';
import shortLinkCommand from '@/bot/commands/General/shortLink.general';
import snipeCommand from '@/bot/commands/General/snipe.general';
import weatherCommand from '@/bot/commands/General/weather.general';
import antiAltCommand from '@/bot/commands/Moderation/antiAlt.moderation';
import antiAttachmentCommand from '@/bot/commands/Moderation/antiAttachment.moderation';
import antiCapsCommand from '@/bot/commands/Moderation/antiCaps.moderation';
import antiInviteCommand from '@/bot/commands/Moderation/antiInvite.moderation';
import antiMassMentionCommand from '@/bot/commands/Moderation/antiMassMention.moderation';
import antiSpamCommand from '@/bot/commands/Moderation/antiSpam.moderation';
import antiTokenCommand from '@/bot/commands/Moderation/antiToken.moderation';
import appealCommand from '@/bot/commands/Moderation/appeal.moderation';
import autoModCommand from '@/bot/commands/Moderation/autoMod.moderation';
import loggingCommand from '@/bot/commands/Moderation/logging.moderation';
import modAiCommand from '@/bot/commands/Moderation/modAi.moderation';
import noteCommand from '@/bot/commands/Moderation/note.moderation';
import raidProtectCommand from '@/bot/commands/Moderation/raidProtect.moderation';
import reactionRoleCommand from '@/bot/commands/Moderation/reactionRole.moderation';
import verifyCommand from '@/bot/commands/Moderation/verify.moderation';
import welcomeCommand from '@/bot/commands/Moderation/welcome.moderation';
import modalBuilderCommand from '@/bot/commands/Other/modalBuilder.other';
import modalsCommand from '@/bot/commands/Other/modals.other';
import { getGuildSettings, resetGuildFeatures } from '@/bot/services/guildFeatures.service';
import type { NodCordClient } from '@/bot/types';

/**
 * Execute-level tests for the second batch of formerly planned commands
 * (issue #170): the 43 non-dangerous commands. Dangerous commands
 * (eval/deploy/database/nuke/broadcast/reload/webhook/backup) are covered
 * by their own strand and are not part of this batch.
 */

const ALL_BATCH2 = [
  achievementsCommand,
  activityCommand,
  autoTranslateCommand,
  birthdayCommand,
  countingCommand,
  giveawayCommand,
  levelsCommand,
  marryCommand,
  musicCommand,
  quizCommand,
  quoteWallCommand,
  reputationCommand,
  streakCommand,
  apiCommand,
  logsCommand,
  membershipCommand,
  connect4Command,
  hangmanCommand,
  memeWarCommand,
  tictactoeCommand,
  defineCommand,
  latestCommand,
  shortLinkCommand,
  snipeCommand,
  weatherCommand,
  antiAltCommand,
  antiAttachmentCommand,
  antiCapsCommand,
  antiInviteCommand,
  antiMassMentionCommand,
  antiSpamCommand,
  antiTokenCommand,
  appealCommand,
  autoModCommand,
  loggingCommand,
  modAiCommand,
  noteCommand,
  raidProtectCommand,
  reactionRoleCommand,
  verifyCommand,
  welcomeCommand,
  modalBuilderCommand,
  modalsCommand,
];

interface FakeOptions {
  strings?: Record<string, string | null>;
  integers?: Record<string, number | null>;
  booleans?: Record<string, boolean | null>;
  users?: Record<string, unknown>;
  subcommand?: string;
}

function fakeInteraction(options: FakeOptions = {}, overrides: Record<string, unknown> = {}) {
  const reply = jest.fn().mockResolvedValue({ react: jest.fn().mockResolvedValue(undefined) });
  const interaction = {
    user: { id: 'user-1', tag: 'tester#0001', username: 'tester', bot: false },
    guild: { id: 'guild-1', name: 'Test Guild', memberCount: 42 },
    channelId: 'channel-1',
    inGuild: () => true,
    memberPermissions: new PermissionsBitField(PermissionsBitField.Flags.Administrator),
    options: {
      getString: (name: string) => options.strings?.[name] ?? null,
      getInteger: (name: string) => options.integers?.[name] ?? null,
      getBoolean: (name: string) => options.booleans?.[name] ?? null,
      getUser: (name: string) => options.users?.[name] ?? null,
      getChannel: () => ({ id: 'channel-9' }),
      getRole: () => ({ id: 'role-1', toString: () => '<@&role-1>' }),
      getSubcommand: () => options.subcommand ?? '',
    },
    reply,
    deferReply: jest.fn().mockResolvedValue(undefined),
    editReply: jest.fn().mockResolvedValue(undefined),
    showModal: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  return { interaction: interaction as never, reply, raw: interaction };
}

const fakeClient = {
  commands: new Collection(),
  guilds: { cache: new Collection() },
  ws: { ping: 42, shards: new Collection() },
  uptime: 60_000,
  user: { id: 'bot-1', tag: 'bot#0001' },
} as unknown as NodCordClient;

beforeEach(() => resetGuildFeatures());

interface V2PayloadLike {
  components?: Array<{ toJSON: () => unknown }>;
  flags?: number;
}

function v2Text(payload: unknown): string {
  const like = payload as V2PayloadLike;
  expect((like.flags ?? 0) & MessageFlags.IsComponentsV2).toBe(MessageFlags.IsComponentsV2);
  return JSON.stringify(like.components?.map((component) => component.toJSON()) ?? []);
}

function isEphemeral(payload: unknown): boolean {
  return (
    (((payload as V2PayloadLike).flags ?? 0) & MessageFlags.Ephemeral) === MessageFlags.Ephemeral
  );
}

describe('batch 2 commands (issue #170)', () => {
  it('registers 43 commands with valid unique Discord names', () => {
    expect(ALL_BATCH2).toHaveLength(43);
    const names = ALL_BATCH2.map((command) => command.data.name);
    expect(new Set(names).size).toBe(43);
    for (const name of names) {
      expect(name).toMatch(/^[a-z0-9-]{1,32}$/);
    }
  });

  it('anti-caps toggle needs Manage Guild and flips the setting', async () => {
    const denied = fakeInteraction(
      { booleans: { enabled: true } },
      { memberPermissions: new PermissionsBitField(0n) },
    );
    await antiCapsCommand.execute(denied.interaction, fakeClient);
    expect(v2Text(denied.reply.mock.calls[0]?.[0])).toContain('do not have permission');
    expect(getGuildSettings('guild-1').antiCaps).toBe(false);

    const allowed = fakeInteraction({ booleans: { enabled: true } });
    await antiCapsCommand.execute(allowed.interaction, fakeClient);
    expect(getGuildSettings('guild-1').antiCaps).toBe(true);
  });

  it('automod status lists filters, toggle sets the master switch', async () => {
    const toggle = fakeInteraction({ subcommand: 'toggle', booleans: { enabled: true } });
    await autoModCommand.execute(toggle.interaction, fakeClient);
    expect(getGuildSettings('guild-1').autoMod).toBe(true);
    expect(v2Text(toggle.reply.mock.calls[0]?.[0])).toContain('Anti-caps');
  });

  it('streak check-in and reputation give work end to end', async () => {
    const checkin = fakeInteraction({ subcommand: 'checkin' });
    await streakCommand.execute(checkin.interaction, fakeClient);
    expect(v2Text(checkin.reply.mock.calls[0]?.[0])).toContain('Checked in');

    const give = fakeInteraction({
      subcommand: 'give',
      users: { user: { id: 'user-2', tag: 'target#0002', bot: false } },
    });
    await reputationCommand.execute(give.interaction, fakeClient);
    expect(v2Text(give.reply.mock.calls[0]?.[0])).toContain('gave reputation');
  });

  it('birthday set rejects invalid dates and saves valid ones', async () => {
    const bad = fakeInteraction({ subcommand: 'set', strings: { date: '31.02' } });
    await birthdayCommand.execute(bad.interaction, fakeClient);
    expect(isEphemeral(bad.reply.mock.calls[0]?.[0])).toBe(true);

    const good = fakeInteraction({ subcommand: 'set', strings: { date: '24.12' } });
    await birthdayCommand.execute(good.interaction, fakeClient);
    expect(v2Text(good.reply.mock.calls[0]?.[0])).toContain('24.12');
  });

  it('short-link only accepts https and resolves its code', async () => {
    const bad = fakeInteraction({
      subcommand: 'create',
      strings: { url: 'http://example.com' },
    });
    await shortLinkCommand.execute(bad.interaction, fakeClient);
    expect(v2Text(bad.reply.mock.calls[0]?.[0])).toContain('https');

    const good = fakeInteraction({
      subcommand: 'create',
      strings: { url: 'https://example.com/page' },
    });
    await shortLinkCommand.execute(good.interaction, fakeClient);
    const code = v2Text(good.reply.mock.calls[0]?.[0]).match(/`([0-9a-f]{8})`/)?.[1];
    expect(code).toBeTruthy();
    const open = fakeInteraction({ subcommand: 'open', strings: { code: code ?? '' } });
    await shortLinkCommand.execute(open.interaction, fakeClient);
    expect(v2Text(open.reply.mock.calls[0]?.[0])).toContain('https://example.com/page');
  });

  it('/api and /logs are owner-only and fail closed', async () => {
    const original = process.env['OWNER_ID'];
    delete process.env['OWNER_ID'];
    const api = fakeInteraction();
    await apiCommand.execute(api.interaction, fakeClient);
    expect(v2Text(api.reply.mock.calls[0]?.[0])).toContain('OWNER_ID');
    const logs = fakeInteraction();
    await logsCommand.execute(logs.interaction, fakeClient);
    expect(v2Text(logs.reply.mock.calls[0]?.[0])).toContain('OWNER_ID');
    if (original === undefined) delete process.env['OWNER_ID'];
    else process.env['OWNER_ID'] = original;
  });

  it('snipe and note refuse members without moderation permission', async () => {
    const noPerms = { memberPermissions: new PermissionsBitField(0n) };
    const snipe = fakeInteraction({}, noPerms);
    await snipeCommand.execute(snipe.interaction, fakeClient);
    expect(v2Text(snipe.reply.mock.calls[0]?.[0])).toContain('do not have permission');

    const note = fakeInteraction(
      {
        subcommand: 'add',
        users: { user: { id: 'user-2', tag: 'target#0002' } },
        strings: { text: 'watch' },
      },
      noPerms,
    );
    await noteCommand.execute(note.interaction, fakeClient);
    expect(v2Text(note.reply.mock.calls[0]?.[0])).toContain('do not have permission');
  });

  it('tic-tac-toe against the bot answers with a bot move', async () => {
    const start = fakeInteraction({ subcommand: 'start' });
    await tictactoeCommand.execute(start.interaction, fakeClient);
    const move = fakeInteraction({ subcommand: 'move', integers: { cell: 1 } });
    await tictactoeCommand.execute(move.interaction, fakeClient);
    expect(v2Text(move.reply.mock.calls[0]?.[0])).toContain('O');
  });

  it('modals and modal-builder open a modal', async () => {
    const modals = fakeInteraction();
    await modalsCommand.execute(modals.interaction, fakeClient);
    expect(modals.raw.showModal).toHaveBeenCalledTimes(1);
    const builder = fakeInteraction();
    await modalBuilderCommand.execute(builder.interaction, fakeClient);
    expect(builder.raw.showModal).toHaveBeenCalledTimes(1);
  });
});
