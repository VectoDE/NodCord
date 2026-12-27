import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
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
    const t = translatorForInteraction(interaction);
    const suggestion = interaction.options.getString('suggestion', true).trim();
    const card = new V2CardBuilder()
      .setColor('Green')
      .setTitle(t('bot.suggest.title'))
      .setDescription(suggestion)
      .setFooter({ text: t('bot.suggest.footer', { user: interaction.user.tag }) })
      .setTimestamp();
    const message = await interaction.reply({ ...v2Payload(card), fetchReply: true });
    await message.react('👍').catch(() => undefined);
    await message.react('👎').catch(() => undefined);
  },
};

export default suggestCommand;
