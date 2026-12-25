import { Collection, MessageFlags, PermissionsBitField } from 'discord.js';

import impersonateCommand from '@/bot/commands/Community/impersonate.community';
import sayCommand from '@/bot/prefix/say.prefix';

jest.mock('@/services/prisma.service', () => ({
  __esModule: true,
  default: { log: { create: jest.fn().mockResolvedValue({}) } },
  prisma: { log: { create: jest.fn().mockResolvedValue({}) } },
}));

jest.mock('@/services/logger.service', () => ({
  __esModule: true,
  default: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));

/**
 * The three former plain-text (V1) relays converted to Components V2 by
 * owner decision on 2026-12-25 (issue #172): the `/impersonate` webhook
 * relay, prefix `say <text>` and prefix `say dm`. Behaviour changes:
 * the text renders inside a container, links no longer unfurl, and the
 * webhook relay needs the `with_components` opt-in because a channel
 * webhook is not application-owned.
 */

interface PayloadLike {
  components?: Array<{ toJSON: () => unknown }>;
  flags?: number;
  content?: unknown;
  embeds?: unknown;
  allowedMentions?: { parse?: string[] };
  withComponents?: boolean;
}

function expectV2Relay(payload: unknown, text: string): PayloadLike {
  const like = payload as PayloadLike;
  expect((like.flags ?? 0) & MessageFlags.IsComponentsV2).toBe(MessageFlags.IsComponentsV2);
  expect(like).not.toHaveProperty('content');
  expect(like).not.toHaveProperty('embeds');
  const json = JSON.stringify(like.components?.map((component) => component.toJSON()) ?? []);
  expect(json).toContain(text);
  return like;
}

describe('/impersonate webhook relay (Components V2)', () => {
  it('sends a V2 container via the webhook with withComponents and mentions off', async () => {
    const webhookSend = jest.fn().mockResolvedValue({});
    const webhook = { send: webhookSend, delete: jest.fn().mockResolvedValue(undefined) };
    const createWebhook = jest.fn().mockResolvedValue(webhook);
    const reply = jest.fn().mockResolvedValue(undefined);
    const target = {
      id: 'target-1',
      username: 'target',
      tag: 'target#0001',
      displayAvatarURL: () => 'https://example.invalid/avatar.png',
      toString: () => '<@target-1>',
    };
    const interaction = {
      user: { id: 'admin-1', tag: 'admin#0001', username: 'admin', bot: false },
      guildId: 'guild-1',
      guild: { id: 'guild-1', ownerId: 'someone-else' },
      channel: { id: 'chan-1', createWebhook },
      inGuild: () => true,
      memberPermissions: new PermissionsBitField(PermissionsBitField.Flags.Administrator),
      options: {
        getUser: () => target,
        getString: () => 'hello @everyone https://example.invalid',
      },
      reply,
    };

    jest.useFakeTimers();
    try {
      await impersonateCommand.execute(interaction as never, {} as never);
      jest.advanceTimersByTime(5_000);
    } finally {
      jest.useRealTimers();
    }

    expect(createWebhook).toHaveBeenCalledTimes(1);
    expect(webhookSend).toHaveBeenCalledTimes(1);
    const payload = expectV2Relay(
      webhookSend.mock.calls[0]?.[0],
      'hello @everyone https://example.invalid',
    );
    expect(payload.withComponents).toBe(true);
    expect(payload.allowedMentions).toEqual({ parse: [] });
    expect(reply).toHaveBeenCalledTimes(1);
  });
});

function sayContext(args: string[], overrides: Record<string, unknown> = {}, fetchUser?: unknown) {
  const channelSend = jest.fn().mockResolvedValue({});
  const reply = jest.fn().mockResolvedValue({});
  const message = {
    guild: { id: 'guild-1', channels: { cache: new Collection() } },
    channel: { id: 'chan-1', send: channelSend },
    author: { id: 'mod-1', tag: 'mod#0001' },
    mentions: { channels: new Collection(), users: new Collection() },
    reply,
    delete: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  const ctx = {
    client: { users: { fetch: jest.fn().mockResolvedValue(fetchUser ?? null) } },
    message,
    args,
    prefix: '!',
    commandName: 'say',
    command: sayCommand,
  };
  return { ctx: ctx as never, channelSend, reply, message };
}

describe('prefix say relays (Components V2)', () => {
  it('say <text> sends a V2 container and keeps mention notifications', async () => {
    const { ctx, channelSend } = sayContext(['hello', '<@123456789012345678>']);
    await sayCommand.default?.(ctx);
    expect(channelSend).toHaveBeenCalledTimes(1);
    const payload = expectV2Relay(channelSend.mock.calls[0]?.[0], 'hello <@123456789012345678>');
    expect(payload.allowedMentions).toEqual({ parse: ['users', 'roles', 'everyone'] });
  });

  it('say dm sends a V2 container with mentions off', async () => {
    const userSend = jest.fn().mockResolvedValue({});
    const user = { id: '123456789012345678', tag: 'user#0001', send: userSend };
    const mentions = new Collection<string, unknown>();
    mentions.set(user.id, user);
    const { ctx, reply } = sayContext(
      [`<@${user.id}>`, 'secret', 'hello'],
      { mentions: { channels: new Collection(), users: mentions } },
      user,
    );
    const dm = sayCommand.subcommands?.find((sub) => sub.name === 'dm');
    await dm?.handler(ctx);
    expect(userSend).toHaveBeenCalledTimes(1);
    const payload = expectV2Relay(userSend.mock.calls[0]?.[0], 'secret hello');
    expect(payload.allowedMentions).toEqual({ parse: [] });
    expect(reply).toHaveBeenCalledTimes(1);
  });
});
