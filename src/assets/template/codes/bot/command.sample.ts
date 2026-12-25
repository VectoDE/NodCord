/**
 * Sample only - not imported or executed. Copy the shape into a real
 * module and adapt it; see CONTRIBUTING.md and docs/ for the rules
 * (English code/comments, user-facing text via the i18n catalogs).
 */

import { SlashCommandBuilder } from 'discord.js';
import type { ChatInputCommandInteraction } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('example')
  .setDescription('Example command (add en/de catalog descriptions).');

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.reply({ content: 'Example reply.' });
}
