import fs from 'fs';
import path from 'path';

const COMMANDS_ROOT = path.join(__dirname, '..', 'commands');
const PLANNED_MARKER = '// Planned command';

interface LoadedCommand {
  file: string;
  source: string;
  data?: { name?: string; toJSON?: () => { name?: string; description?: string } };
  execute?: unknown;
}

function collectCommandFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return collectCommandFiles(fullPath);
    const isCommand = entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts');
    return isCommand ? [fullPath] : [];
  });
}

function importSpecifier(file: string): string {
  const relative = path.relative(__dirname, file).split(path.sep).join('/');
  return relative.startsWith('.') ? relative : `./${relative}`;
}

async function loadCommand(file: string): Promise<LoadedCommand> {
  const source = fs.readFileSync(file, 'utf8');
  const loaded = await import(importSpecifier(file));
  const command = loaded.default ?? loaded;
  return {
    file: path.relative(COMMANDS_ROOT, file).split(path.sep).join('/'),
    source,
    data: command?.data,
    execute: command?.execute,
  };
}

describe('command modules', () => {
  const files = collectCommandFiles(COMMANDS_ROOT);

  it('finds command files', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it('every implemented command exports valid data and an execute function', async () => {
    const loaded = await Promise.all(files.map(loadCommand));
    const implemented = loaded.filter(
      (command) => !command.source.trimStart().startsWith(PLANNED_MARKER),
    );
    const problems: string[] = [];
    const names = new Map<string, string>();

    for (const command of implemented) {
      const name = command.data?.name;
      if (!name) {
        problems.push(`${command.file}: exports no command data`);
        continue;
      }
      if (typeof command.execute !== 'function') {
        problems.push(`${command.file}: command "${name}" has no execute function`);
      }
      const duplicate = names.get(name);
      if (duplicate) {
        problems.push(`${command.file}: command name "${name}" is already used by ${duplicate}`);
      }
      names.set(name, command.file);
    }

    expect(problems).toEqual([]);
  });

  it('every planned placeholder is marked and exports nothing', async () => {
    const loaded = await Promise.all(files.map(loadCommand));
    const planned = loaded.filter((command) =>
      command.source.trimStart().startsWith(PLANNED_MARKER),
    );
    const problems: string[] = [];

    for (const command of planned) {
      if (command.data) {
        problems.push(`${command.file}: marked as planned but exports a command`);
      }
    }

    expect(problems).toEqual([]);
  });

  it('every command file is either implemented or marked as planned', async () => {
    const loaded = await Promise.all(files.map(loadCommand));
    const unclassified = loaded
      .filter(
        (command) => !command.source.trimStart().startsWith(PLANNED_MARKER) && !command.data?.name,
      )
      .map((command) => command.file);

    expect(unclassified).toEqual([]);
  });
});

describe('implemented commands are publishable and documented (#40)', () => {
  it('every implemented command serializes to a valid Discord payload', async () => {
    const files = collectCommandFiles(COMMANDS_ROOT);
    const loaded = await Promise.all(files.map(loadCommand));
    const implemented = loaded.filter(
      (command) => !command.source.trimStart().startsWith(PLANNED_MARKER),
    );
    expect(implemented.length).toBeGreaterThan(0);
    const problems: string[] = [];
    for (const command of implemented) {
      let payload: { name?: string; description?: string } | undefined;
      try {
        payload = command.data?.toJSON?.();
      } catch (error) {
        problems.push(`${command.file}: toJSON() failed: ${String(error)}`);
        continue;
      }
      if (!payload?.name || !/^[-_a-z0-9]{1,32}$/.test(payload.name)) {
        problems.push(`${command.file}: invalid Discord command name "${payload?.name}"`);
      }
      if (!payload?.description || payload.description.length > 100) {
        problems.push(`${command.file}: missing or overlong description`);
      }
      if (payload?.name !== command.data?.name) {
        problems.push(`${command.file}: payload name differs from data.name`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('docs/reference/bot-commands.md matches implemented and planned files', async () => {
    const files = collectCommandFiles(COMMANDS_ROOT);
    const loaded = await Promise.all(files.map(loadCommand));
    const doc = fs.readFileSync(
      path.join(__dirname, '../../../docs/reference/bot-commands.md'),
      'utf8',
    );
    const implementedSection = doc.split('## Planned')[0] ?? '';
    const documented = [
      ...implementedSection.matchAll(/\| `\/([^`]+)`\s+\| `(src\/bot\/commands\/[^`]+)`\s+\|/g),
    ].map((match) => ({ name: match[1], file: (match[2] ?? '').replace('src/bot/commands/', '') }));
    const implemented = loaded
      .filter((command) => !command.source.trimStart().startsWith(PLANNED_MARKER))
      .map((command) => ({ name: command.data?.name, file: command.file }))
      .sort((a, b) => a.file.localeCompare(b.file));
    expect(documented.sort((a, b) => a.file.localeCompare(b.file))).toEqual(implemented);

    const plannedSection = doc.split('## Planned')[1] ?? '';
    const documentedPlanned = [...plannedSection.matchAll(/`(src\/bot\/commands\/[^`]+)`/g)]
      .map((match) => (match[1] ?? '').replace('src/bot/commands/', ''))
      .sort();
    const planned = loaded
      .filter((command) => command.source.trimStart().startsWith(PLANNED_MARKER))
      .map((command) => command.file)
      .sort();
    expect(documentedPlanned).toEqual(planned);
  });
});
