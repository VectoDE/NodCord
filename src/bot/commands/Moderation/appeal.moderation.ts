import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { addAppeal, listAppeals, resolveAppeal } from '@/bot/services/guildFeatures.service';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Moderation appeals: members submit, moderators review and decide.
 * Accepting an appeal records the decision; lifting a punishment stays a
 * deliberate moderator action with the usual commands.
 */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('appeal')
    .setDescription('Appeal a moderation decision or review appeals.')
    .addSubcommand((sub) =>
      sub
        .setName('submit')
        .setDescription('Submit an appeal to the moderators.')
        .addStringOption((option) =>
          option
            .setName('text')
            .setDescription('Why should the decision be reviewed?')
            .setRequired(true)
            .setMaxLength(1500),
        ),
    )
    .addSubcommand((sub) => sub.setName('list').setDescription('List appeals (moderators).'))
    .addSubcommand((sub) =>
      sub
        .setName('resolve')
        .setDescription('Accept or deny an appeal (moderators).')
        .addIntegerOption((option) =>
          option.setName('id').setDescription('Appeal ID.').setRequired(true).setMinValue(1),
        )
        .addStringOption((option) =>
          option
            .setName('decision')
            .setDescription('Decision.')
            .setRequired(true)
            .addChoices({ name: 'Accept', value: 'accepted' }, { name: 'Deny', value: 'denied' }),
        ),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === 'submit') {
      const appeal = addAppeal(
        interaction.guild.id,
        interaction.user.id,
        interaction.options.getString('text', true).trim(),
      );
      await interaction.reply(
        v2Payload(`📨 Appeal #${appeal.id} submitted. The moderators will review it.`, {
          ephemeral: true,
        }),
      );
      return;
    }
    if (
      !(await requirePermission(interaction, PermissionFlagsBits.ModerateMembers, 'review appeals'))
    ) {
      return;
    }
    if (subcommand === 'resolve') {
      const decision = interaction.options.getString('decision', true) as 'accepted' | 'denied';
      const appeal = resolveAppeal(
        interaction.guild.id,
        interaction.options.getInteger('id', true),
        decision,
      );
      await interaction.reply(
        v2Payload(
          appeal
            ? `📨 Appeal #${appeal.id} from <@${appeal.userId}> was **${decision}**.`
            : 'No open appeal with that ID.',
          { ephemeral: true },
        ),
      );
      return;
    }
    const appeals = listAppeals(interaction.guild.id);
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle('📨 Appeals')
      .setDescription(
        appeals.length
          ? appeals
              .slice(-10)
              .map(
                (appeal) =>
                  `**#${appeal.id}** (${appeal.status}) <@${appeal.userId}> — ${appeal.text.slice(0, 200)}`,
              )
              .join('\n')
          : 'No appeals yet.',
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card, { ephemeral: true }));
  },
};

export default command;
