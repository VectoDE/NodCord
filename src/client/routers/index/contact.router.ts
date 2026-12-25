import express from 'express';
import type { Request, Response, Router } from 'express';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import logger from '@/services/logger.service';

const CONTACT_HOST = process.env['CONTACT_SMTP_HOST'] ?? '';
const CONTACT_PORT = Number(process.env['CONTACT_SMTP_PORT'] ?? 587);
const CONTACT_SECURE = process.env['CONTACT_SMTP_SECURE'] === 'true';
const CONTACT_USER = process.env['CONTACT_SMTP_USER'] ?? '';
const CONTACT_PASS = process.env['CONTACT_SMTP_PASS'] ?? '';
const CONTACT_EMAIL = process.env['CONTACT_EMAIL'] ?? '';

const contactMailerConfigured = Boolean(
  CONTACT_HOST && CONTACT_USER && CONTACT_PASS && CONTACT_EMAIL,
);

const defaultTransporter: Transporter | null = contactMailerConfigured
  ? nodemailer.createTransport({
      host: CONTACT_HOST,
      port: CONTACT_PORT,
      secure: CONTACT_SECURE,
      auth: {
        user: CONTACT_USER,
        pass: CONTACT_PASS,
      },
    })
  : null;

if (!contactMailerConfigured) {
  logger.warn('[CONTACT] Contact mailer disabled – missing SMTP configuration.');
}

export interface ContactRouterOptions {
  /** Null disables sending (form redirects with error). */
  transporter: Pick<Transporter, 'sendMail'> | null;
  from: string;
  to: string;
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
    if (!options.transporter) {
      logger.warn('[CONTACT] Skipping contact mail send – mailer not configured.');
      res.redirect('/contact?error=true');
      return;
    }

    const submission = parseContactSubmission(req.body);
    if (!submission) {
      res.redirect('/contact?error=true');
      return;
    }

    const mailOptions = {
      from: options.from,
      to: options.to,
      replyTo: submission.email,
      subject: `Kontaktanfrage von ${submission.name}`,
      text: `Name: ${submission.name}\nE-Mail: ${submission.email}\nNachricht:\n${submission.message}`,
    };

    try {
      await options.transporter.sendMail(mailOptions);
      res.redirect('/contact?success=true');
    } catch (error) {
      logger.error('Error sending contact mail', { error });
      res.redirect('/contact?error=true');
    }
  });

  // Contact page
  router.get('/', (req: Request, res: Response) => {
    const query = req.query as Record<string, string>;
    const successMessage =
      query['success'] === 'true'
        ? 'Vielen Dank für Ihre Nachricht. Wir werden uns bald bei Ihnen melden.'
        : null;
    const errorMessage =
      query['error'] === 'true'
        ? 'Es gab ein Problem beim Senden Ihrer Nachricht. Bitte versuchen Sie es später erneut.'
        : null;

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
  transporter: defaultTransporter,
  from: CONTACT_USER,
  to: CONTACT_EMAIL,
});

export default router;
