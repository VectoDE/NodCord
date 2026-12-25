/**
 * Sample only - not imported or executed. Copy the shape into a real
 * module and adapt it; see CONTRIBUTING.md and docs/ for the rules
 * (English code/comments, user-facing text via the i18n catalogs).
 */

import type { Message } from 'discord.js';

export const name = 'example';

export async function execute(message: Message, _args: string[]): Promise<void> {
  await message.reply('Example reply.');
}
