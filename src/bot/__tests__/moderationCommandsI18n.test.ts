import { AuditLogEvent, ChannelType, Collection, MessageFlags } from 'discord.js';

import antiAltCommand from '@/bot/commands/Moderation/antiAlt.moderation';
import antiAttachmentCommand from '@/bot/commands/Moderation/antiAttachment.moderation';
import antiCapsCommand from '@/bot/commands/Moderation/antiCaps.moderation';
import antiInviteCommand from '@/bot/commands/Moderation/antiInvite.moderation';
import antiLinkCommand from '@/bot/commands/Moderation/antiLink.moderation';
import antiMassMentionCommand from '@/bot/commands/Moderation/antiMassMention.moderation';
import antiSpamCommand from '@/bot/commands/Moderation/antiSpam.moderation';
import antiTokenCommand from '@/bot/commands/Moderation/antiToken.moderation';
import appealCommand from '@/bot/commands/Moderation/appeal.moderation';
import auditCommand from '@/bot/commands/Moderation/audit.moderation';
import autoResponderCommand from '@/bot/commands/Moderation/autoResponder.moderation';
import backupCommand, { parseGuildBackup } from '@/bot/commands/Moderation/backup.moderation';
import banCommand from '@/bot/commands/Moderation/ban.moderation';
import banWordCommand from '@/bot/commands/Moderation/banWord.moderation';
import channelCommand from '@/bot/commands/Moderation/channel.moderation';
import emojiCommand from '@/bot/commands/Moderation/emoji.moderation';
import joinRoleCommand from '@/bot/commands/Moderation/joinRole.moderation';
import kickCommand from '@/bot/commands/Moderation/kick.moderation';
import loggingCommand from '@/bot/commands/Moderation/logging.moderation';
import modAiCommand from '@/bot/commands/Moderation/modAi.moderation';
import muteCommand from '@/bot/commands/Moderation/mute.moderation';
import noteCommand from '@/bot/commands/Moderation/note.moderation';
import nukeCommand from '@/bot/commands/Moderation/nuke.moderation';
import reactionRoleCommand from '@/bot/commands/Moderation/reactionRole.moderation';
import roleCommand from '@/bot/commands/Moderation/role.moderation';
import stickerCommand from '@/bot/commands/Moderation/sticker.moderation';
import ticketCommand from '@/bot/commands/Moderation/ticket.moderation';
import timeoutCommand from '@/bot/commands/Moderation/timeout.moderation';
import verifyCommand from '@/bot/commands/Moderation/verify.moderation';
import warnCommand from '@/bot/commands/Moderation/warn.moderation';
import welcomeCommand from '@/bot/commands/Moderation/welcome.moderation';
import autoModCommand from '@/bot/commands/Moderation/autoMod.moderation';
import caseCommand from '@/bot/commands/Moderation/case.moderation';
import deafenCommand from '@/bot/commands/Moderation/deafen.moderation';
import historyCommand from '@/bot/commands/Moderation/history.moderation';
import lockCommand from '@/bot/commands/Moderation/lock.moderation';
import nicknameCommand from '@/bot/commands/Moderation/nickname.moderation';
import permissionCommand from '@/bot/commands/Moderation/permission.moderation';
import purgeCommand from '@/bot/commands/Moderation/purge.moderation';
import raidProtectCommand from '@/bot/commands/Moderation/raidProtect.moderation';
import slowmodeCommand from '@/bot/commands/Moderation/slowmode.moderation';
import suspiciousCommand from '@/bot/commands/Moderation/suspicious.moderation';
import type { NodCordClient } from '@/bot/types';
import prisma from '@/services/prisma.service';

/**
 * Moderation commands answer from the message catalogs: English by default
 * and German for a German interaction locale, still as Components V2
 * payloads.
 */

jest.mock('@/services/prisma.service', () => {
  const stub = {
    antilink: {
      upsert: jest.fn().mockResolvedValue({}),
      findUnique: jest.fn().mockResolvedValue(null),
      update: jest.fn().mockResolvedValue({}),
    },
    warn: {
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({}),
    },
    ticket: {
      create: jest.fn().mockResolvedValue({ id: 'ticket-1' }),
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn().mockResolvedValue(null),
      update: jest.fn().mockResolvedValue({}),
    },
    autoresponder: {
      upsert: jest.fn().mockResolvedValue({ id: 'ar-1' }),
      update: jest.fn().mockResolvedValue({}),
    },
    autoResponderEntry: {
      findFirst: jest.fn().mockResolvedValue(null),
      findMany: jest.fn().mockResolvedValue([]),
      create: jest.fn().mockResolvedValue({}),
      delete: jest.fn().mockResolvedValue({}),
      deleteMany: jest.fn().mockResolvedValue({}),
    },
    word: {
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({}),
      update: jest.fn().mockResolvedValue({}),
    },
    joinRole: {
      findFirst: jest.fn().mockResolvedValue(null),
      upsert: jest.fn().mockResolvedValue({}),
      updateMany: jest.fn().mockResolvedValue({}),
    },
    prefix: {
      findUnique: jest.fn().mockResolvedValue(null),
      upsert: jest.fn().mockResolvedValue({}),
    },
    log: { create: jest.fn().mockResolvedValue({}) },
  };
  return { __esModule: true, prisma: stub, default: stub };
});

const antilink = (
  prisma as unknown as {
    antilink: { findUnique: jest.Mock; upsert: jest.Mock; update: jest.Mock };
  }
).antilink;

const warn = (prisma as unknown as { warn: { findMany: jest.Mock; findFirst: jest.Mock } }).warn;

const db = prisma as unknown as {
  autoresponder: { upsert: jest.Mock; update: jest.Mock };
  autoResponderEntry: {
    findFirst: jest.Mock;
    findMany: jest.Mock;
    create: jest.Mock;
    deleteMany: jest.Mock;
  };
  word: { findMany: jest.Mock; findFirst: jest.Mock; create: jest.Mock };
  joinRole: { findFirst: jest.Mock; upsert: jest.Mock; updateMany: jest.Mock };
  prefix: { findUnique: jest.Mock };
  log: { create: jest.Mock };
  warn: { create: jest.Mock };
  ticket: { create: jest.Mock; findMany: jest.Mock; findFirst: jest.Mock; update: jest.Mock };
};

interface FakeOptions {
  booleans?: Record<string, boolean>;
  integers?: Record<string, number | null>;
  strings?: Record<string, string | null>;
  subcommand?: string;
  channel?: unknown;
  hasPermission?: boolean;
  member?: unknown;
  auditEntries?: unknown[];
  guildId?: string;
  role?: unknown;
  attachment?: unknown;
  confirm?: boolean;
}

let guildCounter = 0;

function fakeInteraction(locale: string | undefined, options: FakeOptions = {}) {
  guildCounter += 1;
  const reply = jest.fn().mockImplementation(async () => ({
    awaitMessageComponent: async () => ({
      customId: options.confirm === false ? 'admin-cancel' : 'admin-confirm',
      user: { id: 'user-1' },
      update: jest.fn().mockResolvedValue(undefined),
    }),
  }));
  const editReply = jest.fn().mockResolvedValue(undefined);
  const guildId = options.guildId ?? `guild-${guildCounter}`;
  const interaction = {
    locale,
    guildLocale: undefined,
    guildId,
    client: { user: { id: 'bot-1' }, channels: { fetch: jest.fn().mockResolvedValue(null) } },
    user: { id: 'user-1', tag: 'tester#0001', username: 'tester', bot: false },
    guild: {
      id: guildId,
      name: 'Test Guild',
      ownerId: 'guild-owner',
      systemChannelId: null,
      rulesChannelId: null,
      publicUpdatesChannelId: null,
      roles: {
        everyone: { id: 'everyone-1' },
        cache: new Map([[guildId, { id: guildId, name: '@everyone', managed: false }]]),
        create: jest.fn().mockResolvedValue({}),
        fetch: jest.fn().mockResolvedValue({
          id: 'role-1',
          name: 'Member',
          toString: () => '<@&role-1>',
        }),
      },
      stickers: {
        create: jest.fn().mockResolvedValue({ name: 'wave' }),
      },
      channels: {
        cache: new Map(),
        create: jest.fn().mockImplementation(async (input: { name: string }) => ({
          name: input.name,
          toString: () => `<#${input.name}>`,
        })),
        fetch: jest.fn().mockResolvedValue(options.channel ?? null),
      },
      bans: { create: jest.fn().mockResolvedValue(undefined) },
      emojis: {
        create: jest.fn().mockImplementation(async (input: { name: string }) => ({
          name: input.name,
          toString: () => `<:${input.name}:123>`,
        })),
      },
      members: {
        me: {
          id: 'bot-1',
          roles: { highest: { position: 10 } },
          permissions: { has: () => true },
        },
        fetch: jest.fn().mockImplementation(async (id: string) =>
          id === 'user-1'
            ? {
                ...fakeMember(),
                id: 'user-1',
                roles: {
                  cache: { size: 2, has: () => false },
                  highest: { position: 8 },
                  add: jest.fn().mockResolvedValue(undefined),
                },
              }
            : (options.member ?? fakeMember()),
        ),
      },
      fetchAuditLogs: jest.fn().mockResolvedValue({
        entries: new Map((options.auditEntries ?? []).map((entry, index) => [index, entry])),
      }),
    },
    channel: options.channel ?? null,
    memberPermissions: { has: () => options.hasPermission ?? true },
    inGuild: () => true,
    options: {
      getBoolean: (name: string) => options.booleans?.[name] ?? false,
      getInteger: (name: string) => options.integers?.[name] ?? null,
      getString: (name: string) => options.strings?.[name] ?? null,
      getSubcommand: () => options.subcommand ?? 'check',
      getChannel: () => options.channel ?? null,
      getUser: () => ({
        id: 'target-1',
        tag: 'target#0002',
        createdTimestamp: Date.now(),
        avatar: null,
        send: jest.fn().mockResolvedValue(undefined),
      }),
      getRole: () =>
        options.role ?? {
          id: 'role-1',
          name: 'Member',
          managed: false,
          position: 1,
          toString: () => '<@&role-1>',
        },
      getAttachment: () =>
        options.attachment ?? {
          contentType: 'image/png',
          url: 'https://example.invalid/emoji.png',
          size: 10,
        },
    },
    reply,
    editReply,
    followUp: jest.fn().mockResolvedValue(undefined),
    deferReply: jest.fn().mockResolvedValue(undefined),
  };
  return {
    interaction: interaction as never,
    reply,
    editReply,
    followUp: interaction.followUp as jest.Mock,
  };
}

function v2Text(payload: unknown): string {
  const like = payload as {
    components?: Array<{ toJSON: () => unknown }>;
    flags?: number;
  };
  expect((like.flags ?? 0) & MessageFlags.IsComponentsV2).toBe(MessageFlags.IsComponentsV2);
  return JSON.stringify(like.components?.map((component) => component.toJSON()) ?? []);
}

function fakeMember() {
  return {
    toString: () => '<@target-1>',
    permissions: { toArray: () => ['ManageMessages'], has: () => false },
    roles: {
      cache: { size: 1, has: () => false },
      highest: { position: 5 },
      add: jest.fn().mockResolvedValue(undefined),
    },
    moderatable: true,
    timeout: jest.fn().mockResolvedValue(undefined),
    joinedTimestamp: Date.now(),
    manageable: true,
    bannable: true,
    kickable: true,
    kick: jest.fn().mockResolvedValue(undefined),
    send: jest.fn().mockResolvedValue(undefined),
    setNickname: jest.fn().mockResolvedValue(undefined),
    voice: {
      channel: { id: 'voice-1' },
      setDeaf: jest.fn().mockResolvedValue(undefined),
      setMute: jest.fn().mockResolvedValue(undefined),
    },
  };
}

function fakeTextChannel() {
  return {
    type: ChannelType.GuildText,
    toString: () => '<#channel-1>',
    permissionOverwrites: { edit: jest.fn().mockResolvedValue(undefined) },
    setRateLimitPerUser: jest.fn().mockResolvedValue(undefined),
  };
}

const fakeClient = {
  commands: new Collection(),
  guilds: { cache: new Collection() },
  ws: { ping: 42, shards: new Collection() },
  uptime: 60_000,
  user: { id: 'bot-1', tag: 'bot#0001' },
} as unknown as NodCordClient;

describe('moderation commands i18n', () => {
  it('/anti-alt answers in German and English with the configured age', async () => {
    const de = fakeInteraction('de', {
      booleans: { enabled: true },
      integers: { 'min-age-days': 14 },
    });
    await antiAltCommand.execute(de.interaction, fakeClient);
    const deText = v2Text(de.reply.mock.calls[0]?.[0]);
    expect(deText).toContain('/anti-alt ist jetzt **an**');
    expect(deText).toContain('jünger als 14 Tage');

    const en = fakeInteraction(undefined, { booleans: { enabled: false } });
    await antiAltCommand.execute(en.interaction, fakeClient);
    expect(v2Text(en.reply.mock.calls[0]?.[0])).toContain('never auto-kicked');
  });

  it('filter toggles answer from the catalogs', async () => {
    const cases = [
      [antiAttachmentCommand, 'de', '/anti-attachment ist jetzt **an** auf diesem Server.'],
      [antiCapsCommand, undefined, '/anti-caps is now **on** in this server.'],
      [antiInviteCommand, 'de-DE', '/anti-invite ist jetzt **an** auf diesem Server.'],
      [antiSpamCommand, 'de', '/anti-spam ist jetzt **an** auf diesem Server.'],
      [antiTokenCommand, undefined, '/anti-token is now **on** in this server.'],
    ] as const;
    for (const [command, locale, expected] of cases) {
      const { interaction, reply } = fakeInteraction(locale, { booleans: { enabled: true } });
      await command.execute(interaction, fakeClient);
      expect(v2Text(reply.mock.calls[0]?.[0])).toContain(expected);
    }
  });

  it('permission guard uses the localized action label', async () => {
    const { interaction, reply } = fakeInteraction('de', {
      booleans: { enabled: true },
      hasPermission: false,
    });
    await antiCapsCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain(
      'Du hast keine Berechtigung, um Moderationsfilter zu ändern.',
    );
  });

  it('/anti-mass-mention answers in German with the limit', async () => {
    const { interaction, reply } = fakeInteraction('de', {
      booleans: { enabled: true },
      integers: { limit: 5 },
    });
    await antiMassMentionCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain(
      '/anti-mass-mention ist jetzt **an** (Limit 5 Erwähnungen).',
    );
  });

  it('/anti-link setup and check answer from the catalogs', async () => {
    const de = fakeInteraction('de', {
      subcommand: 'setup',
      strings: { permission: 'ManageMessages' },
    });
    await antiLinkCommand.execute(de.interaction, fakeClient);
    expect(antilink.upsert).toHaveBeenCalled();
    expect(v2Text(de.reply.mock.calls[0]?.[0])).toContain('Anti-Link-System aktiviert');
    expect(v2Text(de.reply.mock.calls[0]?.[0])).toContain('**ManageMessages**');

    antilink.findUnique.mockResolvedValueOnce({ isEnabled: true, perms: 'ManageGuild' });
    const en = fakeInteraction(undefined, { subcommand: 'check' });
    await antiLinkCommand.execute(en.interaction, fakeClient);
    expect(v2Text(en.reply.mock.calls[0]?.[0])).toContain('Bypass permission: **ManageGuild**');

    antilink.findUnique.mockResolvedValueOnce(null);
    const deCheck = fakeInteraction('de', { subcommand: 'check' });
    await antiLinkCommand.execute(deCheck.interaction, fakeClient);
    expect(v2Text(deCheck.reply.mock.calls[0]?.[0])).toContain(
      'Das Anti-Link-System ist derzeit deaktiviert.',
    );
  });

  it('/lock answers in German and rejects non-text channels in English', async () => {
    const channel = fakeTextChannel();
    const de = fakeInteraction('de', { channel });
    await lockCommand.execute(de.interaction, fakeClient);
    expect(channel.permissionOverwrites.edit).toHaveBeenCalled();
    expect(v2Text(de.reply.mock.calls[0]?.[0])).toContain(
      '<#channel-1> ist jetzt für @everyone gesperrt.',
    );

    const en = fakeInteraction(undefined, {
      channel: { type: ChannelType.GuildVoice, toString: () => '<#voice-1>' },
    });
    await lockCommand.execute(en.interaction, fakeClient);
    expect(v2Text(en.reply.mock.calls[0]?.[0])).toContain(
      'Only text channels can be locked with this command.',
    );
  });

  it('/slowmode-enable answers in German and English with plural handling', async () => {
    const channel = fakeTextChannel();
    const de = fakeInteraction('de', { integers: { duration: 30 }, channel });
    await slowmodeCommand.execute(de.interaction, fakeClient);
    expect(channel.setRateLimitPerUser).toHaveBeenCalledWith(30);
    expect(v2Text(de.reply.mock.calls[0]?.[0])).toContain(
      '<#channel-1> hat jetzt einen Slowmode von **30** Sekunden.',
    );

    const en = fakeInteraction(undefined, {
      integers: { duration: 1 },
      channel: fakeTextChannel(),
    });
    await slowmodeCommand.execute(en.interaction, fakeClient);
    expect(v2Text(en.reply.mock.calls[0]?.[0])).toContain('now has slowmode set to **1** second.');
  });

  it('/raid-protect and /automod answer from the catalogs', async () => {
    const de = fakeInteraction('de', { booleans: { enabled: true } });
    await raidProtectCommand.execute(de.interaction, fakeClient);
    expect(v2Text(de.reply.mock.calls[0]?.[0])).toContain('/raid-protect ist jetzt **an**.');

    const status = fakeInteraction('de', { subcommand: 'status' });
    await autoModCommand.execute(status.interaction, fakeClient);
    const statusText = v2Text(status.reply.mock.calls[0]?.[0]);
    expect(statusText).toContain('Hauptschalter: **aus**');
    expect(statusText).toContain('An: Anti-Token');
    expect(statusText).toContain('Aus: Anti-Spam');

    const toggle = fakeInteraction(undefined, {
      subcommand: 'toggle',
      booleans: { enabled: true },
    });
    await autoModCommand.execute(toggle.interaction, fakeClient);
    expect(v2Text(toggle.reply.mock.calls[0]?.[0])).toContain('On: Anti-spam (via master switch)');
  });

  it('/history, /permission and /suspicious answer from the catalogs', async () => {
    warn.findMany.mockResolvedValueOnce([]);
    const history = fakeInteraction('de');
    await historyCommand.execute(history.interaction, fakeClient);
    const historyText = v2Text(history.reply.mock.calls[0]?.[0]);
    expect(historyText).toContain('Verwarnungsverlauf von target#0002');
    expect(historyText).toContain('keine Verwarnungen auf diesem Server');

    const permission = fakeInteraction(undefined);
    await permissionCommand.execute(permission.interaction, fakeClient);
    const permissionText = v2Text(permission.reply.mock.calls[0]?.[0]);
    expect(permissionText).toContain('Permissions of target#0002');
    expect(permissionText).toContain('Administrator');

    const suspicious = fakeInteraction('de');
    await suspiciousCommand.execute(suspicious.interaction, fakeClient);
    const suspiciousText = v2Text(suspicious.reply.mock.calls[0]?.[0]);
    expect(suspiciousText).toContain('Risikoprüfung: target#0002');
    expect(suspiciousText).toContain('Das Konto ist weniger als 7 Tage alt.');
    expect(suspiciousText).toContain('Standard-Avatar');
  });

  it('/audit and /case answer from the catalogs', async () => {
    const audit = fakeInteraction('de', {
      auditEntries: [
        {
          action: AuditLogEvent.MemberBanAdd,
          executor: { tag: 'mod#0003' },
          createdTimestamp: Date.now(),
          reason: 'spam',
        },
      ],
    });
    await auditCommand.execute(audit.interaction, fakeClient);
    const auditText = v2Text(audit.reply.mock.calls[0]?.[0]);
    expect(auditText).toContain('Audit-Log');
    expect(auditText).toContain('von mod#0003');

    warn.findFirst.mockResolvedValueOnce(null);
    const missing = fakeInteraction(undefined, { strings: { id: 'case-1' } });
    await caseCommand.execute(missing.interaction, fakeClient);
    expect(v2Text(missing.reply.mock.calls[0]?.[0])).toContain(
      'No case with that ID exists in this server.',
    );

    warn.findFirst.mockResolvedValueOnce({
      id: 'case-1',
      userId: 'target-1',
      moderatorId: null,
      reason: 'spam',
      createdAt: new Date(),
      appealStatus: 'none',
    });
    const found = fakeInteraction('de', { strings: { id: 'case-1' } });
    await caseCommand.execute(found.interaction, fakeClient);
    const foundText = v2Text(found.reply.mock.calls[0]?.[0]);
    expect(foundText).toContain('Moderationsfall');
    expect(foundText).toContain('Einspruchsstatus');
    expect(foundText).toContain('Unbekannt');
  });

  it('/nickname, /purge and /deafen answer from the catalogs', async () => {
    const member = fakeMember();
    const nickname = fakeInteraction('de', { member, strings: { nickname: 'New Name' } });
    await nicknameCommand.execute(nickname.interaction, fakeClient);
    expect(member.setNickname).toHaveBeenCalledWith('New Name', 'Geändert von tester#0001');
    expect(v2Text(nickname.reply.mock.calls[0]?.[0])).toContain(
      'Der Spitzname von **target#0002** ist jetzt **New Name**.',
    );

    const channel = {
      id: 'channel-1',
      type: ChannelType.GuildText,
      bulkDelete: jest.fn().mockResolvedValue(undefined),
    };
    const purge = fakeInteraction('de', { channel, integers: { amount: 5 } });
    await purgeCommand.execute(purge.interaction, fakeClient);
    expect(channel.bulkDelete).toHaveBeenCalledWith(5, true);
    expect(v2Text(purge.reply.mock.calls[0]?.[0])).toContain('Nachrichten in');
    expect(v2Text(purge.editReply.mock.calls[0]?.[0])).toContain(
      '**5** Nachrichten wurden erfolgreich gelöscht.',
    );

    const purgeOne = fakeInteraction(undefined, { channel, integers: { amount: 1 } });
    await purgeCommand.execute(purgeOne.interaction, fakeClient);
    expect(v2Text(purgeOne.editReply.mock.calls[0]?.[0])).toContain(
      'Successfully deleted **1** message.',
    );

    const voiceMember = fakeMember();
    const deafen = fakeInteraction(undefined, {
      member: voiceMember,
      booleans: { deafened: true },
    });
    await deafenCommand.execute(deafen.interaction, fakeClient);
    expect(voiceMember.voice.setDeaf).toHaveBeenCalledWith(true, 'No reason provided.');
    expect(v2Text(deafen.reply.mock.calls[0]?.[0])).toContain(
      '**target#0002** is now server-deafened in voice.',
    );

    const undeafen = fakeInteraction('de', {
      member: fakeMember(),
      booleans: { deafened: false },
    });
    await deafenCommand.execute(undeafen.interaction, fakeClient);
    expect(v2Text(undeafen.reply.mock.calls[0]?.[0])).toContain('nicht mehr stummgeschaltet');
  });
  it('/appeal submit, list and resolve answer from the catalogs', async () => {
    const guildId = `appeal-guild-${Date.now()}`;
    const submit = fakeInteraction('de', {
      guildId,
      subcommand: 'submit',
      strings: { text: 'Please review this.' },
    });
    await appealCommand.execute(submit.interaction, fakeClient);
    const submitText = v2Text(submit.reply.mock.calls[0]?.[0]);
    expect(submitText).toContain('eingereicht. Die Moderatoren werden ihn prüfen.');
    const appealId = Number(/Einspruch #(\d+)/.exec(submitText)?.[1]);

    const list = fakeInteraction('de', { guildId, subcommand: 'list' });
    await appealCommand.execute(list.interaction, fakeClient);
    const listText = v2Text(list.reply.mock.calls[0]?.[0]);
    expect(listText).toContain('Einsprüche');
    expect(listText).toContain('(offen)');

    const resolve = fakeInteraction(undefined, {
      guildId,
      subcommand: 'resolve',
      integers: { id: appealId },
      strings: { decision: 'denied' },
    });
    await appealCommand.execute(resolve.interaction, fakeClient);
    expect(v2Text(resolve.reply.mock.calls[0]?.[0])).toContain(
      `Appeal #${appealId} from <@user-1> was **denied**.`,
    );
  });

  it('/autoresponder and /ban-word answer from the catalogs', async () => {
    db.autoresponder.upsert.mockResolvedValue({ id: 'ar-1' });
    db.autoresponder.update.mockResolvedValue({});
    db.autoResponderEntry.create.mockResolvedValue({});
    db.autoResponderEntry.deleteMany.mockResolvedValue({});
    db.word.create.mockResolvedValue({});
    db.autoResponderEntry.findFirst.mockResolvedValueOnce(null);
    db.autoResponderEntry.findMany.mockResolvedValueOnce([{ trigger: 'hello', response: 'hi' }]);
    const add = fakeInteraction('de', {
      subcommand: 'add',
      strings: { trigger: 'Hello', response: 'Hi there' },
    });
    await autoResponderCommand.execute(add.interaction, fakeClient);
    const addText = v2Text(add.reply.mock.calls[0]?.[0]);
    expect(addText).toContain('Auto-Antwort hinzugefügt');
    expect(addText).toContain('Antwort');

    const removeAll = fakeInteraction(undefined, { subcommand: 'remove-all' });
    await autoResponderCommand.execute(removeAll.interaction, fakeClient);
    expect(v2Text(removeAll.reply.mock.calls[0]?.[0])).toContain(
      'All auto-responses have been removed.',
    );

    db.word.findMany.mockResolvedValueOnce([]);
    const words = fakeInteraction('de', { subcommand: 'list' });
    await banWordCommand.execute(words.interaction, fakeClient);
    expect(v2Text(words.reply.mock.calls[0]?.[0])).toContain('Derzeit sind keine Wörter gebannt.');

    db.word.findFirst.mockResolvedValueOnce(null);
    const banWord = fakeInteraction(undefined, {
      subcommand: 'add',
      strings: { word: 'spam' },
    });
    await banWordCommand.execute(banWord.interaction, fakeClient);
    expect(v2Text(banWord.reply.mock.calls[0]?.[0])).toContain(
      '||spam|| has been added to the ban list.',
    );
  });

  it('/backup create and invalid backup errors answer from the catalogs', async () => {
    expect(parseGuildBackup('not json')).toBe('bot.backup.error.notJson');
    db.log.create.mockResolvedValue({});
    const create = fakeInteraction('de', { subcommand: 'create' });
    await backupCommand.execute(create.interaction, fakeClient);
    const payload = create.reply.mock.calls[0]?.[0] as { files?: unknown[] };
    expect(payload.files).toHaveLength(1);
    expect(v2Text(payload)).toContain('Backup erstellt: 0 Rollen, 0 Kanäle.');
    expect(v2Text(payload)).toContain('keine Nachrichten oder Mitgliederdaten');
  });

  it('/ban and /kick answer from the catalogs', async () => {
    const ban = fakeInteraction('de');
    await banCommand.execute(ban.interaction, fakeClient);
    expect(v2Text(ban.reply.mock.calls[0]?.[0])).toContain('bannen');
    const banText = v2Text(ban.followUp.mock.calls[0]?.[0]);
    expect(banText).toContain('**target#0002** wurde erfolgreich gebannt.');
    expect(banText).toContain('Grund');
    expect(banText).toContain('Kein Grund angegeben.');

    const member = fakeMember();
    const kick = fakeInteraction(undefined, { member, strings: { reason: 'spam' } });
    await kickCommand.execute(kick.interaction, fakeClient);
    expect(member.kick).toHaveBeenCalledWith('spam');
    expect(v2Text(kick.followUp.mock.calls[0]?.[0])).toContain('Successfully kicked **target#0002**.');
  });

  it('/channel, /addemoji and /joinrole answer from the catalogs', async () => {
    const create = fakeInteraction('de', {
      subcommand: 'create',
      strings: { name: 'general' },
    });
    await channelCommand.execute(create.interaction, fakeClient);
    expect(v2Text(create.reply.mock.calls[0]?.[0])).toContain('Kanal <#general> erstellt.');

    const emoji = fakeInteraction('de', { strings: { name: 'wave' } });
    await emojiCommand.execute(emoji.interaction, fakeClient);
    expect(v2Text(emoji.editReply.mock.calls[0]?.[0])).toContain('wurde erfolgreich hinzugefügt.');

    db.joinRole.upsert.mockResolvedValue({});
    db.joinRole.updateMany.mockResolvedValue({});
    const joinRole = fakeInteraction(undefined);
    await joinRoleCommand.execute(joinRole.interaction, fakeClient);
    expect(v2Text(joinRole.reply.mock.calls[0]?.[0])).toContain(
      '<@&role-1> will now be assigned automatically to new members.',
    );
  });

  it('/logging permission guard uses the localized action label', async () => {
    const denied = fakeInteraction('de', { subcommand: 'status', hasPermission: false });
    await loggingCommand.execute(denied.interaction, fakeClient);
    expect(v2Text(denied.reply.mock.calls[0]?.[0])).toContain('Audit-Logging zu konfigurieren');

    db.prefix.findUnique.mockResolvedValue(null);
    db.joinRole.findFirst.mockResolvedValue(null);
    const status = fakeInteraction('de', { subcommand: 'status' });
    await loggingCommand.execute(status.interaction, fakeClient);
    expect(v2Text(status.reply.mock.calls[0]?.[0])).toContain(
      'Kein Audit-Kanal für diesen Server gesetzt.',
    );
  });
  it('/mod-ai, /mute and /note answer from the catalogs', async () => {
    const check = fakeInteraction('de', {
      subcommand: 'check',
      strings: { text: 'HELLO EVERYONE THIS IS SHOUTING' },
    });
    await modAiCommand.execute(check.interaction, fakeClient);
    expect(v2Text(check.reply.mock.calls[0]?.[0])).toContain('Risiko-Score:');
    expect(v2Text(check.reply.mock.calls[0]?.[0])).toContain('Schreien (Großbuchstaben)');

    const toggle = fakeInteraction(undefined, {
      subcommand: 'toggle',
      booleans: { enabled: true },
    });
    await modAiCommand.execute(toggle.interaction, fakeClient);
    expect(v2Text(toggle.reply.mock.calls[0]?.[0])).toContain('/mod-ai filter is now **on**.');

    const member = fakeMember();
    const mute = fakeInteraction('de', { member, booleans: { muted: true } });
    await muteCommand.execute(mute.interaction, fakeClient);
    expect(member.voice.setMute).toHaveBeenCalledWith(true, 'Kein Grund angegeben.');
    expect(v2Text(mute.reply.mock.calls[0]?.[0])).toContain(
      '**target#0002** ist jetzt im Sprachkanal serverweit stummgeschaltet.',
    );

    const guildId = `note-guild-${Date.now()}`;
    const add = fakeInteraction('de', {
      guildId,
      subcommand: 'add',
      strings: { text: 'Watch this member.' },
    });
    await noteCommand.execute(add.interaction, fakeClient);
    expect(v2Text(add.reply.mock.calls[0]?.[0])).toContain('gespeichert.');
    const list = fakeInteraction(undefined, { guildId, subcommand: 'list' });
    await noteCommand.execute(list.interaction, fakeClient);
    const listText = v2Text(list.reply.mock.calls[0]?.[0]);
    expect(listText).toContain('Notes about target#0002');
    expect(listText).toContain('(by <@user-1>)');
  });

  it('/nuke and /reaction-role answer from the catalogs', async () => {
    db.log.create.mockResolvedValue({});
    const clone = { id: 'channel-2', send: jest.fn().mockResolvedValue(undefined) };
    const channel = {
      id: 'channel-1',
      name: 'general',
      type: ChannelType.GuildText,
      clone: jest.fn().mockResolvedValue(clone),
      delete: jest.fn().mockResolvedValue(undefined),
    };
    const nuke = fakeInteraction('de', { channel });
    await nukeCommand.execute(nuke.interaction, fakeClient);
    expect(channel.clone).toHaveBeenCalledWith({
      reason: 'Durch /nuke gelöscht von tester#0001',
    });
    expect(v2Text(nuke.reply.mock.calls[0]?.[0])).toContain('#general nuken?');
    expect(v2Text(nuke.editReply.mock.calls.at(-1)?.[0])).toContain(
      '#general genuked. Neuer Kanal: <#channel-2>',
    );

    const guildId = `rr-guild-${Date.now()}`;
    const empty = fakeInteraction('de', { guildId, subcommand: 'list' });
    await reactionRoleCommand.execute(empty.interaction, fakeClient);
    expect(v2Text(empty.reply.mock.calls[0]?.[0])).toContain(
      'Noch keine Reaktionsrollen konfiguriert.',
    );
    const add = fakeInteraction(undefined, {
      guildId,
      subcommand: 'add',
      strings: { 'message-id': 'msg-1', emoji: 'wave' },
    });
    await reactionRoleCommand.execute(add.interaction, fakeClient);
    expect(v2Text(add.reply.mock.calls[0]?.[0])).toContain(
      'Reacting with wave now grants <@&role-1>.',
    );
  });

  it('/role-give, /steal-sticker and /ticket answer from the catalogs', async () => {
    const member = fakeMember();
    const role = fakeInteraction('de', { member });
    await roleCommand.execute(role.interaction, fakeClient);
    expect(member.roles.add).toHaveBeenCalled();
    expect(v2Text(role.reply.mock.calls[0]?.[0])).toContain(
      '<@&role-1> wurde <@target-1> zugewiesen.',
    );

    const handlers: Record<string, (arg: unknown, reason?: string) => Promise<void>> = {};
    const channel = {
      type: ChannelType.GuildText,
      createMessageCollector: () => ({
        once: (event: string, handler: (arg: unknown, reason?: string) => Promise<void>) => {
          handlers[event] = handler;
        },
      }),
    };
    const sticker = fakeInteraction('de', { channel });
    await stickerCommand.execute(sticker.interaction, fakeClient);
    expect(v2Text(sticker.reply.mock.calls[0]?.[0])).toContain('innerhalb von 15 Sekunden');
    await handlers['collect']?.({
      stickers: {
        first: () => ({
          name: 'wave',
          url: 'https://example.invalid/wave.png',
          description: '',
          tags: 'wave',
        }),
      },
    });
    expect(v2Text(sticker.editReply.mock.calls[0]?.[0])).toContain(
      'Sticker **wave** wurde hinzugefügt.',
    );

    db.ticket.create.mockResolvedValue({ id: 'ticket-1' });
    const create = fakeInteraction('de', {
      subcommand: 'create',
      strings: { title: 'Help', description: 'Something broke.' },
    });
    await ticketCommand.execute(create.interaction, fakeClient);
    expect(v2Text(create.reply.mock.calls[0]?.[0])).toContain(
      'Ticket erstellt: **Help** (ID: `ticket-1`).',
    );
    db.ticket.findMany.mockResolvedValue([]);
    const list = fakeInteraction(undefined, { subcommand: 'list' });
    await ticketCommand.execute(list.interaction, fakeClient);
    expect(v2Text(list.reply.mock.calls[0]?.[0])).toContain('You have no open tickets here.');
  });

  it('/timeout, /verify, /warn and /welcome answer from the catalogs', async () => {
    const member = fakeMember();
    const timeout = fakeInteraction('de', {
      member,
      strings: { duration: '30m', reason: 'spam' },
    });
    await timeoutCommand.execute(timeout.interaction, fakeClient);
    expect(member.timeout).toHaveBeenCalledWith(30 * 60 * 1000, 'spam');
    expect(v2Text(timeout.followUp.mock.calls[0]?.[0])).toContain(
      '**target#0002** wurde für 30m in Timeout versetzt.',
    );

    const guildId = `verify-guild-${Date.now()}`;
    const setup = fakeInteraction('de', { guildId, subcommand: 'setup' });
    await verifyCommand.execute(setup.interaction, fakeClient);
    expect(v2Text(setup.reply.mock.calls[0]?.[0])).toContain(
      'Verifizierte Mitglieder erhalten jetzt <@&role-1>.',
    );
    const start = fakeInteraction(undefined, { guildId, subcommand: 'start' });
    await verifyCommand.execute(start.interaction, fakeClient);
    const code = /code is \*\*(\d{6})\*\*/.exec(v2Text(start.reply.mock.calls[0]?.[0]))?.[1];
    expect(code).toBeTruthy();
    const verifyMember = fakeMember();
    const enter = fakeInteraction('de', {
      guildId,
      subcommand: 'code',
      member: verifyMember,
      strings: { code: code ?? '' },
    });
    await verifyCommand.execute(enter.interaction, fakeClient);
    expect(verifyMember.roles.add).toHaveBeenCalledWith(
      expect.anything(),
      'Mitglieder-Verifizierung',
    );
    expect(v2Text(enter.reply.mock.calls[0]?.[0])).toContain('Verifiziert!');

    db.warn.create.mockResolvedValue({});
    const warn = fakeInteraction('de', { strings: { reason: 'spam' } });
    await warnCommand.execute(warn.interaction, fakeClient);
    expect(v2Text(warn.followUp.mock.calls[0]?.[0])).toContain('**target#0002** wurde verwarnt.');

    const welcomeGuild = `welcome-guild-${Date.now()}`;
    const status = fakeInteraction('de', { guildId: welcomeGuild, subcommand: 'status' });
    await welcomeCommand.execute(status.interaction, fakeClient);
    expect(v2Text(status.reply.mock.calls[0]?.[0])).toContain('Willkommensnachrichten sind aus.');
    const set = fakeInteraction(undefined, {
      guildId: welcomeGuild,
      subcommand: 'set',
      channel: { id: 'welcome-1', type: ChannelType.GuildText },
      strings: { message: 'Welcome {user}!' },
    });
    await welcomeCommand.execute(set.interaction, fakeClient);
    expect(v2Text(set.reply.mock.calls[0]?.[0])).toContain('Welcome messages go to <#welcome-1>:');
  });
});
