import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const suggestCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('suggest')
    .setDescription('Post a suggestion that members can vote on with reactions.')
    .addStringOption((option) =>
      option
        .setName('suggestion')
        .setDescription('Your suggestion.')
        .setRequired(true)
        .setMaxLength(1000),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction))) return;
    const suggestion = interaction.options.getString('suggestion', true).trim();
    const embed = new EmbedBuilder()
      .setColor('Green')
      .setTitle('💡 Suggestion')
      .setDescription(suggestion)
      .setFooter({ text: `Suggested by ${interaction.user.tag} · Vote with 👍 / 👎` })
      .setTimestamp();
    const message = await interaction.reply({ embeds: [embed], fetchReply: true });
    await message.react('👍').catch(() => undefined);
    await message.react('👎').catch(() => undefined);
  },
};

export default suggestCommand;
