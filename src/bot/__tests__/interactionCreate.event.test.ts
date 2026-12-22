import { Collection } from 'discord.js';

import interactionCreateEvent, {
  UNKNOWN_COMMAND_MESSAGE,
} from '@/bot/events/interactionCreate.event';
import type { NodCordClient, SlashCommandModule } from '@/bot/types';

interface FakeInteraction {
  isChatInputCommand: () => boolean;
  commandName: string;
  reply: jest.Mock;
  editReply: jest.Mock;
  deferred: boolean;
  replied: boolean;
}

function fakeCommandInteraction(commandName: string): FakeInteraction {
  return {
    isChatInputCommand: () => true,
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

    expect(interaction.reply).toHaveBeenCalledWith({
      content: UNKNOWN_COMMAND_MESSAGE,
      ephemeral: true,
    });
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

    expect(interaction.reply).toHaveBeenCalledWith({
      content: 'There was an error while executing this command!',
      ephemeral: true,
    });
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
