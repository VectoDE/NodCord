import express from 'express';
import type { Request, Response, NextFunction } from 'express';

import authMiddleware from '@/middlewares/authentication.middleware';
import roleMiddleware from '@/middlewares/role.middleware';
import monitorService from '@/services/monitor.service';
import pm2Service from '@/services/pm2.service';
import logger from '@/services/logger.service';
import { dashboardErrorText } from './dashboardErrorText';

const router = express.Router();

// ------------------------------------------------------------
// Middlewares
// ------------------------------------------------------------
router.use(authMiddleware(true));
router.use(roleMiddleware(['admin', 'moderator']));

router.use((req: Request, res: Response, next: NextFunction) => {
  res.locals['user'] = req.user ?? null;
  next();
});

// ------------------------------------------------------------
// 🖥️ Client System Overview
// ------------------------------------------------------------
router.get('/', async (req: Request, res: Response) => {
  try {
    const monitor = await monitorService.getStatusSummary(req.app);
    const processes = await pm2Service.listProcesses();

    res.render('pages/dashboard/client/overviewClient', {
      monitor,
      processes,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      errorstack: null,
      currentPage: 'client',
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
    });
  } catch (error: any) {
    logger.error('Error fetching client overview data', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: dashboardErrorText(
        res,
        'client.dashboard.error.load',
        'client.dashboard.resource.client',
      ),
      errormessage: dashboardErrorText(res, 'client.error.internalRetry'),
      errorstatus: 500,
      errorstack: null,
    });
  }
});

// ------------------------------------------------------------
// ⚙️ Client Status / Details
// ------------------------------------------------------------
router.get('/status', async (req: Request, res: Response) => {
  try {
    const monitor = await monitorService.getStatusSummary(req.app);
    const processes = await pm2Service.listProcesses();

    res.render('pages/dashboard/client/clientStatus', {
      monitor,
      processes,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      currentPage: 'client-status',
      errorstack: null,
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
    });
  } catch (error: any) {
    logger.error('Error fetching client status', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: 'Client Status Error',
      errormessage: dashboardErrorText(res, 'client.error.internalRetry'),
      errorstatus: 500,
      errorstack: null,
    });
  }
});

// ------------------------------------------------------------
// 🧩 PM2 Prozessdetails
// ------------------------------------------------------------
router.get('/processes', async (_req: Request, res: Response) => {
  try {
    const processes = await pm2Service.listProcesses();

    res.render('pages/dashboard/client/processes', {
      processes,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      currentPage: 'client-processes',
      errorstack: null,
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
    });
  } catch (error: any) {
    logger.error('Error fetching PM2 processes', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: dashboardErrorText(
        res,
        'client.dashboard.error.load',
        'client.dashboard.resource.client',
      ),
      errormessage: dashboardErrorText(res, 'client.error.internalRetry'),
      errorstatus: 500,
      errorstack: null,
    });
  }
});

export default router;
