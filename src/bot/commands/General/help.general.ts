import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';

import type { SlashCommandModule } from '@/bot/types';

export interface HelpEntry {
  name: string;
  description: string;
}

const FIELD_CHAR_LIMIT = 1024;
const MAX_FIELDS = 25;

function formatLine(entry: HelpEntry): string {
  return `**/${entry.name}** - ${entry.description}`;
}

function chunkLines(lines: string[], limit: number): string[] {
  const chunks: string[] = [];
  let current = '';

  for (const line of lines) {
    if (current.length > 0 && current.length + line.length + 1 > limit) {
      chunks.push(current);
      current = '';
    }
    current = current.length > 0 ? `${current}\n${line}` : line;
  }

  if (current.length > 0) {
    chunks.push(current);
  }

  return chunks;
}

export function buildHelpEmbed(entries: HelpEntry[]): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle('Slash Commands')
    .setTimestamp();

  if (entries.length === 0) {
    return embed.setDescription('No slash commands are registered.');
  }

  const sorted = [...entries].sort((a, b) => a.name.localeCompare(b.name));
  const chunks = chunkLines(sorted.map(formatLine), FIELD_CHAR_LIMIT).slice(0, MAX_FIELDS);

  chunks.forEach((chunk, index) => {
    embed.addFields({
      name: chunks.length === 1 ? 'Commands' : `Commands (${index + 1}/${chunks.length})`,
      value: chunk,
    });
  });

  return embed.setFooter({
    text: `${sorted.length} command${sorted.length === 1 ? '' : 's'} available`,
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

    await interaction.reply({ embeds: [buildHelpEmbed(entries)], ephemeral: true });
  },
};

export default helpCommand;
