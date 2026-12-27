import fs from 'fs';
import path from 'path';

import { de } from '@/i18n/catalogs/de';
import { en, type MessageKey } from '@/i18n/catalogs/en';
import {
  commandDescriptionLocalizations,
  commandOptionDescriptionLocalizations,
  localizeCommandOptionDescriptions,
} from '@/i18n';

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

describe('command description localizations', () => {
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
      .filter(
        (key) =>
          key.startsWith('bot.command.') &&
          key.endsWith('.description') &&
          !key.includes('.option.'),
      )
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

interface RegisteredOption {
  command: string;
  path: string;
  description: string;
}

/** Index of the closing parenthesis matching the one at `start`. */
function matchingParen(text: string, start: number): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = start; i < text.length; i += 1) {
    const char = text[i] as string;
    if (quote) {
      if (char === '\\') i += 1;
      else if (char === quote) quote = null;
    } else if (char === "'" || char === '"' || char === '`') {
      quote = char;
    } else if (char === '(') {
      depth += 1;
    } else if (char === ')') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function firstSetter(text: string, setter: string): string {
  const match = text.match(new RegExp(`\\.set${setter}\\(\\s*(['"])((?:\\\\.|(?!\\1).)*)\\1`, 's'));
  return match?.[2] ?? '';
}

/** Every subcommand/option of one builder chain, with its dotted path. */
function collectOptions(
  text: string,
  command: string,
  parentPath: string,
  out: RegisteredOption[],
): void {
  const pattern = /\.add(?:SubcommandGroup|Subcommand|\w+Option)\(/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const open = match.index + match[0].length - 1;
    const close = matchingParen(text, open);
    if (close === -1) return;
    const inner = text.slice(open + 1, close);
    const name = firstSetter(inner, 'Name');
    const path = parentPath ? `${parentPath}.${name}` : name;
    out.push({ command, path, description: firstSetter(inner, 'Description') });
    collectOptions(inner, command, path, out);
    pattern.lastIndex = close + 1;
  }
}

/** All registered subcommands and options across every command module. */
function registeredOptions(): RegisteredOption[] {
  const root = path.join(process.cwd(), 'src', 'bot', 'commands');
  const options: RegisteredOption[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.ts')) {
        const text = fs.readFileSync(full, 'utf8');
        const command = text.match(/\.setName\(['"]([^'"]+)['"]\)/)?.[1];
        if (command) collectOptions(text, command, '', options);
      }
    }
  };
  walk(root);
  return options;
}

describe('command option description localizations', () => {
  it('every subcommand and option has an English and German description', () => {
    const options = registeredOptions();
    // 105 subcommands and 184 options at the time of writing; the exact
    // catalog comparison below keeps this honest as commands change.
    expect(options.length).toBeGreaterThan(250);
    for (const option of options) {
      const key = `bot.command.${option.command}.option.${option.path}.description` as MessageKey;
      // The English catalog text is the registered builder description.
      expect(en[key]).toBe(option.description);
      expect(de[key]).toBeTruthy();
      expect(de[key]).not.toBe(en[key]);
      // Discord rejects option descriptions longer than 100 characters.
      expect(en[key].length).toBeLessThanOrEqual(100);
      expect(de[key].length).toBeLessThanOrEqual(100);
    }
  });

  it('catalog option keys match the registered options exactly', () => {
    const catalogKeys = (Object.keys(en) as MessageKey[])
      .filter((key) => key.startsWith('bot.command.') && key.includes('.option.'))
      .sort();
    const registeredKeys = registeredOptions()
      .map((option) => `bot.command.${option.command}.option.${option.path}.description`)
      .sort();
    expect(catalogKeys).toEqual(registeredKeys);
  });

  it('returns German localizations and null for unknown options', () => {
    expect(commandOptionDescriptionLocalizations('ban', 'user')).toEqual({
      de: de['bot.command.ban.option.user.description'],
    });
    expect(commandOptionDescriptionLocalizations('appeal', 'resolve.decision')).toEqual({
      de: de['bot.command.appeal.option.resolve.decision.description'],
    });
    expect(commandOptionDescriptionLocalizations('ban', 'no-such-option')).toBeNull();
    expect(commandOptionDescriptionLocalizations('no-such-command', 'user')).toBeNull();
  });

  it('adds description_localizations to a serialized payload in place', () => {
    const options: Array<Record<string, unknown>> = [
      { name: 'user', description: 'The member to ban.', type: 6, required: true },
      { name: 'reason', description: 'Provide the reason for this ban.', type: 3 },
    ];
    localizeCommandOptionDescriptions('ban', options);
    expect(options[0]?.['description_localizations']).toEqual({
      de: de['bot.command.ban.option.user.description'],
    });
    expect(options[1]?.['description_localizations']).toEqual({
      de: de['bot.command.ban.option.reason.description'],
    });

    const nested: Array<Record<string, unknown>> = [
      {
        name: 'resolve',
        description: 'Accept or deny an appeal (moderators).',
        type: 1,
        options: [{ name: 'decision', description: 'Decision.', type: 3 }],
      },
      { name: 'unknown', description: 'Not in the catalogs.', type: 3 },
    ];
    localizeCommandOptionDescriptions('appeal', nested);
    expect(nested[0]?.['description_localizations']).toEqual({
      de: de['bot.command.appeal.option.resolve.description'],
    });
    const decision = (nested[0]?.['options'] as Array<Record<string, unknown>>)[0];
    expect(decision?.['description_localizations']).toEqual({
      de: de['bot.command.appeal.option.resolve.decision.description'],
    });
    // Unknown options keep their English description only.
    expect(nested[1]?.['description_localizations']).toBeUndefined();
    // Non-array input is ignored instead of throwing during registration.
    expect(() => localizeCommandOptionDescriptions('ban', undefined)).not.toThrow();
  });
});
