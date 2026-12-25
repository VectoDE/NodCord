import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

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
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(
        v2Payload('This command can only be used inside a server.', { ephemeral: true }),
      );
      return;
    }

    const targetUser = interaction.options.getUser('user', true);

    let invites: Collection<string, Invite>;
    try {
      invites = await interaction.guild.invites.fetch();
    } catch {
      await interaction.reply(
        v2Payload(
          'I could not fetch the invite list. Make sure I have the Manage Server permission.',
          { ephemeral: true },
        ),
      );
      return;
    }

    const userInviteTotal = invites
      .filter((invite) => invite.inviter?.id === targetUser.id)
      .reduce((total, invite) => total + (invite.uses ?? 0), 0);

    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setDescription(
        `**${targetUser.tag}** currently has **${userInviteTotal}** invite${userInviteTotal === 1 ? '' : 's'}.`,
      );

    await interaction.reply(v2Payload(card));
  },
};

export default invitesCommand;
