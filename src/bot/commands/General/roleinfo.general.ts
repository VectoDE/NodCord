import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const roleInfoCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('roleinfo')
    .setDescription('Display information about a role.')
    .addRoleOption((option) =>
      option.setName('role').setDescription('The role to inspect.').setRequired(true),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    const yesNo = (v: boolean) => t(v ? 'bot.common.yes' : 'bot.common.no');
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const roleOption = interaction.options.getRole('role', true);
    const role = await interaction.guild.roles.fetch(roleOption.id).catch(() => null);
    if (!role) {
      await interaction.reply(v2Payload(t('bot.roleinfo.notFound'), { ephemeral: true }));
      return;
    }
    const card = new V2CardBuilder()
      .setColor(role.color || 'Blurple')
      .setTitle(role.name)
      .addFields(
        { name: t('bot.roleinfo.colour'), value: role.hexColor, inline: true },
        { name: t('bot.common.members'), value: String(role.members.size), inline: true },
        { name: t('bot.roleinfo.position'), value: String(role.position), inline: true },
        { name: t('bot.roleinfo.mentionable'), value: yesNo(role.mentionable), inline: true },
        { name: t('bot.roleinfo.hoisted'), value: yesNo(role.hoist), inline: true },
        { name: t('bot.roleinfo.managed'), value: yesNo(role.managed), inline: true },
        {
          name: t('bot.common.created'),
          value: `<t:${Math.floor(role.createdTimestamp / 1000)}:R>`,
          inline: true,
        },
      )
      .setFooter({ text: t('bot.roleinfo.footer', { id: role.id }) })
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default roleInfoCommand;
