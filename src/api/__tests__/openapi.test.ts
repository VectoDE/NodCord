/**
 * Drift-Guard fuer docs/openapi.yml (#39).
 *
 * Die OpenAPI-Datei muss jede gemountete API-Route beschreiben und darf
 * keine veralteten Pfade enthalten. Beide Quelldateien werden als Text
 * gelesen: Der Router-Katalog ist eine flache Liste und die Spec ist YAML.
 * So bleibt der Test unabhaengig vom vollen App-Import-Graph (Prisma,
 * Stripe, ...), den andere Suites explizit mocken.
 *
 * Schlaegt der Test fehl: fehlende Pfade in docs/openapi.yml ergaenzen
 * (Muster: bestehende Ressource kopieren) bzw. veraltete entfernen.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '../../..');
const ROUTER_INDEX = path.join(ROOT, 'src/api/routers/index.ts');
const SPEC = path.join(ROOT, 'docs/openapi.yml');

/** Nicht ueber crudRoutes gemountete API-Pfade (app.ts, monitor.service.ts). */
const SPECIAL_PATHS = ['/api/v1/csrf-token', '/system/health', '/system/ready', '/system/metrics'];

/** Pfade aus der Route-Tabelle in src/api/routers/index.ts. */
function mountedPaths(): string[] {
  const source = fs.readFileSync(ROUTER_INDEX, 'utf8');
  return [...source.matchAll(/\{\s*path:\s*'([^']+)'\s*,\s*router:/g)].map(
    (match) => match[1] ?? '',
  );
}

/** Eintraege der `paths:`-Sektion (Schluessel mit zwei Leerzeichen Einrueckung). */
function documentedPaths(): string[] {
  const lines = fs.readFileSync(SPEC, 'utf8').split(/\r?\n/);
  const start = lines.indexOf('paths:');
  if (start === -1) throw new Error('docs/openapi.yml: "paths:" section missing');

  const section: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (/^\S/.test(line)) break; // naechster Top-Level-Schluessel (components:)
    section.push(line);
  }
  return section
    .filter((line) => /^ {2}['"]?\/\S*['"]?:$/.test(line))
    .map((line) => line.trim().replace(/^['"]|['"]?:$/g, ''));
}

const covers = (documented: string, route: string): boolean =>
  documented === route || documented.startsWith(`${route}/`);

describe('docs/openapi.yml (#39)', () => {
  const mounted = mountedPaths();
  const documented = documentedPaths();

  it('finds the mounted router table', () => {
    expect(mounted.length).toBeGreaterThan(0);
  });

  it('lists every path exactly once', () => {
    expect(documented).toHaveLength(new Set(documented).size);
  });

  it('documents every mounted router (or one of its subpaths)', () => {
    const missing = mounted.filter((route) => !documented.some((entry) => covers(entry, route)));
    expect(missing).toEqual([]);
  });

  it('documents no stale paths', () => {
    const known = [...mounted, ...SPECIAL_PATHS];
    const stale = documented.filter((entry) => !known.some((route) => covers(entry, route)));
    expect(stale).toEqual([]);
  });

  it('uses the version from package.json', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as {
      version: string;
    };
    const match = /^ {2}version: ['"]?([^'"\n]+)['"]?$/m.exec(fs.readFileSync(SPEC, 'utf8'));
    expect(match?.[1]).toBe(pkg.version);
  });
});
