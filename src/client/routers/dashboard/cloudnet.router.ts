import express from 'express';
import type { Request, Response, NextFunction } from 'express';

import authMiddleware from '@/middlewares/authentication.middleware';
import roleMiddleware from '@/middlewares/role.middleware';
import logger from '@/services/logger.service';
import monitorService from '@/services/monitor.service';
import pm2Service from '@/services/pm2.service';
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
// ☁️ CloudNet services overview
// ------------------------------------------------------------
router.get('/', async (req: Request, res: Response) => {
  try {
    // Holen von aktuellen CloudNet-Infos (z. B. aus monitorService)
    const cloudnetStatus = await monitorService.getCloudNetStatus();
    const monitor = await monitorService.getStatusSummary(req.app);
    const processes = await pm2Service.listProcesses();

    res.render('pages/dashboard/cloudnet/overviewCloudNet', {
      cloudnetStatus,
      monitor,
      processes,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
      errorstack: null,
      currentPage: 'cloudnet',
    });
  } catch (error: any) {
    logger.error('Error loading CloudNet overview', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: dashboardErrorText(
        res,
        'client.dashboard.error.load',
        'client.dashboard.resource.cloudnet',
      ),
      errormessage: dashboardErrorText(res, 'client.error.internalRetry'),
      errorstatus: 500,
      errorstack: null,
    });
  }
});

// ------------------------------------------------------------
// ⚙️ Show CloudNet services
// ------------------------------------------------------------
router.get('/nodes', async (req: Request, res: Response) => {
  try {
    const cloudnetNodes = await monitorService.getCloudNetNodes();
    const monitor = await monitorService.getStatusSummary(req.app);

    res.render('pages/dashboard/cloudnet/nodes', {
      nodes: cloudnetNodes,
      monitor,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
      errorstack: null,
      currentPage: 'cloudnet-nodes',
    });
  } catch (error: any) {
    logger.error('Error loading CloudNet nodes', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: dashboardErrorText(
        res,
        'client.dashboard.error.load',
        'client.dashboard.resource.cloudnet',
      ),
      errormessage: dashboardErrorText(res, 'client.error.internalRetry'),
      errorstatus: 500,
      errorstack: null,
    });
  }
});

// ------------------------------------------------------------
// 🧩 Show CloudNet services
// ------------------------------------------------------------
router.get('/services', async (req: Request, res: Response) => {
  try {
    const cloudnetServices = await monitorService.getCloudNetServices();
    const monitor = await monitorService.getStatusSummary(req.app);

    res.render('pages/dashboard/cloudnet/services', {
      services: cloudnetServices,
      monitor,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
      errorstack: null,
      currentPage: 'cloudnet-services',
    });
  } catch (error: any) {
    logger.error('Error loading CloudNet services', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: dashboardErrorText(
        res,
        'client.dashboard.error.load',
        'client.dashboard.resource.cloudnet',
      ),
      errormessage: dashboardErrorText(res, 'client.error.internalRetry'),
      errorstatus: 500,
      errorstack: null,
    });
  }
});

// ------------------------------------------------------------
// 🔍 CloudNet Service Details
// ------------------------------------------------------------
router.get('/services/:name', async (req: Request, res: Response) => {
  try {
    const { name: serviceName } = req.params as { name?: string };
    if (!serviceName) {
      return res.status(400).render('pages/index/error', {
        logoImage: '/assets/img/logo.png',
        errortitle: dashboardErrorText(res, 'client.error.invalidRequest'),
        errormessage: dashboardErrorText(res, 'client.dashboard.error.cloudnetServiceNameMissing'),
        errorstatus: 400,
      });
    }

    const serviceDetails = await monitorService.getCloudNetServiceByName(serviceName);

    if (!serviceDetails) {
      return res.status(404).render('pages/index/error', {
        logoImage: '/assets/img/logo.png',
        errortitle: dashboardErrorText(
          res,
          'client.dashboard.error.notFoundTitle',
          'client.dashboard.resource.cloudnet',
        ),
        errormessage: dashboardErrorText(
          res,
          'client.dashboard.error.cloudnetServiceNotFound',
          undefined,
          { name: serviceName },
        ),
        errorstatus: 404,
      });
    }

    res.render('pages/dashboard/cloudnet/serviceDetails', {
      service: serviceDetails,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
      errorstack: null,
      currentPage: 'cloudnet-services',
    });
  } catch (error: any) {
    logger.error('Error loading CloudNet service details', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: dashboardErrorText(
        res,
        'client.dashboard.error.load',
        'client.dashboard.resource.cloudnet',
      ),
      errormessage: dashboardErrorText(res, 'client.error.internalRetry'),
      errorstatus: 500,
      errorstack: null,
    });
  }
});

export default router;
