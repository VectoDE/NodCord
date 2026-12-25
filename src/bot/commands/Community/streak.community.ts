import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import { checkIn, getMemberStats } from '@/bot/services/guildFeatures.service';
import type { SlashCommandModule } from '@/bot/types';

const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('streak')
    .setDescription('Daily check-in streak.')
    .addSubcommand((sub) => sub.setName('checkin').setDescription('Check in for today.'))
    .addSubcommand((sub) => sub.setName('show').setDescription('Show your current streak.')),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (interaction.options.getSubcommand() === 'show') {
      const stats = getMemberStats(interaction.guild.id, interaction.user.id);
      await interaction.reply(
        v2Payload(`🔥 Your check-in streak: **${stats.streakDays} day(s)**.`, { ephemeral: true }),
      );
      return;
    }
    const result = checkIn(interaction.guild.id, interaction.user.id);
    await interaction.reply(
      v2Payload(
        result.alreadyCheckedIn
          ? `🔥 You already checked in today. Streak: **${result.streakDays} day(s)**.`
          : `🔥 Checked in! Streak: **${result.streakDays} day(s)**. Come back tomorrow to keep it going.`,
      ),
    );
  },
};

export default command;
