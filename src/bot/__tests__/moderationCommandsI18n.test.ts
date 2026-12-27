import { AuditLogEvent, ChannelType, Collection, MessageFlags } from 'discord.js';

import antiAltCommand from '@/bot/commands/Moderation/antiAlt.moderation';
import antiAttachmentCommand from '@/bot/commands/Moderation/antiAttachment.moderation';
import antiCapsCommand from '@/bot/commands/Moderation/antiCaps.moderation';
import antiInviteCommand from '@/bot/commands/Moderation/antiInvite.moderation';
import antiLinkCommand from '@/bot/commands/Moderation/antiLink.moderation';
import antiMassMentionCommand from '@/bot/commands/Moderation/antiMassMention.moderation';
import antiSpamCommand from '@/bot/commands/Moderation/antiSpam.moderation';
import antiTokenCommand from '@/bot/commands/Moderation/antiToken.moderation';
import auditCommand from '@/bot/commands/Moderation/audit.moderation';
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
    },
  };
  return { __esModule: true, prisma: stub, default: stub };
});

const antilink = (
  prisma as unknown as {
    antilink: { findUnique: jest.Mock; upsert: jest.Mock; update: jest.Mock };
  }
).antilink;

const warn = (prisma as unknown as { warn: { findMany: jest.Mock; findFirst: jest.Mock } }).warn;

interface FakeOptions {
  booleans?: Record<string, boolean>;
  integers?: Record<string, number | null>;
  strings?: Record<string, string | null>;
  subcommand?: string;
  channel?: unknown;
  hasPermission?: boolean;
  member?: unknown;
  auditEntries?: unknown[];
}

let guildCounter = 0;

function fakeInteraction(locale: string | undefined, options: FakeOptions = {}) {
  guildCounter += 1;
  const reply = jest.fn().mockResolvedValue({
    awaitMessageComponent: async () => ({
      customId: 'admin-confirm',
      user: { id: 'user-1' },
      update: jest.fn().mockResolvedValue(undefined),
    }),
  });
  const editReply = jest.fn().mockResolvedValue(undefined);
  const interaction = {
    locale,
    guildLocale: undefined,
    user: { id: 'user-1', tag: 'tester#0001', username: 'tester', bot: false },
    guild: {
      id: `guild-${guildCounter}`,
      name: 'Test Guild',
      ownerId: 'guild-owner',
      roles: { everyone: { id: 'everyone-1' } },
      members: {
        me: { id: 'bot-1', roles: { highest: { position: 10 } } },
        fetch: jest.fn().mockImplementation(async (id: string) =>
          id === 'user-1'
            ? {
                ...fakeMember(),
                id: 'user-1',
                roles: { cache: { size: 2 }, highest: { position: 5 } },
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
      }),
    },
    reply,
    editReply,
    followUp: jest.fn().mockResolvedValue(undefined),
    client: { user: { id: 'bot-1' }, channels: { fetch: jest.fn().mockResolvedValue(null) } },
  };
  return { interaction: interaction as never, reply, editReply };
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
    id: 'target-1',
    permissions: { toArray: () => ['ManageMessages'], has: () => false },
    roles: { cache: { size: 1 }, highest: { position: 1 } },
    joinedTimestamp: Date.now(),
    manageable: true,
    setNickname: jest.fn().mockResolvedValue(undefined),
    voice: { channel: { id: 'voice-1' }, setDeaf: jest.fn().mockResolvedValue(undefined) },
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
});
