-- Non-secret AI/SMS configuration moves from environment variables to the
-- database (`bot_setting`), changeable at runtime (#204). Only the API
-- keys/secrets stay in the environment. Additive and idempotent: defaults
-- are seeded with INSERT IGNORE so operator changes are never overwritten.
-- The same defaults live in BOT_SETTING_DEFAULTS and the bot-settings seed.

INSERT IGNORE INTO `bot_setting` (`id`, `key`, `value`, `description`) VALUES
  ('seed-ai-provider', 'aiProvider', '"huggingface"', 'AI provider (huggingface or openrouter)'),
  ('seed-ai-model', 'aiModel', '"mistralai/Mistral-7B-Instruct-v0.2"', 'AI model name'),
  ('seed-ai-endpoint', 'aiEndpoint', '""', 'AI endpoint URL (empty = provider default)'),
  ('seed-ai-timeout-ms', 'aiTimeoutMs', '25000', 'AI request timeout in milliseconds'),
  ('seed-sms-provider', 'smsProvider', '"twilio"', 'SMS provider'),
  ('seed-sms-base-url', 'smsBaseUrl', '"https://api.twilio.com"', 'SMS provider base URL'),
  ('seed-sms-from', 'smsFrom', '""', 'SMS sender number or name'),
  ('seed-sms-max-retries', 'smsMaxRetries', '3', 'SMS send retries'),
  ('seed-sms-retry-delay-ms', 'smsRetryDelayMs', '300', 'SMS retry delay base in milliseconds'),
  ('seed-sms-rate-limit-ms', 'smsRateLimitMs', '500', 'Minimum delay between SMS sends in milliseconds');
