import express from 'express';
import type { Request, Response } from 'express';
import prisma from '@/client/lib/prisma';
import logger from '@/services/logger.service';
import { translatorFromLocals } from '@/i18n';

const router = express.Router();

// Blog Overview
router.get('/', async (_req: Request, res: Response) => {
  try {
    const blogs = await prisma.blog.findMany({
      where: { isArchived: false },
      orderBy: { createdAt: 'desc' },
      include: { tagRecords: true, metadataRecords: true },
    });
    res.render('pages/index/blog', {
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      blogs,
      errorstack: null,
    });
  } catch (error: any) {
    logger.error('Error fetching blog posts', { error });
    res.status(500).render('pages/index/blog', {
      blogs: [],
      logoImage: '/assets/img/logo.png',
      errorstack: null,
    });
  }
});

// Blog Details
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const blogId = (req.params as Record<string, string>)['id'];
    const blog = await prisma.blog.findUnique({
      where: { id: blogId ?? '' },
      include: { comments: true, tagRecords: true, metadataRecords: true },
    });

    if (!blog) {
      return res.status(404).render('pages/index/blogPost', {
        blog: null,
        logoImage: '/assets/img/logo.png',
        errorstack: translatorFromLocals(res.locals)('client.error.blogPostNotFound'),
      });
    }

    res.render('pages/index/blogPost', {
      blog,
      logoImage: '/assets/img/logo.png',
      errorstack: null,
    });
  } catch (error: any) {
    logger.error('Error fetching blog post', { error });
    res.status(500).render('pages/index/blogPost', {
      blog: null,
      logoImage: '/assets/img/logo.png',
      errorstack: translatorFromLocals(res.locals)('client.error.blogPostLoadFailed'),
    });
  }
});

export default router;
