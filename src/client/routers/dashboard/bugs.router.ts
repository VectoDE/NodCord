import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import prisma from '@/client/lib/prisma';

import authMiddleware from '@/middlewares/authentication.middleware';
import roleMiddleware from '@/middlewares/role.middleware';
import logger from '@/services/logger.service';
import { dashboardErrorText } from './dashboardErrorText';

const router = express.Router();

// ------------------------------------------------------------
// Middleware
// ------------------------------------------------------------
router.use(authMiddleware(true));
router.use(roleMiddleware(['admin', 'moderator']));

router.use((req: Request, res: Response, next: NextFunction) => {
  res.locals['user'] = req.user ?? null;
  next();
});

// ------------------------------------------------------------
// Bugs overview
// ------------------------------------------------------------
router.get('/', async (_req: Request, res: Response) => {
  try {
    const bugs = await prisma.bug.findMany({
      orderBy: { createdAt: 'desc' },
      include: { project: true },
    });

    res.render('pages/dashboard/bugs/bugs', {
      bugs,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      errorstack: null,
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
      currentPage: 'bugs',
    });
  } catch (error: any) {
    logger.error('Error fetching bugs for dashboard', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: dashboardErrorText(
        res,
        'client.dashboard.error.load',
        'client.dashboard.resource.bugs',
      ),
      errormessage: dashboardErrorText(res, 'client.error.internalRetry'),
      errorstatus: 500,
      errorstack: null,
    });
  }
});

// ------------------------------------------------------------
// Create bug
// ------------------------------------------------------------
router.get('/create', async (_req: Request, res: Response) => {
  try {
    const projects = await prisma.project.findMany({
      orderBy: { createdDate: 'desc' },
    });

    res.render('pages/dashboard/bugs/createBug', {
      projects,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      errorstack: null,
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
      currentPage: 'bugs',
    });
  } catch (error: any) {
    logger.error('Error rendering create bug form', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: dashboardErrorText(
        res,
        'client.dashboard.error.load',
        'client.dashboard.resource.bugs',
      ),
      errormessage: dashboardErrorText(res, 'client.error.internalRetry'),
      errorstatus: 500,
      errorstack: null,
    });
  }
});

// ------------------------------------------------------------
// Edit entry
// ------------------------------------------------------------
router.get('/update/:id', async (req: Request, res: Response) => {
  try {
    const bugId = (req.params as Record<string, string>)['id'];

    const bug = await prisma.bug.findUnique({
      where: { id: bugId ?? '' },
      include: { project: true },
    });

    if (!bug) {
      return res.status(404).render('pages/index/error', {
        logoImage: '/assets/img/logo.png',
        errortitle: dashboardErrorText(
          res,
          'client.dashboard.error.notFoundTitle',
          'client.dashboard.resource.bugs',
        ),
        errormessage: dashboardErrorText(res, 'client.dashboard.error.bugNotFound'),
        errorstatus: 404,
      });
    }

    res.render('pages/dashboard/bugs/editBug', {
      bug,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      errorstack: null,
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
      currentPage: 'bugs',
    });
  } catch (error: any) {
    logger.error('Error rendering edit bug form', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: dashboardErrorText(
        res,
        'client.dashboard.error.load',
        'client.dashboard.resource.bugs',
      ),
      errormessage: dashboardErrorText(res, 'client.error.internalRetry'),
      errorstatus: 500,
      errorstack: null,
    });
  }
});

// ------------------------------------------------------------
// Delete entry / archive
// ------------------------------------------------------------
router.get('/delete/:id', async (req: Request, res: Response) => {
  try {
    const bugId = (req.params as Record<string, string>)['id'];
    const bug = await prisma.bug.findUnique({ where: { id: bugId ?? '' } });

    if (!bug) {
      return res.status(404).render('pages/index/error', {
        logoImage: '/assets/img/logo.png',
        errortitle: dashboardErrorText(
          res,
          'client.dashboard.error.notFoundTitle',
          'client.dashboard.resource.bugs',
        ),
        errormessage: dashboardErrorText(res, 'client.dashboard.error.notFoundMessage'),
        errorstatus: 404,
      });
    }

    await prisma.bug.update({
      where: { id: bugId ?? '' },
      data: { status: 'CLOSED' },
    });

    logger.info(`Bug '${bug.title}' wurde archiviert.`);
    res.redirect('/dashboard/bugs');
  } catch (error: any) {
    logger.error('Error deleting bug', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: dashboardErrorText(
        res,
        'client.dashboard.error.delete',
        'client.dashboard.resource.bugs',
      ),
      errormessage: dashboardErrorText(res, 'client.error.internalRetry'),
      errorstatus: 500,
      errorstack: null,
    });
  }
});

export default router;
