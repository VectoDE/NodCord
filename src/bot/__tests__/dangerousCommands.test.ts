import { ChannelType, Collection, MessageFlags, PermissionsBitField } from 'discord.js';

import { setBotSettingsCacheForTests } from '@/bot/services/botConfig.service';

import apiCommand from '@/bot/commands/Developer/api.developer';
import broadcastCommand from '@/bot/commands/Developer/broadcast.developer';
import databaseCommand, {
  validateReadOnlyQuery,
} from '@/bot/commands/Developer/database.developer';
import deployCommand from '@/bot/commands/Developer/deploy.developer';
import evalCommand, { evaluateOwnerCode } from '@/bot/commands/Developer/eval.developer';
import logsCommand, { tailLines } from '@/bot/commands/Developer/logs.developer';
import membershipCommand from '@/bot/commands/Developer/membership.developer';
import webhookCommand from '@/bot/commands/Developer/webhook.developer';
import impersonateCommand from '@/bot/commands/Community/impersonate.community';
import backupCommand, { parseGuildBackup } from '@/bot/commands/Moderation/backup.moderation';
import banCommand from '@/bot/commands/Moderation/ban.moderation';
import kickCommand from '@/bot/commands/Moderation/kick.moderation';
import loggingCommand from '@/bot/commands/Moderation/logging.moderation';
import muteCommand from '@/bot/commands/Moderation/mute.moderation';
import nukeCommand, { isProtectedChannel } from '@/bot/commands/Moderation/nuke.moderation';
import purgeCommand from '@/bot/commands/Moderation/purge.moderation';
import timeoutCommand from '@/bot/commands/Moderation/timeout.moderation';
import warnCommand from '@/bot/commands/Moderation/warn.moderation';
import {
  RateLimiter,
  adminRateLimiter,
  clearAuditTrail,
  getAuditTrail,
  memberHierarchyDenial,
  redactSecrets,
  resolveAuditChannelId,
} from '@/bot/services/adminGuard.service';
import type { NodCordClient } from '@/bot/types';
import prisma from '@/services/prisma.service';

jest.mock('@/services/prisma.service', () => ({
  __esModule: true,
  default: {
    apiKey: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      delete: jest.fn(),
    },
    log: { create: jest.fn() },
    warn: { create: jest.fn() },
    prefix: { findUnique: jest.fn(), upsert: jest.fn() },
    antilink: { findUnique: jest.fn(), upsert: jest.fn() },
    joinRole: { findFirst: jest.fn(), upsert: jest.fn(), updateMany: jest.fn() },
    user: { count: jest.fn() },
    $queryRawUnsafe: jest.fn(),
  },
}));

/**
 * Execute-level tests for the dangerous/administrative commands (issue
 * #170): permission gates fail closed, destructive actions need an explicit
 * confirmation, secrets are redacted and actions are audit-logged.
 */

interface FakeOptions {
  strings?: Record<string, string | null>;
  integers?: Record<string, number | null>;
  users?: Record<string, unknown>;
  channels?: Record<string, unknown>;
  attachments?: Record<string, unknown>;
  subcommand?: string;
}

interface V2PayloadLike {
  components?: Array<{ toJSON: () => unknown }>;
  flags?: number;
  files?: unknown[];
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

const ADMIN = new PermissionsBitField(PermissionsBitField.Flags.Administrator);
const NONE = new PermissionsBitField(0n);

function fakeInteraction(
  options: FakeOptions = {},
  overrides: Record<string, unknown> = {},
  confirm = true,
) {
  const reply = jest.fn().mockImplementation(async () => ({
    awaitMessageComponent: async () => ({
      customId: confirm ? 'admin-confirm' : 'admin-cancel',
      user: { id: (overrides['user'] as { id: string } | undefined)?.id ?? 'owner-1' },
      update: jest.fn().mockResolvedValue(undefined),
    }),
  }));
  const editReply = jest.fn().mockResolvedValue(undefined);
  const interaction = {
    user: { id: 'owner-1', tag: 'owner#0001', username: 'owner', bot: false },
    guildId: 'guild-1',
    guild: {
      id: 'guild-1',
      name: 'Test Guild',
      ownerId: 'guild-owner',
      systemChannelId: 'sys-1',
      rulesChannelId: null,
      publicUpdatesChannelId: null,
      members: {
        me: { permissions: ADMIN },
        fetch: jest.fn().mockResolvedValue(null),
        prune: jest.fn().mockResolvedValue(0),
      },
      roles: { cache: new Collection(), create: jest.fn() },
      channels: { cache: new Collection(), create: jest.fn() },
      fetchWebhooks: jest.fn().mockResolvedValue(new Collection()),
    },
    channel: null,
    inGuild: () => true,
    memberPermissions: ADMIN,
    client: { channels: { fetch: jest.fn().mockResolvedValue(null) } },
    options: {
      getString: (name: string) => options.strings?.[name] ?? null,
      getInteger: (name: string) => options.integers?.[name] ?? null,
      getBoolean: () => null,
      getUser: (name: string) => options.users?.[name] ?? null,
      getChannel: (name: string) => options.channels?.[name] ?? null,
      getAttachment: (name: string) => options.attachments?.[name] ?? null,
      getSubcommand: () => options.subcommand ?? '',
    },
    reply,
    editReply,
    ...overrides,
  };
  return { interaction: interaction as never, reply, editReply, raw: interaction };
}

const fakeClient = {
  commands: new Collection(),
  commandArray: [],
  guilds: { cache: new Collection() },
  ws: { ping: 42 },
  uptime: 60_000,
  user: { id: 'bot-1', tag: 'bot#0001' },
  handleCommands: jest.fn().mockResolvedValue(undefined),
  destroy: jest.fn(),
} as unknown as NodCordClient;

const db = prisma as unknown as {
  apiKey: { findMany: jest.Mock; findUnique: jest.Mock; delete: jest.Mock };
  log: { create: jest.Mock };
  warn: { create: jest.Mock };
  prefix: { findUnique: jest.Mock; upsert: jest.Mock };
  antilink: { findUnique: jest.Mock; upsert: jest.Mock };
  joinRole: { findFirst: jest.Mock; upsert: jest.Mock; updateMany: jest.Mock };
  user: { count: jest.Mock };
  $queryRawUnsafe: jest.Mock;
};

beforeEach(() => {
  db.apiKey.findMany.mockResolvedValue([
    {
      id: 'key-1',
      name: 'ci',
      userId: 'user-9',
      createdAt: new Date('2026-01-01'),
      expiresAt: new Date('2027-01-01'),
      lastUsedAt: null,
    },
  ]);
  db.apiKey.findUnique.mockResolvedValue({ id: 'key-1', name: 'ci', userId: 'user-9' });
  db.apiKey.delete.mockResolvedValue({});
  db.log.create.mockResolvedValue({});
  db.warn.create.mockResolvedValue({});
  db.user.count.mockResolvedValue(3);
  db.$queryRawUnsafe.mockResolvedValue([{ ok: 1 }]);
  adminRateLimiter.reset();
  clearAuditTrail();
  // In-memory Prefix row backing the database guild settings repository,
  // so /logging persistence is exercised through the real repository.
  let prefixRow: { guildId: string; prefix: string; metadata: unknown } | null = null;
  db.prefix.findUnique.mockImplementation(async () => prefixRow);
  db.prefix.upsert.mockImplementation(
    async (args: {
      create: { guildId: string; prefix: string; metadata: unknown };
      update: { prefix: string; metadata: unknown };
    }) => {
      prefixRow = prefixRow ? { ...prefixRow, ...args.update } : { ...args.create };
      return prefixRow;
    },
  );
  db.antilink.findUnique.mockResolvedValue(null);
  db.antilink.upsert.mockResolvedValue({});
  db.joinRole.findFirst.mockResolvedValue(null);
  db.joinRole.upsert.mockResolvedValue({});
  db.joinRole.updateMany.mockResolvedValue({ count: 0 });
  setBotSettingsCacheForTests({ ownerId: 'owner-1' });
});

describe('admin guard primitives', () => {
  it('redacts tokens, webhook URLs, database URLs and assignments', () => {
    const dirty =
      'token=abc123 https://discord.com/api/webhooks/123/secret mysql://u:p@host/db Bearer xyz.123 sk-1234567890abcdefghij';
    const clean = redactSecrets(dirty);
    expect(clean).not.toContain('abc123');
    expect(clean).not.toContain('secret');
    expect(clean).not.toContain('mysql://');
    expect(clean).not.toContain('sk-1234');
    expect(clean).toContain('[redacted]');
  });

  it('rate limiter blocks after the limit and recovers after the window', () => {
    const limiter = new RateLimiter();
    expect(limiter.check('k', 2, 1000, 0).allowed).toBe(true);
    expect(limiter.check('k', 2, 1000, 100).allowed).toBe(true);
    const blocked = limiter.check('k', 2, 1000, 200);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBeGreaterThan(0);
    expect(limiter.check('k', 2, 1000, 1101).allowed).toBe(true);
  });

  it('tailLines filters by level', () => {
    expect(tailLines('a info\nb error\nc error', 1, 'error')).toEqual(['c error']);
  });
});

describe('/eval', () => {
  it('evaluates expressions without exposing process', async () => {
    await expect(evaluateOwnerCode('1 + 2', {})).resolves.toBe('3');
    await expect(evaluateOwnerCode('typeof process', {})).resolves.toBe('undefined');
    await expect(evaluateOwnerCode('guildCount', { guildCount: 7 })).resolves.toBe('7');
  });

  it('times out on an infinite loop', async () => {
    await expect(evaluateOwnerCode('while (true) {}', {})).rejects.toThrow();
  });

  it('fails closed for non-owners and when the env gate is off', async () => {
    const stranger = fakeInteraction(
      { strings: { code: '1+1' } },
      { user: { id: 'stranger', tag: 's#1', username: 's' } },
    );
    await evalCommand.execute(stranger.interaction, fakeClient);
    expect(v2Text(stranger.reply.mock.calls[0]?.[0])).toContain('not authorised');

    const gated = fakeInteraction({ strings: { code: '1+1' } });
    await evalCommand.execute(gated.interaction, fakeClient);
    expect(v2Text(gated.reply.mock.calls[0]?.[0])).toContain('evalEnabled');
  });

  it('runs for the owner with the gate on and redacts the output', async () => {
    setBotSettingsCacheForTests({ ownerId: 'owner-1', evalEnabled: true });
    const { interaction, reply } = fakeInteraction({
      strings: { code: "'token=supersecretvalue'" },
    });
    await evalCommand.execute(interaction, fakeClient);
    const payload = reply.mock.calls[0]?.[0];
    expect(isEphemeral(payload)).toBe(true);
    expect(v2Text(payload)).not.toContain('supersecretvalue');
    expect(getAuditTrail().some((entry) => entry.action === 'eval')).toBe(true);
    expect(getAuditTrail()[0]?.detail).not.toContain('supersecretvalue');
  });
});

describe('/database', () => {
  it('validator accepts one SELECT and rejects writes and stacking', () => {
    expect(validateReadOnlyQuery('SELECT id FROM user LIMIT 5')).toBeNull();
    expect(validateReadOnlyQuery('DELETE FROM user')).not.toBeNull();
    expect(validateReadOnlyQuery('SELECT 1; DROP TABLE user')).not.toBeNull();
    expect(validateReadOnlyQuery('SELECT * FROM user INTO OUTFILE "/tmp/x"')).not.toBeNull();
    expect(validateReadOnlyQuery('UPDATE user SET name = "x"')).not.toBeNull();
  });

  it('validator rejects file access, variable assignment and locking reads', () => {
    expect(validateReadOnlyQuery("SELECT LOAD_FILE('/etc/passwd')")).not.toBeNull();
    expect(validateReadOnlyQuery('SELECT id INTO @taken FROM user')).not.toBeNull();
    expect(validateReadOnlyQuery('SELECT id FROM user FOR UPDATE')).not.toBeNull();
    expect(validateReadOnlyQuery('SELECT id FROM user LOCK IN SHARE MODE')).not.toBeNull();
    expect(validateReadOnlyQuery("SELECT GET_LOCK('x', 10)")).not.toBeNull();
    expect(validateReadOnlyQuery('SELECT id, name FROM user WHERE id = 1')).toBeNull();
    expect(
      validateReadOnlyQuery('WITH recent AS (SELECT id FROM user) SELECT id FROM recent'),
    ).toBeNull();
  });

  it('query subcommand fails closed without the env gate', async () => {
    const { interaction, reply } = fakeInteraction({
      subcommand: 'query',
      strings: { sql: 'SELECT 1' },
    });
    await databaseCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain('databaseQueryEnabled');
  });

  it('status reports reachability for the owner only', async () => {
    const stranger = fakeInteraction(
      { subcommand: 'status' },
      { user: { id: 'stranger', tag: 's#1', username: 's' } },
    );
    await databaseCommand.execute(stranger.interaction, fakeClient);
    expect(v2Text(stranger.reply.mock.calls[0]?.[0])).toContain('not authorised');
  });
});

describe('/nuke', () => {
  function nukeChannel(id = 'chan-1') {
    return {
      id,
      name: 'general',
      type: ChannelType.GuildText,
      clone: jest.fn().mockResolvedValue({ id: 'chan-2', send: jest.fn().mockResolvedValue({}) }),
      delete: jest.fn().mockResolvedValue(undefined),
    };
  }

  it('denies non-admins', async () => {
    const channel = nukeChannel();
    const { interaction, reply } = fakeInteraction(
      { channels: { channel } },
      {
        user: { id: 'member-1', tag: 'm#1', username: 'm' },
        memberPermissions: NONE,
      },
    );
    await nukeCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain('Administrator');
    expect(channel.clone).not.toHaveBeenCalled();
  });

  it('does nothing when the confirmation is cancelled', async () => {
    const channel = nukeChannel();
    const { interaction } = fakeInteraction({ channels: { channel } }, {}, false);
    await nukeCommand.execute(interaction, fakeClient);
    expect(channel.clone).not.toHaveBeenCalled();
    expect(channel.delete).not.toHaveBeenCalled();
  });

  it('clones before deleting and audit-logs after confirmation', async () => {
    const channel = nukeChannel();
    const { interaction } = fakeInteraction({ channels: { channel } });
    await nukeCommand.execute(interaction, fakeClient);
    expect(channel.clone).toHaveBeenCalledTimes(1);
    expect(channel.delete).toHaveBeenCalledTimes(1);
    expect(getAuditTrail().some((entry) => entry.action === 'nuke')).toBe(true);
  });

  it('refuses protected channels', async () => {
    const channel = nukeChannel('sys-1');
    const { interaction, reply } = fakeInteraction({ channels: { channel } });
    await nukeCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain('protected');
    expect(isProtectedChannel({ systemChannelId: 'sys-1' } as never, 'sys-1')).toBe(true);
  });
});

describe('admin commands', () => {
  it('/membership prune shows dry-run and stops at zero', async () => {
    const { interaction, reply } = fakeInteraction({
      subcommand: 'prune',
      integers: { days: 7 },
    });
    await membershipCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain('No members would be pruned');
  });

  it('/webhook list never shows tokens', async () => {
    const hooks = new Collection<string, unknown>();
    hooks.set('hook-1', { id: 'hook-1', name: 'ci', channelId: 'chan-1', token: 'SECRET' });
    const { interaction, reply, raw } = fakeInteraction({ subcommand: 'list' });
    (raw.guild as { fetchWebhooks: unknown }).fetchWebhooks = jest.fn().mockResolvedValue(hooks);
    await webhookCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain('ci');
    expect(v2Text(reply.mock.calls[0]?.[0])).not.toContain('SECRET');
  });

  it('/backup parse validates schema and channel types', () => {
    expect(typeof parseGuildBackup('not json')).toBe('string');
    expect(
      typeof parseGuildBackup(
        JSON.stringify({ version: 1, roles: [], channels: [{ name: 'x', type: 99 }] }),
      ),
    ).toBe('string');
    const ok = parseGuildBackup(
      JSON.stringify({
        version: 1,
        guildId: 'g',
        guildName: 'G',
        createdAt: '2026-01-01',
        roles: [
          {
            name: 'mod',
            color: 0,
            hoist: false,
            mentionable: false,
            permissions: '0',
            position: 1,
          },
        ],
        channels: [],
      }),
    );
    expect(typeof ok).toBe('object');
  });

  it('/backup create replies with an ephemeral attachment', async () => {
    const { interaction, reply } = fakeInteraction({ subcommand: 'create' });
    await backupCommand.execute(interaction, fakeClient);
    const payload = reply.mock.calls[0]?.[0];
    expect(isEphemeral(payload)).toBe(true);
    expect(payload.files).toHaveLength(1);
  });

  it('/logging persists the audit channel in the database settings (#172)', async () => {
    const channelId = '123456789012345678';
    const set = fakeInteraction({
      subcommand: 'set',
      channels: { channel: { id: channelId, type: ChannelType.GuildText } },
    });
    await loggingCommand.execute(set.interaction, fakeClient);
    expect(v2Text(set.reply.mock.calls[0]?.[0])).toContain('stored in the database');
    // Stored in the per-guild Prefix row (metadata.setup.logChannelId),
    // the same setting /setup and the dashboard edit.
    const upsert = db.prefix.upsert.mock.calls.at(-1)?.[0] as {
      create: { metadata: { setup: { logChannelId: string } } };
    };
    expect(upsert.create.metadata.setup.logChannelId).toBe(channelId);
    // The audit consumer resolves the channel from the database.
    await expect(resolveAuditChannelId('guild-1')).resolves.toBe(channelId);

    const status = fakeInteraction({ subcommand: 'status' });
    await loggingCommand.execute(status.interaction, fakeClient);
    expect(v2Text(status.reply.mock.calls[0]?.[0])).toContain(channelId);

    const disable = fakeInteraction({ subcommand: 'disable' });
    await loggingCommand.execute(disable.interaction, fakeClient);
    await expect(resolveAuditChannelId('guild-1')).resolves.toBeUndefined();
  });

  it('audit channel falls back to the adminAuditChannelId bot setting', async () => {
    setBotSettingsCacheForTests({ ownerId: 'owner-1', adminAuditChannelId: '999888777666555444' });
    await expect(resolveAuditChannelId('guild-1')).resolves.toBe('999888777666555444');
    await expect(resolveAuditChannelId(null)).resolves.toBe('999888777666555444');
  });

  it('/impersonate denies non-admins', async () => {
    const { interaction, reply } = fakeInteraction(
      {
        users: { user: { id: 'victim', username: 'victim' } },
        strings: { message: 'hi' },
      },
      {
        user: { id: 'member-1', tag: 'm#1', username: 'm' },
        memberPermissions: NONE,
        channel: { createWebhook: jest.fn() },
      },
    );
    await impersonateCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain('Administrator');
  });
});

describe('owner commands', () => {
  it('/api keys lists metadata without secrets', async () => {
    const { interaction, reply } = fakeInteraction({ subcommand: 'keys' });
    await apiCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain('ci');
    expect(isEphemeral(reply.mock.calls[0]?.[0])).toBe(true);
  });

  it('/broadcast sends with mentions disabled after confirmation', async () => {
    const send = jest.fn().mockResolvedValue({});
    const guilds = new Collection<string, unknown>();
    guilds.set('g1', { systemChannel: { send } });
    const client = {
      ...fakeClient,
      guilds: { cache: guilds },
    } as unknown as NodCordClient;
    const { interaction, editReply } = fakeInteraction({
      strings: { message: '@everyone hello' },
    });
    await broadcastCommand.execute(interaction, client);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0]?.[0]?.allowedMentions).toEqual({ parse: [] });
    expect(v2Text(send.mock.calls[0]?.[0])).toContain('@everyone hello');
    expect(v2Text(editReply.mock.calls[0]?.[0])).toContain('1 sent');
  });

  it('/deploy status and restart gate', async () => {
    const status = fakeInteraction({ subcommand: 'status' });
    await deployCommand.execute(status.interaction, fakeClient);
    expect(v2Text(status.reply.mock.calls[0]?.[0])).toContain('Registered commands');

    const restart = fakeInteraction({ subcommand: 'restart' });
    await deployCommand.execute(restart.interaction, fakeClient);
    expect(v2Text(restart.reply.mock.calls[0]?.[0])).toContain('deployRestartEnabled');
  });

  it('/logs audit shows recorded entries', async () => {
    const set = fakeInteraction({
      subcommand: 'set',
      channels: { channel: { id: 'log-chan', type: ChannelType.GuildText } },
    });
    await loggingCommand.execute(set.interaction, fakeClient);
    const { interaction, reply } = fakeInteraction({ subcommand: 'audit' });
    await logsCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain('logging.set');
  });
});

describe('member-targeting moderation safeguards (confirmation, hierarchy, audit)', () => {
  function targetMember(position = 1) {
    return {
      id: 'target-1',
      roles: { highest: { position } },
      bannable: true,
      kickable: true,
      moderatable: true,
      kick: jest.fn().mockResolvedValue(undefined),
      timeout: jest.fn().mockResolvedValue(undefined),
      send: jest.fn().mockResolvedValue(undefined),
      voice: { channel: { id: 'voice-1' }, setMute: jest.fn().mockResolvedValue(undefined) },
    };
  }

  function moderationInteraction(
    member: ReturnType<typeof targetMember>,
    confirm = true,
    extra: Record<string, unknown> = {},
  ) {
    const targetUser = {
      id: 'target-1',
      tag: 'target#0002',
      send: jest.fn().mockResolvedValue(undefined),
    };
    const bansCreate = jest.fn().mockResolvedValue(undefined);
    const guild = {
      id: 'guild-1',
      name: 'Test Guild',
      ownerId: 'guild-owner',
      members: {
        me: { id: 'bot-1', roles: { highest: { position: 10 } } },
        fetch: jest
          .fn()
          .mockImplementation(async (id: string) =>
            id === 'owner-1' ? { id, roles: { highest: { position: 5 } } } : member,
          ),
      },
      bans: { create: bansCreate },
    };
    const followUp = jest.fn().mockResolvedValue(undefined);
    const { interaction, reply, editReply } = fakeInteraction(
      {
        users: { user: targetUser },
        strings: { reason: 'spam', duration: '30m' },
        integers: { amount: 5 },
      },
      {
        guild,
        member: { roles: { highest: { position: 5 } } },
        client: {
          user: { id: 'bot-1' },
          channels: { fetch: jest.fn().mockResolvedValue(null) },
        },
        followUp,
        ...extra,
      },
      confirm,
    );
    return { interaction, reply, editReply, followUp, targetUser, bansCreate };
  }

  it('hierarchy decision fails closed and protects self, bot and guild owner', () => {
    const base = {
      actorId: 'actor',
      actorHighestPosition: 5,
      actorIsGuildOwner: false,
      botId: 'bot',
      botHighestPosition: 10,
      guildOwnerId: 'owner',
      targetId: 'target',
      targetHighestPosition: 1,
    };
    expect(memberHierarchyDenial(base)).toBeNull();
    expect(memberHierarchyDenial({ ...base, targetId: 'actor' })).toBe('self');
    expect(memberHierarchyDenial({ ...base, targetId: 'bot' })).toBe('bot');
    expect(memberHierarchyDenial({ ...base, targetId: 'owner' })).toBe('guild-owner');
    expect(memberHierarchyDenial({ ...base, targetHighestPosition: 5 })).toBe('actor');
    expect(memberHierarchyDenial({ ...base, actorHighestPosition: null })).toBe('actor');
    expect(
      memberHierarchyDenial({
        ...base,
        actorIsGuildOwner: true,
        actorHighestPosition: 0,
        targetHighestPosition: 10,
      }),
    ).toBe('bot-hierarchy');
    expect(memberHierarchyDenial({ ...base, targetHighestPosition: null })).toBeNull();
    expect(memberHierarchyDenial({ ...base, targetId: 'actor', allowSelf: true })).toBeNull();
  });

  it('/ban does nothing when the confirmation is cancelled', async () => {
    const member = targetMember();
    const { interaction, targetUser, bansCreate } = moderationInteraction(member, false);
    await banCommand.execute(interaction, fakeClient);
    expect(bansCreate).not.toHaveBeenCalled();
    expect(targetUser.send).not.toHaveBeenCalled();
  });

  it('/ban refuses a target at the actor hierarchy level before confirming', async () => {
    const member = targetMember(5);
    const { interaction, reply, bansCreate } = moderationInteraction(member);
    await banCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain('cannot be targeted');
    expect(bansCreate).not.toHaveBeenCalled();
  });

  it('/ban confirms in German, executes, audit-logs and reports publicly', async () => {
    const member = targetMember();
    const { interaction, reply, followUp, bansCreate } = moderationInteraction(member, true, {
      locale: 'de',
    });
    await banCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain('bannen');
    expect(bansCreate).toHaveBeenCalledWith('target-1', { reason: 'spam' });
    expect(getAuditTrail().some((entry) => entry.action === 'ban')).toBe(true);
    expect(v2Text(followUp.mock.calls[0]?.[0])).toContain('wurde erfolgreich gebannt');
  });

  it('/kick, /timeout and /warn require confirmation and audit-log success', async () => {
    const kickMember = targetMember();
    const cancelled = moderationInteraction(kickMember, false);
    await kickCommand.execute(cancelled.interaction, fakeClient);
    expect(kickMember.kick).not.toHaveBeenCalled();

    const timeoutMember = targetMember();
    const timeout = moderationInteraction(timeoutMember);
    await timeoutCommand.execute(timeout.interaction, fakeClient);
    expect(timeoutMember.timeout).toHaveBeenCalledWith(30 * 60_000, 'spam');
    expect(getAuditTrail().some((entry) => entry.action === 'timeout')).toBe(true);

    const warnMember = targetMember();
    const warn = moderationInteraction(warnMember);
    await warnCommand.execute(warn.interaction, fakeClient);
    expect(db.warn.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ userId: 'target-1', reason: 'spam' }),
    });
    expect(getAuditTrail().some((entry) => entry.action === 'warn')).toBe(true);
  });

  it('/purge confirms, reports the actual deleted count and audit-logs', async () => {
    const channel = {
      id: 'channel-1',
      type: ChannelType.GuildText,
      bulkDelete: jest.fn().mockResolvedValue({ size: 2 }),
    };
    const cancelled = moderationInteraction(targetMember(), false, { channel });
    await purgeCommand.execute(cancelled.interaction, fakeClient);
    expect(channel.bulkDelete).not.toHaveBeenCalled();

    const confirmed = moderationInteraction(targetMember(), true, { channel });
    await purgeCommand.execute(confirmed.interaction, fakeClient);
    expect(channel.bulkDelete).toHaveBeenCalledWith(5, true);
    expect(v2Text(confirmed.editReply.mock.calls[0]?.[0])).toContain('**2** messages');
    expect(getAuditTrail().some((entry) => entry.action === 'purge')).toBe(true);
  });

  it('/mute refuses a higher member and audit-logs a successful mute', async () => {
    const higher = targetMember(9);
    const denied = moderationInteraction(higher);
    await muteCommand.execute(denied.interaction, fakeClient);
    expect(higher.voice.setMute).not.toHaveBeenCalled();

    const member = targetMember();
    const allowed = moderationInteraction(member);
    await muteCommand.execute(allowed.interaction, fakeClient);
    expect(member.voice.setMute).toHaveBeenCalledWith(true, 'spam');
    expect(getAuditTrail().some((entry) => entry.action === 'mute')).toBe(true);
  });
});
