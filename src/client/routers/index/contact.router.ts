import express from 'express';
import type { Request, Response, Router } from 'express';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

import { settingBoolean, settingNumber, settingString } from '@/bot/services/botConfig.service';
import { createTranslator, type Translator } from '@/i18n';
import logger from '@/services/logger.service';

/**
 * Non-secret contact-mail configuration lives in the database
 * (`bot_setting` keys `contactSmtpHost`, `contactSmtpPort`,
 * `contactSmtpSecure`, `contactSmtpUser`, `contactEmail`, #204) and is
 * read at call time; only the password stays in the environment.
 */
export interface ContactMailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  email: string;
}

export function resolveContactMailConfig(): ContactMailConfig {
  return {
    host: settingString('contactSmtpHost'),
    port: settingNumber('contactSmtpPort', 587, 1),
    secure: settingBoolean('contactSmtpSecure'),
    user: settingString('contactSmtpUser'),
    email: settingString('contactEmail'),
  };
}

export function isContactMailerConfigured(): boolean {
  const config = resolveContactMailConfig();
  return Boolean(config.host && config.user && config.email && process.env['CONTACT_SMTP_PASS']);
}

let cachedTransporter: { signature: string; transporter: Transporter } | null = null;

/** Lazily (re)creates the transporter when the database config changes. */
function getDefaultTransporter(): Transporter | null {
  if (!isContactMailerConfigured()) return null;
  const config = resolveContactMailConfig();
  const signature = JSON.stringify(config);
  if (cachedTransporter?.signature !== signature) {
    cachedTransporter = {
      signature,
      transporter: nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        auth: {
          user: config.user,
          pass: process.env['CONTACT_SMTP_PASS'] ?? '',
        },
      }),
    };
  }
  return cachedTransporter.transporter;
}

function translator(res: Response): Translator {
  return (res.locals['t'] as Translator | undefined) ?? createTranslator('en');
}

export interface ContactRouterOptions {
  /** Null disables sending (form redirects with error). A function is
   * resolved per request so database configuration applies at runtime. */
  transporter: Pick<Transporter, 'sendMail'> | null | (() => Pick<Transporter, 'sendMail'> | null);
  from: string | (() => string);
  to: string | (() => string);
}

function resolveOption<T>(value: T | (() => T)): T {
  return typeof value === 'function' ? (value as () => T)() : value;
}

/** Deliberately regex-free (CodeQL: polynomial regex on user input). */
function isValidEmail(email: string): boolean {
  if (email.length > 320 || email.includes(' ') || email.includes('..')) return false;
  const parts = email.split('@');
  if (parts.length !== 2) return false;
  const [local = '', domain = ''] = parts;
  if (!local || local.startsWith('.') || local.endsWith('.')) return false;
  const labels = domain.split('.');
  if (labels.length < 2) return false;
  return labels.every(
    (label) =>
      label.length > 0 &&
      !label.startsWith('-') &&
      !label.endsWith('-') &&
      [...label].every((char) => /[A-Za-z0-9-]/.test(char)),
  );
}

/** Validated contact form fields, or null when the submission is unusable. */
export function parseContactSubmission(body: unknown): {
  name: string;
  email: string;
  message: string;
} | null {
  if (!body || typeof body !== 'object') return null;
  const { name, email, message } = body as Record<string, unknown>;
  if (typeof name !== 'string' || typeof email !== 'string' || typeof message !== 'string') {
    return null;
  }
  // No line breaks in the subject line (header injection), bounded sizes.
  const cleanName = name.replace(/[\r\n]+/g, ' ').trim();
  const cleanEmail = email.trim();
  const cleanMessage = message.trim();
  if (!cleanName || cleanName.length > 200) return null;
  if (!isValidEmail(cleanEmail)) return null;
  if (!cleanMessage || cleanMessage.length > 10_000) return null;
  return { name: cleanName, email: cleanEmail, message: cleanMessage };
}

export function createContactRouter(options: ContactRouterOptions): Router {
  const router = express.Router();

  // Send contact form
  router.post('/', async (req: Request, res: Response) => {
    const transporter = resolveOption(options.transporter);
    if (!transporter) {
      logger.warn('[CONTACT] Skipping contact mail send – mailer not configured.');
      res.redirect('/contact?error=true');
      return;
    }

    const submission = parseContactSubmission(req.body);
    if (!submission) {
      res.redirect('/contact?error=true');
      return;
    }

    const t = translator(res);
    const mailOptions = {
      from: resolveOption(options.from),
      to: resolveOption(options.to),
      replyTo: submission.email,
      subject: t('client.contact.subject', { name: submission.name }),
      text: t('client.contact.body', {
        name: submission.name,
        email: submission.email,
        message: submission.message,
      }),
    };

    try {
      await transporter.sendMail(mailOptions);
      res.redirect('/contact?success=true');
    } catch (error) {
      logger.error('Error sending contact mail', { error });
      res.redirect('/contact?error=true');
    }
  });

  // Contact page
  router.get('/', (req: Request, res: Response) => {
    const query = req.query as Record<string, string>;
    const t = translator(res);
    const successMessage = query['success'] === 'true' ? t('client.contact.success') : null;
    const errorMessage = query['error'] === 'true' ? t('client.contact.error') : null;

    res.render('pages/index/contact', {
      successMessage,
      errorMessage,
      logoImage: '/assets/img/logo.png',
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
    });
  });

  return router;
}

const router = createContactRouter({
  transporter: getDefaultTransporter,
  from: () => resolveContactMailConfig().user,
  to: () => resolveContactMailConfig().email,
});

export default router;
