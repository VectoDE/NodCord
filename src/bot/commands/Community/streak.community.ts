import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import { checkIn, getMemberStats } from '@/bot/services/guildFeatures.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('streak')
    .setDescription('Daily check-in streak.')
    .addSubcommand((sub) => sub.setName('checkin').setDescription('Check in for today.'))
    .addSubcommand((sub) => sub.setName('show').setDescription('Show your current streak.')),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const t = translatorForInteraction(interaction);
    if (interaction.options.getSubcommand() === 'show') {
      const stats = getMemberStats(interaction.guild.id, interaction.user.id);
      await interaction.reply(
        v2Payload(t('bot.streak.show', { days: stats.streakDays }), { ephemeral: true }),
      );
      return;
    }
    const result = checkIn(interaction.guild.id, interaction.user.id);
    await interaction.reply(
      v2Payload(
        result.alreadyCheckedIn
          ? t('bot.streak.already', { days: result.streakDays })
          : t('bot.streak.checkedIn', { days: result.streakDays }),
      ),
    );
  },
};

export default command;
