import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import {
  acceptMarriage,
  divorce,
  marriagePartner,
  proposeMarriage,
} from '@/bot/services/guildFeatures.service';
import { translatorForInteraction, type MessageKey } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

/** Service error texts mapped to catalog keys; unknown errors pass through. */
const ERROR_KEYS: Record<string, MessageKey> = {
  'You cannot marry yourself.': 'bot.marry.self',
  'You are already married here.': 'bot.marry.alreadyMarried',
  'That member is already married here.': 'bot.marry.targetMarried',
};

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
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const guildId = interaction.guild.id;
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === 'propose') {
      const user = interaction.options.getUser('user', true);
      if (user.bot) {
        await interaction.reply(v2Payload(t('bot.marry.botTarget'), { ephemeral: true }));
        return;
      }
      const error = proposeMarriage(guildId, interaction.user.id, user.id);
      const errorKey = error ? ERROR_KEYS[error] : undefined;
      await interaction.reply(
        error
          ? v2Payload(errorKey ? t(errorKey) : error, { ephemeral: true })
          : v2Payload(t('bot.marry.proposed', { user: `${interaction.user}`, target: `${user}` })),
      );
      return;
    }
    if (subcommand === 'accept') {
      const partner = acceptMarriage(guildId, interaction.user.id);
      await interaction.reply(
        partner
          ? v2Payload(
              t('bot.marry.married', { user: `${interaction.user}`, partner: `<@${partner}>` }),
            )
          : v2Payload(t('bot.marry.noProposal'), { ephemeral: true }),
      );
      return;
    }
    if (subcommand === 'divorce') {
      const partner = divorce(guildId, interaction.user.id);
      await interaction.reply(
        partner
          ? v2Payload(
              t('bot.marry.divorced', { user: `${interaction.user}`, partner: `<@${partner}>` }),
            )
          : v2Payload(t('bot.marry.notMarried'), { ephemeral: true }),
      );
      return;
    }
    const user = interaction.options.getUser('user') ?? interaction.user;
    const partner = marriagePartner(guildId, user.id);
    await interaction.reply(
      v2Payload(
        partner
          ? t('bot.marry.statusMarried', { user: user.tag, partner: `<@${partner}>` })
          : t('bot.marry.statusSingle', { user: user.tag }),
      ),
    );
  },
};

export default command;
