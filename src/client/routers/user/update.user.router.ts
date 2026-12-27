import { randomUUID } from 'crypto';

import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import prisma from '@/client/lib/prisma';
import logger from '@/services/logger.service';
import { sanitizeUploadBaseName } from '@/services/multer.service';

const router = express.Router();

const ALLOWED_EXTENSIONS = ['.jpeg', '.jpg', '.png', '.gif', '.webp'];
const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_PROFILE_PICTURE_SIZE = 5 * 1024 * 1024; // 5 MB

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, 'public/uploads/profilePictures/'),
  filename: (req, file, cb) => {
    const username = sanitizeUploadBaseName(req.user?.username ?? 'unknown');
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${username}-${randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_PROFILE_PICTURE_SIZE, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED_EXTENSIONS.includes(ext) && ALLOWED_MIMES.includes(file.mimetype)) {
      cb(null, true);
      return;
    }
    cb(new Error('Invalid file type. Only image formats allowed.'));
  },
});

/**
 * Authentication and ownership are verified before multer writes anything:
 * an unauthenticated or foreign request must never reach the disk.
 */
export function requireOwnProfile(req: Request, res: Response, next: NextFunction): void {
  const username = (req.params as Record<string, string>)['username'];
  const currentUser = req.user;
  const isAuthenticated = res.locals['isAuthenticated'] ?? false;

  if (!isAuthenticated || !currentUser) {
    res.redirect('/login');
    return;
  }
  if (currentUser.username !== username) {
    res.status(403).render('pages/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: 'Access Denied',
      errormessage: 'You are not authorized to edit this profile.',
      errorstatus: 403,
    });
    return;
  }
  next();
}

function uploadProfilePicture(req: Request, res: Response, next: NextFunction): void {
  upload.single('profilePicture')(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError || err instanceof Error) {
      res.status(400).render('pages/error', {
        logoImage: '/assets/img/logo.png',
        errortitle: 'Upload Failed',
        errormessage:
          'The profile picture could not be uploaded. Only images up to 5 MB are allowed.',
        errorstatus: 400,
      });
      return;
    }
    next();
  });
}

router.post(
  '/:username/edit',
  requireOwnProfile,
  uploadProfilePicture,
  async (req: Request, res: Response) => {
    const username = (req.params as Record<string, string>)['username'];
    const currentUser = req.user;

    try {
      const user = await prisma.user.findUnique({ where: { username: username ?? '' } });
      if (!user || !currentUser || user.id !== currentUser.id)
        return res.status(403).render('pages/error', {
          logoImage: '/assets/img/logo.png',
          errortitle: 'Access Denied',
          errormessage: 'You are not authorized to edit this profile.',
          errorstatus: 403,
        });

      const { fullname, email, bio } = req.body as Record<string, string>;
      const profilePicture = req.file
        ? `/uploads/profilePictures/${req.file.filename}`
        : user.profilePicture;

      await prisma.user.update({
        where: { username: username ?? '' },
        data: {
          ...(fullname !== undefined ? { fullname } : {}),
          ...(email !== undefined ? { email } : {}),
          ...(bio !== undefined ? { bio } : {}),
          profilePicture,
        },
      });

      res.redirect(`/user/${username}`);
    } catch (error: any) {
      logger.error('Error updating user profile', { error });
      res.status(500).render('pages/error', {
        logoImage: '/assets/img/logo.png',
        errortitle: 'Internal Server Error',
        errormessage: 'An unexpected error occurred while updating the user profile.',
        errorstatus: 500,
        errorstack: null,
        currentUser,
      });
    }
  },
);

export default router;
