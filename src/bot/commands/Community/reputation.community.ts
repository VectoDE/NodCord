import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import { getMemberStats, giveReputation, leaderboard } from '@/bot/services/guildFeatures.service';
import type { SlashCommandModule } from '@/bot/types';

const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('reputation')
    .setDescription('Give reputation points and see the leaderboard.')
    .addSubcommand((sub) =>
      sub
        .setName('give')
        .setDescription('Give one reputation point (every 12 hours).')
        .addUserOption((option) =>
          option.setName('user').setDescription('Member to thank.').setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('show')
        .setDescription('Show reputation for a member.')
        .addUserOption((option) =>
          option.setName('user').setDescription('Member (default: you).').setRequired(false),
        ),
    )
    .addSubcommand((sub) => sub.setName('leaderboard').setDescription('Most reputable members.')),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === 'give') {
      const user = interaction.options.getUser('user', true);
      if (user.bot) {
        await interaction.reply(v2Payload('Bots cannot receive reputation.', { ephemeral: true }));
        return;
      }
      const error = giveReputation(interaction.guild.id, interaction.user.id, user.id);
      await interaction.reply(
        error
          ? v2Payload(error, { ephemeral: true })
          : v2Payload(
              `⭐ ${interaction.user} gave reputation to ${user}. They now have **${getMemberStats(interaction.guild.id, user.id).reputation}**.`,
            ),
      );
      return;
    }
    if (subcommand === 'leaderboard') {
      const top = leaderboard(interaction.guild.id, 'reputation');
      const card = new V2CardBuilder()
        .setColor('Gold')
        .setTitle('⭐ Reputation leaderboard')
        .setDescription(
          top.length
            ? top.map((entry, i) => `${i + 1}. <@${entry.userId}> — ${entry.value}`).join('\n')
            : 'No reputation given yet.',
        )
        .setTimestamp();
      await interaction.reply(v2Payload(card));
      return;
    }
    const user = interaction.options.getUser('user') ?? interaction.user;
    await interaction.reply(
      v2Payload(
        `⭐ **${user.tag}** has **${getMemberStats(interaction.guild.id, user.id).reputation}** reputation.`,
      ),
    );
  },
};

export default command;
