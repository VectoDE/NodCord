import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import prisma from '@/client/lib/prisma';
import multer from 'multer';
import path from 'path';

import authMiddleware from '@/middlewares/authentication.middleware';
import roleMiddleware from '@/middlewares/role.middleware';
import logger from '@/services/logger.service';
import { logSafe } from '@/utils/logSafe.util';
import multerService from '@/services/multer.service';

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
// 📁 Multer Setup (Uploads)
// ------------------------------------------------------------
const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'files');
const upload = multerService.init(uploadDir, ['application/pdf', 'image/png', 'image/jpeg']);

// ------------------------------------------------------------
// 🧾 Dateien Übersicht
// ------------------------------------------------------------
router.get('/', async (_req: Request, res: Response) => {
  try {
    const files = await prisma.file.findMany({
      orderBy: { uploadedAt: 'desc' },
    });

    res.render('pages/dashboard/files/files', {
      files,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      errorstack: null,
      currentPage: 'files',
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
    });
  } catch (error: any) {
    logger.error('Error fetching file list', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: 'Fehler beim Laden der Dateien',
      errormessage: 'Ein interner Fehler ist aufgetreten. Bitte versuche es später erneut.',
      errorstatus: 500,
      errorstack: null,
    });
  }
});

// ------------------------------------------------------------
// ➕ Datei hochladen (Formular)
// ------------------------------------------------------------
router.get('/create', (_req: Request, res: Response) => {
  try {
    res.render('pages/dashboard/files/createFile', {
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      errorstack: null,
      currentPage: 'files',
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
    });
  } catch (error: any) {
    logger.error('Error rendering file upload form', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: 'Fehler beim Öffnen des Upload-Formulars',
      errormessage: 'Ein interner Fehler ist aufgetreten. Bitte versuche es später erneut.',
      errorstatus: 500,
      errorstack: null,
    });
  }
});

// ------------------------------------------------------------
// 📤 Datei hochladen (POST)
// ------------------------------------------------------------
router.post('/create', upload.single('file'), async (req: Request, res: Response) => {
  try {
    const file = req.file;
    if (!file) {
      throw new Error('Keine Datei hochgeladen.');
    }

    await prisma.file.create({
      data: {
        filename: file.filename,
        mimetype: file.mimetype,
        size: file.size,
        path: `/uploads/files/${file.filename}`,
      },
    });

    logger.info(`Datei ${logSafe(file.originalname)} wurde hochgeladen.`);
    res.redirect('/dashboard/files');
  } catch (error: any) {
    logger.error('Error uploading file', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: 'Fehler beim Hochladen der Datei',
      errormessage: 'Ein interner Fehler ist aufgetreten. Bitte versuche es später erneut.',
      errorstatus: 500,
      errorstack: null,
    });
  }
});

// ------------------------------------------------------------
// ✏️ Datei bearbeiten
// ------------------------------------------------------------
router.get('/update/:id', async (req: Request, res: Response) => {
  try {
    const fileId = (req.params as Record<string, string>)['id'];
    const file = await prisma.file.findUnique({
      where: { id: fileId ?? '' },
    });

    if (!file) {
      return res.status(404).render('pages/index/error', {
        logoImage: '/assets/img/logo.png',
        errortitle: 'Datei nicht gefunden',
        errormessage: 'Diese Datei existiert nicht.',
        errorstatus: 404,
      });
    }

    res.render('pages/dashboard/files/editFile', {
      file,
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      errorstack: null,
      currentPage: 'files',
      api: {
        https: process.env['API_HTTPS'],
        baseURL: process.env['API_BASE_URL'],
        port: process.env['API_PORT'],
      },
    });
  } catch (error: any) {
    logger.error('Error loading file edit view', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: 'Fehler beim Laden der Datei',
      errormessage: 'Ein interner Fehler ist aufgetreten. Bitte versuche es später erneut.',
      errorstatus: 500,
      errorstack: null,
    });
  }
});

// ------------------------------------------------------------
// 🗑️ Datei löschen
// ------------------------------------------------------------
router.get('/delete/:id', async (req: Request, res: Response) => {
  try {
    const fileId = (req.params as Record<string, string>)['id'];
    const file = await prisma.file.findUnique({ where: { id: fileId ?? '' } });

    if (!file) {
      return res.status(404).render('pages/index/error', {
        logoImage: '/assets/img/logo.png',
        errortitle: 'Datei nicht gefunden',
        errormessage: 'Diese Datei existiert nicht oder wurde bereits gelöscht.',
        errorstatus: 404,
      });
    }

    await prisma.file.delete({ where: { id: fileId ?? '' } });

    logger.info(`Datei ${file.filename} wurde gelöscht.`);
    res.redirect('/dashboard/files');
  } catch (error: any) {
    logger.error('Error deleting file', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: 'Fehler beim Löschen der Datei',
      errormessage: 'Ein interner Fehler ist aufgetreten. Bitte versuche es später erneut.',
      errorstatus: 500,
      errorstack: null,
    });
  }
});

export default router;
