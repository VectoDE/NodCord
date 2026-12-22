import fs from 'fs';
import path from 'path';

const COMMANDS_ROOT = path.join(__dirname, '..', 'commands');
const PLANNED_MARKER = '// Planned command';

interface LoadedCommand {
  file: string;
  source: string;
  data?: { name?: string };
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
