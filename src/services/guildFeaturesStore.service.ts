import type {
  GuildFeatureSettingsStore,
  GuildSettings,
} from '@/bot/services/guildFeatures.service';
import { defaultGuildSettings } from '@/bot/settings/guildSettings';
import prisma from '@/services/prisma.service';

import type { Prisma } from '../generated/prisma/client';

/**
 * Prisma-backed guild feature settings and durable runtime state
 * (#171/#172). They live in the existing per-guild `Prefix` row
 * (`metadata.features` and `metadata.state`), next to the `/setup`
 * settings (`metadata.setup`), so one row per guild holds all three and
 * no schema migration is needed. The global state (short links, games)
 * uses the reserved guild id `__global__`. Saves merge into the existing
 * metadata instead of replacing it, so sibling values are never lost.
 */
function metadataOf(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

async function loadMetadataKey(key: string): Promise<Array<{ guildId: string; value: unknown }>> {
  const rows = await prisma.prefix.findMany({
    select: { guildId: true, metadata: true },
  });
  const result: Array<{ guildId: string; value: unknown }> = [];
  for (const row of rows) {
    const metadata = metadataOf(row.metadata);
    if (metadata[key] !== undefined) {
      result.push({ guildId: row.guildId, value: metadata[key] });
    }
  }
  return result;
}

async function saveMetadataKey(
  guildId: string,
  key: string,
  value: Record<string, unknown>,
): Promise<void> {
  const existing = await prisma.prefix.findUnique({ where: { guildId } });
  // JSON round-trip: only JSON-compatible values reach Prisma's Json input.
  const metadata = JSON.parse(
    JSON.stringify({ ...metadataOf(existing?.metadata), [key]: value }),
  ) as Prisma.InputJsonValue;
  await prisma.prefix.upsert({
    where: { guildId },
    create: { guildId, prefix: defaultGuildSettings().prefix, metadata },
    update: { metadata },
  });
}

export const prismaGuildFeatureSettingsStore: GuildFeatureSettingsStore = {
  async loadAll(): Promise<Array<{ guildId: string; settings: unknown }>> {
    const rows = await loadMetadataKey('features');
    return rows.map((row) => ({ guildId: row.guildId, settings: row.value }));
  },

  async save(guildId: string, settings: GuildSettings): Promise<void> {
    await saveMetadataKey(guildId, 'features', { ...settings });
  },

  async loadAllState(): Promise<Array<{ guildId: string; state: unknown }>> {
    const rows = await loadMetadataKey('state');
    return rows.map((row) => ({ guildId: row.guildId, state: row.value }));
  },

  async saveState(guildId: string, state: Record<string, unknown>): Promise<void> {
    await saveMetadataKey(guildId, 'state', state);
  },
};

export default prismaGuildFeatureSettingsStore;
