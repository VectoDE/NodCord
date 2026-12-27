import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import { getMemberStats, leaderboard, levelForXp } from '@/bot/services/guildFeatures.service';
import { translatorForInteraction } from '@/i18n';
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
    const t = translatorForInteraction(interaction);
    if (interaction.options.getSubcommand() === 'leaderboard') {
      const top = leaderboard(interaction.guild.id, 'xp');
      const lines = top.map(
        (entry, index) =>
          t('bot.levels.leaderboardLine', {
            rank: index + 1,
            userId: entry.userId,
            level: levelForXp(entry.value).level,
            xp: entry.value,
          }),
      );
      const card = new V2CardBuilder()
        .setColor('Gold')
        .setTitle(t('bot.levels.leaderboardTitle'))
        .setDescription(
          lines.length ? lines.join('\n') : t('bot.levels.leaderboardEmpty'),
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
        t('bot.levels.rank', {
          tag: user.tag,
          level,
          bar,
          intoLevel,
          needed,
          nextLevel: level + 1,
          total: stats.xp,
        }),
      ),
    );
  },
};

export default command;
