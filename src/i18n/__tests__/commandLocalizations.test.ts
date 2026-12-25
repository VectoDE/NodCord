import fs from 'fs';
import path from 'path';

import { de } from '@/i18n/catalogs/de';
import { en, type MessageKey } from '@/i18n/catalogs/en';
import { commandDescriptionLocalizations } from '@/i18n';

/** First `.setName('...')` of every command module is the command name. */
function registeredCommandNames(): string[] {
  const root = path.join(process.cwd(), 'src', 'bot', 'commands');
  const names: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.ts')) {
        const match = fs.readFileSync(full, 'utf8').match(/\.setName\(['"]([^'"]+)['"]\)/);
        if (match?.[1]) names.push(match[1]);
      }
    }
  };
  walk(root);
  return names.sort();
}

describe('command description localizations (#171)', () => {
  it('every registered command has an English and German description', () => {
    const names = registeredCommandNames();
    expect(names.length).toBeGreaterThan(100);
    for (const name of names) {
      const key = `bot.command.${name}.description` as MessageKey;
      expect(en[key]).toBeTruthy();
      expect(de[key]).toBeTruthy();
      // Discord rejects command descriptions longer than 100 characters.
      expect(en[key].length).toBeLessThanOrEqual(100);
      expect(de[key].length).toBeLessThanOrEqual(100);
    }
  });

  it('catalog command keys match the registered commands exactly', () => {
    const catalogNames = (Object.keys(en) as MessageKey[])
      .filter((key) => key.startsWith('bot.command.') && key.endsWith('.description'))
      .map((key) => key.slice('bot.command.'.length, -'.description'.length))
      .sort();
    expect(catalogNames).toEqual(registeredCommandNames());
  });

  it('returns German localizations and null for unknown commands', () => {
    expect(commandDescriptionLocalizations('ping')).toEqual({
      de: de['bot.command.ping.description'],
    });
    expect(commandDescriptionLocalizations('no-such-command')).toBeNull();
  });
});
