/**
 * Sample only - not imported or executed. Copy the shape into a real
 * module and adapt it; see CONTRIBUTING.md and docs/ for the rules
 * (English code/comments, user-facing text via the i18n catalogs).
 */

import { Router } from 'express';

const router = Router();

router.get('/example', (_req, res) => {
  res.status(200).json({ ok: true });
});

export default router;
