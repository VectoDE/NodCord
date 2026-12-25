/**
 * Sample only - not imported or executed. Copy the shape into a real
 * module and adapt it; see CONTRIBUTING.md and docs/ for the rules
 * (English code/comments, user-facing text via the i18n catalogs).
 */

import type { Request, Response } from 'express';

export function getExample(_req: Request, res: Response): void {
  res.status(200).json({ ok: true });
}
