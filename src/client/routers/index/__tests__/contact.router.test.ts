import express from 'express';
import nodemailer from 'nodemailer';
import request from 'supertest';

import { createContactRouter, parseContactSubmission } from '../contact.router';

/**
 * Kontaktformular mit echtem nodemailer (Stream-Transport statt SMTP):
 * belegt die nodemailer-10-API (createTransport/sendMail) ohne
 * Staging-Konto (#117). Der Versand ueber ein echtes SMTP-Testkonto
 * auf Staging bleibt eine Inhaber-Pruefung.
 */
describe('contact router (#117)', () => {
  function appWith(transporter: Parameters<typeof createContactRouter>[0]['transporter']) {
    const app = express();
    app.use(express.urlencoded({ extended: false }));
    app.use(
      '/contact',
      createContactRouter({ transporter, from: 'form@example.test', to: 'team@example.test' }),
    );
    return app;
  }

  it('sends a valid submission through nodemailer and redirects to success', async () => {
    const sent: string[] = [];
    const transporter = nodemailer.createTransport({
      streamTransport: true,
      newline: 'unix',
      buffer: true,
    });
    const original = transporter.sendMail.bind(transporter);
    transporter.sendMail = async (options) => {
      const info = await original(options);
      sent.push(String((info as { message?: unknown }).message ?? ''));
      return info;
    };

    const response = await request(appWith(transporter))
      .post('/contact')
      .type('form')
      .send({ name: 'Ada', email: 'ada@example.test', message: 'Hallo Team' });

    expect(response.status).toBe(302);
    expect(response.headers['location']).toBe('/contact?success=true');
    expect(sent).toHaveLength(1);
    expect(sent[0]).toContain('Subject: Kontaktanfrage von Ada');
    expect(sent[0]).toContain('Reply-To: ada@example.test');
    expect(sent[0]).toContain('Hallo Team');
  });

  it('rejects invalid submissions without sending', async () => {
    const sendMail = jest.fn(async () => ({}));
    const app = appWith({ sendMail } as never);
    for (const body of [
      { name: '', email: 'ada@example.test', message: 'x' },
      { name: 'Ada', email: 'not-an-email', message: 'x' },
      { name: 'Ada', email: 'ada@example.test', message: '' },
      { name: 'Ada', email: 'ada@example.test' },
    ]) {
      const response = await request(app).post('/contact').type('form').send(body);
      expect(response.headers['location']).toBe('/contact?error=true');
    }
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('strips line breaks from the name (no header injection)', () => {
    expect(
      parseContactSubmission({
        name: 'Ada\r\nBcc: evil@example.test',
        email: 'ada@example.test',
        message: 'hi',
      })?.name,
    ).toBe('Ada Bcc: evil@example.test');
  });

  it('redirects with error when no transporter is configured', async () => {
    const response = await request(appWith(null))
      .post('/contact')
      .type('form')
      .send({ name: 'Ada', email: 'ada@example.test', message: 'hi' });
    expect(response.headers['location']).toBe('/contact?error=true');
  });
});
