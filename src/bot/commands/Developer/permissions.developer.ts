import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import type { PermissionsBitField } from 'discord.js';
import { requireGuild } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const permissionsCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('permissions')
    .setDescription('List your permissions and the bot permissions in this server.'),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const member = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
    const me = interaction.guild.members.me;
    const describe = (permissions: PermissionsBitField | null | undefined): string => {
      if (!permissions) return t('bot.common.unknown');
      const names = permissions.toArray();
      return names.length > 0 ? names.join(', ').slice(0, 1024) : t('bot.permissions.none');
    };
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle(t('bot.permissions.title'))
      .addFields(
        {
          name: t('bot.permissions.yours', { tag: interaction.user.tag }),
          value: describe(member?.permissions),
        },
        { name: t('bot.permissions.bot'), value: describe(me?.permissions) },
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card, { ephemeral: true }));
  },
};

export default permissionsCommand;
