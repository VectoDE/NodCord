-- Dynamic bot configuration (#203): settings, limits, texts and feature
-- flags move from environment variables to the database, changeable at
-- runtime. Env stays for secrets and the database connection only.
-- Additive and idempotent. Defaults are seeded with INSERT IGNORE so
-- operator changes are never overwritten.

CREATE TABLE IF NOT EXISTS `bot_setting` (
  `id` VARCHAR(191) NOT NULL,
  `key` VARCHAR(191) NOT NULL,
  `value` JSON NOT NULL,
  `description` TEXT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `bot_setting_key_key` (`key`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT IGNORE INTO `bot_setting` (`id`, `key`, `value`, `description`) VALUES
  ('seed-owner-id', 'ownerId', '""', 'Discord user ID of the bot owner (required for owner commands)'),
  ('seed-api-base-url', 'apiBaseUrl', '"http://localhost:3000"', 'Base URL used by /api health checks'),
  ('seed-admin-audit-channel-id', 'adminAuditChannelId', '""', 'Fallback audit log channel ID'),
  ('seed-eval-enabled', 'evalEnabled', 'false', 'Feature gate for /eval'),
  ('seed-database-query-enabled', 'databaseQueryEnabled', 'false', 'Feature gate for raw /database queries'),
  ('seed-deploy-restart-enabled', 'deployRestartEnabled', 'false', 'Feature gate for /deploy restart'),
  ('seed-dictionary-api-base-url', 'dictionaryApiBaseUrl', '"https://api.dictionaryapi.dev/api/v2/entries/en"', 'Dictionary API base URL for /define'),
  ('seed-weather-geocoding-api-base-url', 'weatherGeocodingApiBaseUrl', '"https://geocoding-api.open-meteo.com/v1/search"', 'Geocoding API base URL for /weather'),
  ('seed-weather-api-base-url', 'weatherApiBaseUrl', '"https://api.open-meteo.com/v1/forecast"', 'Forecast API base URL for /weather'),
  ('seed-weather-language', 'weatherLanguage', '"en"', 'Language for weather place names'),
  ('seed-xp-cooldown-ms', 'xpCooldownMs', '60000', 'XP cooldown per member in milliseconds'),
  ('seed-xp-per-message', 'xpPerMessage', '15', 'XP granted per message'),
  ('seed-rep-cooldown-ms', 'repCooldownMs', '43200000', 'Reputation cooldown in milliseconds'),
  ('seed-verify-ttl-ms', 'verifyTtlMs', '600000', 'Verify challenge lifetime in milliseconds'),
  ('seed-default-welcome-message', 'defaultWelcomeMessage', '"Welcome {user} to {server}!"', 'Default welcome message template'),
  ('seed-admin-confirm-timeout-ms', 'adminConfirmTimeoutMs', '30000', 'Admin confirmation timeout in milliseconds'),
  ('seed-admin-audit-buffer-limit', 'adminAuditBufferLimit', '200', 'In-memory audit trail size'),
  ('seed-settings-refresh-ms', 'settingsRefreshMs', '60000', 'Bot settings refresh interval in milliseconds');
