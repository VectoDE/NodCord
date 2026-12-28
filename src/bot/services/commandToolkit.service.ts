import { randomInt } from 'crypto';

import { v2Payload } from '@/bot/components/v2';
import { settingString } from '@/bot/services/botConfig.service';
import { translatorForInteraction } from '@/i18n';
import { secureRng } from '@/utils/secureRandom.util';

import { PermissionFlagsBits } from 'discord.js';

import type { ChatInputCommandInteraction, PermissionResolvable } from 'discord.js';

/**
 * Shared helpers for slash commands: permission guards and the pure,
 * unit-testable logic behind the simpler commands. Keeping the logic here
 * means every command file stays a thin Discord adapter.
 */

export async function requireGuild(interaction: ChatInputCommandInteraction): Promise<boolean> {
  if (interaction.inGuild() && interaction.guild) return true;
  await interaction.reply(
    v2Payload(translatorForInteraction(interaction)('bot.common.guildOnly'), { ephemeral: true }),
  );
  return false;
}

export async function requirePermission(
  interaction: ChatInputCommandInteraction,
  permission: PermissionResolvable,
  label: string,
): Promise<boolean> {
  if (interaction.memberPermissions?.has(permission)) return true;
  await interaction.reply(
    v2Payload(translatorForInteraction(interaction)('bot.common.noPermission', { action: label }), {
      ephemeral: true,
    }),
  );
  return false;
}

/** True only when the database setting `ownerId` matches. Never defaults to open. */
export function isBotOwner(userId: string): boolean {
  const ownerId = settingString('ownerId');
  return Boolean(ownerId) && userId === ownerId;
}

export async function requireBotOwner(interaction: ChatInputCommandInteraction): Promise<boolean> {
  if (!settingString('ownerId')) {
    await interaction.reply(
      v2Payload(translatorForInteraction(interaction)('bot.common.ownerNotConfigured'), {
        ephemeral: true,
      }),
    );
    return false;
  }
  if (!isBotOwner(interaction.user.id)) {
    await interaction.reply(
      v2Payload(translatorForInteraction(interaction)('bot.common.notAuthorised'), {
        ephemeral: true,
      }),
    );
    return false;
  }
  return true;
}

export { PermissionFlagsBits };

export function pickRandom<T>(items: readonly T[], rng: () => number = secureRng): T {
  if (items.length === 0) throw new Error('Cannot pick from an empty list.');
  const index = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[index] as T;
}

/** Deterministic index for the current UTC day, so a daily pick is stable. */
export function dailyIndex(seed: string, length: number, now: Date = new Date()): number {
  if (length <= 0) throw new Error('Length must be positive.');
  const day = now.toISOString().slice(0, 10);
  let hash = 0;
  for (const char of `${seed}:${day}`) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return hash % length;
}

export function formatDurationMs(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;
  const parts = [
    days ? `${days}d` : null,
    hours ? `${hours}h` : null,
    minutes ? `${minutes}m` : null,
    `${seconds}s`,
  ].filter(Boolean);
  return parts.join(' ');
}

/**
 * Safe arithmetic evaluator (no eval): numbers, + - * / % ^, parentheses and
 * unary minus. Anything else is rejected.
 */
export function evaluateExpression(input: string): number {
  const source = input.trim();
  if (!source || source.length > 200) throw new Error('Expression is empty or too long.');
  let pos = 0;

  function peek(): string {
    return source[pos] ?? '';
  }
  function skipSpaces(): void {
    while (peek() === ' ') pos += 1;
  }
  function parseExpression(): number {
    let value = parseTerm();
    for (;;) {
      skipSpaces();
      const op = peek();
      if (op !== '+' && op !== '-') return value;
      pos += 1;
      const rhs = parseTerm();
      value = op === '+' ? value + rhs : value - rhs;
    }
  }
  function parseTerm(): number {
    let value = parseFactor();
    for (;;) {
      skipSpaces();
      const op = peek();
      if (op !== '*' && op !== '/' && op !== '%') return value;
      pos += 1;
      const rhs = parseFactor();
      if ((op === '/' || op === '%') && rhs === 0) throw new Error('Division by zero.');
      value = op === '*' ? value * rhs : op === '/' ? value / rhs : value % rhs;
    }
  }
  function parseFactor(): number {
    skipSpaces();
    // Unary sign binds looser than exponentiation: -2^2 is -(2^2) = -4.
    if (peek() === '-') {
      pos += 1;
      return -parseFactor();
    }
    if (peek() === '+') {
      pos += 1;
      return parseFactor();
    }
    const base = parsePrimary();
    skipSpaces();
    if (peek() !== '^') return base;
    pos += 1;
    const exponent = parseFactor();
    if (Math.abs(exponent) > 1000) throw new Error('Exponent is too large.');
    return base ** exponent;
  }
  function parsePrimary(): number {
    skipSpaces();
    if (peek() === '(') {
      pos += 1;
      const value = parseExpression();
      skipSpaces();
      if (peek() !== ')') throw new Error('Missing closing parenthesis.');
      pos += 1;
      return value;
    }
    const match = source.slice(pos).match(/^\d+(?:\.\d+)?/);
    if (!match) throw new Error(`Unexpected character at position ${pos + 1}.`);
    pos += match[0].length;
    return Number(match[0]);
  }

  const result = parseExpression();
  skipSpaces();
  if (pos !== source.length) throw new Error(`Unexpected character at position ${pos + 1}.`);
  if (!Number.isFinite(result)) throw new Error('Result is not a finite number.');
  return result;
}

export type ConvertUnit =
  'm' | 'km' | 'cm' | 'mi' | 'ft' | 'in' | 'kg' | 'g' | 'lb' | 'oz' | 'c' | 'f' | 'k';

const LENGTH_TO_METERS: Partial<Record<ConvertUnit, number>> = {
  m: 1,
  km: 1000,
  cm: 0.01,
  mi: 1609.344,
  ft: 0.3048,
  in: 0.0254,
};
const MASS_TO_KG: Partial<Record<ConvertUnit, number>> = {
  kg: 1,
  g: 0.001,
  lb: 0.45359237,
  oz: 0.028349523125,
};

export function convertUnit(value: number, from: ConvertUnit, to: ConvertUnit): number {
  if (!Number.isFinite(value)) throw new Error('Value must be a finite number.');
  if (from === to) return value;
  const lengthFrom = LENGTH_TO_METERS[from];
  const lengthTo = LENGTH_TO_METERS[to];
  if (lengthFrom !== undefined && lengthTo !== undefined) {
    return (value * lengthFrom) / lengthTo;
  }
  const massFrom = MASS_TO_KG[from];
  const massTo = MASS_TO_KG[to];
  if (massFrom !== undefined && massTo !== undefined) {
    return (value * massFrom) / massTo;
  }
  const temperatures: ConvertUnit[] = ['c', 'f', 'k'];
  if (temperatures.includes(from) && temperatures.includes(to)) {
    const celsius = from === 'c' ? value : from === 'f' ? ((value - 32) * 5) / 9 : value - 273.15;
    return to === 'c' ? celsius : to === 'f' ? (celsius * 9) / 5 + 32 : celsius + 273.15;
  }
  throw new Error(`Cannot convert from ${from} to ${to}: different unit families.`);
}

export interface ParsedColor {
  hex: string;
  int: number;
  rgb: { r: number; g: number; b: number };
  hsl: { h: number; s: number; l: number };
}

export function parseColor(input: string): ParsedColor {
  const raw = input.trim().toLowerCase();
  let r: number;
  let g: number;
  let b: number;
  const hexMatch = raw.match(/^#?([0-9a-f]{6})$/);
  const rgbMatch = raw.match(/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/);
  if (hexMatch?.[1]) {
    const value = Number.parseInt(hexMatch[1], 16);
    r = (value >> 16) & 0xff;
    g = (value >> 8) & 0xff;
    b = value & 0xff;
  } else if (rgbMatch?.[1] && rgbMatch[2] && rgbMatch[3]) {
    r = Number(rgbMatch[1]);
    g = Number(rgbMatch[2]);
    b = Number(rgbMatch[3]);
    if (r > 255 || g > 255 || b > 255) throw new Error('RGB values must be between 0 and 255.');
  } else {
    throw new Error('Use a hex colour like #5865f2 or rgb(88, 101, 242).');
  }
  const int = (r << 16) | (g << 8) | b;
  const hex = `#${int.toString(16).padStart(6, '0')}`;
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const lightness = (max + min) / 2;
  const delta = max - min;
  let hue = 0;
  if (delta !== 0) {
    if (max === rn) hue = 60 * (((gn - bn) / delta) % 6);
    else if (max === gn) hue = 60 * ((bn - rn) / delta + 2);
    else hue = 60 * ((rn - gn) / delta + 4);
  }
  if (hue < 0) hue += 360;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  return {
    hex,
    int,
    rgb: { r, g, b },
    hsl: {
      h: Math.round(hue),
      s: Math.round(saturation * 100),
      l: Math.round(lightness * 100),
    },
  };
}

/** Converts ASCII text to full-width characters for banner-style output. */
export function toFullWidth(text: string): string {
  return [...text]
    .map((char) => {
      const code = char.charCodeAt(0);
      if (code === 0x20) return '　';
      if (code >= 0x21 && code <= 0x7e) return String.fromCharCode(code + 0xfee0);
      return char;
    })
    .join('');
}

const PASSWORD_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*()-_=+';

export function generatePassword(length: number): string {
  if (!Number.isInteger(length) || length < 8 || length > 128) {
    throw new Error('Password length must be between 8 and 128.');
  }
  return Array.from({ length }, () => PASSWORD_ALPHABET[randomInt(PASSWORD_ALPHABET.length)]).join(
    '',
  );
}

/** Deterministic 0-100 compatibility score for two user IDs (order-free). */
export function shipPercent(firstId: string, secondId: string): number {
  const key = [firstId, secondId].sort().join(':');
  let hash = 0;
  for (const char of key) {
    hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  }
  return hash % 101;
}

export type RpsChoice = 'rock' | 'paper' | 'scissors';

export function rpsOutcome(player: RpsChoice, bot: RpsChoice): 'win' | 'lose' | 'draw' {
  if (player === bot) return 'draw';
  const beats: Record<RpsChoice, RpsChoice> = {
    rock: 'scissors',
    paper: 'rock',
    scissors: 'paper',
  };
  return beats[player] === bot ? 'win' : 'lose';
}

const WORD_CHAIN_WORDS: Record<string, string> = {
  a: 'apple',
  b: 'banana',
  c: 'castle',
  d: 'dragon',
  e: 'eagle',
  f: 'forest',
  g: 'guitar',
  h: 'harbor',
  i: 'island',
  j: 'jungle',
  k: 'kite',
  l: 'lemon',
  m: 'mountain',
  n: 'nebula',
  o: 'ocean',
  p: 'penguin',
  q: 'quartz',
  r: 'rainbow',
  s: 'sunset',
  t: 'tiger',
  u: 'umbrella',
  v: 'valley',
  w: 'window',
  x: 'xylophone',
  y: 'yellow',
  z: 'zebra',
};

/**
 * Validates a word-chain move and answers with a word starting with the last
 * letter of the player's word. Returns null for invalid input.
 */
export function wordChainReply(word: string): { reply: string; nextLetter: string } | null {
  const normalized = word.trim().toLowerCase();
  if (!/^[a-z]{2,30}$/.test(normalized)) return null;
  const lastLetter = normalized[normalized.length - 1] as string;
  const reply = WORD_CHAIN_WORDS[lastLetter];
  if (!reply) return null;
  return { reply, nextLetter: reply[reply.length - 1] as string };
}

/** Heuristic flags for a possibly suspicious account. Pure and explainable. */
export function suspiciousFlags(input: {
  accountAgeDays: number;
  hasAvatar: boolean;
  roleCount: number;
  joinedDaysAgo: number | null;
}): string[] {
  const flags: string[] = [];
  if (input.accountAgeDays < 7) flags.push('Account is less than 7 days old.');
  else if (input.accountAgeDays < 30) flags.push('Account is less than 30 days old.');
  if (!input.hasAvatar) flags.push('Account uses the default avatar.');
  if (input.roleCount === 0) flags.push('Member has no roles besides @everyone.');
  if (input.joinedDaysAgo !== null && input.joinedDaysAgo < 1) {
    flags.push('Member joined this server less than a day ago.');
  }
  return flags;
}
