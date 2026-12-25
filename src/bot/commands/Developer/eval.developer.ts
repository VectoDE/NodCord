import { inspect } from 'util';
import vm from 'vm';

import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import {
  auditAdmin,
  enforceRateLimit,
  hashForAudit,
  isFeatureEnabled,
  redactSecrets,
  truncate,
} from '@/bot/services/adminGuard.service';
import { v2Payload } from '@/bot/components/v2';

import { requireBotOwner } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

/**
 * /eval — owner-only code evaluation.
 *
 * Safety model (honest): Node's vm module is NOT a security boundary, so the
 * real protection is the combination of (1) bot-owner check, (2) the
 * evalEnabled=true in the bot settings database gate (fail closed), (3) rate limiting, (4) ephemeral
 * replies, (5) secret redaction of the output and (6) audit logging of a
 * hash of the code, never the code itself. The vm context only exposes a
 * small read-only summary (no process, require or client token) and runs
 * with a timeout, which limits accidents, not a determined owner.
 */

const EVAL_TIMEOUT_MS = 1_000;
const EVAL_ASYNC_TIMEOUT_MS = 5_000;

export async function evaluateOwnerCode(
  code: string,
  summary: Record<string, unknown>,
): Promise<string> {
  const context = vm.createContext(
    {
      ...summary,
      Math,
      JSON,
      Date,
      console: { log: () => undefined },
    },
    { codeGeneration: { strings: false, wasm: false } },
  );
  const attempts = [`(async () => { return (${code}); })()`, `(async () => { ${code} })()`];
  let lastError: unknown = null;
  for (const source of attempts) {
    try {
      const script = new vm.Script(source, { filename: 'eval-input.js' });
      const promise = script.runInContext(context, {
        timeout: EVAL_TIMEOUT_MS,
      }) as Promise<unknown>;
      const result = await Promise.race([
        promise,
        new Promise<never>((_resolve, reject) =>
          setTimeout(() => reject(new Error('Evaluation timed out.')), EVAL_ASYNC_TIMEOUT_MS),
        ),
      ]);
      return typeof result === 'string'
        ? result
        : inspect(result, { depth: 2, maxArrayLength: 20, breakLength: 100 });
    } catch (error) {
      lastError = error;
      if (!(error instanceof SyntaxError)) break;
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

const evalCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('eval')
    .setDescription(
      'Evaluate JavaScript (bot owner only, requires evalEnabled=true in the bot settings).',
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((option) =>
      option
        .setName('code')
        .setDescription('The code to evaluate.')
        .setRequired(true)
        .setMaxLength(2000),
    ),
  async execute(interaction, client) {
    const t = translatorForInteraction(interaction);
    if (!(await requireBotOwner(interaction))) return;
    if (!isFeatureEnabled('evalEnabled')) {
      await interaction.reply(v2Payload(t('bot.eval.disabled'), { ephemeral: true }));
      return;
    }
    if (!(await enforceRateLimit(interaction, 'eval', 5, 60_000))) return;

    const code = interaction.options.getString('code', true);
    await auditAdmin(
      interaction,
      'eval',
      `code sha256:${hashForAudit(code)} length=${code.length}`,
    );
    try {
      const output = await evaluateOwnerCode(code, {
        guildCount: client.guilds.cache.size,
        commandCount: client.commands.size,
        uptimeMs: client.uptime ?? 0,
        pingMs: client.ws.ping,
        userId: interaction.user.id,
        guildId: interaction.guildId,
      });
      await interaction.reply(
        v2Payload(
          `\`\`\`js\n${truncate(redactSecrets(output), 1800).replaceAll('```', '`​``')}\n\`\`\``,
          { ephemeral: true },
        ),
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await interaction.reply(
        v2Payload(t('bot.eval.failed', { error: truncate(redactSecrets(message), 500) }), {
          ephemeral: true,
        }),
      );
    }
  },
};

export default evalCommand;
