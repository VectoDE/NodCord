import type {
  GuildFeatureSettingsStore,
  GuildSettings,
} from '@/bot/services/guildFeatures.service';
import { defaultGuildSettings } from '@/bot/settings/guildSettings';
import prisma from '@/services/prisma.service';

/**
 * Prisma-backed guild feature settings (the language-standard and Components V2 work). They live in the
 * existing per-guild `Prefix` row (`metadata.features`), next to the
 * `/setup` settings (`metadata.setup`), so one row per guild holds both
 * and no schema migration is needed. Saves merge into the existing
 * metadata instead of replacing it, so setup values are never lost.
 */
export const prismaGuildFeatureSettingsStore: GuildFeatureSettingsStore = {
  async loadAll(): Promise<Array<{ guildId: string; settings: unknown }>> {
    const rows = await prisma.prefix.findMany({
      select: { guildId: true, metadata: true },
    });
    const result: Array<{ guildId: string; settings: unknown }> = [];
    for (const row of rows) {
      const metadata =
        row.metadata && typeof row.metadata === 'object' && !Array.isArray(row.metadata)
          ? (row.metadata as Record<string, unknown>)
          : {};
      if (metadata['features'] !== undefined) {
        result.push({ guildId: row.guildId, settings: metadata['features'] });
      }
    }
    return result;
  },

  async save(guildId: string, settings: GuildSettings): Promise<void> {
    const existing = await prisma.prefix.findUnique({ where: { guildId } });
    const existingMetadata =
      existing?.metadata &&
      typeof existing.metadata === 'object' &&
      !Array.isArray(existing.metadata)
        ? (existing.metadata as Record<string, unknown>)
        : {};
    const metadata = { ...existingMetadata, features: { ...settings } };

    await prisma.prefix.upsert({
      where: { guildId },
      create: { guildId, prefix: defaultGuildSettings().prefix, metadata },
      update: { metadata },
    });
  },
};

export default prismaGuildFeatureSettingsStore;
