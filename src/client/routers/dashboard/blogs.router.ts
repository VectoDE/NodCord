import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import prisma from '@/client/lib/prisma';

import authMiddleware from '@/middlewares/authentication.middleware';
import roleMiddleware from '@/middlewares/role.middleware';
import logger from '@/services/logger.service';
import { dashboardErrorText } from './dashboardErrorText';

const router = express.Router();

// ------------------------------------------------------------
// Middlewares
// ------------------------------------------------------------
router.use(authMiddleware(true));
router.use(roleMiddleware(['admin']));

router.use((req: Request, res: Response, next: NextFunction) => {
  res.locals['user'] = req.user ?? null;
  next();
});

// ------------------------------------------------------------
// Blogs overview
// ------------------------------------------------------------
router.get('/', async (_req: Request, res: Response) => {
  try {
    const blogs = await prisma.blog.findMany({
      where: { isArchived: false },
      orderBy: { createdAt: 'desc' },
      include: { tagRecords: true, metadataRecords: true, project: true },
    });

    res.render('pages/dashboard/blogs/blogs', {
      blogs,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      errorstack: null,
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
      currentPage: 'blogs',
    });
  } catch (error: any) {
    logger.error('Error fetching blogs for dashboard', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: dashboardErrorText(
        res,
        'client.dashboard.error.load',
        'client.dashboard.resource.blogs',
      ),
      errormessage: dashboardErrorText(res, 'client.error.internalRetry'),
      errorstatus: 500,
      errorstack: null,
    });
  }
});

// ------------------------------------------------------------
// Create blog
// ------------------------------------------------------------
router.get('/create', async (_req: Request, res: Response) => {
  try {
    const projects = await prisma.project.findMany({
      orderBy: { createdDate: 'desc' },
    });

    res.render('pages/dashboard/blogs/createBlog', {
      projects,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      errorstack: null,
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
      currentPage: 'blogs',
    });
  } catch (error: any) {
    logger.error('Error rendering create blog form', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: dashboardErrorText(
        res,
        'client.dashboard.error.load',
        'client.dashboard.resource.blogs',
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
    const blogId = (req.params as Record<string, string>)['id'];

    const blog = await prisma.blog.findUnique({
      where: { id: blogId ?? '' },
      include: { tagRecords: true, metadataRecords: true, project: true },
    });

    if (!blog) {
      return res.status(404).render('pages/index/error', {
        logoImage: '/assets/img/logo.png',
        errortitle: dashboardErrorText(
          res,
          'client.dashboard.error.notFoundTitle',
          'client.dashboard.resource.blogs',
        ),
        errormessage: dashboardErrorText(res, 'client.dashboard.error.blogNotFound'),
        errorstatus: 404,
      });
    }

    res.render('pages/dashboard/blogs/editBlog', {
      blog,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      errorstack: null,
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
      currentPage: 'blogs',
    });
  } catch (error: any) {
    logger.error('Error rendering edit blog form', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: dashboardErrorText(
        res,
        'client.dashboard.error.form',
        'client.dashboard.resource.blogs',
      ),
      errormessage: dashboardErrorText(res, 'client.error.internalRetry'),
      errorstatus: 500,
      errorstack: null,
    });
  }
});

// ------------------------------------------------------------
// Delete entry
// ------------------------------------------------------------
router.get('/delete/:id', async (req: Request, res: Response) => {
  try {
    const blogId = (req.params as Record<string, string>)['id'];
    const blog = await prisma.blog.findUnique({ where: { id: blogId ?? '' } });

    if (!blog) {
      return res.status(404).render('pages/index/error', {
        logoImage: '/assets/img/logo.png',
        errortitle: dashboardErrorText(
          res,
          'client.dashboard.error.notFoundTitle',
          'client.dashboard.resource.blogs',
        ),
        errormessage: dashboardErrorText(res, 'client.dashboard.error.notFoundMessage'),
        errorstatus: 404,
      });
    }

    await prisma.blog.update({
      where: { id: blogId ?? '' },
      data: { isArchived: true, deletedAt: new Date() },
    });

    logger.info(`Blog '${blog.title}' wurde archiviert.`);
    res.redirect('/dashboard/blogs');
  } catch (error: any) {
    logger.error('Error deleting blog', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: dashboardErrorText(
        res,
        'client.dashboard.error.delete',
        'client.dashboard.resource.blogs',
      ),
      errormessage: dashboardErrorText(res, 'client.error.internalRetry'),
      errorstatus: 500,
      errorstack: null,
    });
  }
});

export default router;
