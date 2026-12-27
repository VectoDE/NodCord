import fs from 'fs';
import path from 'path';

import { de } from '@/i18n/catalogs/de';
import { en, type MessageKey } from '@/i18n/catalogs/en';
import {
  commandChoiceNameLocalizations,
  commandDescriptionLocalizations,
  commandOptionDescriptionLocalizations,
  localizeCommandChoices,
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
      .filter(
        (key) =>
          key.startsWith('bot.command.') &&
          key.includes('.option.') &&
          key.endsWith('.description'),
      )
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

interface RegisteredChoice {
  command: string;
  path: string;
  name: string;
  value: string;
}

/** Literal `{ name: '...', value: '...' }` pairs in a text fragment. */
function literalChoices(text: string): Array<{ name: string; value: string }> {
  return [...text.matchAll(/\{\s*name:\s*'([^']+)',\s*value:\s*'([^']+)'\s*\}/g)].map((match) => ({
    name: match[1] as string,
    value: match[2] as string,
  }));
}

/**
 * Choices behind a spread constant such as `...LANGUAGE_CHOICES`: the
 * constant is defined in one of the command modules, either as an array of
 * name/value pairs or as a plain string array mapped to name and value.
 */
function spreadChoices(
  constant: string,
  sources: string[],
): Array<{ name: string; value: string }> {
  for (const source of sources) {
    const definition = source.match(
      new RegExp(`(?:export\\s+)?const\\s+${constant}(?:\\s*:[^=]+)?\\s*=\\s*\\[([\\s\\S]*?)\\]`),
    );
    if (!definition?.[1]) continue;
    const pairs = literalChoices(definition[1]);
    if (pairs.length > 0) return pairs;
    return [...definition[1].matchAll(/'([^']+)'/g)].map((match) => ({
      name: match[1] as string,
      value: match[1] as string,
    }));
  }
  return [];
}

/** Every choice of one builder chain, with its dotted option path. */
function collectChoices(
  text: string,
  command: string,
  parentPath: string,
  sources: string[],
  out: RegisteredChoice[],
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
    // Choices only exist on options, not on subcommands: a subcommand
    // chain contains its options, whose choices are collected when the
    // recursion reaches them.
    const choicesAt = match[0].includes('Option') ? inner.indexOf('.addChoices(') : -1;
    if (choicesAt !== -1) {
      const choicesOpen = inner.indexOf('(', choicesAt);
      const choicesClose = matchingParen(inner, choicesOpen);
      const choicesText = inner.slice(choicesOpen + 1, choicesClose);
      const spread = choicesText.match(/\.\.\.([A-Z_]+)/);
      const choices = spread?.[1] ? spreadChoices(spread[1], sources) : literalChoices(choicesText);
      for (const choice of choices) out.push({ command, path, ...choice });
    }
    collectChoices(inner, command, path, sources, out);
    pattern.lastIndex = close + 1;
  }
}

/** All registered choices across every command module. */
function registeredChoices(): RegisteredChoice[] {
  const root = path.join(process.cwd(), 'src', 'bot', 'commands');
  const files: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.ts')) files.push(full);
    }
  };
  walk(root);
  const sources = files.map((file) => fs.readFileSync(file, 'utf8'));
  const choices: RegisteredChoice[] = [];
  for (const text of sources) {
    const command = text.match(/\.setName\(['"]([^'"]+)['"]\)/)?.[1];
    if (command) collectChoices(text, command, '', sources, choices);
  }
  return choices;
}

describe('command choice name localizations', () => {
  it('every choice has an English and German name', () => {
    const choices = registeredChoices();
    // 107 choices across 10 commands at the time of writing; the exact
    // catalog comparison below keeps this honest as commands change.
    expect(choices.length).toBeGreaterThan(100);
    for (const choice of choices) {
      const key =
        `bot.command.${choice.command}.option.${choice.path}.choice.${choice.value}.name` as MessageKey;
      // The English catalog text is the registered builder choice name.
      expect(en[key]).toBe(choice.name);
      expect(de[key]).toBeTruthy();
      // Discord rejects choice names longer than 100 characters.
      expect(en[key].length).toBeLessThanOrEqual(100);
      expect(de[key].length).toBeLessThanOrEqual(100);
    }
  });

  it('catalog choice keys match the registered choices exactly', () => {
    const catalogKeys = (Object.keys(en) as MessageKey[])
      .filter(
        (key) =>
          key.startsWith('bot.command.') && key.includes('.choice.') && key.endsWith('.name'),
      )
      .sort();
    const registeredKeys = registeredChoices()
      .map(
        (choice) =>
          `bot.command.${choice.command}.option.${choice.path}.choice.${choice.value}.name`,
      )
      .sort();
    expect(catalogKeys).toEqual(registeredKeys);
  });

  it('returns German localizations and null for unknown choices', () => {
    expect(commandChoiceNameLocalizations('appeal', 'resolve.decision', 'accepted')).toEqual({
      de: de['bot.command.appeal.option.resolve.decision.choice.accepted.name'],
    });
    expect(commandChoiceNameLocalizations('convert', 'from', 'km')).toEqual({
      de: de['bot.command.convert.option.from.choice.km.name'],
    });
    expect(commandChoiceNameLocalizations('appeal', 'resolve.decision', 'nope')).toBeNull();
    expect(commandChoiceNameLocalizations('no-such-command', 'choice', 'rock')).toBeNull();
  });

  it('adds name_localizations to a serialized payload in place', () => {
    const options: Array<Record<string, unknown>> = [
      {
        name: 'resolve',
        description: 'Accept or deny an appeal (moderators).',
        type: 1,
        options: [
          {
            name: 'decision',
            description: 'Decision.',
            type: 3,
            choices: [
              { name: 'Accept', value: 'accepted' },
              { name: 'Deny', value: 'denied' },
              { name: 'Unknown', value: 'unknown' },
            ],
          },
        ],
      },
      { name: 'unknown', description: 'Not in the catalogs.', type: 3 },
    ];
    localizeCommandChoices('appeal', options);
    const decision = ((options[0]?.['options'] as Array<Record<string, unknown>>)[0]?.['choices'] ??
      []) as Array<Record<string, unknown>>;
    expect(decision[0]?.['name_localizations']).toEqual({
      de: de['bot.command.appeal.option.resolve.decision.choice.accepted.name'],
    });
    expect(decision[1]?.['name_localizations']).toEqual({
      de: de['bot.command.appeal.option.resolve.decision.choice.denied.name'],
    });
    // Unknown choices keep their English name only.
    expect(decision[2]?.['name_localizations']).toBeUndefined();
    // Non-array input is ignored instead of throwing during registration.
    expect(() => localizeCommandChoices('appeal', undefined)).not.toThrow();
  });
});

describe('view, modal and button texts', () => {
  it('no Discord button, select or modal text is hard-coded in bot sources', () => {
    const root = path.join(process.cwd(), 'src', 'bot');
    const offenders: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name !== '__tests__') walk(full);
        } else if (entry.name.endsWith('.ts')) {
          const text = fs.readFileSync(full, 'utf8');
          // Button/select/modal labels and placeholders must come from the
          // catalogs; example URLs in placeholders are not translatable.
          for (const match of text.matchAll(/\.set(?:Label|Placeholder)\(\s*'([^']+)'/g)) {
            if (!match[1]?.startsWith('https://')) {
              offenders.push(`${path.relative(root, full)}: ${match[1]}`);
            }
          }
        }
      }
    };
    walk(root);
    expect(offenders).toEqual([]);
  });

  it('mention, AFK event and prefix help texts exist in both catalogs', () => {
    const prefixes = ['bot.mention.', 'bot.prefixHelp.'];
    const keys = (Object.keys(en) as MessageKey[]).filter((key) =>
      prefixes.some((prefix) => key.startsWith(prefix)),
    );
    expect(keys.length).toBeGreaterThan(20);
    for (const key of keys) {
      expect(en[key]).toBeTruthy();
      expect(de[key]).toBeTruthy();
    }
    expect(de['bot.mention.inviteMe']).not.toBe(en['bot.mention.inviteMe']);
    expect(de['bot.prefixHelp.next']).not.toBe(en['bot.prefixHelp.next']);
    expect(de['bot.afk.noticeTitle']).not.toBe(en['bot.afk.noticeTitle']);
  });
});
