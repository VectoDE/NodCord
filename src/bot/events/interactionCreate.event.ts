import { Events, type ChatInputCommandInteraction, type Interaction } from 'discord.js';

import { v2EditPayload, v2Payload } from '@/bot/components/v2';

import logger from '@/services/logger.service';

import { handleSetupComponent } from '@/bot/commands/General/setup.general';

import type { BotEventModule, NodCordClient } from '@/bot/types';

export const UNKNOWN_COMMAND_MESSAGE =
  'This command is no longer available. The bot removes outdated commands on its next start, please try again afterwards.';

const interactionCreateEvent: BotEventModule<'interactionCreate'> = {
  name: Events.InteractionCreate,
  async execute(client: NodCordClient, interaction: Interaction) {
    if (interaction.isButton() || interaction.isStringSelectMenu()) {
      try {
        await handleSetupComponent(interaction);
      } catch (error) {
        logger.error('[BOT] Failed to handle setup component', { error });
      }
      return;
    }
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) {
      // The command is registered in Discord but has no handler in the codebase
      // (for example a command that was removed). Tell the user instead of
      // leaving the interaction unanswered.
      try {
        await interaction.reply(v2Payload(UNKNOWN_COMMAND_MESSAGE, { ephemeral: true }));
      } catch (error) {
        logger.warn('[BOT] Failed to answer unknown command', {
          command: interaction.commandName,
          error,
        });
      }
      return;
    }

    try {
      await command.execute(interaction as ChatInputCommandInteraction, client);
    } catch (error) {
      logger.error('[BOT] Failed to execute command', { command: interaction.commandName, error });
      if (interaction.deferred || interaction.replied) {
        await interaction.editReply(
          v2EditPayload('There was an error while executing this command!'),
        );
      } else {
        await interaction.reply(
          v2Payload('There was an error while executing this command!', { ephemeral: true }),
        );
      }
    }
  },
};

export default interactionCreateEvent;
