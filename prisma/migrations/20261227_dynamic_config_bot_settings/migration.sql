-- Non-secret configuration moves from environment variables to the
-- database (`bot_setting`), changeable at runtime (#204): status/version
-- labels, CloudNet node/service lists, SMTP/contact configuration,
-- Stripe redirect URLs, public Discord IDs, JWT claims/lifetimes and
-- the LibreTranslate base URL. Only secrets (passwords, API keys,
-- signing keys) and the database connection stay in the environment.
-- JWT_ALG deliberately stays in the environment (key-rotation decision).
-- Additive and idempotent: defaults are seeded with INSERT IGNORE so
-- operator changes are never overwritten. The same defaults live in
-- BOT_SETTING_DEFAULTS and the bot-settings seed. Operators migrating
-- from environment variables copy their previous values into these rows
-- once; empty ID/URL rows keep the previous "not configured" behaviour.

INSERT IGNORE INTO `bot_setting` (`id`, `key`, `value`, `description`) VALUES
  ('seed-service-name', 'serviceName', '"application"', 'Service name in log metadata'),
  ('seed-api-status', 'apiStatus', '"unknown"', 'Reported API status (online/offline/unknown)'),
  ('seed-api-version', 'apiVersion', '""', 'Reported API version label (empty = none)'),
  ('seed-database-status', 'databaseStatus', '"unknown"', 'Reported database status (connected/disconnected/unknown)'),
  ('seed-cloudnet-status', 'cloudnetStatus', '"unknown"', 'Reported CloudNet status (online/offline/unknown)'),
  ('seed-cloudnet-version', 'cloudnetVersion', '""', 'Reported CloudNet version label (empty = none)'),
  ('seed-cloudnet-nodes', 'cloudnetNodes', '[]', 'CloudNet nodes as a JSON array'),
  ('seed-cloudnet-services', 'cloudnetServices', '[]', 'CloudNet services as a JSON array'),
  ('seed-smtp-host', 'smtpHost', '""', 'SMTP host (empty = mailer disabled)'),
  ('seed-smtp-port', 'smtpPort', '587', 'SMTP port'),
  ('seed-smtp-secure', 'smtpSecure', 'false', 'SMTP TLS flag'),
  ('seed-smtp-user', 'smtpUser', '""', 'SMTP user name'),
  ('seed-contact-email', 'contactEmail', '""', 'Public contact address / contact form recipient'),
  ('seed-contact-smtp-host', 'contactSmtpHost', '""', 'Contact SMTP host (empty = contact mailer disabled)'),
  ('seed-contact-smtp-port', 'contactSmtpPort', '587', 'Contact SMTP port'),
  ('seed-contact-smtp-secure', 'contactSmtpSecure', 'false', 'Contact SMTP TLS flag'),
  ('seed-contact-smtp-user', 'contactSmtpUser', '""', 'Contact SMTP user name'),
  ('seed-stripe-success-url', 'stripeSuccessUrl', '"/success"', 'Checkout success redirect URL or path'),
  ('seed-stripe-cancel-url', 'stripeCancelUrl', '"/cancel"', 'Checkout cancel redirect URL or path'),
  ('seed-discord-report-channel-id', 'discordReportChannelId', '""', 'Bug report channel ID (empty = not configured)'),
  ('seed-discord-support-server-url', 'discordSupportServerUrl', '"https://discord.gg/"', 'Support server invite URL'),
  ('seed-jwt-issuer', 'jwtIssuer', '"nodcord"', 'JWT issuer claim (changing it invalidates issued tokens)'),
  ('seed-jwt-audience', 'jwtAudience', '"nodcord-app"', 'JWT audience claim (changing it invalidates issued tokens)'),
  ('seed-jwt-access-expires', 'jwtAccessExpires', '"15m"', 'Access token lifetime'),
  ('seed-jwt-refresh-expires', 'jwtRefreshExpires', '"30d"', 'Refresh token lifetime'),
  ('seed-jwt-clock-tolerance-sec', 'jwtClockToleranceSec', '5', 'JWT clock tolerance in seconds'),
  ('seed-discord-client-id', 'discordClientId', '""', 'Discord application client ID (required, not a secret)'),
  ('seed-discord-dev-guild-id', 'discordDevGuildId', '""', 'Development guild ID (empty = none)'),
  ('seed-libretranslate-url', 'libretranslateUrl', '""', 'Self-hosted LibreTranslate base URL (empty = /translate disabled)');
