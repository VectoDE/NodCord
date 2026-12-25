/**
 * Sample only - not imported or executed. Copy the shape into a real
 * module and adapt it; see CONTRIBUTING.md and docs/ for the rules
 * (English code/comments, user-facing text via the i18n catalogs).
 */

import type { NextFunction, Request, Response } from 'express';

export function exampleMiddleware(_req: Request, _res: Response, next: NextFunction): void {
  next();
}
