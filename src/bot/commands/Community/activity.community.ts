import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import { getMemberStats, levelForXp } from '@/bot/services/guildFeatures.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('activity')
    .setDescription('Show message activity and XP for a member.')
    .addUserOption((option) =>
      option.setName('user').setDescription('Member (default: you).').setRequired(false),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const t = translatorForInteraction(interaction);
    const user = interaction.options.getUser('user') ?? interaction.user;
    const stats = getMemberStats(interaction.guild.id, user.id);
    const { level } = levelForXp(stats.xp);
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle(t('bot.activity.title', { user: user.tag }))
      .addFields(
        { name: t('bot.activity.messages'), value: String(stats.messages), inline: true },
        { name: t('bot.activity.xp'), value: String(stats.xp), inline: true },
        { name: t('bot.activity.level'), value: String(level), inline: true },
        { name: t('bot.activity.reputation'), value: String(stats.reputation), inline: true },
        {
          name: t('bot.activity.streak'),
          value: t('bot.activity.days', { days: stats.streakDays }),
          inline: true,
        },
      )
      .setFooter({ text: t('bot.activity.footer') })
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default command;
