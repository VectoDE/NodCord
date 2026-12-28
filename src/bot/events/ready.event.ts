import { ActivityType, Events, type Client } from 'discord.js';

import logger from '@/services/logger.service';
import { secureRng } from '@/utils/secureRandom.util';
import { getTranslationConfig } from '@/services/translation.service';
import { startConsentRetentionJob } from '@/services/translationConsent.service';

import { rescheduleReminders } from '@/bot/services/guildFeatures.service';
import { v2Payload } from '@/bot/components/v2';
import type { BotEventModule, NodCordClient } from '@/bot/types';

const STATUS_ROTATION: Array<{ name: string; type: ActivityType }> = [
  { name: 'coming soon...', type: ActivityType.Watching },
  { name: 'Server Management', type: ActivityType.Playing },
  { name: 'Games for Users', type: ActivityType.Playing },
  { name: 'Support Feature', type: ActivityType.Listening },
  { name: '/help for helpmenu', type: ActivityType.Playing },
];

function logTranslationStatus(): void {
  const translation = getTranslationConfig();
  if (translation.status === 'ready') {
    logger.info('[BOT] /translate enabled (self-hosted LibreTranslate)', {
      host: translation.endpoint.host,
    });
  } else if (translation.status === 'invalid') {
    logger.error('[BOT] /translate disabled: invalid libretranslateUrl setting', {
      reason: translation.reason,
    });
  } else {
    logger.info('[BOT] /translate disabled: libretranslateUrl setting is empty');
  }
}

const readyEvent: BotEventModule<'clientReady'> = {
  name: Events.ClientReady,
  once: true,
  async execute(client: NodCordClient, readyClient: Client<true>) {
    const activeClient = readyClient ?? client;
    const username = activeClient.user?.username ?? 'Unknown Bot';
    logger.info(`[BOT] Logged in as ${username}`);
    logTranslationStatus();
    // Even with /translate disabled: old revoked entries must be removed.
    startConsentRetentionJob();
    // Persisted reminders survive restarts: reschedule them,
    // overdue ones are delivered immediately.
    const rescheduled = rescheduleReminders(async (reminder) => {
      const user = await activeClient.users.fetch(reminder.userId).catch(() => null);
      if (user) await user.send(v2Payload(`Reminder: ${reminder.text}`));
    });
    if (rescheduled > 0) {
      logger.info('[BOT] Rescheduled persisted reminders', { count: rescheduled });
    }

    if (!activeClient.user) return;

    const updatePresence = () => {
      const index = Math.floor(secureRng() * STATUS_ROTATION.length);
      const status = STATUS_ROTATION[index] ?? STATUS_ROTATION[0];
      if (!status) return;
      activeClient.user?.setPresence({ activities: [{ name: status.name, type: status.type }] });
    };

    updatePresence();
    setInterval(updatePresence, 30_000);
  },
};

export default readyEvent;
