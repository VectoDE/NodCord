/**
 * Ordered seed orchestration.
 * Kept free of database imports so the ordering and failure behaviour can
 * be unit tested without a database connection. The entry point wires the
 * real seed functions in the order roles, users, bot settings: roles and
 * users are the core accounts, bot settings carry the dynamic defaults
 * that the bot, API and dashboard read at runtime.
 */

export type SeedStep = {
  name: string;
  run: () => Promise<void>;
};

export async function runSeeds(steps: ReadonlyArray<SeedStep>): Promise<void> {
  for (const step of steps) {
    await step.run();
  }
}
