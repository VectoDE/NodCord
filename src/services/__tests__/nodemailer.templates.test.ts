import fs from 'node:fs';
import path from 'node:path';

import { SUPPORTED_LOCALES } from '@/i18n';
import {
  applyTemplateVariables,
  EMAIL_TEMPLATE_NAMES,
  escapeHtml,
  loadEmailTemplate,
} from '@/services/nodemailer.service';

/**
 * Regression tests for the e-mail template location fix: every template name used in code must load
 * a real, non-empty HTML file for every supported locale, so a template
 * e-mail can never fail with "not found" or send a blank body again.
 */
describe('e-mail templates', () => {
  it('loads a non-empty template for every name and locale', async () => {
    for (const locale of SUPPORTED_LOCALES) {
      for (const name of EMAIL_TEMPLATE_NAMES) {
        const html = await loadEmailTemplate(name, locale);
        expect(html.trim().length).toBeGreaterThan(0);
        expect(html.toLowerCase()).toContain('<!doctype html>');
        expect(html).toContain(`lang="${locale}"`);
        expect(html).toContain('{{year}}');
      }
    }
  });

  it('keeps the registration placeholders in both locales', async () => {
    for (const locale of SUPPORTED_LOCALES) {
      const html = await loadEmailTemplate('registration-verification', locale);
      expect(html).toContain('{{username}}');
      expect(html).toContain('{{link}}');
    }
  });

  it('rejects unknown and path-escaping template names', async () => {
    await expect(loadEmailTemplate('does-not-exist')).rejects.toThrow('not found');
    await expect(loadEmailTemplate('../secret')).rejects.toThrow('Invalid template name');
  });

  it('has no empty files left under src/assets/template', () => {
    const root = path.join(process.cwd(), 'src', 'assets', 'template');
    const empty: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (fs.statSync(full).size === 0) empty.push(path.relative(root, full));
      }
    };
    if (fs.existsSync(root)) walk(root);
    expect(empty).toEqual([]);
  });

  it('escapes interpolated values', () => {
    expect(escapeHtml('<b>"x"</b>')).toBe('&lt;b&gt;&quot;x&quot;&lt;/b&gt;');
    expect(applyTemplateVariables('Hello {{username}}', { username: '<script>' })).toBe(
      'Hello &lt;script&gt;',
    );
  });
});
