import type { Response } from 'express';

import { translatorFromLocals, type MessageKey, type TranslationParams } from '@/i18n';

/**
 * Localized dashboard error text from the message catalogs (#171).
 * Uses the translator the locale middleware stored in `res.locals`
 * (English fallback). When a resource key is given, its localized
 * label is interpolated as `{resource}`; extra params are merged in.
 */
export function dashboardErrorText(
  res: Response,
  key: MessageKey,
  resourceKey?: MessageKey,
  params?: TranslationParams,
): string {
  const t = translatorFromLocals(res.locals);
  return t(key, {
    ...(resourceKey ? { resource: t(resourceKey) } : {}),
    ...(params ?? {}),
  });
}
