import fs from 'node:fs';
import path from 'node:path';

import ejs from 'ejs';

import { de } from '@/i18n/catalogs/de';
import { en, type MessageKey } from '@/i18n/catalogs/en';
import { createTranslator } from '@/i18n';

const projectRoot = process.cwd();
const partials = [
  'src/client/views/partials/header/dashboardHeader.ejs',
  'src/client/views/partials/footer/footer.ejs',
];

function read(relativePath: string): string {
  return fs.readFileSync(path.join(projectRoot, relativePath), 'utf8');
}

function catalogCalls(template: string): { key: string; fallback: string }[] {
  return [...template.matchAll(/\btr\('([^']+)',\s*'([^']*)'\)/g)].map((match) => ({
    key: match[1] as string,
    fallback: match[2] as string,
  }));
}

describe('shared client view partials', () => {
  it.each(partials)('%s renders every label from the catalogs', (partial) => {
    const calls = catalogCalls(read(partial));
    expect(calls.length).toBeGreaterThan(10);
    for (const { key, fallback } of calls) {
      expect(key in en).toBe(true);
      expect(key in de).toBe(true);
      expect(en[key as MessageKey]).toBe(fallback);
      expect(de[key as MessageKey].trim()).not.toBe('');
    }
  });

  it('keeps no hard-coded sidebar or footer label', () => {
    const sidebar = read(partials[0] as string);
    const footer = read(partials[1] as string);
    expect(sidebar).not.toMatch(/<span class="hidden lg:inline">[^<]/);
    expect(sidebar).not.toMatch(/<p class="hidden lg:block[^"]*">[^<]/);
    expect(footer).not.toMatch(/<h4 class="text-lg font-semibold mb-4">[^<]/);
    expect(footer).not.toContain('All rights reserved.\n');
  });

  it('renders the dashboard sidebar in German and English', async () => {
    const data = {
      logoImage: '/assets/img/logo.png',
      currentPage: 'overview',
      user: { username: 'tester', profilePicture: '', role: 'admin' },
      locals: { cspNonce: '' },
    };
    const german = await ejs.renderFile(path.join(projectRoot, partials[0] as string), {
      ...data,
      t: createTranslator('de'),
      locale: 'de',
    });
    expect(german).toContain('Übersicht');
    expect(german).toContain('API-Schlüssel');
    expect(german).toContain('Turnierplaner');
    expect(german).toContain('Abmelden');
    expect(german).not.toContain('>Overview<');

    const english = await ejs.renderFile(path.join(projectRoot, partials[0] as string), {
      ...data,
      t: createTranslator('en'),
      locale: 'en',
    });
    expect(english).toContain('>Overview<');
    expect(english).toContain('Tournament Planner');
  });

  it('renders the footer in German and English', async () => {
    const german = await ejs.renderFile(path.join(projectRoot, partials[1] as string), {
      t: createTranslator('de'),
      locale: 'de',
    });
    expect(german).toContain('Kontakt und Standort');
    expect(german).toContain('Wichtige Links');
    expect(german).toContain('Alle Rechte vorbehalten.');

    const english = await ejs.renderFile(path.join(projectRoot, partials[1] as string), {
      t: createTranslator('en'),
      locale: 'en',
    });
    expect(english).toContain('Contact &amp; Position');
    expect(english).toContain('All rights reserved.');
  });
});
