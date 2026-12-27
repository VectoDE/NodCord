-- Token cookie flags and the /translate consent retention period move
-- into the database (`bot_setting`), changeable at runtime (#171).
-- Only secrets, the database connection and startup/security-boundary
-- values that are needed before the database is reachable stay in the
-- environment.
--
-- `cookieSecure` is tri-state: the seeded JSON null means automatic
-- (Secure in production, off otherwise), which preserves the previous
-- environment default, so a missing or untouched row can never
-- silently downgrade production cookies. Set it to true/false only to
-- override. `cookieDomain` empty means no Domain attribute.
-- IMPORTANT for operators: if COOKIE_DOMAIN / COOKIE_SECURE /
-- TRANSLATION_CONSENT_RETENTION_DAYS were set in the environment, copy
-- those values into these rows once; the environment variables are no
-- longer read.
--
-- Additive and idempotent: defaults are seeded with INSERT IGNORE so
-- operator changes are never overwritten. The same defaults live in
-- BOT_SETTING_DEFAULTS and the bot-settings seed.

INSERT IGNORE INTO `bot_setting` (`id`, `key`, `value`, `description`) VALUES
  ('seed-cookie-domain', 'cookieDomain', '""', 'Token cookie Domain attribute (empty = no Domain attribute)'),
  ('seed-cookie-secure', 'cookieSecure', 'null', 'Token cookie Secure flag: null = automatic (Secure in production), true/false = explicit override'),
  ('seed-translation-consent-retention-days', 'translationConsentRetentionDays', '1095', 'Retention of revoked /translate consents in days (default 1095; have the period confirmed by a lawyer)');
