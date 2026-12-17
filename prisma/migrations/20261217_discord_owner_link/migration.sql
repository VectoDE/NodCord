-- Follow-up to #131 (#107/#108): additive schema for Discord owner link.
-- Apply BEFORE deploying the #131 code, or use `npm run prisma:push`.
-- Table names follow the @@map values in prisma/schema.prisma.

ALTER TABLE `user` ADD COLUMN `discordId` VARCHAR(191) NULL;
CREATE UNIQUE INDEX `user_discordId_key` ON `user` (`discordId`);

ALTER TABLE `feedback` ADD COLUMN `ownerUserId` VARCHAR(191) NULL;
CREATE INDEX `feedback_ownerUserId_idx` ON `feedback` (`ownerUserId`);
ALTER TABLE `feedback`
  ADD CONSTRAINT `feedback_ownerUserId_fkey`
  FOREIGN KEY (`ownerUserId`) REFERENCES `user` (`id`)
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `ticket` ADD COLUMN `ownerUserId` VARCHAR(191) NULL;
CREATE INDEX `ticket_ownerUserId_idx` ON `ticket` (`ownerUserId`);
ALTER TABLE `ticket`
  ADD CONSTRAINT `ticket_ownerUserId_fkey`
  FOREIGN KEY (`ownerUserId`) REFERENCES `user` (`id`)
  ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill existing rows from the Discord id where a user is linked:
UPDATE `feedback` f
  JOIN `user` u ON u.`discordId` = f.`userId`
  SET f.`ownerUserId` = u.`id`
  WHERE f.`ownerUserId` IS NULL;
UPDATE `ticket` t
  JOIN `user` u ON u.`discordId` = t.`userId`
  SET t.`ownerUserId` = u.`id`
  WHERE t.`ownerUserId` IS NULL;
