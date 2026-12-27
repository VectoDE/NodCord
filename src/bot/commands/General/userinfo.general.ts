import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';
import { translatorForInteraction } from '@/i18n';

import type { GuildMember } from 'discord.js';
import type { SlashCommandModule } from '@/bot/types';

function resolveRoles(member: GuildMember, t: ReturnType<typeof translatorForInteraction>): string {
  const roles = member.roles.cache.filter((role) => role.id !== member.guild.id);
  if (roles.size === 0) {
    return t('bot.userinfo.noRoles');
  }

  return roles.map((role) => role.toString()).join(' ');
}

const userInfoCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('userinfo')
    .setDescription('Display information about a server member.')
    .addUserOption((option) =>
      option
        .setName('user')
        .setDescription('Select a user to inspect. Defaults to yourself.')
        .setRequired(false),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(v2Payload(t('bot.common.guildOnly'), { ephemeral: true }));
      return;
    }

    const user = interaction.options.getUser('user') ?? interaction.user;
    let member: GuildMember;

    try {
      member = await interaction.guild.members.fetch(user.id);
    } catch {
      await interaction.reply(v2Payload(t('bot.userinfo.notFound'), { ephemeral: true }));
      return;
    }

    const createdTimestamp = Math.floor(user.createdTimestamp / 1000);
    const joinedTimestamp = member.joinedTimestamp
      ? Math.floor(member.joinedTimestamp / 1000)
      : null;

    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setAuthor({ name: user.tag, iconURL: user.displayAvatarURL() })
      .setThumbnail(user.displayAvatarURL())
      .addFields(
        { name: t('bot.userinfo.user'), value: `${user}`, inline: true },
        { name: t('bot.common.roles'), value: resolveRoles(member, t), inline: true },
        {
          name: t('bot.userinfo.joinedDiscord'),
          value: `<t:${createdTimestamp}:R>`,
          inline: false,
        },
        {
          name: t('bot.userinfo.joinedServer'),
          value: joinedTimestamp ? `<t:${joinedTimestamp}:R>` : t('bot.common.unknown'),
          inline: false,
        },
      )
      .setFooter({ text: t('bot.userinfo.footer', { id: user.id }) })
      .setTimestamp();

    await interaction.reply(v2Payload(card));
  },
};

export default userInfoCommand;
