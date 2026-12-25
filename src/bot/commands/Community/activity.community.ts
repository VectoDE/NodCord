import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import { getMemberStats, levelForXp } from '@/bot/services/guildFeatures.service';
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
    const user = interaction.options.getUser('user') ?? interaction.user;
    const stats = getMemberStats(interaction.guild.id, user.id);
    const { level } = levelForXp(stats.xp);
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle(`📈 Activity of ${user.tag}`)
      .addFields(
        { name: 'Messages (this session)', value: String(stats.messages), inline: true },
        { name: 'XP', value: String(stats.xp), inline: true },
        { name: 'Level', value: String(level), inline: true },
        { name: 'Reputation', value: String(stats.reputation), inline: true },
        { name: 'Check-in streak', value: `${stats.streakDays} day(s)`, inline: true },
      )
      .setFooter({ text: 'Activity is counted while the bot runs and resets on restart.' })
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default command;
