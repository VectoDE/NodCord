import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import authMiddleware from '@/middlewares/authentication.middleware';
import logger from '@/services/logger.service';

const router = express.Router();

router.use(authMiddleware(false));
router.use((req: Request, res: Response, next: NextFunction) => {
  res.locals['user'] = req.user ?? null;
  next();
});

// /legal/terms-of-service
router.get('/', (req: Request, res: Response) => {
  try {
    const currentUser = req.user;
    res.render('pages/legal/termsOfService', {
      isAuthenticated: res.locals['isAuthenticated'] ?? false,
      logoImage: '/assets/img/logo.png',
      errorstack: null,
      currentUser,
    });
  } catch (error: any) {
    logger.error('Error rendering /legal/terms-of-service', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: 'Fehler',
      errormessage: 'Fehler beim Laden der Nutzungsbedingungen',
      errorstack: null,
    });
  }
});

export default router;
