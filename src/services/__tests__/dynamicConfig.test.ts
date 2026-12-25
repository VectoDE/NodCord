import { setBotSettingsCacheForTests } from '@/bot/services/botConfig.service';
import {
  isContactMailerConfigured,
  resolveContactMailConfig,
} from '@/client/routers/index/contact.router';
import { resolveAiConfig } from '@/services/ai.service';
import { serviceName } from '@/services/logger.service';
import { getCloudNetStatus } from '@/services/monitor.service';
import { isMailerConfigured, resolveSmtpConfig } from '@/services/nodemailer.service';
import { isSmsConfigured, resolveSmsConfig } from '@/services/sms.service';
import { resolveStripeRedirectUrls } from '@/services/stripe.service';
import { getTranslationConfig } from '@/services/translation.service';
import { getApiInfo } from '@/utils/info.util';
import { resolveJwtConfig } from '@/utils/jwt.util';

describe('database-backed AI/SMS configuration (#204)', () => {
  afterEach(() => {
    setBotSettingsCacheForTests({});
    delete process.env['SMS_API_KEY'];
    delete process.env['SMS_API_SECRET'];
    delete process.env['SMTP_PASS'];
    delete process.env['CONTACT_SMTP_PASS'];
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

describe('database-backed dynamic configuration (#204)', () => {
  afterEach(() => {
    setBotSettingsCacheForTests({});
    delete process.env['SMTP_PASS'];
    delete process.env['CONTACT_SMTP_PASS'];
    delete process.env['CLIENT_PORT'];
  });

  it('status/version labels default and read from the database', async () => {
    process.env['CLIENT_PORT'] = '4000';
    expect(serviceName()).toBe('application');
    await expect(getApiInfo()).resolves.toMatchObject({
      version: null,
      apiStatus: 'unknown',
      dbStatus: 'unknown',
    });
    setBotSettingsCacheForTests({
      serviceName: 'nodcord-api',
      apiStatus: 'online',
      apiVersion: 'v2',
      databaseStatus: 'connected',
      cloudnetStatus: 'online',
      cloudnetVersion: '4.0',
      cloudnetNodes: [{ name: 'node-1', status: 'online', services: 2 }],
      cloudnetServices: '[{"name":"Lobby-1","status":"online"}]',
    });
    expect(serviceName()).toBe('nodcord-api');
    await expect(getApiInfo()).resolves.toMatchObject({
      version: 'v2',
      apiStatus: 'online',
      dbStatus: 'connected',
    });
    const cloudnet = await getCloudNetStatus();
    expect(cloudnet.status).toBe('online');
    expect(cloudnet.version).toBe('4.0');
    expect(cloudnet.nodes).toHaveLength(1);
    expect(cloudnet.services).toHaveLength(1);
  });

  it('SMTP and contact mail config read from the database; passwords stay in env', () => {
    expect(resolveSmtpConfig()).toEqual({ host: '', port: 587, secure: false, user: '' });
    expect(isMailerConfigured()).toBe(false);
    setBotSettingsCacheForTests({
      smtpHost: 'mail.example.test',
      smtpPort: 465,
      smtpSecure: true,
      smtpUser: 'bot@example.test',
      contactEmail: 'support@example.test',
      contactSmtpHost: 'mail.example.test',
      contactSmtpUser: 'contact@example.test',
    });
    expect(resolveSmtpConfig()).toEqual({
      host: 'mail.example.test',
      port: 465,
      secure: true,
      user: 'bot@example.test',
    });
    expect(resolveContactMailConfig()).toMatchObject({
      email: 'support@example.test',
      host: 'mail.example.test',
      user: 'contact@example.test',
    });
    // Without the secret passwords in the environment both stay disabled.
    expect(isMailerConfigured()).toBe(false);
    expect(isContactMailerConfigured()).toBe(false);
    process.env['SMTP_PASS'] = 'secret';
    process.env['CONTACT_SMTP_PASS'] = 'secret';
    expect(isMailerConfigured()).toBe(true);
    expect(isContactMailerConfigured()).toBe(true);
  });

  it('JWT claims/lifetimes and Stripe redirect URLs read from the database', () => {
    expect(resolveJwtConfig()).toEqual({
      issuer: 'nodcord',
      audience: 'nodcord-app',
      accessExpires: '15m',
      refreshExpires: '30d',
      clockToleranceSec: 5,
    });
    expect(resolveStripeRedirectUrls()).toEqual({ successUrl: '/success', cancelUrl: '/cancel' });
    setBotSettingsCacheForTests({
      jwtIssuer: 'issuer.example.test',
      jwtAccessExpires: '5m',
      jwtClockToleranceSec: 10,
      stripeSuccessUrl: 'https://example.test/ok',
      stripeCancelUrl: 'https://example.test/abort',
    });
    expect(resolveJwtConfig()).toMatchObject({
      issuer: 'issuer.example.test',
      accessExpires: '5m',
      clockToleranceSec: 10,
    });
    expect(resolveStripeRedirectUrls()).toEqual({
      successUrl: 'https://example.test/ok',
      cancelUrl: 'https://example.test/abort',
    });
  });

  it('LibreTranslate URL reads from the database with SSRF rules intact', () => {
    expect(getTranslationConfig()).toEqual({ status: 'disabled' });
    setBotSettingsCacheForTests({ libretranslateUrl: 'https://libretranslate.com' });
    expect(getTranslationConfig().status).toBe('invalid');
    setBotSettingsCacheForTests({ libretranslateUrl: 'http://libretranslate:5000' });
    const config = getTranslationConfig();
    expect(config).toMatchObject({
      status: 'ready',
      endpoint: new URL('http://libretranslate:5000/translate'),
    });
  });
});
