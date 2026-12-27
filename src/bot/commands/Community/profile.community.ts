import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const profileCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('profile')
    .setDescription('Show a compact profile card for a member.')
    .addUserOption((option) =>
      option
        .setName('user')
        .setDescription('The member to show. Defaults to yourself.')
        .setRequired(false),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const t = translatorForInteraction(interaction);
    const user = interaction.options.getUser('user') ?? interaction.user;
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);
    if (!member) {
      await interaction.reply(
        v2Payload(t('bot.profile.notFound'), { ephemeral: true }),
      );
      return;
    }
    const accountAgeDays = Math.floor((Date.now() - user.createdTimestamp) / 86_400_000);
    const highestRole = member.roles.highest;
    const card = new V2CardBuilder()
      .setColor(member.displayColor || 'Blurple')
      .setAuthor({ name: member.displayName, iconURL: user.displayAvatarURL() })
      .setThumbnail(user.displayAvatarURL({ size: 256 }))
      .addFields(
        { name: t('bot.profile.user'), value: `${user}`, inline: true },
        {
          name: t('bot.profile.bot'),
          value: user.bot ? t('bot.profile.yes') : t('bot.profile.no'),
          inline: true,
        },
        {
          name: t('bot.profile.accountAge'),
          value: t('bot.profile.accountAgeDays', { days: accountAgeDays }),
          inline: true,
        },
        {
          name: t('bot.profile.joinedServer'),
          value: member.joinedTimestamp
            ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>`
            : t('bot.profile.unknown'),
          inline: true,
        },
        {
          name: t('bot.profile.roles'),
          value: String(member.roles.cache.size - 1),
          inline: true,
        },
        {
          name: t('bot.profile.highestRole'),
          value: highestRole.id === interaction.guild.id ? t('bot.profile.none') : `${highestRole}`,
          inline: true,
        },
      )
      .setFooter({ text: t('bot.profile.userId', { id: user.id }) })
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default profileCommand;
