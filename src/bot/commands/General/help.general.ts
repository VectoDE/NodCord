import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';
import type { SlashCommandModule } from '@/bot/types';

export interface HelpEntry {
  name: string;
  description: string;
}

/** Text Display budget for the command list (Discord allows 4000 in total). */
const HELP_TEXT_BUDGET = 3600;

function formatLine(entry: HelpEntry): string {
  return `**/${entry.name}** - ${entry.description}`;
}

export function buildHelpCard(entries: HelpEntry[]): V2CardBuilder {
  const card = new V2CardBuilder().setColor(0x5865f2).setTitle('Slash Commands').setTimestamp();

  if (entries.length === 0) {
    return card.setDescription('No slash commands are registered.');
  }

  const sorted = [...entries].sort((a, b) => a.name.localeCompare(b.name));
  const lines: string[] = [];
  let used = 0;
  for (const entry of sorted) {
    const line = formatLine(entry);
    if (used + line.length + 1 > HELP_TEXT_BUDGET) break;
    lines.push(line);
    used += line.length + 1;
  }

  card.addFields({ name: 'Commands', value: lines.join('\n') });
  const hidden = sorted.length - lines.length;
  return card.setFooter({
    text:
      hidden > 0
        ? `${lines.length} of ${sorted.length} commands shown (message limit)`
        : `${sorted.length} command${sorted.length === 1 ? '' : 's'} available`,
  });
}

const helpCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('List every slash command the bot currently provides.'),
  async execute(interaction, client) {
    const entries: HelpEntry[] = Array.from(client.commands.values()).map((command) => {
      const json = command.data.toJSON();
      return {
        name: json.name,
        description: json.description ?? 'No description provided.',
      };
    });

    await interaction.reply(v2Payload(buildHelpCard(entries), { ephemeral: true }));
  },
};

export default helpCommand;
