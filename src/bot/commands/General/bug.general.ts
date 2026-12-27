import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';
import type { TextBasedChannel } from 'discord.js';

import { settingString } from '@/bot/services/botConfig.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const REPORT_COOLDOWN_MS = 60_000;
const cooldownUsers = new Set<string>();

type SendableChannel = Extract<TextBasedChannel, { send: unknown }>;

function canSendMessages(channel: TextBasedChannel): channel is SendableChannel {
  return typeof (channel as { send?: unknown }).send === 'function';
}

const bugCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('bug')
    .setDescription('Report a bug or issue you discovered with the bot.')
    .addStringOption((option) =>
      option
        .setName('message')
        .setDescription('Describe the bug you encountered.')
        .setRequired(true),
    ),
  async execute(interaction, client) {
    const t = translatorForInteraction(interaction);
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(v2Payload(t('bot.common.guildOnly'), { ephemeral: true }));
      return;
    }

    const userId = interaction.user.id;
    if (cooldownUsers.has(userId)) {
      await interaction.reply(
        v2Payload(t('bot.bug.cooldown'), {
          ephemeral: true,
        }),
      );
      return;
    }

    const message = interaction.options.getString('message', true).trim();
    if (message.length === 0) {
      await interaction.reply(v2Payload(t('bot.bug.empty'), { ephemeral: true }));
      return;
    }

    const reportChannelId = settingString('discordReportChannelId');
    if (!reportChannelId) {
      await interaction.reply(v2Payload(t('bot.bug.channelNotConfigured'), { ephemeral: true }));
      return;
    }

    const targetChannel = await client.channels.fetch(reportChannelId).catch(() => null);
    if (!targetChannel || !targetChannel.isTextBased()) {
      await interaction.reply(
        v2Payload(t('bot.bug.channelNotFound'), {
          ephemeral: true,
        }),
      );
      return;
    }

    if (!canSendMessages(targetChannel)) {
      await interaction.reply(
        v2Payload(t('bot.bug.channelCannotSend'), {
          ephemeral: true,
        }),
      );
      return;
    }

    const guildName = interaction.guild.name;
    const reportCard = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle(t('bot.bug.cardTitle'))
      .addFields(
        { name: t('bot.bug.server'), value: `${guildName} (\`${interaction.guild.id}\`)` },
        {
          name: t('bot.bug.reportedBy'),
          value: `${interaction.user.tag} (\`${interaction.user.id}\`)`,
        },
      )
      .setDescription(message)
      .setTimestamp();

    const acknowledgementCard = new V2CardBuilder()
      .setColor('Blurple')
      .setDescription(t('bot.bug.thanks'))
      .setTimestamp();

    await targetChannel.send(v2Payload(reportCard));
    await interaction.reply(v2Payload(acknowledgementCard, { ephemeral: true }));
    await interaction.user.send(v2Payload(acknowledgementCard)).catch(() => undefined);

    cooldownUsers.add(userId);
    setTimeout(() => cooldownUsers.delete(userId), REPORT_COOLDOWN_MS);
  },
};

export default bugCommand;
