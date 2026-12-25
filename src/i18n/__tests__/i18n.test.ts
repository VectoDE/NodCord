import { de } from '@/i18n/catalogs/de';
import { en, type MessageKey } from '@/i18n/catalogs/en';
import {
  SUPPORTED_LOCALES,
  catalogs,
  createTranslator,
  extractPlaceholders,
  findMissingKeys,
  normalizeLocale,
  parseAcceptLanguage,
  resolveLocale,
  translate,
  translatorForInteraction,
} from '@/i18n';

describe('message catalogs', () => {
  it('ships English and German', () => {
    expect(SUPPORTED_LOCALES).toEqual(['en', 'de']);
  });

  it.each(SUPPORTED_LOCALES)('catalog "%s" is complete and non-empty', (locale) => {
    expect(findMissingKeys(catalogs[locale])).toEqual([]);
    expect(Object.keys(catalogs[locale]).sort()).toEqual(Object.keys(en).sort());
  });

  it('detects missing and empty translations', () => {
    const incomplete: Partial<Record<MessageKey, string>> = { ...de };
    delete incomplete['bot.help.title'];
    incomplete['bot.ping.title'] = '  ';
    expect(findMissingKeys(incomplete).sort()).toEqual(['bot.help.title', 'bot.ping.title']);
  });

  it('keeps placeholders identical across locales', () => {
    for (const key of Object.keys(en) as MessageKey[]) {
      expect(extractPlaceholders(de[key])).toEqual(extractPlaceholders(en[key]));
    }
  });
});

describe('locale resolution', () => {
  it('normalizes regional tags', () => {
    expect(normalizeLocale('de-DE')).toBe('de');
    expect(normalizeLocale('en_GB')).toBe('en');
    expect(normalizeLocale(' DE ')).toBe('de');
  });

  it('rejects unsupported and invalid values', () => {
    expect(normalizeLocale('fr-FR')).toBeNull();
    expect(normalizeLocale('')).toBeNull();
    expect(normalizeLocale(undefined)).toBeNull();
    expect(normalizeLocale(42)).toBeNull();
  });

  it('falls back to English', () => {
    expect(resolveLocale()).toBe('en');
    expect(resolveLocale('fr', null, undefined)).toBe('en');
    expect(resolveLocale('fr', 'de-AT')).toBe('de');
    expect(resolveLocale('en-US', 'de')).toBe('en');
  });

  it('parses Accept-Language with quality values', () => {
    expect(parseAcceptLanguage('de-DE,de;q=0.9,en;q=0.8')).toBe('de');
    expect(parseAcceptLanguage('fr-FR,fr;q=0.9,de;q=0.5')).toBe('de');
    expect(parseAcceptLanguage('en;q=0.4,de;q=0.9')).toBe('de');
    expect(parseAcceptLanguage('de;q=0,en;q=0.5')).toBe('en');
    expect(parseAcceptLanguage('*')).toBeNull();
    expect(parseAcceptLanguage('fr-FR')).toBeNull();
    expect(parseAcceptLanguage(undefined)).toBeNull();
  });
});

describe('translate', () => {
  it('translates in both locales', () => {
    expect(translate('en', 'client.error.notFound')).toBe('Not Found');
    expect(translate('de', 'client.error.notFound')).toBe('Nicht gefunden');
  });

  it('interpolates placeholders', () => {
    expect(translate('en', 'bot.help.availableOther', { count: 3 })).toBe('3 commands available');
    expect(translate('de', 'bot.help.commandsFieldPart', { index: 2, total: 5 })).toBe(
      'Befehle (2/5)',
    );
  });

  it('leaves placeholders without a parameter visible', () => {
    expect(translate('en', 'bot.help.availableOther')).toBe('{count} commands available');
  });

  it('createTranslator binds the locale', () => {
    const t = createTranslator('de');
    expect(t('common.language')).toBe('Sprache');
  });

  it('translatorForInteraction prefers the user locale over the guild locale', () => {
    expect(translatorForInteraction({ locale: 'de', guildLocale: 'en-US' })('bot.common.yes')).toBe(
      'Ja',
    );
    expect(translatorForInteraction({ locale: 'fr', guildLocale: 'de' })('bot.common.yes')).toBe(
      'Ja',
    );
    expect(translatorForInteraction({})('bot.common.yes')).toBe('Yes');
  });
});
