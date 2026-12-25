import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Channel management without a delete subcommand: deleting channels is
 * destructive and stays a manual action in Discord.
 */
const channelCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('channel')
    .setDescription('Create, rename or set the topic of a text channel.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addSubcommand((sub) =>
      sub
        .setName('create')
        .setDescription('Create a new text channel.')
        .addStringOption((option) =>
          option
            .setName('name')
            .setDescription('Channel name.')
            .setRequired(true)
            .setMaxLength(100),
        )
        .addStringOption((option) =>
          option
            .setName('topic')
            .setDescription('Optional channel topic.')
            .setRequired(false)
            .setMaxLength(1024),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('rename')
        .setDescription('Rename a text channel.')
        .addChannelOption((option) =>
          option
            .setName('channel')
            .setDescription('The channel to rename.')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
            .setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName('name')
            .setDescription('New channel name.')
            .setRequired(true)
            .setMaxLength(100),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('topic')
        .setDescription('Set or clear the topic of a text channel.')
        .addChannelOption((option) =>
          option
            .setName('channel')
            .setDescription('The channel.')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
            .setRequired(true),
        )
        .addStringOption((option) =>
          option
            .setName('topic')
            .setDescription('New topic. Leave empty to clear it.')
            .setRequired(false)
            .setMaxLength(1024),
        ),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (
      !(await requirePermission(interaction, PermissionFlagsBits.ManageChannels, 'manage channels'))
    ) {
      return;
    }
    const subcommand = interaction.options.getSubcommand();
    try {
      if (subcommand === 'create') {
        const name = interaction.options.getString('name', true).trim();
        const topic = interaction.options.getString('topic')?.trim();
        const created = await interaction.guild.channels.create({
          name,
          type: ChannelType.GuildText,
          ...(topic ? { topic } : {}),
          reason: `Created by ${interaction.user.tag} via /channel`,
        });
        await interaction.reply(v2Payload(`✅ Created channel ${created}.`));
        return;
      }
      const channelOption = interaction.options.getChannel('channel', true);
      const channel = await interaction.guild.channels.fetch(channelOption.id).catch(() => null);
      if (
        !channel ||
        (channel.type !== ChannelType.GuildText && channel.type !== ChannelType.GuildAnnouncement)
      ) {
        await interaction.reply(
          v2Payload('Only text channels are supported here.', { ephemeral: true }),
        );
        return;
      }
      if (subcommand === 'rename') {
        const name = interaction.options.getString('name', true).trim();
        await channel.setName(name, `Renamed by ${interaction.user.tag} via /channel`);
        await interaction.reply(v2Payload(`✅ Channel renamed to ${channel}.`));
        return;
      }
      const topic = interaction.options.getString('topic')?.trim() ?? '';
      await channel.setTopic(topic, `Topic changed by ${interaction.user.tag} via /channel`);
      await interaction.reply(
        v2Payload(topic ? `✅ Topic of ${channel} updated.` : `✅ Topic of ${channel} cleared.`),
      );
    } catch {
      await interaction.reply(
        v2Payload('I was unable to complete that channel action. Check my permissions.', {
          ephemeral: true,
        }),
      );
    }
  },
};

export default channelCommand;
