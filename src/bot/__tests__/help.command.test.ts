import { Collection, MessageFlags } from 'discord.js';

import helpCommand, { buildHelpCard, type HelpEntry } from '@/bot/commands/General/help.general';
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
  it('lists the registered commands sorted by name as Components V2', async () => {
    const reply = jest.fn().mockResolvedValue(undefined);
    const client = fakeClient([
      fakeCommand('ping', 'Measure latency'),
      fakeCommand('help', 'List commands'),
    ]);

    await helpCommand.execute({ reply } as never, client);

    const payload = reply.mock.calls[0]?.[0] as {
      components: Array<{ toJSON: () => unknown }>;
      flags: number;
      content?: string;
      embeds?: unknown;
    };
    expect(payload.flags & MessageFlags.IsComponentsV2).toBe(MessageFlags.IsComponentsV2);
    expect(payload.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(payload.content).toBeUndefined();
    expect(payload.embeds).toBeUndefined();
    const json = JSON.stringify(payload.components[0]?.toJSON());
    expect(json).toContain('Slash Commands');
    expect(json).toContain('**/help** - List commands');
    expect(json).toContain('**/ping** - Measure latency');
    expect(json).toContain('2 commands available');
  });

  it('reports an empty command list', () => {
    expect(buildHelpCard([]).toText()).toContain('No slash commands are registered.');
  });

  it('keeps the card text within the Components V2 limit', () => {
    const entries: HelpEntry[] = Array.from({ length: 120 }, (_, index) => ({
      name: `command-${index}`,
      description: 'x'.repeat(80),
    }));

    const text = buildHelpCard(entries).toText();
    expect(text.length).toBeLessThanOrEqual(4000);
    expect(text).toContain('of 120 commands shown');
  });
});
