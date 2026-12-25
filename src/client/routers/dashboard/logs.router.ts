import express from 'express';
import type { Request, Response, NextFunction } from 'express';

import authMiddleware from '@/middlewares/authentication.middleware';
import roleMiddleware from '@/middlewares/role.middleware';
import logger, { type LogEntry } from '@/services/logger.service';
import { dashboardErrorText } from './dashboardErrorText';

const router = express.Router();

// ------------------------------------------------------------
// Middleware Setup
// ------------------------------------------------------------
router.use(authMiddleware(true));
router.use(roleMiddleware(['admin']));

router.use((req: Request, res: Response, next: NextFunction) => {
  res.locals['user'] = req.user ?? null;
  next();
});

function buildFallbackLogs(): LogEntry[] {
  return [
    {
      id: 'fallback',
      timestamp: new Date().toISOString(),
      level: 'info',
      message: 'No log data available. Configure external logging to populate this view.',
      file: 'system',
    },
  ];
}

// ------------------------------------------------------------
// Logs Overview
// ------------------------------------------------------------
router.get('/', async (_req: Request, res: Response) => {
  try {
    const logs = await logger.getRecentLogs(100);
    const formattedLogs = logs.length > 0 ? logs : buildFallbackLogs();

    res.render('pages/dashboard/logging/logs', {
      logs: formattedLogs,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      currentPage: 'logs',
      errorstack: null,
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
    });
  } catch (error: unknown) {
    logger.error('Error fetching logs', { error });
    const message = 'Failed to load logs.';
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: dashboardErrorText(
        res,
        'client.dashboard.error.load',
        'client.dashboard.resource.logs',
      ),
      errormessage: message,
      errorstatus: 500,
      errorstack: null,
    });
  }
});

// ------------------------------------------------------------
// Log Detail View
// ------------------------------------------------------------
router.get('/:logId', async (req: Request, res: Response) => {
  try {
    const { logId } = req.params as { logId: string };
    const logs = await logger.getRecentLogs(200);
    const selectedLog = logs.find((log) => log.id === logId);

    if (!selectedLog) {
      return res.status(404).render('pages/index/error', {
        logoImage: '/assets/img/logo.png',
        errortitle: dashboardErrorText(
          res,
          'client.dashboard.error.notFoundTitle',
          'client.dashboard.resource.logs',
        ),
        errormessage: dashboardErrorText(res, 'client.dashboard.error.logNotFound'),
        errorstatus: 404,
      });
    }

    res.render('pages/dashboard/logging/logDetail', {
      log: selectedLog,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      currentPage: 'logs',
      errorstack: null,
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
    });
  } catch (error: unknown) {
    logger.error('Error fetching log detail', { error });
    const message = 'Failed to fetch log detail.';
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: dashboardErrorText(
        res,
        'client.dashboard.error.load',
        'client.dashboard.resource.logs',
      ),
      errormessage: message,
      errorstatus: 500,
      errorstack: null,
    });
  }
});

// ------------------------------------------------------------
// Clear Logs
// ------------------------------------------------------------
router.get('/clear/all', async (_req: Request, res: Response) => {
  try {
    await logger.clearLogs();
    logger.info('All logs were deleted manually.');

    res.redirect('/dashboard/logs');
  } catch (error: unknown) {
    logger.error('Error clearing logs', { error });
    const message = 'Failed to clear logs.';
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: dashboardErrorText(
        res,
        'client.dashboard.error.delete',
        'client.dashboard.resource.logs',
      ),
      errormessage: message,
      errorstatus: 500,
      errorstack: null,
    });
  }
});

export default router;
