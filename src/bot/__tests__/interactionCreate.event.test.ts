import { Collection } from 'discord.js';

import interactionCreateEvent, {
  UNKNOWN_COMMAND_MESSAGE,
} from '@/bot/events/interactionCreate.event';
import type { NodCordClient, SlashCommandModule } from '@/bot/types';

interface FakeInteraction {
  isChatInputCommand: () => boolean;
  isButton: () => boolean;
  isStringSelectMenu: () => boolean;
  commandName: string;
  reply: jest.Mock;
  editReply: jest.Mock;
  deferred: boolean;
  replied: boolean;
}

function fakeCommandInteraction(commandName: string): FakeInteraction {
  return {
    isChatInputCommand: () => true,
    isButton: () => false,
    isStringSelectMenu: () => false,
    commandName,
    reply: jest.fn().mockResolvedValue(undefined),
    editReply: jest.fn().mockResolvedValue(undefined),
    deferred: false,
    replied: false,
  };
}

function fakeClient(commands: SlashCommandModule[] = []): NodCordClient {
  const collection = new Collection<string, SlashCommandModule>();
  for (const command of commands) {
    collection.set(command.data.name, command);
  }
  return { commands: collection } as unknown as NodCordClient;
}

const run = (client: NodCordClient, interaction: FakeInteraction) =>
  interactionCreateEvent.execute(client, interaction as never);

describe('interactionCreate event', () => {
  it('answers with an ephemeral hint when the command has no handler', async () => {
    const interaction = fakeCommandInteraction('unlock');

    await run(fakeClient(), interaction);

    const payload = interaction.reply.mock.calls[0]?.[0] as {
      components: Array<{ toJSON: () => unknown }>;
      flags: number;
    };
    expect(payload.flags & (1 << 15)).toBe(1 << 15);
    expect(JSON.stringify(payload.components[0]?.toJSON())).toContain(UNKNOWN_COMMAND_MESSAGE);
  });

  it('executes the registered command', async () => {
    const execute = jest.fn().mockResolvedValue(undefined);
    const command = {
      data: { name: 'ping' },
      execute,
    } as unknown as SlashCommandModule;
    const interaction = fakeCommandInteraction('ping');

    await run(fakeClient([command]), interaction);

    expect(execute).toHaveBeenCalledWith(interaction, expect.anything());
    expect(interaction.reply).not.toHaveBeenCalled();
  });

  it('reports a failing command to the user', async () => {
    const command = {
      data: { name: 'broken' },
      execute: jest.fn().mockRejectedValue(new Error('boom')),
    } as unknown as SlashCommandModule;
    const interaction = fakeCommandInteraction('broken');

    await run(fakeClient([command]), interaction);

    const payload = interaction.reply.mock.calls[0]?.[0] as {
      components: Array<{ toJSON: () => unknown }>;
      flags: number;
    };
    expect(payload.flags & (1 << 15)).toBe(1 << 15);
    expect(JSON.stringify(payload.components[0]?.toJSON())).toContain(
      'There was an error while executing this command!',
    );
  });

  it('ignores interactions that are not chat input commands', async () => {
    const interaction = {
      ...fakeCommandInteraction('ping'),
      isChatInputCommand: () => false,
    };

    await run(fakeClient(), interaction);

    expect(interaction.reply).not.toHaveBeenCalled();
  });
});
