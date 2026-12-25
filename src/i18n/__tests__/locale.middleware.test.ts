import { LOCALE_COOKIE, localeMiddleware } from '@/i18n/locale.middleware';
import type { Translator } from '@/i18n';

interface FakeResponse {
  locals: Record<string, unknown>;
  cookie: jest.Mock;
}

function runMiddleware(request: {
  query?: Record<string, unknown>;
  cookies?: Record<string, unknown>;
  headers?: Record<string, string>;
  secure?: boolean;
}): { res: FakeResponse; next: jest.Mock } {
  const req = {
    query: request.query ?? {},
    cookies: request.cookies ?? {},
    headers: request.headers ?? {},
    secure: request.secure ?? false,
  };
  const res: FakeResponse = { locals: {}, cookie: jest.fn() };
  const next = jest.fn();
  localeMiddleware(req as never, res as never, next);
  return { res, next };
}

describe('localeMiddleware', () => {
  const originalDefaultLocale = process.env['DEFAULT_LOCALE'];

  afterEach(() => {
    if (originalDefaultLocale === undefined) {
      delete process.env['DEFAULT_LOCALE'];
    } else {
      process.env['DEFAULT_LOCALE'] = originalDefaultLocale;
    }
  });

  it('defaults to English and exposes a translator', () => {
    delete process.env['DEFAULT_LOCALE'];
    const { res, next } = runMiddleware({});
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.locals['locale']).toBe('en');
    expect((res.locals['t'] as Translator)('common.language')).toBe('Language');
    expect(res.locals['supportedLocales']).toEqual(['en', 'de']);
    expect(res.cookie).not.toHaveBeenCalled();
  });

  it('stores an explicit language choice in a cookie', () => {
    const { res } = runMiddleware({ query: { lang: 'de' }, secure: true });
    expect(res.locals['locale']).toBe('de');
    expect(res.cookie).toHaveBeenCalledWith(
      LOCALE_COOKIE,
      'de',
      expect.objectContaining({ httpOnly: true, sameSite: 'lax', secure: true, path: '/' }),
    );
  });

  it('prefers the stored cookie over Accept-Language', () => {
    const { res } = runMiddleware({
      cookies: { [LOCALE_COOKIE]: 'de' },
      headers: { 'accept-language': 'en-US,en;q=0.9' },
    });
    expect(res.locals['locale']).toBe('de');
  });

  it('uses Accept-Language when nothing is stored', () => {
    const { res } = runMiddleware({ headers: { 'accept-language': 'fr-FR,de;q=0.8' } });
    expect(res.locals['locale']).toBe('de');
  });

  it('ignores an unsupported language choice', () => {
    const { res } = runMiddleware({
      query: { lang: 'fr' },
      cookies: { [LOCALE_COOKIE]: 'de' },
    });
    expect(res.locals['locale']).toBe('de');
    expect(res.cookie).not.toHaveBeenCalled();
  });

  it('honours DEFAULT_LOCALE as the last fallback', () => {
    process.env['DEFAULT_LOCALE'] = 'de';
    const { res } = runMiddleware({ headers: { 'accept-language': 'fr-FR' } });
    expect(res.locals['locale']).toBe('de');
  });
});
