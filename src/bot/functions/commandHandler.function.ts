import { REST, Routes } from 'discord.js';
import fs from 'fs';
import { promises as fsPromises } from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

import logger from '@/services/logger.service';
import {
  commandDescriptionLocalizations,
  localizeCommandChoices,
  localizeCommandOptionDescriptions,
} from '@/i18n';

import { getBotConfig } from '@/bot/config';
import type { NodCordClient, SlashCommandModule } from '@/bot/types';

const READ_ONLY_KEYS = new Set(['id', 'application_id', 'version', 'guild_id']);

/**
 * Removes Discord-managed read-only fields (id, version, ...) so a command that
 * was fetched from the API can be compared with the locally built payload.
 */
export function sanitizeCommandPayload(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object') return {};

  const entries = Object.entries(input as Record<string, unknown>)
    .filter(([key, value]) => !READ_ONLY_KEYS.has(key) && value !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));

  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of entries) {
    if (Array.isArray(value)) {
      sanitized[key] = value.map((item) =>
        typeof item === 'object' && item !== null ? sanitizeCommandPayload(item) : item,
      );
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeCommandPayload(value);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

function commandKey(command: Record<string, unknown>): string {
  const type = typeof command['type'] === 'number' ? (command['type'] as number) : 1;
  return `${String(command['name'])}:${type}`;
}

export interface CommandReconciliation {
  /** Payload that is published to Discord. */
  payload: Array<Record<string, unknown>>;
  /** Commands that exist on Discord but not in the codebase any more. */
  removed: string[];
}

/**
 * Discord's command registration replaces the whole application command list.
 * Publishing only the local commands is therefore what deletes commands that
 * were removed from the codebase; keeping the fetched ones would leave stale
 * entries in Discord that no longer have a handler.
 */
export function reconcileApplicationCommands(
  existing: Array<Record<string, unknown>>,
  local: Array<Record<string, unknown>>,
): CommandReconciliation {
  const payload = local.map((command) => sanitizeCommandPayload(command));
  const localKeys = new Set(payload.map(commandKey));

  const removed = existing
    .filter((command) => !localKeys.has(commandKey(command)))
    .map((command) =>
      typeof command['name'] === 'string' ? (command['name'] as string) : 'unknown',
    );

  return { payload, removed };
}

function resolveImportUrl(filePath: string): string {
  if (fs.existsSync(filePath)) {
    return pathToFileURL(filePath).href;
  }
  const jsFallback = filePath.replace(/\.ts$/i, '.js');
  return pathToFileURL(jsFallback).href;
}

async function loadCommandFile(filePath: string): Promise<SlashCommandModule | null> {
  const url = resolveImportUrl(filePath);
  const module = await import(url);
  const command: SlashCommandModule | undefined = module.default ?? module;
  return command ?? null;
}

export default function registerCommandHandler(client: NodCordClient): void {
  client.handleCommands = async (folders: string[], basePath: string) => {
    const botConfig = getBotConfig();
    client.commandArray = [];

    for (const folder of folders) {
      const folderPath = path.join(basePath, folder);
      const entries = await fsPromises.readdir(folderPath);
      const commandFiles = entries.filter(
        (file) => (file.endsWith('.js') || file.endsWith('.ts')) && !file.endsWith('.d.ts'),
      );

      for (const file of commandFiles) {
        const commandPath = path.join(folderPath, file);
        const command = await loadCommandFile(commandPath);
        if (!command?.data) {
          // Planned placeholder files intentionally export nothing.
          logger.debug('[BOT] Skipping command placeholder without data', { commandPath });
          continue;
        }

        const name = command.data.name;
        if (!name) {
          logger.warn('[BOT] Command data missing name', { commandPath });
          continue;
        }

        // Description localizations for every command come from the
        // message catalogs (#171); commands without a catalog entry keep
        // their registered English description only.
        const localizations = commandDescriptionLocalizations(name);
        if (localizations && typeof command.data.setDescriptionLocalizations === 'function') {
          command.data.setDescriptionLocalizations(localizations);
        }

        const payload = command.data.toJSON();
        // Option and subcommand description localizations and choice
        // name localizations also come from the message catalogs,
        // applied to the serialized payload.
        const payloadOptions = (payload as { options?: unknown }).options;
        localizeCommandOptionDescriptions(name, payloadOptions);
        localizeCommandChoices(name, payloadOptions);

        client.commands.set(name, command);
        client.commandArray.push(payload);
      }
    }

    const rest = new REST({ version: '10' }).setToken(botConfig.token);

    try {
      const existing = (await rest.get(Routes.applicationCommands(botConfig.clientId))) as Array<
        Record<string, unknown>
      >;

      const { payload, removed } = reconcileApplicationCommands(
        existing,
        client.commandArray as unknown as Array<Record<string, unknown>>,
      );

      await rest.put(Routes.applicationCommands(botConfig.clientId), { body: payload });

      logger.info('[BOT] Slash commands synced', {
        published: payload.length,
        removed: removed.length,
        removedCommands: removed,
      });
    } catch (error) {
      logger.error('[BOT] Failed to refresh slash commands', { error });
    }
  };
}
