-- Existing refresh tokens cannot be migrated: the old `token` column was
-- VARCHAR(191), too small to have ever held a complete JWT, and the new column
-- stores a hash rather than the token itself. Clearing the table forces a
-- re-login instead of adding a NOT NULL UNIQUE column over existing rows.
DELETE FROM `RefreshToken`;

-- DropForeignKey
ALTER TABLE `RefreshToken` DROP FOREIGN KEY `RefreshToken_userId_fkey`;

-- DropForeignKey
ALTER TABLE `Url` DROP FOREIGN KEY `Url_userId_fkey`;

-- DropIndex
DROP INDEX `RefreshToken_token_key` ON `RefreshToken`;

-- AlterTable
ALTER TABLE `RefreshToken` DROP COLUMN `token`,
    ADD COLUMN `tokenHash` CHAR(64) NOT NULL;

-- AlterTable
ALTER TABLE `Url` ADD COLUMN `clickCount` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `expiresAt` DATETIME(3) NULL,
    ADD COLUMN `isActive` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `lastClickedAt` DATETIME(3) NULL,
    ADD COLUMN `passwordHash` VARCHAR(255) NULL,
    ADD COLUMN `title` VARCHAR(255) NULL,
    MODIFY `shortCode` VARCHAR(64) NOT NULL,
    MODIFY `originalUrl` TEXT NOT NULL;

-- CreateTable
CREATE TABLE `Click` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `urlId` INTEGER NOT NULL,
    `ipHash` CHAR(64) NULL,
    `country` VARCHAR(2) NULL,
    `region` VARCHAR(64) NULL,
    `city` VARCHAR(128) NULL,
    `referrer` VARCHAR(512) NULL,
    `referrerHost` VARCHAR(255) NULL,
    `userAgent` VARCHAR(512) NULL,
    `browser` VARCHAR(64) NULL,
    `os` VARCHAR(64) NULL,
    `deviceType` ENUM('DESKTOP', 'MOBILE', 'TABLET', 'BOT', 'UNKNOWN') NOT NULL DEFAULT 'UNKNOWN',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Click_urlId_createdAt_idx`(`urlId`, `createdAt`),
    INDEX `Click_urlId_country_idx`(`urlId`, `country`),
    INDEX `Click_urlId_deviceType_idx`(`urlId`, `deviceType`),
    INDEX `Click_urlId_browser_idx`(`urlId`, `browser`),
    INDEX `Click_urlId_os_idx`(`urlId`, `os`),
    INDEX `Click_urlId_referrerHost_idx`(`urlId`, `referrerHost`),
    INDEX `Click_urlId_ipHash_idx`(`urlId`, `ipHash`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `RefreshToken_tokenHash_key` ON `RefreshToken`(`tokenHash`);

-- CreateIndex
CREATE INDEX `RefreshToken_userId_idx` ON `RefreshToken`(`userId`);

-- CreateIndex
CREATE INDEX `RefreshToken_expiresAt_idx` ON `RefreshToken`(`expiresAt`);

-- CreateIndex
CREATE INDEX `Url_userId_createdAt_idx` ON `Url`(`userId`, `createdAt`);

-- CreateIndex
CREATE INDEX `Url_userId_isActive_idx` ON `Url`(`userId`, `isActive`);

-- CreateIndex
CREATE INDEX `Url_expiresAt_idx` ON `Url`(`expiresAt`);

-- AddForeignKey
ALTER TABLE `RefreshToken` ADD CONSTRAINT `RefreshToken_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Url` ADD CONSTRAINT `Url_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Click` ADD CONSTRAINT `Click_urlId_fkey` FOREIGN KEY (`urlId`) REFERENCES `Url`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
