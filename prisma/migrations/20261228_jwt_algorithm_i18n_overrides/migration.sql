-- JWT algorithm and message catalog overrides move into the database
-- (`bot_setting`), changeable at runtime (#204, #171). This completes
-- the dynamic-configuration inventory: environment variables are only
-- for secrets, the database connection and startup/security-boundary
-- values that are needed before the database is reachable.
--
-- Key-rotation review for `jwtAlgorithm`: only HS256 and RS256 are
-- accepted and any other value fails closed; verification allows
-- exactly the configured algorithm with its matching key, so there is
-- no algorithm confusion between the HMAC secret and the RSA public
-- key. Signing keys/secrets stay in the environment. IMPORTANT for
-- operators: if the previous `JWT_ALG` environment variable was
-- RS256, set this row to "RS256" (and keep the RSA keys provisioned)
-- before or immediately after deploying, otherwise tokens are signed
-- and verified as HS256 and previously issued RS256 tokens are
-- rejected. Switching the algorithm always invalidates issued tokens.
--
-- `i18nOverrides` holds runtime-editable catalog texts as a JSON
-- object { locale: { messageKey: text } }; invalid entries fall back
-- to the shipped catalogs.
--
-- Additive and idempotent: defaults are seeded with INSERT IGNORE so
-- operator changes are never overwritten. The same defaults live in
-- BOT_SETTING_DEFAULTS and the bot-settings seed.

INSERT IGNORE INTO `bot_setting` (`id`, `key`, `value`, `description`) VALUES
  ('seed-jwt-algorithm', 'jwtAlgorithm', '"HS256"', 'JWT signing algorithm, HS256 or RS256 (switching invalidates issued tokens; provision the matching key first)'),
  ('seed-i18n-overrides', 'i18nOverrides', '{}', 'Runtime message catalog overrides as JSON { locale: { messageKey: text } }');
