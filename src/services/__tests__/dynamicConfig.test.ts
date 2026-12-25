import { setBotSettingsCacheForTests } from '@/bot/services/botConfig.service';
import { resolveAiConfig } from '@/services/ai.service';
import { isSmsConfigured, resolveSmsConfig } from '@/services/sms.service';

describe('database-backed AI/SMS configuration (#204)', () => {
  afterEach(() => {
    setBotSettingsCacheForTests({});
    delete process.env['SMS_API_KEY'];
    delete process.env['SMS_API_SECRET'];
  });

  it('AI config falls back to documented defaults', () => {
    const config = resolveAiConfig();
    expect(config.provider).toBe('huggingface');
    expect(config.model).toBe('mistralai/Mistral-7B-Instruct-v0.2');
    expect(config.endpoint).toContain(config.model);
    expect(config.timeoutMs).toBe(25_000);
  });

  it('AI config reads database settings at call time', () => {
    setBotSettingsCacheForTests({
      aiProvider: 'OpenRouter',
      aiModel: 'some/model',
      aiTimeoutMs: 5_000,
    });
    const config = resolveAiConfig();
    expect(config.provider).toBe('openrouter');
    expect(config.endpoint).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect(config.timeoutMs).toBe(5_000);

    setBotSettingsCacheForTests({ aiEndpoint: 'https://ai.example.test/chat' });
    expect(resolveAiConfig().endpoint).toBe('https://ai.example.test/chat');
  });

  it('SMS config falls back to documented defaults', () => {
    expect(resolveSmsConfig()).toEqual({
      provider: 'twilio',
      baseUrl: 'https://api.twilio.com',
      from: '',
      maxRetries: 3,
      retryDelayMs: 300,
      rateLimitMs: 500,
    });
    expect(isSmsConfigured()).toBe(false);
  });

  it('SMS config reads database settings; only secrets stay in env', () => {
    setBotSettingsCacheForTests({
      smsFrom: '+491234567890',
      smsBaseUrl: 'https://sms.example.test/',
      smsMaxRetries: 5,
    });
    const config = resolveSmsConfig();
    expect(config.from).toBe('+491234567890');
    expect(config.baseUrl).toBe('https://sms.example.test');
    expect(config.maxRetries).toBe(5);
    expect(isSmsConfigured()).toBe(false);

    process.env['SMS_API_KEY'] = 'test-key';
    process.env['SMS_API_SECRET'] = 'test-secret';
    expect(isSmsConfigured()).toBe(true);
  });
});
