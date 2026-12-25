import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';
import type { TextBasedChannel } from 'discord.js';

import { settingString } from '@/bot/services/botConfig.service';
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
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(
        v2Payload('This command can only be used inside a server.', { ephemeral: true }),
      );
      return;
    }

    const userId = interaction.user.id;
    if (cooldownUsers.has(userId)) {
      await interaction.reply(
        v2Payload('You are on a short cooldown. Please try again in a minute.', {
          ephemeral: true,
        }),
      );
      return;
    }

    const message = interaction.options.getString('message', true).trim();
    if (message.length === 0) {
      await interaction.reply(
        v2Payload('Please provide a short description of the issue.', { ephemeral: true }),
      );
      return;
    }

    const reportChannelId = settingString('discordReportChannelId');
    if (!reportChannelId) {
      await interaction.reply(
        v2Payload('The report channel has not been configured yet.', { ephemeral: true }),
      );
      return;
    }

    const targetChannel = await client.channels.fetch(reportChannelId).catch(() => null);
    if (!targetChannel || !targetChannel.isTextBased()) {
      await interaction.reply(
        v2Payload('I could not find a valid report channel. Please contact an administrator.', {
          ephemeral: true,
        }),
      );
      return;
    }

    if (!canSendMessages(targetChannel)) {
      await interaction.reply(
        v2Payload('The configured report channel does not allow sending messages.', {
          ephemeral: true,
        }),
      );
      return;
    }

    const guildName = interaction.guild.name;
    const reportCard = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle('New Bug Report')
      .addFields(
        { name: 'Server', value: `${guildName} (\`${interaction.guild.id}\`)` },
        { name: 'Reported by', value: `${interaction.user.tag} (\`${interaction.user.id}\`)` },
      )
      .setDescription(message)
      .setTimestamp();

    const acknowledgementCard = new V2CardBuilder()
      .setColor('Blurple')
      .setDescription('Thanks! Your report has been submitted to the development team.')
      .setTimestamp();

    await targetChannel.send(v2Payload(reportCard));
    await interaction.reply(v2Payload(acknowledgementCard, { ephemeral: true }));
    await interaction.user.send(v2Payload(acknowledgementCard)).catch(() => undefined);

    cooldownUsers.add(userId);
    setTimeout(() => cooldownUsers.delete(userId), REPORT_COOLDOWN_MS);
  },
};

export default bugCommand;
