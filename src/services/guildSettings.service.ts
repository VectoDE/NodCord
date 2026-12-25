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
export const prismaGuildSettingsRepository: GuildSettingsRepository = {
  async load(guildId: string): Promise<GuildSettings> {
    const row = await prisma.prefix.findUnique({ where: { guildId } });
    if (!row) return parseStoredGuildSettings(null);
    const metadata =
      row.metadata && typeof row.metadata === 'object' && !Array.isArray(row.metadata)
        ? (row.metadata as Record<string, unknown>)
        : {};
    return parseStoredGuildSettings(metadata['setup'], row.prefix);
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

export default prismaGuildSettingsRepository;
