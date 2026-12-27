import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import {
  auditAdmin,
  confirmDestructive,
  enforceRateLimit,
  requireGuildAdmin,
  truncate,
} from '@/bot/services/adminGuard.service';
import { v2EditPayload, v2Payload } from '@/bot/components/v2';

import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

/**
 * /webhook — guild webhook administration (guild admins only).
 * - list: names, ids and channels; tokens and URLs are never shown
 * - create: creates a webhook and shows its URL once, ephemerally, to the
 *   admin who created it (that is the point of a webhook); the audit entry
 *   contains only the id
 * - delete: confirmed, only webhooks of this guild
 */

const webhookCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('webhook')
    .setDescription("Manage this server's webhooks (administrators only).")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageWebhooks)
    .addSubcommand((sub) => sub.setName('list').setDescription('List webhooks (no secrets).'))
    .addSubcommand((sub) =>
      sub
        .setName('create')
        .setDescription('Create a webhook in a text channel.')
        .addChannelOption((option) =>
          option
            .setName('channel')
            .setDescription('The channel.')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
            .setRequired(true),
        )
        .addStringOption((option) =>
          option.setName('name').setDescription('Webhook name.').setRequired(true).setMaxLength(80),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('delete')
        .setDescription('Delete a webhook by id.')
        .addStringOption((option) =>
          option.setName('id').setDescription('The webhook id.').setRequired(true).setMaxLength(32),
        ),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuildAdmin(interaction, t('bot.webhook.action')))) return;
    if (!interaction.guild) return;
    if (!(await enforceRateLimit(interaction, 'webhook', 10, 60_000, 'guild'))) return;
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'list') {
      const hooks = await interaction.guild.fetchWebhooks().catch(() => null);
      if (!hooks) {
        await interaction.reply(v2Payload(t('bot.webhook.fetchFailed'), { ephemeral: true }));
        return;
      }
      const lines = [...hooks.values()].map((hook) =>
        t('bot.webhook.line', { name: hook.name, id: hook.id, channelId: hook.channelId }),
      );
      await auditAdmin(interaction, 'webhook.list', `count=${lines.length}`);
      await interaction.reply(
        v2Payload(truncate(lines.length ? lines.join('\n') : t('bot.webhook.none'), 1900), {
          ephemeral: true,
        }),
      );
      return;
    }

    if (subcommand === 'create') {
      const channel = interaction.options.getChannel('channel', true);
      const name = interaction.options.getString('name', true).trim();
      if (!('createWebhook' in channel) || typeof channel.createWebhook !== 'function') {
        await interaction.reply(v2Payload(t('bot.webhook.textOnly'), { ephemeral: true }));
        return;
      }
      const hook = await channel.createWebhook({
        name,
        reason: `Created via /webhook by ${interaction.user.tag}`,
      });
      await auditAdmin(
        interaction,
        'webhook.create',
        `id=${hook.id} channel=${channel.id} name=${name}`,
      );
      await interaction.reply(
        v2Payload(t('bot.webhook.created', { url: hook.url }), { ephemeral: true }),
      );
      return;
    }

    const id = interaction.options.getString('id', true);
    const hooks = await interaction.guild.fetchWebhooks().catch(() => null);
    const hook = hooks?.get(id);
    if (!hook) {
      await interaction.reply(v2Payload(t('bot.webhook.notFound'), { ephemeral: true }));
      return;
    }
    const confirmed = await confirmDestructive(
      interaction,
      t('bot.webhook.deleteConfirm', { name: hook.name, id: hook.id, channelId: hook.channelId }),
      t('bot.webhook.deleteButton'),
    );
    if (!confirmed) return;
    await hook.delete(`Deleted via /webhook by ${interaction.user.tag}`);
    await auditAdmin(interaction, 'webhook.delete', `id=${id} name=${hook.name}`);
    await interaction.editReply(v2EditPayload(t('bot.webhook.deleted', { name: hook.name })));
  },
};

export default webhookCommand;
