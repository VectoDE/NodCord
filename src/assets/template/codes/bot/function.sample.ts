/**
 * Sample only - not imported or executed. Copy the shape into a real
 * module and adapt it; see CONTRIBUTING.md and docs/ for the rules
 * (English code/comments, user-facing text via the i18n catalogs).
 */

/** Pure helper example: keep side effects in services, not helpers. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
