import { Router } from 'express';

import {
  listBetaKeys,
  createBetaKey,
  updateBetaKey,
  deleteBetaKey,
  getBetaSystem,
  updateBetaSystem,
} from '@/api/controllers/beta.controller';
import { routerLimiter } from '@/middlewares/httpRateLimit.middleware';
import { requireAuth } from '@/middlewares/authentication.middleware';
import { requireAnyRole } from '@/middlewares/role.middleware';

const router = Router();

router.use(routerLimiter);
// Beta-Schluessel und globale Beta-Einstellungen sind Verwaltungsdaten:
// wie im Dashboard nur fuer Admins (Review zu #152).
router.use(requireAuth(), requireAnyRole(['admin']));

router.get('/keys', listBetaKeys);
router.post('/keys', createBetaKey);
router.patch('/keys/:id', updateBetaKey);
router.delete('/keys/:id', deleteBetaKey);

router.get('/system', getBetaSystem);
router.patch('/system', updateBetaSystem);

export default router;
