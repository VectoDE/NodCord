import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import { achievementsFor, getMemberStats } from '@/bot/services/guildFeatures.service';
import type { SlashCommandModule } from '@/bot/types';

const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('achievements')
    .setDescription('Show earned and locked achievements for a member.')
    .addUserOption((option) =>
      option.setName('user').setDescription('Member (default: you).').setRequired(false),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const user = interaction.options.getUser('user') ?? interaction.user;
    const achievements = achievementsFor(getMemberStats(interaction.guild.id, user.id));
    const earned = achievements.filter((entry) => entry.earned).length;
    const embed = new EmbedBuilder()
      .setColor('Gold')
      .setTitle(`🏅 Achievements of ${user.tag} (${earned}/${achievements.length})`)
      .setDescription(
        achievements.map((entry) => `${entry.earned ? '✅' : '🔒'} ${entry.label}`).join('\n'),
      )
      .setTimestamp();
    await interaction.reply({ embeds: [embed] });
  },
};

export default command;
