import { randomBytes, randomInt } from 'crypto';

import logger from '@/services/logger.service';
import { secureRng } from '@/utils/secureRandom.util';

import { settingBaseUrl, settingNumber, settingString } from './botConfig.service';

/**
 * Guild feature settings and pure logic for the second batch of formerly
 * planned commands.
 *
 * The per-guild feature settings (automod toggles, welcome, counting,
 * verification, raid protection) are database-backed (the language-standard and Components V2 work): they
 * are hydrated from the database at bot startup and every mutation is
 * written through to the configured store, so they survive restarts and
 * stay changeable at runtime. The audit log channel is not part of this
 * object; it is the shared `logChannelId` setup setting (see /logging).
 *
 * The durable runtime state further below (member stats/XP, birthdays,
 * marriages, quotes, notes, appeals, giveaways, queues, reaction roles,
 * auto-translate preferences, short links and per-channel games) is
 * database-backed the same way. Only proposals, verify
 * challenges, sniped messages and spam/raid windows stay ephemeral.
 * Keeping the logic here makes every command file a thin
 * Discord adapter and lets the rules be unit-tested without a Discord
 * connection.
 */

export interface GuildSettings {
  antiAlt: boolean;
  antiAltMinAgeDays: number;
  antiAttachment: boolean;
  antiCaps: boolean;
  antiInvite: boolean;
  antiMassMention: boolean;
  antiMassMentionLimit: number;
  antiSpam: boolean;
  antiToken: boolean;
  autoMod: boolean;
  modAi: boolean;
  raidProtect: boolean;
  verifyRoleId: string | null;
  welcomeChannelId: string | null;
  welcomeMessage: string;
  countingChannelId: string | null;
  countingCurrent: number;
  countingLastUserId: string | null;
}

export const DEFAULT_WELCOME_MESSAGE = 'Welcome {user} to {server}!';

/** Operator-configurable default welcome message. */
export function defaultWelcomeMessage(): string {
  return settingString('defaultWelcomeMessage', DEFAULT_WELCOME_MESSAGE);
}

export function defaultGuildSettings(): GuildSettings {
  return {
    antiAlt: false,
    antiAltMinAgeDays: 7,
    antiAttachment: false,
    antiCaps: false,
    antiInvite: false,
    antiMassMention: false,
    antiMassMentionLimit: 5,
    antiSpam: false,
    antiToken: true,
    autoMod: false,
    modAi: false,
    raidProtect: false,
    verifyRoleId: null,
    welcomeChannelId: null,
    welcomeMessage: defaultWelcomeMessage(),
    countingChannelId: null,
    countingCurrent: 0,
    countingLastUserId: null,
  };
}

/**
 * Persistence for guild feature settings. The Prisma implementation
 * (`src/services/guildFeaturesStore.service.ts`) stores them in the
 * per-guild `Prefix` row (`metadata.features`), next to the setup
 * settings, so both share one row per guild.
 */
export interface GuildFeatureSettingsStore {
  loadAll: () => Promise<Array<{ guildId: string; settings: unknown }>>;
  save: (guildId: string, settings: GuildSettings) => Promise<void>;
  /** Durable runtime state rows (`metadata.state`), see below. */
  loadAllState?: () => Promise<Array<{ guildId: string; state: unknown }>>;
  saveState?: (guildId: string, state: Record<string, unknown>) => Promise<void>;
}

let featureSettingsStore: GuildFeatureSettingsStore | null = null;
const settingsByGuild = new Map<string, GuildSettings>();
const pendingSaves = new Map<string, ReturnType<typeof setTimeout>>();

export function configureGuildFeatureSettingsStore(store: GuildFeatureSettingsStore | null): void {
  featureSettingsStore = store;
}

const BOOLEAN_FIELDS = [
  'antiAlt',
  'antiAttachment',
  'antiCaps',
  'antiInvite',
  'antiMassMention',
  'antiSpam',
  'antiToken',
  'autoMod',
  'modAi',
  'raidProtect',
] as const;
const NUMBER_FIELDS = ['antiAltMinAgeDays', 'antiMassMentionLimit', 'countingCurrent'] as const;
const NULLABLE_STRING_FIELDS = [
  'verifyRoleId',
  'welcomeChannelId',
  'countingChannelId',
  'countingLastUserId',
] as const;

/** Parses stored JSON back into typed settings; invalid values fall back. */
export function parseGuildFeatureSettings(stored: unknown): GuildSettings {
  const settings = defaultGuildSettings();
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return settings;
  const raw = stored as Record<string, unknown>;
  for (const field of BOOLEAN_FIELDS) {
    if (typeof raw[field] === 'boolean') settings[field] = raw[field];
  }
  for (const field of NUMBER_FIELDS) {
    const value = raw[field];
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
      settings[field] = value;
    }
  }
  for (const field of NULLABLE_STRING_FIELDS) {
    const value = raw[field];
    if (typeof value === 'string' && value) settings[field] = value;
    else if (value === null) settings[field] = null;
  }
  if (typeof raw['welcomeMessage'] === 'string' && raw['welcomeMessage']) {
    settings.welcomeMessage = raw['welcomeMessage'];
  }
  return settings;
}

function scheduleSave(guildId: string): void {
  if (!featureSettingsStore) return;
  const existing = pendingSaves.get(guildId);
  if (existing) clearTimeout(existing);
  const timer = setTimeout(() => {
    pendingSaves.delete(guildId);
    void flushGuildFeatureSettings(guildId);
  }, 500);
  timer.unref?.();
  pendingSaves.set(guildId, timer);
}

/** Writes pending (or one guild's) feature settings to the database now. */
export async function flushGuildFeatureSettings(guildId?: string): Promise<void> {
  if (!featureSettingsStore) return;
  const guildIds = guildId ? [guildId] : [...pendingSaves.keys()];
  for (const id of guildIds) {
    const timer = pendingSaves.get(id);
    if (timer) clearTimeout(timer);
    pendingSaves.delete(id);
    const settings = settingsByGuild.get(id);
    if (!settings) continue;
    try {
      await featureSettingsStore.save(id, { ...settings });
    } catch (error) {
      logger.error('[BOT] Failed to persist guild feature settings', { guildId: id, error });
    }
  }
}

/**
 * Loads every stored guild feature settings row into the cache. Called
 * once at bot startup; returns how many guilds were hydrated.
 */
export async function hydrateGuildFeatureSettings(): Promise<number> {
  if (!featureSettingsStore) return 0;
  const rows = await featureSettingsStore.loadAll();
  for (const row of rows) {
    settingsByGuild.set(row.guildId, parseGuildFeatureSettings(row.settings));
  }
  return rows.length;
}

/**
 * Returns the guild's feature settings. Mutations through the returned
 * object are written through to the database (debounced), so existing
 * command code that assigns fields persists automatically.
 */
export function getGuildSettings(guildId: string): GuildSettings {
  let settings = settingsByGuild.get(guildId);
  if (!settings) {
    settings = defaultGuildSettings();
    settingsByGuild.set(guildId, settings);
  }
  return new Proxy(settings, {
    set(target, property, value) {
      const ok = Reflect.set(target, property, value);
      if (ok) scheduleSave(guildId);
      return ok;
    },
  });
}

/** A feature is enforced when it is on itself or via the autoMod master switch. */
export function featureEnabled(settings: GuildSettings, key: keyof GuildSettings): boolean {
  return Boolean(settings[key]) || settings.autoMod;
}

// ---------------------------------------------------------------------------
// Member activity, levels, achievements, streaks, reputation
// ---------------------------------------------------------------------------

export interface MemberStats {
  messages: number;
  xp: number;
  lastXpAt: number;
  reputation: number;
  lastRepAt: number;
  streakDays: number;
  lastCheckinDay: string | null;
}

const statsByKey = new Map<string, MemberStats>();

export function getMemberStats(guildId: string, userId: string): MemberStats {
  const key = `${guildId}:${userId}`;
  let stats = statsByKey.get(key);
  if (!stats) {
    stats = {
      messages: 0,
      xp: 0,
      lastXpAt: Number.NEGATIVE_INFINITY,
      reputation: 0,
      lastRepAt: Number.NEGATIVE_INFINITY,
      streakDays: 0,
      lastCheckinDay: null,
    };
    statsByKey.set(key, stats);
  }
  return stats;
}

export const XP_COOLDOWN_MS = 60_000;
export const XP_PER_MESSAGE = 15;

/** Operator-configurable XP tuning, read at call time. */
export function xpCooldownMs(): number {
  return settingNumber('xpCooldownMs', XP_COOLDOWN_MS);
}
export function xpPerMessage(): number {
  return settingNumber('xpPerMessage', XP_PER_MESSAGE);
}

/** Records one message; XP is granted at most once per cooldown window. */
export function recordMessage(
  guildId: string,
  userId: string,
  now: number = Date.now(),
): MemberStats {
  const stats = getMemberStats(guildId, userId);
  stats.messages += 1;
  if (now - stats.lastXpAt >= xpCooldownMs()) {
    stats.xp += xpPerMessage();
    stats.lastXpAt = now;
  }
  scheduleStateSave(guildId);
  return stats;
}

/** Level curve: level n needs 100 * n * (n - 1) / 2 total XP. */
export function levelForXp(xp: number): { level: number; intoLevel: number; needed: number } {
  let level = 1;
  let remaining = Math.max(0, xp);
  while (remaining >= level * 100) {
    remaining -= level * 100;
    level += 1;
  }
  return { level, intoLevel: remaining, needed: level * 100 };
}

export function leaderboard(
  guildId: string,
  field: 'xp' | 'reputation' | 'messages',
  limit = 10,
): Array<{ userId: string; value: number }> {
  const prefix = `${guildId}:`;
  return [...statsByKey.entries()]
    .filter(([key]) => key.startsWith(prefix))
    .map(([key, stats]) => ({ userId: key.slice(prefix.length), value: stats[field] }))
    .filter((entry) => entry.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

export interface Achievement {
  id: string;
  label: string;
  earned: boolean;
}

export function achievementsFor(stats: MemberStats): Achievement[] {
  const { level } = levelForXp(stats.xp);
  return [
    { id: 'first-steps', label: 'First Steps — send 1 message', earned: stats.messages >= 1 },
    { id: 'chatter', label: 'Chatter — send 100 messages', earned: stats.messages >= 100 },
    { id: 'regular', label: 'Regular — send 1,000 messages', earned: stats.messages >= 1000 },
    { id: 'rising', label: 'Rising Star — reach level 5', earned: level >= 5 },
    { id: 'veteran', label: 'Veteran — reach level 10', earned: level >= 10 },
    { id: 'respected', label: 'Respected — earn 10 reputation', earned: stats.reputation >= 10 },
    { id: 'streak-7', label: 'On Fire — 7-day check-in streak', earned: stats.streakDays >= 7 },
  ];
}

export const REP_COOLDOWN_MS = 12 * 60 * 60 * 1000;

/** Operator-configurable reputation cooldown, read at call time. */
export function repCooldownMs(): number {
  return settingNumber('repCooldownMs', REP_COOLDOWN_MS);
}

/** Gives one reputation point; returns an error string or null on success. */
export function giveReputation(
  guildId: string,
  fromUserId: string,
  toUserId: string,
  now: number = Date.now(),
): string | null {
  if (fromUserId === toUserId) return 'You cannot give reputation to yourself.';
  const giver = getMemberStats(guildId, fromUserId);
  if (now - giver.lastRepAt < repCooldownMs()) {
    return 'You can give reputation again in 12 hours.';
  }
  giver.lastRepAt = now;
  getMemberStats(guildId, toUserId).reputation += 1;
  scheduleStateSave(guildId);
  return null;
}

/** Daily check-in; consecutive UTC days extend the streak. */
export function checkIn(
  guildId: string,
  userId: string,
  now: Date = new Date(),
): { streakDays: number; alreadyCheckedIn: boolean } {
  const stats = getMemberStats(guildId, userId);
  const today = now.toISOString().slice(0, 10);
  if (stats.lastCheckinDay === today) {
    return { streakDays: stats.streakDays, alreadyCheckedIn: true };
  }
  const yesterday = new Date(now.getTime() - 86_400_000).toISOString().slice(0, 10);
  stats.streakDays = stats.lastCheckinDay === yesterday ? stats.streakDays + 1 : 1;
  stats.lastCheckinDay = today;
  scheduleStateSave(guildId);
  return { streakDays: stats.streakDays, alreadyCheckedIn: false };
}

// ---------------------------------------------------------------------------
// Birthdays, marriages, quotes, notes, appeals
// ---------------------------------------------------------------------------

const birthdaysByKey = new Map<string, string>(); // guild:user -> MM-DD

export function parseBirthday(input: string): string | null {
  const match =
    input.trim().match(/^(\d{1,2})[./-](\d{1,2})$/) ??
    input.trim().match(/^(\d{1,2})[./-](\d{1,2})[./-]\d{4}$/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const probe = new Date(Date.UTC(2024, month - 1, day));
  if (probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) return null;
  return `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function setBirthday(guildId: string, userId: string, monthDay: string): void {
  birthdaysByKey.set(`${guildId}:${userId}`, monthDay);
  scheduleStateSave(guildId);
}

export function upcomingBirthdays(
  guildId: string,
  now: Date = new Date(),
  limit = 10,
): Array<{ userId: string; monthDay: string; inDays: number }> {
  const prefix = `${guildId}:`;
  const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return [...birthdaysByKey.entries()]
    .filter(([key]) => key.startsWith(prefix))
    .map(([key, monthDay]) => {
      const [month, day] = monthDay.split('-').map(Number) as [number, number];
      let next = Date.UTC(now.getUTCFullYear(), month - 1, day);
      if (next < start) next = Date.UTC(now.getUTCFullYear() + 1, month - 1, day);
      return {
        userId: key.slice(prefix.length),
        monthDay,
        inDays: Math.round((next - start) / 86_400_000),
      };
    })
    .sort((a, b) => a.inDays - b.inDays)
    .slice(0, limit);
}

const marriages = new Map<string, string>(); // guild:user -> partner user id
const proposals = new Map<string, string>(); // guild:target -> proposer

export function proposeMarriage(guildId: string, from: string, to: string): string | null {
  if (from === to) return 'You cannot marry yourself.';
  if (marriages.has(`${guildId}:${from}`)) return 'You are already married here.';
  if (marriages.has(`${guildId}:${to}`)) return 'That member is already married here.';
  proposals.set(`${guildId}:${to}`, from);
  return null;
}

export function acceptMarriage(guildId: string, userId: string): string | null {
  const proposer = proposals.get(`${guildId}:${userId}`);
  if (!proposer) return null;
  proposals.delete(`${guildId}:${userId}`);
  marriages.set(`${guildId}:${userId}`, proposer);
  marriages.set(`${guildId}:${proposer}`, userId);
  scheduleStateSave(guildId);
  return proposer;
}

export function divorce(guildId: string, userId: string): string | null {
  const partner = marriages.get(`${guildId}:${userId}`);
  if (!partner) return null;
  marriages.delete(`${guildId}:${userId}`);
  marriages.delete(`${guildId}:${partner}`);
  scheduleStateSave(guildId);
  return partner;
}

export function marriagePartner(guildId: string, userId: string): string | null {
  return marriages.get(`${guildId}:${userId}`) ?? null;
}

export interface QuoteEntry {
  text: string;
  authorId: string;
  addedById: string;
  at: number;
}

const quotesByGuild = new Map<string, QuoteEntry[]>();

export function addQuote(guildId: string, quote: QuoteEntry): number {
  const list = quotesByGuild.get(guildId) ?? [];
  list.push(quote);
  quotesByGuild.set(guildId, list);
  scheduleStateSave(guildId);
  return list.length;
}

export function listQuotes(guildId: string): QuoteEntry[] {
  return [...(quotesByGuild.get(guildId) ?? [])];
}

export interface ModNote {
  id: number;
  userId: string;
  moderatorId: string;
  text: string;
  at: number;
}

const notesByGuild = new Map<string, ModNote[]>();
let noteCounter = 0;

export function addNote(
  guildId: string,
  userId: string,
  moderatorId: string,
  text: string,
): ModNote {
  noteCounter += 1;
  const note: ModNote = { id: noteCounter, userId, moderatorId, text, at: Date.now() };
  const list = notesByGuild.get(guildId) ?? [];
  list.push(note);
  notesByGuild.set(guildId, list);
  scheduleStateSave(guildId);
  scheduleStateSave(GLOBAL_STATE_ID);
  return note;
}

export function listNotes(guildId: string, userId?: string): ModNote[] {
  return (notesByGuild.get(guildId) ?? []).filter((note) => !userId || note.userId === userId);
}

export function deleteNote(guildId: string, id: number): boolean {
  const list = notesByGuild.get(guildId) ?? [];
  const next = list.filter((note) => note.id !== id);
  notesByGuild.set(guildId, next);
  if (next.length !== list.length) scheduleStateSave(guildId);
  return next.length !== list.length;
}

export interface Appeal {
  id: number;
  userId: string;
  text: string;
  status: 'open' | 'accepted' | 'denied';
  at: number;
}

const appealsByGuild = new Map<string, Appeal[]>();
let appealCounter = 0;

export function addAppeal(guildId: string, userId: string, text: string): Appeal {
  appealCounter += 1;
  const appeal: Appeal = { id: appealCounter, userId, text, status: 'open', at: Date.now() };
  const list = appealsByGuild.get(guildId) ?? [];
  list.push(appeal);
  appealsByGuild.set(guildId, list);
  scheduleStateSave(guildId);
  scheduleStateSave(GLOBAL_STATE_ID);
  return appeal;
}

export function listAppeals(guildId: string): Appeal[] {
  return [...(appealsByGuild.get(guildId) ?? [])];
}

export function resolveAppeal(
  guildId: string,
  id: number,
  status: 'accepted' | 'denied',
): Appeal | null {
  const appeal = (appealsByGuild.get(guildId) ?? []).find((entry) => entry.id === id);
  if (!appeal || appeal.status !== 'open') return null;
  appeal.status = status;
  scheduleStateSave(guildId);
  return appeal;
}

// ---------------------------------------------------------------------------
// Giveaways, music queue, short links, snipe, verification
// ---------------------------------------------------------------------------

export interface Giveaway {
  messageId: string;
  channelId: string;
  prize: string;
  hostId: string;
  endsAt: number;
  ended: boolean;
}

const giveawaysByGuild = new Map<string, Giveaway>();

export function setGiveaway(guildId: string, giveaway: Giveaway): void {
  giveawaysByGuild.set(guildId, giveaway);
  scheduleStateSave(guildId);
}

export function getGiveaway(guildId: string): Giveaway | null {
  return giveawaysByGuild.get(guildId) ?? null;
}

export function pickWinner(
  entrants: readonly string[],
  rng: () => number = secureRng,
): string | null {
  const unique = [...new Set(entrants)];
  if (unique.length === 0) return null;
  return unique[Math.min(unique.length - 1, Math.floor(rng() * unique.length))] ?? null;
}

export interface QueueEntry {
  title: string;
  requestedById: string;
}

const queuesByGuild = new Map<string, QueueEntry[]>();

export function queueAdd(guildId: string, entry: QueueEntry): number {
  const queue = queuesByGuild.get(guildId) ?? [];
  queue.push(entry);
  queuesByGuild.set(guildId, queue);
  scheduleStateSave(guildId);
  return queue.length;
}

export function queueList(guildId: string): QueueEntry[] {
  return [...(queuesByGuild.get(guildId) ?? [])];
}

export function queueSkip(guildId: string): QueueEntry | null {
  const skipped = queuesByGuild.get(guildId)?.shift() ?? null;
  if (skipped) scheduleStateSave(guildId);
  return skipped;
}

export function queueClear(guildId: string): number {
  const size = queuesByGuild.get(guildId)?.length ?? 0;
  queuesByGuild.delete(guildId);
  if (size) scheduleStateSave(guildId);
  return size;
}

const shortLinks = new Map<string, string>();

export function createShortLink(url: string): string {
  let code = randomBytes(4).toString('hex');
  while (shortLinks.has(code)) code = randomBytes(4).toString('hex');
  shortLinks.set(code, url);
  scheduleStateSave(GLOBAL_STATE_ID);
  return code;
}

export function resolveShortLink(code: string): string | null {
  return shortLinks.get(code.trim().toLowerCase()) ?? null;
}

export interface SnipedMessage {
  content: string;
  authorId: string;
  authorTag: string;
  deletedAt: number;
}

const snipedByChannel = new Map<string, SnipedMessage>();

export function recordDeletedMessage(channelId: string, message: SnipedMessage): void {
  if (message.content) snipedByChannel.set(channelId, message);
}

export function getSnipedMessage(channelId: string): SnipedMessage | null {
  return snipedByChannel.get(channelId) ?? null;
}

const verifyChallenges = new Map<string, { code: string; expiresAt: number }>();

export function createVerifyChallenge(guildId: string, userId: string): string {
  const code = String(randomInt(100000, 1000000));
  verifyChallenges.set(`${guildId}:${userId}`, {
    code,
    expiresAt: Date.now() + settingNumber('verifyTtlMs', 10 * 60_000, 1_000),
  });
  return code;
}

export function checkVerifyChallenge(guildId: string, userId: string, code: string): boolean {
  const key = `${guildId}:${userId}`;
  const challenge = verifyChallenges.get(key);
  if (!challenge || challenge.expiresAt < Date.now()) return false;
  if (challenge.code !== code.trim()) return false;
  verifyChallenges.delete(key);
  return true;
}

// ---------------------------------------------------------------------------
// Reaction roles and auto-translate preferences
// ---------------------------------------------------------------------------

export interface ReactionRole {
  messageId: string;
  emoji: string;
  roleId: string;
}

const reactionRolesByGuild = new Map<string, ReactionRole[]>();

export function addReactionRole(guildId: string, entry: ReactionRole): number {
  const list = (reactionRolesByGuild.get(guildId) ?? []).filter(
    (item) => !(item.messageId === entry.messageId && item.emoji === entry.emoji),
  );
  list.push(entry);
  reactionRolesByGuild.set(guildId, list);
  scheduleStateSave(guildId);
  return list.length;
}

export function listReactionRoles(guildId: string): ReactionRole[] {
  return [...(reactionRolesByGuild.get(guildId) ?? [])];
}

export function removeReactionRole(guildId: string, messageId: string, emoji: string): boolean {
  const list = reactionRolesByGuild.get(guildId) ?? [];
  const next = list.filter((item) => !(item.messageId === messageId && item.emoji === emoji));
  reactionRolesByGuild.set(guildId, next);
  if (next.length !== list.length) scheduleStateSave(guildId);
  return next.length !== list.length;
}

export function findReactionRole(
  guildId: string,
  messageId: string,
  emoji: string,
): ReactionRole | null {
  return (
    (reactionRolesByGuild.get(guildId) ?? []).find(
      (item) => item.messageId === messageId && item.emoji === emoji,
    ) ?? null
  );
}

const autoTranslateByKey = new Map<string, string>(); // guild:user -> target language

export function setAutoTranslate(guildId: string, userId: string, language: string | null): void {
  const key = `${guildId}:${userId}`;
  if (language) autoTranslateByKey.set(key, language);
  else autoTranslateByKey.delete(key);
  scheduleStateSave(guildId);
}

export function getAutoTranslate(guildId: string, userId: string): string | null {
  return autoTranslateByKey.get(`${guildId}:${userId}`) ?? null;
}

// ---------------------------------------------------------------------------
// Content checks (auto-mod building blocks)
// ---------------------------------------------------------------------------

export function capsRatio(content: string): number {
  const letters = content.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, '');
  if (letters.length < 10) return 0;
  const upper = letters.replace(/[^A-ZÀ-ÖØ-Þ]/g, '').length;
  return upper / letters.length;
}

export function containsInvite(content: string): boolean {
  return /(?:discord\.(?:gg|com\/invite|app\.com\/invite)|discord\.me)\/[A-Za-z0-9-]+/i.test(
    content,
  );
}

/** Discord bot/user token shapes; used to delete leaked tokens fast. */
export function containsToken(content: string): boolean {
  return (
    /[A-Za-z0-9_-]{24,}\.[A-Za-z0-9_-]{6}\.[A-Za-z0-9_-]{27,}/.test(content) ||
    /mfa\.[A-Za-z0-9_-]{80,}/.test(content)
  );
}

const spamWindows = new Map<string, number[]>();

/** True when the user sent more than `limit` messages inside `windowMs`. */
export function isSpamming(
  guildId: string,
  userId: string,
  now: number = Date.now(),
  limit = 5,
  windowMs = 5_000,
): boolean {
  const key = `${guildId}:${userId}`;
  const recent = (spamWindows.get(key) ?? []).filter((at) => now - at < windowMs);
  recent.push(now);
  spamWindows.set(key, recent);
  return recent.length > limit;
}

const joinWindows = new Map<string, number[]>();

/** True when joins spike: more than `limit` joins inside `windowMs`. */
export function isRaidJoin(
  guildId: string,
  now: number = Date.now(),
  limit = 5,
  windowMs = 30_000,
): boolean {
  const recent = (joinWindows.get(guildId) ?? []).filter((at) => now - at < windowMs);
  recent.push(now);
  joinWindows.set(guildId, recent);
  return recent.length > limit;
}

export function accountAgeDays(createdAt: Date, now: Date = new Date()): number {
  return Math.floor((now.getTime() - createdAt.getTime()) / 86_400_000);
}

const TOXIC_PATTERNS: Array<{ pattern: RegExp; weight: number; label: string }> = [
  { pattern: /\b(kill yourself|kys)\b/i, weight: 50, label: 'self-harm encouragement' },
  {
    pattern: /\b(hate you|you are (stupid|worthless|trash|idiot))\b/i,
    weight: 25,
    label: 'insult',
  },
  { pattern: /(.)\1{9,}/, weight: 10, label: 'character spam' },
  { pattern: /(https?:\/\/\S+\s*){4,}/i, weight: 15, label: 'link flood' },
];

/**
 * Rule-based message risk score (0-100). This is a transparent heuristic, not
 * a machine-learning model; `/mod-ai` labels it as such.
 */
export function modRiskScore(content: string): { score: number; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];
  for (const { pattern, weight, label } of TOXIC_PATTERNS) {
    if (pattern.test(content)) {
      score += weight;
      reasons.push(label);
    }
  }
  if (capsRatio(content) > 0.8) {
    score += 10;
    reasons.push('shouting (caps)');
  }
  if (containsInvite(content)) {
    score += 10;
    reasons.push('server invite');
  }
  if (containsToken(content)) {
    score += 40;
    reasons.push('possible leaked token');
  }
  return { score: Math.min(100, score), reasons };
}

// ---------------------------------------------------------------------------
// Games: tic-tac-toe, connect four, hangman, quiz
// ---------------------------------------------------------------------------

export type TicTacToeCell = 'X' | 'O' | null;

export interface TicTacToeGame {
  board: TicTacToeCell[];
  players: [string, string]; // X, O (O may be 'bot')
  turn: 0 | 1;
}

const ticTacToeByChannel = new Map<string, TicTacToeGame>();

export function ticTacToeWinner(board: TicTacToeCell[]): TicTacToeCell | 'draw' {
  const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];
  for (const [a, b, c] of lines as Array<[number, number, number]>) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  return board.every(Boolean) ? 'draw' : null;
}

/** Simple bot: win if possible, block if needed, otherwise first free cell. */
export function ticTacToeBotMove(board: TicTacToeCell[]): number {
  const free = board.map((cell, index) => (cell ? -1 : index)).filter((index) => index >= 0);
  for (const mark of ['O', 'X'] as const) {
    for (const index of free) {
      const copy = [...board];
      copy[index] = mark;
      if (ticTacToeWinner(copy) === mark) return index;
    }
  }
  return free.includes(4) ? 4 : (free[0] ?? -1);
}

export function startTicTacToe(channelId: string, game: TicTacToeGame): void {
  ticTacToeByChannel.set(channelId, game);
  scheduleStateSave(GLOBAL_STATE_ID);
}

export function getTicTacToe(channelId: string): TicTacToeGame | null {
  return ticTacToeByChannel.get(channelId) ?? null;
}

export function endTicTacToe(channelId: string): void {
  if (ticTacToeByChannel.delete(channelId)) scheduleStateSave(GLOBAL_STATE_ID);
}

export function renderTicTacToe(board: TicTacToeCell[]): string {
  const symbols = board.map((cell, index) => cell ?? String(index + 1));
  return [0, 3, 6].map((row) => symbols.slice(row, row + 3).join(' | ')).join('\n');
}

export const CONNECT4_ROWS = 6;
export const CONNECT4_COLS = 7;

export interface Connect4Game {
  /** board[row][col], row 0 is the top. */
  board: Array<Array<'R' | 'Y' | null>>;
  players: [string, string];
  turn: 0 | 1;
}

const connect4ByChannel = new Map<string, Connect4Game>();

export function newConnect4Board(): Connect4Game['board'] {
  return Array.from({ length: CONNECT4_ROWS }, () =>
    Array.from({ length: CONNECT4_COLS }, () => null),
  );
}

/** Drops a disc into a column; returns the row it landed in or -1 when full. */
export function connect4Drop(
  board: Connect4Game['board'],
  column: number,
  mark: 'R' | 'Y',
): number {
  if (column < 0 || column >= CONNECT4_COLS) return -1;
  for (let row = CONNECT4_ROWS - 1; row >= 0; row -= 1) {
    if (!board[row]?.[column]) {
      (board[row] as Array<'R' | 'Y' | null>)[column] = mark;
      return row;
    }
  }
  return -1;
}

export function connect4Winner(board: Connect4Game['board']): 'R' | 'Y' | 'draw' | null {
  const directions: Array<[number, number]> = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let row = 0; row < CONNECT4_ROWS; row += 1) {
    for (let col = 0; col < CONNECT4_COLS; col += 1) {
      const mark = board[row]?.[col];
      if (!mark) continue;
      for (const [dr, dc] of directions) {
        let count = 1;
        for (let step = 1; step < 4; step += 1) {
          if (board[row + dr * step]?.[col + dc * step] === mark) count += 1;
          else break;
        }
        if (count === 4) return mark;
      }
    }
  }
  return board[0]?.every(Boolean) ? 'draw' : null;
}

export function startConnect4(channelId: string, game: Connect4Game): void {
  connect4ByChannel.set(channelId, game);
  scheduleStateSave(GLOBAL_STATE_ID);
}

export function getConnect4(channelId: string): Connect4Game | null {
  return connect4ByChannel.get(channelId) ?? null;
}

export function endConnect4(channelId: string): void {
  if (connect4ByChannel.delete(channelId)) scheduleStateSave(GLOBAL_STATE_ID);
}

export function renderConnect4(board: Connect4Game['board']): string {
  const symbols = { R: '🔴', Y: '🟡' } as const;
  const rows = board.map((row) => row.map((cell) => (cell ? symbols[cell] : '⚪')).join(''));
  return [...rows, '1️⃣2️⃣3️⃣4️⃣5️⃣6️⃣7️⃣'].join('\n');
}

export const HANGMAN_WORDS = [
  'discord',
  'community',
  'moderation',
  'javascript',
  'typescript',
  'server',
  'channel',
  'birthday',
  'giveaway',
  'tournament',
] as const;

export interface HangmanGame {
  word: string;
  guessed: string[];
  misses: number;
}

const hangmanByChannel = new Map<string, HangmanGame>();

export function startHangman(channelId: string, word?: string): HangmanGame {
  const game: HangmanGame = {
    word: (word ?? HANGMAN_WORDS[randomInt(HANGMAN_WORDS.length)] ?? 'discord').toLowerCase(),
    guessed: [],
    misses: 0,
  };
  hangmanByChannel.set(channelId, game);
  scheduleStateSave(GLOBAL_STATE_ID);
  return game;
}

export function getHangman(channelId: string): HangmanGame | null {
  return hangmanByChannel.get(channelId) ?? null;
}

export function endHangman(channelId: string): void {
  if (hangmanByChannel.delete(channelId)) scheduleStateSave(GLOBAL_STATE_ID);
}

export function hangmanDisplay(game: HangmanGame): string {
  return game.word
    .split('')
    .map((letter) => (game.guessed.includes(letter) ? letter : '_'))
    .join(' ');
}

export function hangmanGuess(
  game: HangmanGame,
  letter: string,
): 'hit' | 'miss' | 'repeat' | 'won' | 'lost' {
  const normalized = letter.toLowerCase();
  if (game.guessed.includes(normalized)) return 'repeat';
  game.guessed.push(normalized);
  scheduleStateSave(GLOBAL_STATE_ID);
  const hit = game.word.includes(normalized);
  if (!hit) game.misses += 1;
  if (game.word.split('').every((char) => game.guessed.includes(char))) return 'won';
  if (game.misses >= 6) return 'lost';
  return hit ? 'hit' : 'miss';
}

export interface QuizQuestion {
  question: string;
  options: string[];
  answerIndex: number;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    question: 'Which planet is known as the Red Planet?',
    options: ['Venus', 'Mars', 'Jupiter', 'Mercury'],
    answerIndex: 1,
  },
  {
    question: 'What is 15% of 200?',
    options: ['20', '25', '30', '35'],
    answerIndex: 2,
  },
  {
    question: 'Which language runs natively in web browsers?',
    options: ['Python', 'Java', 'JavaScript', 'C#'],
    answerIndex: 2,
  },
  {
    question: 'How many sides does a hexagon have?',
    options: ['5', '6', '7', '8'],
    answerIndex: 1,
  },
  {
    question: 'Which ocean is the largest?',
    options: ['Atlantic', 'Indian', 'Arctic', 'Pacific'],
    answerIndex: 3,
  },
];

const quizByChannel = new Map<string, QuizQuestion>();

export function startQuiz(channelId: string, question: QuizQuestion): void {
  quizByChannel.set(channelId, question);
  scheduleStateSave(GLOBAL_STATE_ID);
}

export function getQuiz(channelId: string): QuizQuestion | null {
  return quizByChannel.get(channelId) ?? null;
}

export function endQuiz(channelId: string): void {
  if (quizByChannel.delete(channelId)) scheduleStateSave(GLOBAL_STATE_ID);
}

// ---------------------------------------------------------------------------
// External lookups without API keys (dictionary, weather)
// ---------------------------------------------------------------------------

export type FetchLike = (url: string) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}>;

const defaultFetch: FetchLike = async (url) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(8_000) });
  return response;
};

export interface Definition {
  word: string;
  phonetic: string | null;
  meanings: Array<{ partOfSpeech: string; definition: string }>;
}

export async function fetchDefinition(
  word: string,
  fetchImpl: FetchLike = defaultFetch,
): Promise<Definition | null> {
  const response = await fetchImpl(
    `${settingBaseUrl('dictionaryApiBaseUrl')}/${encodeURIComponent(word.toLowerCase())}`,
  );
  if (!response.ok) return null;
  const data = (await response.json()) as Array<{
    word?: string;
    phonetic?: string;
    meanings?: Array<{
      partOfSpeech?: string;
      definitions?: Array<{ definition?: string }>;
    }>;
  }>;
  const entry = data[0];
  if (!entry?.meanings?.length) return null;
  return {
    word: entry.word ?? word,
    phonetic: entry.phonetic ?? null,
    meanings: entry.meanings.slice(0, 3).map((meaning) => ({
      partOfSpeech: meaning.partOfSpeech ?? 'unknown',
      definition: meaning.definitions?.[0]?.definition ?? '',
    })),
  };
}

export interface WeatherReport {
  place: string;
  country: string;
  temperatureC: number;
  windKmh: number;
  weatherCode: number;
}

export async function fetchWeather(
  place: string,
  fetchImpl: FetchLike = defaultFetch,
): Promise<WeatherReport | null> {
  const geoResponse = await fetchImpl(
    `${settingBaseUrl('weatherGeocodingApiBaseUrl')}?name=${encodeURIComponent(place)}&count=1&language=${encodeURIComponent(settingString('weatherLanguage'))}&format=json`,
  );
  if (!geoResponse.ok) return null;
  const geo = (await geoResponse.json()) as {
    results?: Array<{ name: string; country?: string; latitude: number; longitude: number }>;
  };
  const location = geo.results?.[0];
  if (!location) return null;
  const forecastResponse = await fetchImpl(
    `${settingBaseUrl('weatherApiBaseUrl')}?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,wind_speed_10m,weather_code`,
  );
  if (!forecastResponse.ok) return null;
  const forecast = (await forecastResponse.json()) as {
    current?: { temperature_2m: number; wind_speed_10m: number; weather_code: number };
  };
  if (!forecast.current) return null;
  return {
    place: location.name,
    country: location.country ?? '',
    temperatureC: forecast.current.temperature_2m,
    windKmh: forecast.current.wind_speed_10m,
    weatherCode: forecast.current.weather_code,
  };
}

export function weatherDescription(code: number): string {
  if (code === 0) return 'Clear sky';
  if (code <= 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Fog';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow';
  if (code >= 80 && code <= 82) return 'Rain showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Unknown conditions';
}

/** Redacts token-shaped and long secret-looking values from log output. */
export function redactSecrets(text: string): string {
  return text
    .replace(/[A-Za-z0-9_-]{24,}\.[A-Za-z0-9_-]{6}\.[A-Za-z0-9_-]{27,}/g, '[redacted-token]')
    .replace(/(token|password|secret|api[_-]?key)\s*[:=]\s*\S+/gi, '$1=[redacted]');
}

// ---------------------------------------------------------------------------
// Reminders (persisted in the global state, rescheduled at startup)
// ---------------------------------------------------------------------------

export interface Reminder {
  id: string;
  userId: string;
  text: string;
  dueAt: number;
}

const reminders: Reminder[] = [];
const reminderTimers = new Map<string, ReturnType<typeof setTimeout>>();

export function listReminders(): Reminder[] {
  return [...reminders];
}

/**
 * Stores a reminder and schedules its delivery. The sender is supplied
 * by the caller (command or startup rescheduling) so this module stays
 * free of a Discord client dependency.
 */
export function addReminder(reminder: Reminder, send: (reminder: Reminder) => Promise<void>): void {
  reminders.push(reminder);
  scheduleStateSave(GLOBAL_STATE_ID);
  scheduleReminder(reminder, send);
}

export function scheduleReminder(
  reminder: Reminder,
  send: (reminder: Reminder) => Promise<void>,
): void {
  const existing = reminderTimers.get(reminder.id);
  if (existing) clearTimeout(existing);
  const delay = Math.max(0, reminder.dueAt - Date.now());
  const timer = setTimeout(() => {
    reminderTimers.delete(reminder.id);
    const index = reminders.findIndex((entry) => entry.id === reminder.id);
    if (index >= 0) reminders.splice(index, 1);
    scheduleStateSave(GLOBAL_STATE_ID);
    void send(reminder).catch(() => undefined);
  }, delay);
  timer.unref?.();
  reminderTimers.set(reminder.id, timer);
}

/** Reschedules every stored reminder (overdue ones fire immediately). */
export function rescheduleReminders(send: (reminder: Reminder) => Promise<void>): number {
  for (const reminder of reminders) scheduleReminder(reminder, send);
  return reminders.length;
}

// ---------------------------------------------------------------------------
// Durable runtime state
// ---------------------------------------------------------------------------

/**
 * Member stats/XP, birthdays, marriages, quotes, mod notes, appeals,
 * giveaways, music queues, reaction roles and auto-translate preferences
 * are persisted per guild in the same `Prefix` row as the feature
 * settings (`metadata.state`); short links, note/appeal counters and the
 * per-channel games live in a global state row. Every mutation schedules
 * a debounced write-through, and the state is hydrated at bot startup,
 * so it survives restarts and stays changeable at runtime.
 *
 * Deliberately still ephemeral (minutes-long, security- or
 * privacy-sensitive): marriage proposals, verify challenges (codes must
 * not outlive a restart), sniped deleted messages, and the spam/raid
 * detection windows.
 */
export const GLOBAL_STATE_ID = '__global__';

const pendingStateSaves = new Map<string, ReturnType<typeof setTimeout>>();

function scheduleStateSave(scopeId: string): void {
  if (!featureSettingsStore?.saveState) return;
  const existing = pendingStateSaves.get(scopeId);
  if (existing) clearTimeout(existing);
  const timer = setTimeout(() => {
    pendingStateSaves.delete(scopeId);
    void flushGuildFeatureState(scopeId);
  }, 500);
  timer.unref?.();
  pendingStateSaves.set(scopeId, timer);
}

/** Marks a guild's runtime state as changed (for external mutations). */
export function markGuildStateDirty(guildId: string): void {
  scheduleStateSave(guildId);
}

/** Marks the global runtime state (short links, games) as changed. */
export function markGlobalStateDirty(): void {
  scheduleStateSave(GLOBAL_STATE_ID);
}

function entriesForGuild<T>(map: Map<string, T>, guildId: string): Record<string, T> {
  const prefix = `${guildId}:`;
  const out: Record<string, T> = {};
  for (const [key, value] of map) {
    if (key.startsWith(prefix)) out[key.slice(prefix.length)] = value;
  }
  return out;
}

/** Serialises one guild's durable runtime state for the database. */
export function serializeGuildState(guildId: string): Record<string, unknown> {
  return {
    stats: entriesForGuild(statsByKey, guildId),
    birthdays: entriesForGuild(birthdaysByKey, guildId),
    marriages: entriesForGuild(marriages, guildId),
    autoTranslate: entriesForGuild(autoTranslateByKey, guildId),
    quotes: quotesByGuild.get(guildId) ?? [],
    notes: notesByGuild.get(guildId) ?? [],
    appeals: appealsByGuild.get(guildId) ?? [],
    giveaway: giveawaysByGuild.get(guildId) ?? null,
    queue: queuesByGuild.get(guildId) ?? [],
    reactionRoles: reactionRolesByGuild.get(guildId) ?? [],
  };
}

/** Serialises the global durable runtime state for the database. */
export function serializeGlobalState(): Record<string, unknown> {
  return {
    shortLinks: Object.fromEntries(shortLinks),
    noteCounter,
    appealCounter,
    ticTacToe: Object.fromEntries(ticTacToeByChannel),
    connect4: Object.fromEntries(connect4ByChannel),
    hangman: Object.fromEntries(hangmanByChannel),
    quiz: Object.fromEntries(quizByChannel),
    reminders: [...reminders],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
function asString(value: unknown): string | null {
  return typeof value === 'string' && value ? value : null;
}
function asNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}
function asArray(value: unknown, cap = 500): unknown[] {
  return Array.isArray(value) ? value.slice(-cap) : [];
}

function parseMemberStats(value: unknown): MemberStats | null {
  if (!isRecord(value)) return null;
  return {
    messages: asNumber(value['messages']),
    xp: asNumber(value['xp']),
    lastXpAt: asNumber(value['lastXpAt']),
    reputation: asNumber(value['reputation']),
    lastRepAt: asNumber(value['lastRepAt']),
    streakDays: asNumber(value['streakDays']),
    lastCheckinDay: asString(value['lastCheckinDay']),
  };
}

/** Restores one guild's durable runtime state from stored JSON. */
export function restoreGuildState(guildId: string, stored: unknown): void {
  if (!isRecord(stored)) return;
  const restoreKeyed = <T>(
    raw: unknown,
    map: Map<string, T>,
    parse: (value: unknown) => T | null,
  ): void => {
    if (!isRecord(raw)) return;
    for (const [userId, value] of Object.entries(raw)) {
      const parsed = parse(value);
      if (parsed !== null) map.set(`${guildId}:${userId}`, parsed);
    }
  };
  restoreKeyed(stored['stats'], statsByKey, parseMemberStats);
  restoreKeyed(stored['birthdays'], birthdaysByKey, asString);
  restoreKeyed(stored['marriages'], marriages, asString);
  restoreKeyed(stored['autoTranslate'], autoTranslateByKey, asString);

  const quotes = asArray(stored['quotes']).filter(
    (entry): entry is QuoteEntry =>
      isRecord(entry) && asString(entry['text']) !== null && asString(entry['authorId']) !== null,
  );
  if (quotes.length) quotesByGuild.set(guildId, quotes);
  const notes = asArray(stored['notes']).filter(
    (entry): entry is ModNote =>
      isRecord(entry) && typeof entry['id'] === 'number' && asString(entry['text']) !== null,
  );
  if (notes.length) notesByGuild.set(guildId, notes);
  const appeals = asArray(stored['appeals']).filter(
    (entry): entry is Appeal =>
      isRecord(entry) &&
      typeof entry['id'] === 'number' &&
      (entry['status'] === 'open' ||
        entry['status'] === 'accepted' ||
        entry['status'] === 'denied'),
  );
  if (appeals.length) appealsByGuild.set(guildId, appeals);
  const giveaway = stored['giveaway'];
  if (
    isRecord(giveaway) &&
    asString(giveaway['messageId']) &&
    asString(giveaway['channelId']) &&
    typeof giveaway['endsAt'] === 'number'
  ) {
    giveawaysByGuild.set(guildId, {
      messageId: giveaway['messageId'] as string,
      channelId: giveaway['channelId'] as string,
      prize: asString(giveaway['prize']) ?? '',
      hostId: asString(giveaway['hostId']) ?? '',
      endsAt: giveaway['endsAt'],
      ended: giveaway['ended'] === true,
    });
  }
  const queue = asArray(stored['queue']).filter(
    (entry): entry is QueueEntry => isRecord(entry) && asString(entry['title']) !== null,
  );
  if (queue.length) queuesByGuild.set(guildId, queue);
  const reactionRoles = asArray(stored['reactionRoles']).filter(
    (entry): entry is ReactionRole =>
      isRecord(entry) &&
      asString(entry['messageId']) !== null &&
      asString(entry['emoji']) !== null &&
      asString(entry['roleId']) !== null,
  );
  if (reactionRoles.length) reactionRolesByGuild.set(guildId, reactionRoles);
}

/** Restores the global durable runtime state from stored JSON. */
export function restoreGlobalState(stored: unknown): void {
  if (!isRecord(stored)) return;
  if (isRecord(stored['shortLinks'])) {
    for (const [code, url] of Object.entries(stored['shortLinks'])) {
      const target = asString(url);
      if (target) shortLinks.set(code, target);
    }
  }
  noteCounter = Math.max(noteCounter, asNumber(stored['noteCounter']));
  appealCounter = Math.max(appealCounter, asNumber(stored['appealCounter']));
  const restoreGames = <T>(raw: unknown, map: Map<string, T>): void => {
    if (!isRecord(raw)) return;
    for (const [channelId, game] of Object.entries(raw)) {
      if (isRecord(game)) map.set(channelId, game as T);
    }
  };
  restoreGames(stored['ticTacToe'], ticTacToeByChannel);
  restoreGames(stored['connect4'], connect4ByChannel);
  restoreGames(stored['hangman'], hangmanByChannel);
  restoreGames(stored['quiz'], quizByChannel);
  for (const entry of asArray(stored['reminders'], 1000)) {
    if (
      isRecord(entry) &&
      asString(entry['id']) &&
      asString(entry['userId']) &&
      asString(entry['text']) &&
      typeof entry['dueAt'] === 'number' &&
      !reminders.some((reminder) => reminder.id === entry['id'])
    ) {
      reminders.push({
        id: entry['id'] as string,
        userId: entry['userId'] as string,
        text: entry['text'] as string,
        dueAt: entry['dueAt'],
      });
    }
  }
}

/** Writes pending (or one scope's) runtime state to the database now. */
export async function flushGuildFeatureState(scopeId?: string): Promise<void> {
  if (!featureSettingsStore?.saveState) return;
  const scopeIds = scopeId ? [scopeId] : [...pendingStateSaves.keys()];
  for (const id of scopeIds) {
    const timer = pendingStateSaves.get(id);
    if (timer) clearTimeout(timer);
    pendingStateSaves.delete(id);
    try {
      await featureSettingsStore.saveState(
        id,
        id === GLOBAL_STATE_ID ? serializeGlobalState() : serializeGuildState(id),
      );
    } catch (error) {
      logger.error('[BOT] Failed to persist guild feature state', { guildId: id, error });
    }
  }
}

/**
 * Loads every stored runtime-state row into memory. Called once at bot
 * startup next to the settings hydration; returns how many rows loaded.
 */
export async function hydrateGuildFeatureState(): Promise<number> {
  if (!featureSettingsStore?.loadAllState) return 0;
  const rows = await featureSettingsStore.loadAllState();
  for (const row of rows) {
    if (row.guildId === GLOBAL_STATE_ID) restoreGlobalState(row.state);
    else restoreGuildState(row.guildId, row.state);
  }
  return rows.length;
}

/** Test helper: clears every in-memory store and the persistence store. */
export function resetGuildFeatures(): void {
  for (const timer of pendingSaves.values()) clearTimeout(timer);
  pendingSaves.clear();
  for (const timer of pendingStateSaves.values()) clearTimeout(timer);
  pendingStateSaves.clear();
  noteCounter = 0;
  appealCounter = 0;
  featureSettingsStore = null;
  settingsByGuild.clear();
  statsByKey.clear();
  birthdaysByKey.clear();
  marriages.clear();
  proposals.clear();
  quotesByGuild.clear();
  notesByGuild.clear();
  appealsByGuild.clear();
  giveawaysByGuild.clear();
  queuesByGuild.clear();
  shortLinks.clear();
  snipedByChannel.clear();
  verifyChallenges.clear();
  reactionRolesByGuild.clear();
  autoTranslateByKey.clear();
  spamWindows.clear();
  joinWindows.clear();
  ticTacToeByChannel.clear();
  connect4ByChannel.clear();
  hangmanByChannel.clear();
  quizByChannel.clear();
  reminders.length = 0;
  for (const timer of reminderTimers.values()) clearTimeout(timer);
  reminderTimers.clear();
}
