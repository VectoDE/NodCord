import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import prisma from '@/client/lib/prisma';

import authMiddleware from '@/middlewares/authentication.middleware';
import roleMiddleware from '@/middlewares/role.middleware';
import logger from '@/services/logger.service';
import { dashboardErrorText } from './dashboardErrorText';

const router = express.Router();

// ------------------------------------------------------------
// Middleware Setup
// ------------------------------------------------------------
router.use(authMiddleware(true));
router.use(roleMiddleware(['admin', 'developer', 'release_manager']));

router.use((req: Request, res: Response, next: NextFunction) => {
  res.locals['user'] = req.user ?? null;
  next();
});

// ------------------------------------------------------------
// 🧾 Versions overview
// ------------------------------------------------------------
router.get('/', async (_req: Request, res: Response) => {
  try {
    const versions = await prisma.version.findMany({
      orderBy: { releasedAt: 'desc' },
      include: {
        versionTag: true,
        featureRecords: true,
        additionRecords: true,
        fixRecords: true,
        bugRecords: true,
        developerRecords: true,
      },
    });

    res.render('pages/dashboard/versions/versions', {
      versions,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      currentPage: 'versions',
      errorstack: null,
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
    });
  } catch (error: any) {
    logger.error('Error fetching versions', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: dashboardErrorText(
        res,
        'client.dashboard.error.load',
        'client.dashboard.resource.versions',
      ),
      errormessage: dashboardErrorText(res, 'client.error.internalRetry'),
      errorstatus: 500,
      errorstack: null,
    });
  }
});

// ------------------------------------------------------------
// ➕ Create new entry (form)
// ------------------------------------------------------------
router.get('/create', async (_req: Request, res: Response) => {
  try {
    const versionTags = await prisma.versionTag.findMany({
      select: { id: true, title: true },
      orderBy: { title: 'asc' },
    });

    res.render('pages/dashboard/versions/createVersion', {
      versionTags,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      currentPage: 'versions',
      errorstack: null,
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
    });
  } catch (error: any) {
    logger.error('Error rendering create version form', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: dashboardErrorText(
        res,
        'client.dashboard.error.form',
        'client.dashboard.resource.versions',
      ),
      errormessage: dashboardErrorText(res, 'client.error.internalRetry'),
      errorstatus: 500,
      errorstack: null,
    });
  }
});

// ------------------------------------------------------------
// ✏️ Edit entry
// ------------------------------------------------------------
router.get('/update/:id', async (req: Request, res: Response) => {
  try {
    const versionId = (req.params as Record<string, string>)['id'];
    const version = await prisma.version.findUnique({
      where: { id: versionId ?? '' },
      include: {
        versionTag: true,
        featureRecords: true,
        additionRecords: true,
        fixRecords: true,
        bugRecords: true,
        developerRecords: true,
      },
    });

    if (!version) {
      return res.status(404).render('pages/index/error', {
        logoImage: '/assets/img/logo.png',
        errortitle: dashboardErrorText(
          res,
          'client.dashboard.error.notFoundTitle',
          'client.dashboard.resource.versions',
        ),
        errormessage: dashboardErrorText(res, 'client.dashboard.error.notFoundMessage'),
        errorstatus: 404,
      });
    }

    const versionTags = await prisma.versionTag.findMany({
      select: { id: true, title: true },
    });

    res.render('pages/dashboard/versions/editVersion', {
      version,
      versionTags,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      currentPage: 'versions',
      errorstack: null,
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
    });
  } catch (error: any) {
    logger.error('Error loading version edit form', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: dashboardErrorText(
        res,
        'client.dashboard.error.load',
        'client.dashboard.resource.versions',
      ),
      errormessage: dashboardErrorText(res, 'client.error.internalRetry'),
      errorstatus: 500,
      errorstack: null,
    });
  }
});

// ------------------------------------------------------------
// 🗑️ Delete entry
// ------------------------------------------------------------
router.get('/delete/:id', async (req: Request, res: Response) => {
  try {
    const versionId = (req.params as Record<string, string>)['id'];
    const version = await prisma.version.findUnique({ where: { id: versionId ?? '' } });

    if (!version) {
      return res.status(404).render('pages/index/error', {
        logoImage: '/assets/img/logo.png',
        errortitle: dashboardErrorText(
          res,
          'client.dashboard.error.notFoundTitle',
          'client.dashboard.resource.versions',
        ),
        errormessage: dashboardErrorText(res, 'client.dashboard.error.notFoundOrDeletedMessage'),
        errorstatus: 404,
      });
    }

    await prisma.version.delete({ where: { id: versionId ?? '' } });
    logger.info(`Version "${version.title}" was deleted.`);
    res.redirect('/dashboard/versions');
  } catch (error: any) {
    logger.error('Error deleting version', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: dashboardErrorText(
        res,
        'client.dashboard.error.delete',
        'client.dashboard.resource.versions',
      ),
      errormessage: dashboardErrorText(res, 'client.error.internalRetry'),
      errorstatus: 500,
      errorstack: null,
    });
  }
});

// ------------------------------------------------------------
// 🏷️ Version Tags
// ------------------------------------------------------------
router.get('/tags', async (_req: Request, res: Response) => {
  try {
    const versionTags = await prisma.versionTag.findMany({
      orderBy: { createdAt: 'desc' },
      include: { versions: true },
    });

    res.render('pages/dashboard/versions/tags/versionTags', {
      versionTags,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      currentPage: 'versions/tags',
      errorstack: null,
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
    });
  } catch (error: any) {
    logger.error('Error fetching version tags', { error });
    res.status(500).send('Internal Server Error');
  }
});

// ------------------------------------------------------------
// 🧑‍💻 Developer overview (from VersionDeveloper)
// ------------------------------------------------------------
router.get('/developers', async (_req: Request, res: Response) => {
  try {
    const developers = await prisma.versionDeveloper.findMany({
      include: {
        version: { select: { id: true, title: true, releasedAt: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.render('pages/dashboard/versions/developers/versionDevelopers', {
      developers,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      currentPage: 'versions/developers',
      errorstack: null,
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
    });
  } catch (error: any) {
    logger.error('Error fetching version developers', { error });
    res.status(500).send('Internal Server Error');
  }
});

export default router;
