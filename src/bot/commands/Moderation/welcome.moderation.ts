import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { getGuildSettings } from '@/bot/services/guildFeatures.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Welcome message for new members. Placeholders: {user} and {server}.
 * Sent by the guildMemberAdd event.
 */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('welcome')
    .setDescription('Configure the welcome message for new members.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName('set')
        .setDescription('Set welcome channel and message.')
        .addChannelOption((option) =>
          option
            .setName('channel')
            .setDescription('Welcome channel.')
            .setRequired(true)
            .addChannelTypes(ChannelType.GuildText),
        )
        .addStringOption((option) =>
          option
            .setName('message')
            .setDescription('Message with {user} and {server} placeholders.')
            .setRequired(false)
            .setMaxLength(1000),
        ),
    )
    .addSubcommand((sub) => sub.setName('off').setDescription('Stop welcome messages.'))
    .addSubcommand((sub) => sub.setName('status').setDescription('Show the welcome setup.')),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.ManageGuild,
        t('bot.welcome.action'),
      ))
    ) {
      return;
    }
    const settings = getGuildSettings(interaction.guild.id);
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === 'set') {
      const channel = interaction.options.getChannel('channel', true);
      settings.welcomeChannelId = channel.id;
      const message = interaction.options.getString('message')?.trim();
      if (message) settings.welcomeMessage = message;
      await interaction.reply(
        v2Payload(
          t('bot.welcome.configured', {
            channelId: channel.id,
            message: settings.welcomeMessage,
          }),
          { ephemeral: true },
        ),
      );
      return;
    }
    if (subcommand === 'off') {
      settings.welcomeChannelId = null;
      await interaction.reply(v2Payload(t('bot.welcome.off'), { ephemeral: true }));
      return;
    }
    await interaction.reply(
      v2Payload(
        settings.welcomeChannelId
          ? t('bot.welcome.configured', {
              channelId: settings.welcomeChannelId,
              message: settings.welcomeMessage,
            })
          : t('bot.welcome.offHint'),
        { ephemeral: true },
      ),
    );
  },
};

export default command;
