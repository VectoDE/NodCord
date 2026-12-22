import { Collection } from 'discord.js';

import helpCommand, { buildHelpEmbed, type HelpEntry } from '@/bot/commands/General/help.general';
import type { NodCordClient, SlashCommandModule } from '@/bot/types';

function fakeCommand(name: string, description: string): SlashCommandModule {
  return {
    data: {
      name,
      toJSON: () => ({ name, description }),
    },
    execute: jest.fn(),
  } as unknown as SlashCommandModule;
}

function fakeClient(commands: SlashCommandModule[]): NodCordClient {
  const collection = new Collection<string, SlashCommandModule>();
  for (const command of commands) {
    collection.set(command.data.name, command);
  }
  return { commands: collection } as unknown as NodCordClient;
}

describe('/help', () => {
  it('lists the registered commands sorted by name', async () => {
    const reply = jest.fn().mockResolvedValue(undefined);
    const client = fakeClient([
      fakeCommand('ping', 'Measure latency'),
      fakeCommand('help', 'List commands'),
    ]);

    await helpCommand.execute({ reply } as never, client);

    const payload = reply.mock.calls[0]?.[0] as {
      embeds: Array<{ toJSON: () => Record<string, unknown> }>;
      ephemeral?: boolean;
    };
    expect(payload.ephemeral).toBe(true);
    const embed = payload.embeds[0]?.toJSON() as {
      title?: string;
      fields: Array<{ value: string }>;
      footer?: { text?: string };
    };
    expect(embed.title).toBe('Slash Commands');
    expect(embed.fields[0]?.value).toBe('**/help** - List commands\n**/ping** - Measure latency');
    expect(embed.footer?.text).toBe('2 commands available');
  });

  it('reports an empty command list', () => {
    const json = buildHelpEmbed([]).toJSON();
    expect(json.description).toBe('No slash commands are registered.');
    expect(json.fields).toBeUndefined();
  });

  it('keeps every embed field within the Discord limits', () => {
    const entries: HelpEntry[] = Array.from({ length: 120 }, (_, index) => ({
      name: `command-${index}`,
      description: 'x'.repeat(80),
    }));

    const json = buildHelpEmbed(entries).toJSON();

    expect(json.fields?.length).toBeLessThanOrEqual(25);
    for (const field of json.fields ?? []) {
      expect(field.value.length).toBeLessThanOrEqual(1024);
    }
  });
});
