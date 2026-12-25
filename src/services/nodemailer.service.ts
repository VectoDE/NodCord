/**
 * ------------------------------------------------------------
 * Mailer Service – Email Delivery System
 * ------------------------------------------------------------
 *
 * Features:
 * - Centralized, async-safe, and cached HTML email sending
 * - Template variable validation and substitution
 * - Robust error handling with unified async.util
 * - Mutex-protected template reads (no race conditions)
 * - Winston structured logging
 * - Util integration: async, sync, number, baseUrl, response
 *
 * Tech:
 * - TypeScript 5.x (strict, verbatimModuleSyntax)
 * - Node.js 20+
 * - Nodemailer 6+
 */

import nodemailer from 'nodemailer';

import { settingBoolean, settingNumber, settingString } from '@/bot/services/botConfig.service';
import path from 'path';
import fs from 'fs/promises';
import logger from '@/services/logger.service';
import { resolveLocale, translate, type SupportedLocale } from '@/i18n';

// Type-only imports
import type { Transporter } from 'nodemailer';
import type { Request, Response } from 'express';

// Utilities
import { tryAsync } from '@/utils/async.util';
import { Mutex } from '@/utils/sync.util';
import { getBaseUrl } from '@/utils/baseUrl.util';
import responseUtil from '@/utils/response.util';

// ============================================================
// Configuration
// ============================================================

/**
 * Non-secret SMTP configuration lives in the database (`bot_setting`
 * keys `smtpHost`, `smtpPort`, `smtpSecure`, `smtpUser`, #204) and is
 * read at call time; only the password stays in the environment.
 */
export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
}

export function resolveSmtpConfig(): SmtpConfig {
  return {
    host: settingString('smtpHost'),
    port: settingNumber('smtpPort', 587, 1),
    secure: settingBoolean('smtpSecure'),
    user: settingString('smtpUser'),
  };
}

export function isMailerConfigured(): boolean {
  const config = resolveSmtpConfig();
  return Boolean(config.host && config.user && process.env['SMTP_PASS']);
}

/**
 * Canonical e-mail template location (#218):
 * `src/assets/templates/emails/<locale>/<name>.html`, one directory per
 * supported locale (`en`, `de`, extensible like the message catalogs,
 * #171). The build copies `src/` assets to `dist/src/`, so both roots
 * are tried. The former singular `src/assets/template/emails/` files
 * were empty and unreferenced and have been removed.
 */
const TEMPLATE_ROOTS = [
  path.join(process.cwd(), 'src', 'assets', 'templates', 'emails'),
  path.join(process.cwd(), 'dist', 'src', 'assets', 'templates', 'emails'),
];
const TEMPLATE_NAME_PATTERN = /^[a-zA-Z0-9_-]+$/;

/** Every template name used by the predefined e-mail types below. */
export const EMAIL_TEMPLATE_NAMES = [
  'registration-verification',
  'verification-success',
  'oauth2-verification',
  'order-confirmation',
  'shipping-notification',
  'ticket-created',
  'update-notification',
] as const;

export type EmailTemplateName = (typeof EMAIL_TEMPLATE_NAMES)[number];

// ============================================================
// Transporter
// ============================================================

let cachedTransporter: { signature: string; transporter: Transporter } | null = null;

/** Lazily (re)creates the transporter when the database config changes. */
function getTransporter(): Transporter | null {
  if (!isMailerConfigured()) return null;
  const config = resolveSmtpConfig();
  const signature = JSON.stringify(config);
  if (cachedTransporter?.signature !== signature) {
    cachedTransporter = {
      signature,
      transporter: nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        auth: { user: config.user, pass: process.env['SMTP_PASS'] ?? '' },
      }),
    };
  }
  return cachedTransporter.transporter;
}

// ============================================================
// Template Cache + Mutex
// ============================================================

const templateCache = new Map<string, string>();
const templateLock = new Mutex();

// ============================================================
// Template Loader
// ============================================================

/**
 * Loads a template for a locale, falling back to English when the
 * locale has no file. Missing or empty files are an error, never a
 * silently blank e-mail.
 */
export async function loadEmailTemplate(
  templateName: string,
  locale: SupportedLocale = 'en',
): Promise<string> {
  // Allowlist, not just a pattern: the name can come from an API request
  // body, so only the known template names may ever reach a file path.
  if (!(EMAIL_TEMPLATE_NAMES as readonly string[]).includes(templateName)) {
    logger.error('[MAILER] Unknown template name', {
      templateNameLength: templateName.length,
    });
    throw new Error(
      TEMPLATE_NAME_PATTERN.test(templateName)
        ? `Template "${templateName}" not found`
        : 'Invalid template name',
    );
  }
  const knownName = templateName as EmailTemplateName;
  const cacheKey = `${locale}:${knownName}`;
  if (templateCache.has(cacheKey)) return templateCache.get(cacheKey)!;

  return await templateLock.runExclusive(async () => {
    if (templateCache.has(cacheKey)) return templateCache.get(cacheKey)!;

    const locales: SupportedLocale[] = locale === 'en' ? ['en'] : [locale, 'en'];
    for (const candidate of locales) {
      for (const root of TEMPLATE_ROOTS) {
        const templateRoot = path.resolve(root, candidate);
        const filePath = path.resolve(templateRoot, `${knownName}.html`);
        if (!filePath.startsWith(templateRoot + path.sep)) {
          logger.error('[MAILER] Template path escapes template directory');
          throw new Error('Invalid template name');
        }
        const result = await tryAsync(() => fs.readFile(filePath, 'utf8'));
        if (!result.ok) continue;
        if (result.value.trim() === '') {
          logger.error('[MAILER] Template file is empty', { templateName, locale: candidate });
          throw new Error(`Template "${templateName}" is empty`);
        }
        templateCache.set(cacheKey, result.value);
        logger.debug(`[MAILER] Cached template: ${cacheKey}`);
        return result.value;
      }
    }
    logger.error('[MAILER] Template load failed', { templateName, locale });
    throw new Error(`Template "${templateName}" not found`);
  });
}

// ============================================================
// Variable Injection
// ============================================================

/** Escapes a value for safe interpolation into an HTML template. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Substitutes `{{name}}` placeholders. Values are HTML-escaped so user
 * input (usernames, ticket text, ...) can never inject markup into a
 * sent e-mail.
 */
export function applyTemplateVariables(template: string, vars: Record<string, string>): string {
  let html = template;
  for (const [key, val] of Object.entries(vars)) {
    const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
    html = html.replace(regex, escapeHtml(val));
  }
  return html;
}

// ============================================================
// Email Sender
// ============================================================

export async function sendMail(
  fromName: string,
  to: string,
  subject: string,
  text: string,
  html: string,
): Promise<void> {
  const transporter = getTransporter();
  if (!transporter) {
    logger.warn('[MAILER] sendMail skipped because mailer is disabled', { to, subject });
    return;
  }

  const mailOptions = {
    from: `"${fromName}" <${resolveSmtpConfig().user}>`,
    to,
    subject,
    text,
    html,
  };

  const result = await tryAsync(() => transporter.sendMail(mailOptions));
  if (!result.ok) {
    logger.error('[MAILER] Failed to send email', { to, subject, error: result.error.message });
    throw result.error;
  }

  logger.info('[MAILER] Email sent successfully', { to, subject });
}

// ============================================================
// High-Level Template Email Builder
// ============================================================

async function sendTemplateMail(
  fromName: string,
  to: string,
  subject: string,
  templateName: string,
  variables: Record<string, string>,
  text: string,
  locale: SupportedLocale = resolveLocale(),
): Promise<void> {
  if (!isMailerConfigured()) {
    logger.warn('[MAILER] sendTemplateMail skipped because mailer is disabled', {
      to,
      templateName,
    });
    return;
  }

  const baseTemplate = await loadEmailTemplate(templateName, locale);
  const html = applyTemplateVariables(baseTemplate, {
    ...variables,
    year: new Date().getFullYear().toString(),
  });
  await sendMail(fromName, to, subject, text, html);
}

// ============================================================
// Predefined Email Types
// ============================================================

export async function sendRegistrationVerificationEmail(
  to: string,
  username: string,
  token: string,
  locale: SupportedLocale = resolveLocale(),
): Promise<void> {
  const verificationLink = `${getBaseUrl()}/verify-email/${token}`;
  await sendTemplateMail(
    'Verification | NodCord',
    to,
    translate(locale, 'mail.registration.subject'),
    'registration-verification',
    { username, link: verificationLink },
    translate(locale, 'mail.registration.text', { username, link: verificationLink }),
    locale,
  );
}

export async function sendVerificationSuccessEmail(
  to: string,
  username: string,
  locale: SupportedLocale = resolveLocale(),
): Promise<void> {
  await sendTemplateMail(
    'Verification | NodCord',
    to,
    translate(locale, 'mail.verificationSuccess.subject'),
    'verification-success',
    { username },
    translate(locale, 'mail.verificationSuccess.text', { username }),
    locale,
  );
}

export async function sendOAuth2CodeVerificationEmail(
  to: string,
  username: string,
  code: string,
  locale: SupportedLocale = resolveLocale(),
): Promise<void> {
  await sendTemplateMail(
    'Verification | NodCord',
    to,
    translate(locale, 'mail.oauth2.subject'),
    'oauth2-verification',
    { username, code },
    translate(locale, 'mail.oauth2.text', { username, code }),
    locale,
  );
}

export async function sendOrderConfirmationEmail(
  to: string,
  orderDetails: string,
  locale: SupportedLocale = resolveLocale(),
): Promise<void> {
  await sendTemplateMail(
    'Orders | NodCord',
    to,
    translate(locale, 'mail.orderConfirmation.subject'),
    'order-confirmation',
    { orderDetails },
    translate(locale, 'mail.orderConfirmation.text', { orderDetails }),
    locale,
  );
}

export async function sendShippingNotificationEmail(
  to: string,
  trackingNumber: string,
  locale: SupportedLocale = resolveLocale(),
): Promise<void> {
  await sendTemplateMail(
    'Shipping | NodCord',
    to,
    translate(locale, 'mail.shipping.subject'),
    'shipping-notification',
    { trackingNumber },
    translate(locale, 'mail.shipping.text', { trackingNumber }),
    locale,
  );
}

export async function sendTicketCreatedEmail(
  to: string,
  ticketDetails: string,
  locale: SupportedLocale = resolveLocale(),
): Promise<void> {
  await sendTemplateMail(
    'Support | NodCord',
    to,
    translate(locale, 'mail.ticketCreated.subject'),
    'ticket-created',
    { ticketDetails },
    translate(locale, 'mail.ticketCreated.text', { ticketDetails }),
    locale,
  );
}

export async function sendUpdateNotificationEmail(
  to: string,
  updateTitle: string,
  updateDescription: string,
  updateLink: string,
  locale: SupportedLocale = resolveLocale(),
): Promise<void> {
  await sendTemplateMail(
    'Updates | NodCord',
    to,
    translate(locale, 'mail.update.subject'),
    'update-notification',
    { updateTitle, updateDescription, updateLink },
    translate(locale, 'mail.update.text', { updateTitle, updateDescription, updateLink }),
    locale,
  );
}

// ============================================================
// API-Friendly Wrapper
// ============================================================

export async function handleSendMailAPI(req: Request, res: Response): Promise<void> {
  const { to, subject, text, template, variables } = req.body;

  if (!to || !subject || !template) {
    responseUtil.standardResponse(
      res,
      400,
      { error: 'Missing required fields (to, subject, template)' },
      'Missing required fields',
    );
    return;
  }

  const result = await tryAsync(() =>
    sendTemplateMail('Mailer | NodCord', to, subject, template, variables ?? {}, text ?? ''),
  );

  if (!result.ok) {
    logger.error('[MAILER] API Send Failed', { error: result.error.message });
    responseUtil.standardResponse(
      res,
      500,
      { error: result.error.message },
      result.error.message ?? 'Failed to send email.',
    );
    return;
  }

  responseUtil.standardResponse(res, 200, { to, subject, template }, 'Email sent successfully.');
}

// ============================================================
// Default Export (Immutable)
// ============================================================

export default Object.freeze({
  isMailerConfigured,
  sendMail,
  sendTemplateMail,
  sendRegistrationVerificationEmail,
  sendVerificationSuccessEmail,
  sendOAuth2CodeVerificationEmail,
  sendOrderConfirmationEmail,
  sendShippingNotificationEmail,
  sendTicketCreatedEmail,
  sendUpdateNotificationEmail,
  handleSendMailAPI,
});
