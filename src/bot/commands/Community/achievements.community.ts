import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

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
    const card = new V2CardBuilder()
      .setColor('Gold')
      .setTitle(`Achievements of ${user.tag} (${earned}/${achievements.length})`)
      .setDescription(
        achievements
          .map((entry) => `${entry.earned ? 'Earned' : 'Locked'}: ${entry.label}`)
          .join('\n'),
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default command;
