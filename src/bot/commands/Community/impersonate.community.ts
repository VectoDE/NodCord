import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import type { TextChannel } from 'discord.js';

import {
  auditAdmin,
  enforceRateLimit,
  hashForAudit,
  requireGuildAdmin,
} from '@/bot/services/adminGuard.service';
import { v2Payload } from '@/bot/components/v2';

import type { SlashCommandModule } from '@/bot/types';

/**
 * /impersonate — send a message via a temporary webhook using another
 * member's name and avatar. This is an impersonation tool, so it is
 * restricted to guild administrators, rate-limited, mention-safe and every
 * use is audit-logged with the real author.
 */
const impersonateCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('impersonate')
    .setDescription('Send a message using a temporary webhook (administrators only).')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption((option) =>
      option.setName('user').setDescription('The user you want to impersonate.').setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName('message')
        .setDescription('The message to send as the impersonated user.')
        .setRequired(true)
        .setMaxLength(2000),
    ),
  async execute(interaction) {
    if (!(await requireGuildAdmin(interaction, 'impersonate members'))) return;
    if (!(await enforceRateLimit(interaction, 'impersonate', 3, 60_000))) return;

    const channel = interaction.channel;
    if (!channel || !('createWebhook' in channel)) {
      await interaction.reply(
        v2Payload('I can only impersonate users in text channels.', { ephemeral: true }),
      );
      return;
    }

    const targetUser = interaction.options.getUser('user', true);
    const messageContent = interaction.options.getString('message', true);

    try {
      const webhook = await (channel as TextChannel).createWebhook({
        name: targetUser.username,
        avatar: targetUser.displayAvatarURL({ forceStatic: false }),
        reason: `Impersonation via /impersonate by ${interaction.user.tag}`,
      });

      // Components V2 relay (owner decision 2026-12-25, #172): the text
      // renders inside a container instead of as plain message content.
      // A channel webhook is not application-owned, so Discord only
      // honours the components with the `with_components` opt-in
      // (`withComponents` in discord.js); interactive components would
      // be rejected, the container/text display here is non-interactive.
      // Mentions stay disabled, as before the conversion.
      await webhook.send({
        ...v2Payload(messageContent, { allowedMentions: { parse: [] } }),
        withComponents: true,
      });
      setTimeout(() => webhook.delete().catch(() => undefined), 5_000);

      await auditAdmin(
        interaction,
        'impersonate',
        `target=${targetUser.id} channel=${channel.id} message sha256:${hashForAudit(messageContent)}`,
      );
      await interaction.reply(
        v2Payload(`${targetUser} has been impersonated below. This use was audit-logged.`, {
          ephemeral: true,
        }),
      );
    } catch {
      await interaction.reply(
        v2Payload('I was unable to create a webhook in this channel.', { ephemeral: true }),
      );
    }
  },
};

export default impersonateCommand;
