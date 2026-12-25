import type { NextFunction, Request, Response } from 'express';

import {
  SUPPORTED_LOCALES,
  createTranslator,
  normalizeLocale,
  parseAcceptLanguage,
  resolveLocale,
} from './index';

export const LOCALE_COOKIE = 'nodcord_locale';

const LOCALE_COOKIE_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;

/**
 * Resolves the request locale for the web client and exposes it to views
 * as `locale`, `t` (translator) and `supportedLocales` in `res.locals`.
 *
 * Priority: explicit language choice via `?lang=<locale>` (stored in a
 * cookie), then the stored cookie, then the `Accept-Language` header,
 * then the `DEFAULT_LOCALE` environment variable, then English.
 *
 * Requires `cookie-parser` to run before this middleware.
 */
export function localeMiddleware(req: Request, res: Response, next: NextFunction): void {
  const queryLang = typeof req.query['lang'] === 'string' ? req.query['lang'] : undefined;
  const cookies = (req as Request & { cookies?: Record<string, unknown> }).cookies;
  const cookieLang = cookies?.[LOCALE_COOKIE];

  const locale = resolveLocale(
    queryLang,
    cookieLang,
    parseAcceptLanguage(req.headers['accept-language']),
    process.env['DEFAULT_LOCALE'],
  );

  if (normalizeLocale(queryLang)) {
    res.cookie(LOCALE_COOKIE, locale, {
      maxAge: LOCALE_COOKIE_MAX_AGE_MS,
      httpOnly: true,
      sameSite: 'lax',
      secure: req.secure,
      path: '/',
    });
  }

  res.locals['locale'] = locale;
  res.locals['t'] = createTranslator(locale);
  res.locals['supportedLocales'] = SUPPORTED_LOCALES;
  next();
}
