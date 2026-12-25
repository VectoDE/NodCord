import { setBotSettingsCacheForTests } from '@/bot/services/botConfig.service';
import { catalogOverride, createTranslator, translate } from '@/i18n';

describe('database catalog overrides (#171)', () => {
  afterEach(() => {
    setBotSettingsCacheForTests({});
  });

  it('falls back to the shipped catalogs without overrides', () => {
    expect(translate('de', 'client.error.title')).toBe('Fehler');
    expect(catalogOverride('de', 'client.error.title')).toBeNull();
  });

  it('applies a valid override at runtime, per locale', () => {
    setBotSettingsCacheForTests({
      i18nOverrides: { de: { 'client.error.title': 'Problem' } },
    });
    expect(translate('de', 'client.error.title')).toBe('Problem');
    expect(translate('en', 'client.error.title')).toBe('Error');
  });

  it('accepts overrides stored as a JSON string', () => {
    setBotSettingsCacheForTests({
      i18nOverrides: JSON.stringify({ en: { 'client.error.title': 'Oops' } }),
    });
    expect(createTranslator('en')('client.error.title')).toBe('Oops');
  });

  it('ignores invalid JSON, unknown keys and empty texts', () => {
    setBotSettingsCacheForTests({ i18nOverrides: '{not json' });
    expect(translate('en', 'client.error.title')).toBe('Error');
    setBotSettingsCacheForTests({
      i18nOverrides: { en: { 'no.such.key': 'x', 'client.error.title': '  ' } },
    });
    expect(translate('en', 'client.error.title')).toBe('Error');
  });

  it('ignores overrides whose placeholders differ from the template', () => {
    setBotSettingsCacheForTests({
      i18nOverrides: {
        en: {
          'client.dashboard.error.load': 'Loading failed',
          'client.dashboard.error.delete': 'Deleting {resource} {extra} failed',
        },
      },
    });
    expect(translate('en', 'client.dashboard.error.load', { resource: 'Users' })).toBe(
      'Error loading Users',
    );
    expect(translate('en', 'client.dashboard.error.delete', { resource: 'Users' })).toBe(
      'Error deleting Users',
    );
    setBotSettingsCacheForTests({
      i18nOverrides: { en: { 'client.dashboard.error.load': 'Could not load {resource}' } },
    });
    expect(translate('en', 'client.dashboard.error.load', { resource: 'Users' })).toBe(
      'Could not load Users',
    );
  });

  it('dashboard error texts exist in both locales', () => {
    expect(translate('en', 'client.dashboard.error.notFoundTitle', { resource: 'Users' })).toBe(
      'Users not found',
    );
    expect(
      translate('de', 'client.dashboard.error.notFoundTitle', {
        resource: translate('de', 'client.dashboard.resource.returns'),
      }),
    ).toContain('nicht gefunden');
  });
});
