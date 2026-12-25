import express from 'express';
import type { Request, Response, NextFunction } from 'express';

import authMiddleware from '@/middlewares/authentication.middleware';
import logger from '@/services/logger.service';
import { translatorFromLocals } from '@/i18n';

const router = express.Router();

router.use(authMiddleware(false));
router.use((req: Request, res: Response, next: NextFunction) => {
  res.locals['user'] = req.user ?? null;
  next();
});

// Release maintenance with full information
router.get('/', (_req: Request, res: Response) => {
  try {
    res.render('pages/maintenance/maintenanceRelease', {
      title: translatorFromLocals(res.locals)('client.maintenance.releaseTitle'),
      description: translatorFromLocals(res.locals)('client.maintenance.releaseDescription'),
      startDate: '25. August 2024',
      startTime: '10:00 AM',
      endDate: '31. December 2024',
      endTime: '02:00 PM',
      discord: 'https://discord.gg/example',
      twitter: 'https://twitter.com/example',
      facebook: 'https://facebook.com/example',
      preview: translatorFromLocals(res.locals)('client.maintenance.releasePreview'),
      endDateTime: '2024-12-31T23:59:59',
    });
  } catch (error: any) {
    logger.error('Error rendering /maintenance-release', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: translatorFromLocals(res.locals)('client.error.title'),
      errormessage: translatorFromLocals(res.locals)('client.error.pageLoadFailed'),
      errorstatus: 500,
      errorstack: null,
    });
  }
});

export default router;
