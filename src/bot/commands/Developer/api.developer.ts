import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import {
  auditAdmin,
  confirmDestructive,
  enforceRateLimit,
  redactSecrets,
  truncate,
} from '@/bot/services/adminGuard.service';
import { v2EditPayload, v2Payload } from '@/bot/components/v2';

import { settingBaseUrl } from '@/bot/services/botConfig.service';
import { requireBotOwner } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';
import prisma from '@/services/prisma.service';

/**
 * /api — bot-owner API administration.
 * - status: health check against the apiBaseUrl bot setting (database)
 * - keys: list API keys as metadata only — key material is never selected
 * - revoke: delete an API key by id (confirmed, audited)
 * Creating keys stays blocked here on purpose, matching the API policy that
 * forbids generic apiKey creation.
 */

function apiBaseUrl(): string {
  return settingBaseUrl('apiBaseUrl');
}

const apiCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('api')
    .setDescription('API administration (bot owner only).')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((sub) => sub.setName('status').setDescription('Check API health.'))
    .addSubcommand((sub) =>
      sub.setName('keys').setDescription('List API keys (metadata only, never the secret).'),
    )
    .addSubcommand((sub) =>
      sub
        .setName('revoke')
        .setDescription('Revoke (delete) an API key by id.')
        .addStringOption((option) =>
          option.setName('id').setDescription('The API key id.').setRequired(true).setMaxLength(64),
        ),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireBotOwner(interaction))) return;
    if (!(await enforceRateLimit(interaction, 'api', 10, 60_000))) return;
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'status') {
      const started = Date.now();
      try {
        const response = await fetch(`${apiBaseUrl()}/system/health`, {
          signal: AbortSignal.timeout(5_000),
        });
        await interaction.reply(
          v2Payload(
            t('bot.api.health', {
              status: response.status,
              ms: Date.now() - started,
              url: apiBaseUrl(),
            }),
            { ephemeral: true },
          ),
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await interaction.reply(
          v2Payload(t('bot.api.healthFailed', { error: truncate(redactSecrets(message), 300) }), {
            ephemeral: true,
          }),
        );
      }
      return;
    }

    if (subcommand === 'keys') {
      try {
        const keys = await prisma.apiKey.findMany({
          select: {
            id: true,
            name: true,
            userId: true,
            createdAt: true,
            expiresAt: true,
            lastUsedAt: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 20,
        });
        await auditAdmin(interaction, 'api.keys', `listed=${keys.length}`);
        const lines = keys.map(
          (key: {
            id: string;
            name: string;
            userId: string;
            expiresAt: Date;
            lastUsedAt: Date | null;
          }) =>
            t('bot.api.keyLine', {
              name: key.name,
              id: key.id,
              owner: key.userId,
              expires: key.expiresAt.toISOString().slice(0, 10),
              lastUsed: key.lastUsedAt
                ? key.lastUsedAt.toISOString().slice(0, 10)
                : t('bot.api.never'),
            }),
        );
        await interaction.reply(
          v2Payload(truncate(lines.length ? lines.join('\n') : t('bot.api.none'), 1900), {
            ephemeral: true,
          }),
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await interaction.reply(
          v2Payload(t('bot.api.listFailed', { error: truncate(redactSecrets(message), 300) }), {
            ephemeral: true,
          }),
        );
      }
      return;
    }

    const id = interaction.options.getString('id', true);
    const existing = await prisma.apiKey
      .findUnique({ where: { id }, select: { id: true, name: true, userId: true } })
      .catch(() => null);
    if (!existing) {
      await interaction.reply(v2Payload(t('bot.api.notFound'), { ephemeral: true }));
      return;
    }
    const confirmed = await confirmDestructive(
      interaction,
      t('bot.api.revokeConfirm', { name: existing.name, id: existing.id, owner: existing.userId }),
      t('bot.api.revokeButton'),
    );
    if (!confirmed) return;
    await prisma.apiKey.delete({ where: { id } });
    await auditAdmin(interaction, 'api.revoke', `id=${id} name=${existing.name}`);
    await interaction.editReply(v2EditPayload(t('bot.api.revoked', { name: existing.name })));
  },
};

export default apiCommand;
