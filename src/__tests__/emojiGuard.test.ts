import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

/**
 * Guard: few emojis, real graphics and icons instead of decorative
 * emojis, and no emojis in code comments. The README banner and
 * branding assets, Bootstrap Icons in the dashboard views and
 * avatar/server thumbnails in bot cards are the real graphics.
 *
 * The only remaining emojis are functional Discord symbols where the
 * emoji is the interface mechanism itself (poll, giveaway, suggestion
 * and game vote reactions, the counting confirmation reaction and the
 * Connect Four board), plus the user-facing catalog texts that name
 * those reactions. That allowlist is per file and per character below;
 * comment lines are never allowlisted, in any file. Vendor and
 * generated assets are third-party content. Box-drawing and block
 * characters used for trees and bars, and plain typographic arrows,
 * are not emojis and are not flagged.
 *
 * The same check is available outside Jest as
 * .github/scripts/check-emoji-guard.py (npm run check:emoji), which
 * also checks commit messages and added comment lines in a git range.
 */

const EXCLUDED_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'coverage',
  'reports',
  'uploads',
  'vendor',
  'generated',
  'fonts',
]);
const TEXT_SUFFIXES = new Set([
  '.ts',
  '.js',
  '.mjs',
  '.cjs',
  '.json',
  '.md',
  '.yml',
  '.yaml',
  '.py',
  '.sh',
  '.sql',
  '.prisma',
  '.ejs',
  '.html',
  '.css',
  '.txt',
  '.svg',
  '.xml',
  '.toml',
  '.ini',
  '.cfg',
]);
const EMOJI_RE =
  /[\u{1F000}-\u{1FAFF}\u2300-\u23FF\u2600-\u27BF\u2B00-\u2BFF\u203C\u2049\u3030\u303D]|\u200D|\u20E3|\uFE0F/gu;
const COMMENT_RE = /^\s*(\/\/|\/\*|\*|#|<!--|--)/;

const KEYCAP = ['\uFE0F', '\u20E3'];
const CATALOG_SYMBOLS = ['\u{1F44D}', '\u{1F44E}', '\u{1F534}', '\u{1F7E1}', ...KEYCAP];
const ALLOWLIST = new Map<string, Set<string>>([
  // Poll option reactions (keycap digits).
  ['src/bot/commands/Community/poll.community.ts', new Set(KEYCAP)],
  // Giveaway entry reaction.
  ['src/bot/commands/Community/giveaway.community.ts', new Set(['\u{1F389}'])],
  // Suggestion vote reactions.
  ['src/bot/commands/Community/suggest.community.ts', new Set(['\u{1F44D}', '\u{1F44E}'])],
  // Meme-war vote reactions (keycap digits).
  ['src/bot/commands/Game/memeWar.game.ts', new Set(KEYCAP)],
  // Would-you-rather vote reactions and the labels naming them.
  ['src/bot/commands/Game/wouldyourather.game.ts', new Set(['\u{1F170}', '\u{1F171}', '\uFE0F'])],
  // Counting confirmation reaction.
  ['src/bot/events/messageCreate.event.ts', new Set(['\u2705'])],
  // Connect Four board symbols and column keycaps.
  [
    'src/bot/services/guildFeatures.service.ts',
    new Set(['\u{1F534}', '\u{1F7E1}', '\u26AA', ...KEYCAP]),
  ],
  // Catalog texts naming the vote reactions and board symbols above.
  ['src/i18n/catalogs/en.ts', new Set(CATALOG_SYMBOLS)],
  ['src/i18n/catalogs/de.ts', new Set(CATALOG_SYMBOLS)],
]);

function collectFiles(dir: string, root: string, out: string[]): void {
  for (const entry of readdirSync(dir)) {
    if (EXCLUDED_DIRS.has(entry)) continue;
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      collectFiles(full, root, out);
      continue;
    }
    if (!TEXT_SUFFIXES.has(path.extname(entry)) && !entry.startsWith('.')) {
      continue;
    }
    out.push(full);
  }
}

describe('repository texts carry no decorative emojis', () => {
  it('finds only allowlisted functional Discord symbols, never in comments', () => {
    const root = process.cwd();
    const files: string[] = [];
    collectFiles(root, root, files);
    const problems: string[] = [];
    for (const file of files) {
      const relative = path.relative(root, file).split(path.sep).join('/');
      const allowed = ALLOWLIST.get(relative) ?? new Set<string>();
      const lines = readFileSync(file, 'utf8').split('\n');
      lines.forEach((line, index) => {
        const found = [...line.matchAll(EMOJI_RE)].map((match) => match[0]);
        if (found.length === 0) return;
        if (COMMENT_RE.test(line)) {
          problems.push(`${relative}:${index + 1}: emoji in comment; comments never carry emojis`);
          return;
        }
        const unexpected = found.filter((char) => !allowed.has(char));
        if (unexpected.length > 0) {
          problems.push(
            `${relative}:${index + 1}: decorative emoji; use a real graphic or icon, or document a functional Discord symbol in the allowlist`,
          );
        }
      });
    }
    expect(problems).toEqual([]);
  });
});
