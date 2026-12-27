import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

/**
 * Guard: issue and pull request numbers must not appear in code comments,
 * texts in code files, documentation or the README. The text has to
 * describe the decision or behaviour itself; tracker references belong in
 * GitHub issues, pull request descriptions and commit messages.
 *
 * Historical provenance is exempt: the CHANGELOG and the release notes
 * and manifest under docs/releases/ record which change shipped in which
 * release, and applied Prisma migrations are immutable because their
 * checksum is verified. Vendor and generated assets are third-party
 * content. Hex colours, HTML entities, Discord channel mentions, URL
 * fragments and anchors are legitimate uses of the hash sign.
 *
 * The same check is available outside Jest as
 * .github/scripts/check-issue-references.py (npm run check:issue-refs).
 */

const EXCLUDED_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'coverage',
  'reports',
  'uploads',
  'vendor',
  'fonts',
]);
const EXCLUDED_PREFIXES = [
  'docs/releases/',
  'public/branding/',
  'pages/assets/',
  'prisma/migrations/',
];
const EXCLUDED_FILES = new Set(['CHANGELOG.md', 'package-lock.json']);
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
]);
const REFERENCE_RE = /(?<![\w&/<..-])#\d{1,4}(?![\w])/g;
const COLOUR_CONTEXT_RE = /(color|background|border|fill|stroke|shadow|outline)[^;{}]*$/i;

function collectFiles(dir: string, root: string, out: string[]): void {
  for (const entry of readdirSync(dir)) {
    if (EXCLUDED_DIRS.has(entry)) continue;
    const full = path.join(dir, entry);
    const relative = path.relative(root, full).split(path.sep).join('/');
    if (statSync(full).isDirectory()) {
      collectFiles(full, root, out);
      continue;
    }
    if (EXCLUDED_FILES.has(relative)) continue;
    if (EXCLUDED_PREFIXES.some((prefix) => relative.startsWith(prefix))) continue;
    if (!TEXT_SUFFIXES.has(path.extname(entry)) && !entry.startsWith('.')) continue;
    out.push(full);
  }
}

describe('repository texts carry no tracker references', () => {
  it('finds no issue or pull request numbers in code, docs or README', () => {
    const root = process.cwd();
    const files: string[] = [];
    collectFiles(root, root, files);
    const problems: string[] = [];
    for (const file of files) {
      const relative = path.relative(root, file).split(path.sep).join('/');
      const lines = readFileSync(file, 'utf8').split('\n');
      lines.forEach((line, index) => {
        for (const match of line.matchAll(REFERENCE_RE)) {
          const digits = match[0].slice(1);
          const isColour =
            (digits.length === 3 || digits.length === 4) &&
            COLOUR_CONTEXT_RE.test(line.slice(0, match.index));
          if (isColour) continue;
          problems.push(
            `${relative}:${index + 1}: tracker reference ${match[0]}; describe the decision instead`,
          );
        }
      });
    }
    expect(problems).toEqual([]);
  });
});
