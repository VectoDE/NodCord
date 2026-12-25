import { Collection, MessageFlags, PermissionsBitField } from 'discord.js';

import calculateCommand from '@/bot/commands/General/calculate.general';
import convertCommand from '@/bot/commands/General/convert.general';
import generatorCommand from '@/bot/commands/General/generator.general';
import systemCommand from '@/bot/commands/Developer/system.developer';
import rpsCommand from '@/bot/commands/Game/rps.game';
import nicknameCommand from '@/bot/commands/Moderation/nickname.moderation';
import pollCommand from '@/bot/commands/Community/poll.community';
import buttonBuilderCommand from '@/bot/commands/Other/buttonBuilder.other';
import type { NodCordClient } from '@/bot/types';

/**
 * Execute-level tests for the first batch of formerly planned commands
 * (issue #170), using fake interactions like help.command.test.ts.
 */

interface FakeOptions {
  strings?: Record<string, string | null>;
  integers?: Record<string, number | null>;
  numbers?: Record<string, number>;
  booleans?: Record<string, boolean | null>;
  users?: Record<string, unknown>;
  subcommand?: string;
}

function fakeInteraction(options: FakeOptions = {}, overrides: Record<string, unknown> = {}) {
  const reply = jest.fn().mockResolvedValue({ react: jest.fn().mockResolvedValue(undefined) });
  const interaction = {
    user: { id: 'user-1', tag: 'tester#0001', username: 'tester', bot: false },
    guild: { id: 'guild-1', name: 'Test Guild' },
    inGuild: () => true,
    memberPermissions: new PermissionsBitField(PermissionsBitField.Flags.Administrator),
    options: {
      getString: (name: string) => options.strings?.[name] ?? null,
      getInteger: (name: string) => options.integers?.[name] ?? null,
      getNumber: (name: string) => options.numbers?.[name] ?? 0,
      getBoolean: (name: string) => options.booleans?.[name] ?? null,
      getUser: (name: string) => options.users?.[name] ?? null,
      getSubcommand: () => options.subcommand ?? '',
    },
    reply,
    ...overrides,
  };
  return { interaction: interaction as never, reply };
}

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

const fakeClient = {
  commands: new Collection(),
  guilds: { cache: new Collection() },
  ws: { ping: 42, shards: new Collection() },
  uptime: 60_000,
  user: { id: 'bot-1', tag: 'bot#0001' },
} as unknown as NodCordClient;

describe('batch 1 commands (issue #170)', () => {
  it('/calculate replies with the result and rejects code input', async () => {
    const good = fakeInteraction({ strings: { expression: '(2 + 3) * 4' } });
    await calculateCommand.execute(good.interaction, fakeClient);
    expect(v2Text(good.reply.mock.calls[0]?.[0])).toContain('**20**');

    const bad = fakeInteraction({ strings: { expression: 'process.exit()' } });
    await calculateCommand.execute(bad.interaction, fakeClient);
    expect(isEphemeral(bad.reply.mock.calls[0]?.[0])).toBe(true);
  });

  it('/convert converts and rejects mixed families', async () => {
    const good = fakeInteraction({ numbers: { value: 1 }, strings: { from: 'km', to: 'm' } });
    await convertCommand.execute(good.interaction, fakeClient);
    expect(v2Text(good.reply.mock.calls[0]?.[0])).toContain('1000 m');

    const bad = fakeInteraction({ numbers: { value: 1 }, strings: { from: 'm', to: 'kg' } });
    await convertCommand.execute(bad.interaction, fakeClient);
    expect(isEphemeral(bad.reply.mock.calls[0]?.[0])).toBe(true);
  });

  it('/generator password is ephemeral', async () => {
    const { interaction, reply } = fakeInteraction({
      subcommand: 'password',
      integers: { length: 16 },
    });
    await generatorCommand.execute(interaction, fakeClient);
    const payload = reply.mock.calls[0]?.[0];
    expect(isEphemeral(payload)).toBe(true);
    expect(v2Text(payload)).toContain('password');
  });

  it('/rps announces both choices', async () => {
    const { interaction, reply } = fakeInteraction({ strings: { choice: 'rock' } });
    await rpsCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain('rock');
  });

  it('/poll adds one reaction per option and rejects duplicates', async () => {
    const react = jest.fn().mockResolvedValue(undefined);
    const good = fakeInteraction(
      { strings: { question: 'Tea or coffee?', option1: 'Tea', option2: 'Coffee' } },
      { reply: jest.fn().mockResolvedValue({ react }) },
    );
    await pollCommand.execute(good.interaction, fakeClient);
    expect(react).toHaveBeenCalledTimes(2);

    const duplicate = fakeInteraction({
      strings: { question: 'Q?', option1: 'Same', option2: 'same' },
    });
    await pollCommand.execute(duplicate.interaction, fakeClient);
    expect(isEphemeral(duplicate.reply.mock.calls[0]?.[0])).toBe(true);
  });

  it('/system is owner-only and fails closed', async () => {
    const original = process.env['OWNER_ID'];
    delete process.env['OWNER_ID'];
    const unconfigured = fakeInteraction();
    await systemCommand.execute(unconfigured.interaction, fakeClient);
    expect(v2Text(unconfigured.reply.mock.calls[0]?.[0])).toContain('OWNER_ID');

    process.env['OWNER_ID'] = 'someone-else';
    const stranger = fakeInteraction();
    await systemCommand.execute(stranger.interaction, fakeClient);
    expect(v2Text(stranger.reply.mock.calls[0]?.[0])).toContain('not authorised');

    process.env['OWNER_ID'] = 'user-1';
    const owner = fakeInteraction();
    await systemCommand.execute(owner.interaction, fakeClient);
    expect(owner.reply.mock.calls[0]?.[0]?.components).toHaveLength(1);

    if (original === undefined) delete process.env['OWNER_ID'];
    else process.env['OWNER_ID'] = original;
  });

  it('/nickname refuses members without Manage Nicknames', async () => {
    const { interaction, reply } = fakeInteraction(
      { users: { user: { id: 'user-2', tag: 'target#0002' } }, strings: { nickname: 'New' } },
      { memberPermissions: new PermissionsBitField(0n) },
    );
    await nicknameCommand.execute(interaction, fakeClient);
    expect(v2Text(reply.mock.calls[0]?.[0])).toContain('do not have permission');
  });

  it('/button-builder only accepts https URLs', async () => {
    const bad = fakeInteraction({
      strings: { text: 'Hi', label1: 'Click', url1: 'http://example.com' },
    });
    await buttonBuilderCommand.execute(bad.interaction, fakeClient);
    expect(v2Text(bad.reply.mock.calls[0]?.[0])).toContain('https');

    const good = fakeInteraction({
      strings: { text: 'Hi', label1: 'Click', url1: 'https://example.com' },
    });
    await buttonBuilderCommand.execute(good.interaction, fakeClient);
    expect(good.reply.mock.calls[0]?.[0]?.components).toHaveLength(1);
  });

  it('every batch 1 command name is a valid Discord slash name', () => {
    const commands = [
      calculateCommand,
      convertCommand,
      generatorCommand,
      systemCommand,
      rpsCommand,
      nicknameCommand,
      pollCommand,
      buttonBuilderCommand,
    ];
    for (const command of commands) {
      expect(command.data.name).toMatch(/^[a-z0-9_-]{1,32}$/);
    }
  });
});
