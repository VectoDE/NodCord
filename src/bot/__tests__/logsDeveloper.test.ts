import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { newestLogFile } from '@/bot/commands/Developer/logs.developer';

describe('newestLogFile', () => {
  let dir: string;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nodcord-logs-'));
  });

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('returns the newest combined log file', () => {
    fs.writeFileSync(path.join(dir, 'combined-2026-12-27.log'), 'old');
    fs.writeFileSync(path.join(dir, 'combined-2026-12-28.log'), 'new');
    fs.writeFileSync(path.join(dir, 'error-2026-12-28.log'), 'ignored');
    expect(newestLogFile(dir)).toBe(path.join(dir, 'combined-2026-12-28.log'));
  });

  it('ignores names outside the strict pattern', () => {
    fs.writeFileSync(path.join(dir, 'combined-..log'), 'x');
    fs.writeFileSync(path.join(dir, 'combined-a.log.bak'), 'x');
    expect(newestLogFile(dir)).toBeNull();
  });

  it('refuses a symlink as the newest log file', () => {
    const target = path.join(dir, 'target.txt');
    fs.writeFileSync(target, 'secret');
    fs.symlinkSync(target, path.join(dir, 'combined-2026-12-28.log'));
    expect(newestLogFile(dir)).toBeNull();
  });

  it('returns null for a missing directory', () => {
    expect(newestLogFile(path.join(dir, 'missing'))).toBeNull();
  });
});
