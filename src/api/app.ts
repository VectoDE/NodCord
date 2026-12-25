import cookieParser from 'cookie-parser';
import express, { type RequestHandler } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import helmet from 'helmet';
import http from 'node:http';
import passport from 'passport';
import swaggerUi from 'swagger-ui-express';

import { compressionMiddleware } from '@/middlewares/compression.middleware';
import { csrfIssueToken, csrfVerify, sendCsrfToken } from '@/middlewares/csrf.middleware';
import { resolveTrustProxyHops } from '@/utils/trustProxy.util';
import { routerLimiter } from '@/middlewares/httpRateLimit.middleware';
import { loggingMiddleware } from '@/middlewares/logging.middleware';
import { securityHeaderMiddleware } from '@/middlewares/securityHeader.middleware';
import { initAuthentication, requireAuth } from '@/middlewares/authentication.middleware';
import { initPassport } from '@/configs/passport.config';
import prisma from '@/services/prisma.service';
import { requireAnyRole } from '@/middlewares/role.middleware';
import { requireApiKey } from '@/middlewares/apiKeyMiddleware';
import { startMonitor } from '@/services/monitor.service';
import { prismaApiKeyStore } from '@/services/apiKey.service';
import logger from '@/services/logger.service';
import { initSocketIOServer } from '@/services/socketio.service';
import { safeAsync } from '@/utils/async.util';
import { Once } from '@/utils/sync.util';
import { standardResponse } from '@/utils/response.util';
import crudRoutes from '@/api/routers/index';
import authenticationRouter from '@/api/routers/authentication.router';
import betaRouter from '@/api/routers/beta.router';
import controllingRouter from '@/api/routers/controlling.router';
import profileRouter from '@/api/routers/profile.router';
import { applyCorsAndRateLimits } from '@/api/pipeline';

import '@/configs/passport.config';

type RawBodyRequest = express.Request & { rawBody?: Buffer };

const app = express();
const initOnce = new Once<void>();

const isProd = process.env['NODE_ENV'] === 'production';

app.set('trust proxy', resolveTrustProxyHops());
app.disable('x-powered-by');

app.use(
  express.json({
    limit: '1mb',
    verify: (req, _res, buf) => {
      if (buf && buf.length > 0) {
        (req as RawBodyRequest).rawBody = Buffer.from(buf);
      }
    },
  }),
);
app.use(
  express.urlencoded({
    extended: true,
    verify: (req, _res, buf) => {
      if (buf && buf.length > 0) {
        (req as RawBodyRequest).rawBody = Buffer.from(buf);
      }
    },
  }),
);
app.use(cookieParser());

if (isProd) {
  app.use(helmet());
} else {
  app.use(helmet({ crossOriginEmbedderPolicy: false }));
}

app.use(loggingMiddleware());
// http://localhost:3000 nur außerhalb von Produktion (#116).
const apiCorsOrigins = isProd
  ? ['https://nodcord.hauknetz.de']
  : ['https://nodcord.hauknetz.de', 'http://localhost:3000'];
applyCorsAndRateLimits(app, {
  corsOrigins: apiCorsOrigins,
});
app.use(securityHeaderMiddleware());
app.use(compressionMiddleware({ minSize: 1024 }));
app.use(csrfIssueToken());
app.use(
  csrfVerify({
    exclude: [/^\/api\/v1\/payments\/webhook$/],
    trustedOrigins: apiCorsOrigins,
  }),
);
app.use(passport.initialize());

// Auth verdrahten (#108/#107): JWT-Strategie registrieren und Nutzer mit
// role + tenantId aus der DB laden (nicht nur aus dem Token), damit
// Rollen-/Tenant-Wechsel ohne neues Token wirken.
const loadAuthUser = async (id: string) => {
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, email: true, role: true, tenantId: true },
  });
  return user ? { ...user, role: String(user.role) } : null;
};
void initPassport(app, { getUserById: loadAuthUser }).catch((error: unknown) => {
  logger.error('[APP] initPassport failed', {
    error: error instanceof Error ? error.message : String(error),
  });
});
void initAuthentication(app, {
  getUserById: loadAuthUser,
  mountTokenRoutes: false,
}).catch((error: unknown) => {
  logger.error('[APP] initAuthentication failed', {
    error: error instanceof Error ? error.message : String(error),
  });
});

app.get('/api/v1/csrf-token', sendCsrfToken());

/**
 * Location of a documentation file in development and in the built app.
 * The build copies `docs/` into `dist/docs/`, so the deployed layout is
 * checked first.
 */
function resolveDocsFile(name: string): string {
  const distPath = path.join(process.cwd(), 'dist', 'docs', name);
  if (fs.existsSync(distPath)) return distPath;
  return path.join(process.cwd(), 'docs', name);
}

// API documentation (#39): served only to authenticated users (owner
// decision). Swagger UI parses the YAML in the browser, so the server needs
// no YAML dependency. The file is read once.
let openApiSpec: string | undefined;
app.get('/api/v1/openapi.yaml', requireAuth(), (_req, res) => {
  openApiSpec ??= fs.readFileSync(resolveDocsFile('openapi.yml'), 'utf8');
  res.type('application/yaml').send(openApiSpec);
});
app.use(
  '/api/v1/docs',
  requireAuth(),
  swaggerUi.serve,
  swaggerUi.setup(undefined, { swaggerOptions: { url: '/api/v1/openapi.yaml' } }),
);

const crudRoutePolicies: Record<string, () => RequestHandler[]> = {
  '/api/v1/api-keys': () => [requireAnyRole(['admin'])],
  // Bewerbungsweg (#107): Angemeldete duerfen sich bewerben (POST) und
  // den eigenen Status lesen (GET, Owner-Policy); Freischaltung und
  // Loeschung nur durch Admins. requireDeveloperProgram wuerde
  // Nicht-Mitglieder schon vor der Bewerbung aussperren.
  '/api/v1/developer-programs': () => [
    (req, res, next) => {
      if (req.method === 'POST' || req.method === 'GET') {
        next();
        return;
      }
      void requireAnyRole(['admin'])(req, res, next);
    },
  ],
  '/api/v1/logs': () => [requireAnyRole(['admin']), requireApiKey({ store: prismaApiKeyStore })],
  '/api/v1/roles': () => [requireAnyRole(['admin'])],
  '/api/v1/orders': () => [requireAnyRole(['admin', 'manager'])],
};

crudRoutes.forEach(({ path, router }) => {
  if (path === '/api/v1/payments') {
    app.use(path, router);
    return;
  }

  if (path === '/api/v1/ai') {
    app.use(path, requireApiKey({ rateLimit: true, store: prismaApiKeyStore }), router);
    return;
  }

  if (path === '/api/v1/afk') {
    app.use(path, requireApiKey({ rateLimit: true, store: prismaApiKeyStore }), router);
    return;
  }

  // Eigenes Router-Limit vor der Anmeldung: begrenzt auch Versuche mit
  // ungültigen Tokens (zusätzlich zum globalen Limit).
  const guards = crudRoutePolicies[path]?.() ?? [];
  app.use(path, routerLimiter, requireAuth(), ...guards, router);
});

// Feature-Router ohne CRUD-Factory (#88): Jeder Router bringt seine eigenen
// Limiter mit (routerLimiter bzw. authLimiter), die vor requireAuth() laufen.
// Die Pfade entsprechen den Routen in den Routern (/session, /discord, ...;
// /keys, /system; /summary, /liveness, ...; /).
app.use('/api/v1/auth', authenticationRouter);
app.use('/api/v1/beta', betaRouter);
app.use('/api/v1/controlling', controllingRouter);
app.use('/api/v1/profile', profileRouter);

// Monitoring-Routen (/system/*) registriert startMonitor() erst beim Start.
// Der Router hängt deshalb schon hier vor dem 404-Handler (#89).
export const monitorRouter = express.Router();
app.use(monitorRouter);

app.use((_req, res) => standardResponse(res, 404, { error: 'Not Found' }, 'Not Found'));

app.use(
  (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const msg = err instanceof Error ? err.message : String(err);
    logger.error('[GLOBAL ERROR]', { error: msg });
    // Interne Fehlermeldungen bleiben im Log und gehen nicht an den Client.
    return standardResponse(res, 500, { error: 'Internal Server Error' }, 'Internal Server Error');
  },
);

export const createServer = safeAsync(async () => {
  const PORT = Number(process.env['PORT'] ?? 8080);
  const ENV = process.env['NODE_ENV'] ?? 'development';

  const server = http.createServer(app);

  await initOnce.run(async () => {
    logger.info('[APP] Starting API Server...', { port: PORT, env: ENV });
    await startMonitor(monitorRouter, { routePrefix: '/system', protectMetrics: true });
  });

  await new Promise<void>((resolve) => server.listen(PORT, resolve));
  logger.info(`[APP] Listening on port ${PORT} [${ENV}]`);

  await initSocketIOServer(server);

  const shutdown = async (signal: string) => {
    logger.warn(`[APP] Received ${signal}, shutting down gracefully...`);
    await new Promise<void>((resolve) => server.close(() => resolve()));
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
});

export default app;
