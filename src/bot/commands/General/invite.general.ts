import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';
import { translatorForInteraction } from '@/i18n';

import type { Collection, Invite } from 'discord.js';
import type { SlashCommandModule } from '@/bot/types';

const invitesCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('checkinvites')
    .setDescription('Check how many invites a server member has created.')
    .addUserOption((option) =>
      option
        .setName('user')
        .setDescription('Member whose invites you want to inspect.')
        .setRequired(true),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(v2Payload(t('bot.common.guildOnly'), { ephemeral: true }));
      return;
    }

    const targetUser = interaction.options.getUser('user', true);

    let invites: Collection<string, Invite>;
    try {
      invites = await interaction.guild.invites.fetch();
    } catch {
      await interaction.reply(v2Payload(t('bot.checkinvites.fetchFailed'), { ephemeral: true }));
      return;
    }

    const userInviteTotal = invites
      .filter((invite) => invite.inviter?.id === targetUser.id)
      .reduce((total, invite) => total + (invite.uses ?? 0), 0);

    const card = new V2CardBuilder().setColor('Blurple').setDescription(
      t(userInviteTotal === 1 ? 'bot.checkinvites.countOne' : 'bot.checkinvites.countMany', {
        user: targetUser.tag,
        count: userInviteTotal,
      }),
    );

    await interaction.reply(v2Payload(card));
  },
};

export default invitesCommand;
