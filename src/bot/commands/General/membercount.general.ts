import { PermissionsBitField, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';
import { translatorForInteraction } from '@/i18n';

import type { SlashCommandModule } from '@/bot/types';

const memberCountCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('membercount')
    .setDescription('Show a breakdown of server members, humans, and bots.')
    .setDefaultMemberPermissions(PermissionsBitField.Flags.SendMessages),
  async execute(interaction, client) {
    const t = translatorForInteraction(interaction);
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(v2Payload(t('bot.common.guildOnly'), { ephemeral: true }));
      return;
    }

    const clientUser = client.user;
    if (!clientUser) {
      await interaction.reply(
        v2Payload(t('bot.common.clientNotReady'), {
          ephemeral: true,
        }),
      );
      return;
    }

    const guild = interaction.guild;
    await guild.members.fetch();

    const totalMembers = guild.memberCount;
    const botMembers = guild.members.cache.filter((member) => member.user.bot).size;
    const humanMembers = totalMembers - botMembers;

    const card = new V2CardBuilder()
      .setTitle(guild.name)
      .setColor('Blurple')
      .setThumbnail(clientUser.displayAvatarURL())
      .addFields(
        { name: t('bot.membercount.total'), value: `${totalMembers}`, inline: true },
        { name: t('bot.membercount.humans'), value: `${humanMembers}`, inline: true },
        { name: t('bot.membercount.bots'), value: `${botMembers}`, inline: true },
      )
      .setFooter({ text: guild.name })
      .setTimestamp();

    await interaction.reply(v2Payload(card));
  },
};

export default memberCountCommand;
