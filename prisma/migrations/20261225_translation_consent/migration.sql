-- Follow-up to PR #109 (#132): consent table for /translate.
-- Additive and idempotent: safe when the table already exists from
-- `npm run prisma:push`. Apply in every target environment before
-- enabling /translate, or run `npm run prisma:push` there instead.
-- Table/column names follow @@map in prisma/schema.prisma
-- (model TranslationConsent).

CREATE TABLE IF NOT EXISTS `translation_consent` (
  `id` VARCHAR(191) NOT NULL,
  `discordUserId` VARCHAR(191) NOT NULL,
  `version` INTEGER NOT NULL,
  `consentedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `revokedAt` DATETIME(3) NULL,
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `translation_consent_discordUserId_key` (`discordUserId`),
  INDEX `idx_translation_consent_revoked` (`revokedAt`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
