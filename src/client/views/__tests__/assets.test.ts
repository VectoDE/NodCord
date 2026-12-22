import fs from 'node:fs';
import path from 'node:path';

const projectRoot = process.cwd();
const viewsDir = path.join(projectRoot, 'src', 'client', 'views');
const publicDir = path.join(projectRoot, 'public');

// Third-party hosts that must not be loaded by a view: every asset is
// self-hosted under public/assets (see docs/guides/client-assets.md).
const FORBIDDEN_HOSTS = [
  'cdn.tailwindcss.com',
  'cdnjs.cloudflare.com',
  'code.jquery.com',
  'cdn.jsdelivr.net',
  'cdn.quilljs.com',
  'maxcdn.bootstrapcdn.com',
  'unpkg.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
];

const VENDOR_ASSET = new RegExp('/assets/vendor/[A-Za-z0-9._/-]+', 'g');

function collectEjsFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return collectEjsFiles(fullPath);
    return entry.name.endsWith('.ejs') ? [fullPath] : [];
  });
}

function read(file: string): string {
  return fs.readFileSync(file, 'utf8');
}

const files = collectEjsFiles(viewsDir);

describe('client views assets', () => {
  it('finds the EJS views', () => {
    expect(files.length).toBeGreaterThan(100);
  });

  it.each(FORBIDDEN_HOSTS)('does not load %s', (host) => {
    const offenders = files
      .filter((file) => read(file).includes(host))
      .map((file) => path.relative(projectRoot, file));
    expect(offenders).toEqual([]);
  });

  it('only references vendor assets that exist in public/', () => {
    const missing: string[] = [];
    for (const file of files) {
      for (const match of read(file).matchAll(VENDOR_ASSET)) {
        const assetPath = path.join(publicDir, match[0].replace(/^\//, ''));
        if (!fs.existsSync(assetPath)) {
          missing.push(`${path.relative(projectRoot, file)} -> ${match[0]}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });
});
