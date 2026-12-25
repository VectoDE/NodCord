import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import {
  acceptMarriage,
  divorce,
  marriagePartner,
  proposeMarriage,
} from '@/bot/services/guildFeatures.service';
import type { SlashCommandModule } from '@/bot/types';

const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('marry')
    .setDescription('A fun in-server marriage (no legal effect).')
    .addSubcommand((sub) =>
      sub
        .setName('propose')
        .setDescription('Propose to a member.')
        .addUserOption((option) =>
          option.setName('user').setDescription('Member to propose to.').setRequired(true),
        ),
    )
    .addSubcommand((sub) => sub.setName('accept').setDescription('Accept a pending proposal.'))
    .addSubcommand((sub) => sub.setName('divorce').setDescription('End your in-server marriage.'))
    .addSubcommand((sub) =>
      sub
        .setName('status')
        .setDescription('Show who a member is married to.')
        .addUserOption((option) =>
          option.setName('user').setDescription('Member (default: you).').setRequired(false),
        ),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const guildId = interaction.guild.id;
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === 'propose') {
      const user = interaction.options.getUser('user', true);
      if (user.bot) {
        await interaction.reply(v2Payload('You cannot propose to a bot.', { ephemeral: true }));
        return;
      }
      const error = proposeMarriage(guildId, interaction.user.id, user.id);
      await interaction.reply(
        error
          ? v2Payload(error, { ephemeral: true })
          : v2Payload(
              `💍 ${interaction.user} proposed to ${user}! They can accept with \`/marry accept\`.`,
            ),
      );
      return;
    }
    if (subcommand === 'accept') {
      const partner = acceptMarriage(guildId, interaction.user.id);
      await interaction.reply(
        partner
          ? v2Payload(`💒 ${interaction.user} and <@${partner}> are now married in this server!`)
          : v2Payload('You have no pending proposal.', { ephemeral: true }),
      );
      return;
    }
    if (subcommand === 'divorce') {
      const partner = divorce(guildId, interaction.user.id);
      await interaction.reply(
        partner
          ? v2Payload(`💔 ${interaction.user} divorced <@${partner}>.`)
          : v2Payload('You are not married here.', { ephemeral: true }),
      );
      return;
    }
    const user = interaction.options.getUser('user') ?? interaction.user;
    const partner = marriagePartner(guildId, user.id);
    await interaction.reply(
      v2Payload(
        partner
          ? `💍 **${user.tag}** is married to <@${partner}> in this server.`
          : `**${user.tag}** is not married in this server.`,
      ),
    );
  },
};

export default command;
