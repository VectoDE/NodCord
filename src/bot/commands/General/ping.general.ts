import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2EditPayload } from '@/bot/components/v2';

import type { SlashCommandModule } from '@/bot/types';
import { createTranslator, resolveLocale, translate } from '@/i18n';

const pingCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('ping')
    .setDescription(translate('en', 'bot.ping.description'))
    .setDescriptionLocalizations({ de: translate('de', 'bot.ping.description') }),
  async execute(interaction) {
    const t = createTranslator(resolveLocale(interaction.locale, interaction.guildLocale));
    await interaction.deferReply({ ephemeral: true });

    await interaction.editReply(v2EditPayload(t('bot.ping.pinging')));
    const reply = await interaction.fetchReply();

    const latency = reply.createdTimestamp - interaction.createdTimestamp;
    const gatewayPing = Math.round(interaction.client.ws.ping);

    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle(t('bot.ping.title'))
      .addFields(
        { name: t('bot.ping.roundTripLatency'), value: `${latency}ms`, inline: true },
        { name: t('bot.ping.gatewayHeartbeat'), value: `${gatewayPing}ms`, inline: true },
      )
      .setTimestamp();

    await interaction.editReply(v2EditPayload(card));
  },
};

export default pingCommand;
