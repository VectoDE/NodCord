import { defaultGuildSettings } from '@/bot/settings/guildSettings';
import prisma from '@/services/prisma.service';

import {
  parseStoredGuildSettings,
  type GuildSettings,
  type GuildSettingsRepository,
} from '@/bot/settings/guildSettings';

/**
 * Prisma-backed guild settings. Settings live in the existing per-guild
 * `Prefix` row (`metadata.setup`, with the prefix mirrored into the `prefix`
 * column) so no schema migration is needed. Anti-link and join-role values
 * are mirrored into their feature tables, which the existing commands and
 * events already read.
 */
function databaseDefaultPrefix(): string {
  return defaultGuildSettings().prefix;
}

export const prismaGuildSettingsRepository: GuildSettingsRepository = {
  async load(guildId: string): Promise<GuildSettings> {
    const [row, antiLink, joinRole] = await Promise.all([
      prisma.prefix.findUnique({ where: { guildId } }),
      prisma.antilink.findUnique({ where: { guild: guildId } }),
      prisma.joinRole.findFirst({
        where: { guild: guildId, isActive: true },
        orderBy: { updatedAt: 'desc' },
      }),
    ]);
    const metadata =
      row?.metadata && typeof row.metadata === 'object' && !Array.isArray(row.metadata)
        ? (row.metadata as Record<string, unknown>)
        : {};
    const settings = parseStoredGuildSettings(
      metadata['setup'],
      row?.prefix ?? databaseDefaultPrefix(),
    );
    // The feature tables are authoritative for anti-link and join role:
    // their own commands write there directly, so a setup snapshot must
    // never overwrite (or deactivate) values configured through them.
    settings.antiLinkEnabled = antiLink?.isEnabled ?? false;
    settings.joinRoleId = joinRole?.roleId ?? null;
    return settings;
  },

  async save(guildId: string, settings: GuildSettings): Promise<void> {
    const existing = await prisma.prefix.findUnique({ where: { guildId } });
    const existingMetadata =
      existing?.metadata &&
      typeof existing.metadata === 'object' &&
      !Array.isArray(existing.metadata)
        ? (existing.metadata as Record<string, unknown>)
        : {};
    const metadata = { ...existingMetadata, setup: { ...settings } };

    await prisma.prefix.upsert({
      where: { guildId },
      create: { guildId, prefix: settings.prefix, metadata },
      update: { prefix: settings.prefix, metadata },
    });

    await prisma.antilink.upsert({
      where: { guild: guildId },
      create: {
        guild: guildId,
        perms: '',
        isEnabled: settings.antiLinkEnabled,
        metadata: {},
      },
      update: { isEnabled: settings.antiLinkEnabled },
    });

    if (settings.joinRoleId) {
      await prisma.joinRole.upsert({
        where: { guild_roleId: { guild: guildId, roleId: settings.joinRoleId } },
        create: {
          guild: guildId,
          roleId: settings.joinRoleId,
          roleName: settings.joinRoleId,
          isActive: true,
          metadata: {},
        },
        update: { isActive: true },
      });
    } else {
      await prisma.joinRole.updateMany({
        where: { guild: guildId, isActive: true },
        data: { isActive: false },
      });
    }
  },
};

/**
 * The guild's configured log channel (`logChannelId` setup setting in
 * the database, #172), or null when none is set. Used by the moderation
 * events and /logging; the audit consumer adds a global fallback.
 */
export async function loadGuildLogChannelId(guildId: string): Promise<string | null> {
  const settings = await prismaGuildSettingsRepository.load(guildId);
  return settings.logChannelId;
}

export default prismaGuildSettingsRepository;
