import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import { getMemberStats, leaderboard, levelForXp } from '@/bot/services/guildFeatures.service';
import type { SlashCommandModule } from '@/bot/types';

const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('levels')
    .setDescription('Show your level or the XP leaderboard.')
    .addSubcommand((sub) =>
      sub
        .setName('rank')
        .setDescription('Show level and progress for a member.')
        .addUserOption((option) =>
          option.setName('user').setDescription('Member (default: you).').setRequired(false),
        ),
    )
    .addSubcommand((sub) =>
      sub.setName('leaderboard').setDescription('Top members by XP in this server.'),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (interaction.options.getSubcommand() === 'leaderboard') {
      const top = leaderboard(interaction.guild.id, 'xp');
      const lines = top.map(
        (entry, index) =>
          `${index + 1}. <@${entry.userId}> — level ${levelForXp(entry.value).level} (${entry.value} XP)`,
      );
      const card = new V2CardBuilder()
        .setColor('Gold')
        .setTitle('🏆 XP leaderboard')
        .setDescription(
          lines.length ? lines.join('\n') : 'Nobody has earned XP yet. Start chatting!',
        )
        .setTimestamp();
      await interaction.reply(v2Payload(card));
      return;
    }
    const user = interaction.options.getUser('user') ?? interaction.user;
    const stats = getMemberStats(interaction.guild.id, user.id);
    const { level, intoLevel, needed } = levelForXp(stats.xp);
    const filled = Math.round((intoLevel / needed) * 10);
    const bar = `${'█'.repeat(filled)}${'░'.repeat(10 - filled)}`;
    await interaction.reply(
      v2Payload(
        `⭐ **${user.tag}** is level **${level}** — ${bar} ${intoLevel}/${needed} XP to level ${level + 1} (${stats.xp} XP total).`,
      ),
    );
  },
};

export default command;
