import { ChannelType, Collection, MessageFlags } from 'discord.js';

import antiAltCommand from '@/bot/commands/Moderation/antiAlt.moderation';
import antiAttachmentCommand from '@/bot/commands/Moderation/antiAttachment.moderation';
import antiCapsCommand from '@/bot/commands/Moderation/antiCaps.moderation';
import antiInviteCommand from '@/bot/commands/Moderation/antiInvite.moderation';
import antiLinkCommand from '@/bot/commands/Moderation/antiLink.moderation';
import antiMassMentionCommand from '@/bot/commands/Moderation/antiMassMention.moderation';
import antiSpamCommand from '@/bot/commands/Moderation/antiSpam.moderation';
import antiTokenCommand from '@/bot/commands/Moderation/antiToken.moderation';
import lockCommand from '@/bot/commands/Moderation/lock.moderation';
import slowmodeCommand from '@/bot/commands/Moderation/slowmode.moderation';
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
  };
  return { __esModule: true, prisma: stub, default: stub };
});

const antilink = (
  prisma as unknown as {
    antilink: { findUnique: jest.Mock; upsert: jest.Mock; update: jest.Mock };
  }
).antilink;

interface FakeOptions {
  booleans?: Record<string, boolean>;
  integers?: Record<string, number | null>;
  strings?: Record<string, string | null>;
  subcommand?: string;
  channel?: unknown;
  hasPermission?: boolean;
}

let guildCounter = 0;

function fakeInteraction(locale: string | undefined, options: FakeOptions = {}) {
  guildCounter += 1;
  const reply = jest.fn().mockResolvedValue(undefined);
  const interaction = {
    locale,
    guildLocale: undefined,
    user: { id: 'user-1', tag: 'tester#0001', username: 'tester', bot: false },
    guild: {
      id: `guild-${guildCounter}`,
      name: 'Test Guild',
      roles: { everyone: { id: 'everyone-1' } },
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
});
