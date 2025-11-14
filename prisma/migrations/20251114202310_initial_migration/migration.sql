-- CreateTable
CREATE TABLE `corruption_detection` (
    `DetectionID` INTEGER NOT NULL AUTO_INCREMENT,
    `TransactionID` VARCHAR(100) NOT NULL,
    `TransactionType` ENUM('Payment Transaction', 'Violation Recording', 'Fine Modification', 'User Action', 'System Access', 'Data Manipulation') NOT NULL,
    `OfficerID` VARCHAR(13) NULL,
    `PaymentID` INTEGER NULL,
    `ViolationID` INTEGER NULL,
    `RiskScore` DECIMAL(5, 4) NOT NULL,
    `AnomalyFactors` TEXT NOT NULL,
    `AIModelVersion` VARCHAR(20) NOT NULL,
    `DetectionStatus` ENUM('Flagged', 'Under Review', 'Cleared', 'Confirmed Corruption', 'False Positive') NOT NULL DEFAULT 'Flagged',
    `ReviewedBy` VARCHAR(13) NULL,
    `ReviewNotes` TEXT NULL,
    `ReviewedAt` TIMESTAMP(0) NULL,
    `CreatedAt` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `UpdatedAt` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `corruption_detection_TransactionID_key`(`TransactionID`),
    INDEX `idx_corruption_risk`(`RiskScore`),
    INDEX `idx_corruption_created`(`CreatedAt`),
    PRIMARY KEY (`DetectionID`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `encrypted_keys` (
    `KeyID` INTEGER NOT NULL AUTO_INCREMENT,
    `TransactionID` VARCHAR(100) NOT NULL,
    `PaymentID` INTEGER NULL,
    `ViolationID` INTEGER NULL,
    `EncryptedData` TEXT NOT NULL,
    `QRCodePath` VARCHAR(500) NULL,
    `EncryptionAlgorithm` VARCHAR(50) NOT NULL DEFAULT 'AES-256-GCM',
    `KeyDerivationSalt` VARCHAR(100) NOT NULL,
    `InitializationVector` VARCHAR(50) NOT NULL,
    `DecryptionRequirements` ENUM('Payment Verification', 'Admin Authorization', 'Multi Factor Auth', 'Time Lock') NOT NULL DEFAULT 'Payment Verification',
    `IsDecrypted` BOOLEAN NOT NULL DEFAULT false,
    `DecryptedAt` TIMESTAMP(0) NULL,
    `DecryptedBy` VARCHAR(13) NULL,
    `ExpiresAt` TIMESTAMP(0) NULL,
    `CreatedAt` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `encrypted_keys_TransactionID_key`(`TransactionID`),
    INDEX `idx_encrypted_payment`(`PaymentID`),
    INDEX `idx_encrypted_status`(`IsDecrypted`),
    INDEX `idx_encrypted_expiry`(`ExpiresAt`),
    PRIMARY KEY (`KeyID`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ai_audit_logs` (
    `AuditID` INTEGER NOT NULL AUTO_INCREMENT,
    `TransactionID` VARCHAR(100) NOT NULL,
    `ActionType` ENUM('Key Generation', 'Key Decryption', 'Corruption Scan', 'Payment Verification', 'Admin Override', 'System Login', 'Data Access', 'QR Code Generation') NOT NULL,
    `UserID` VARCHAR(13) NULL,
    `IPAddress` VARCHAR(45) NULL,
    `UserAgent` VARCHAR(500) NULL,
    `RequestData` TEXT NULL,
    `ResponseData` TEXT NULL,
    `AIDecisionFactors` TEXT NULL,
    `Timestamp` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `Severity` ENUM('Critical', 'High', 'Medium', 'Low', 'Info') NOT NULL DEFAULT 'Info',

    INDEX `idx_audit_transaction`(`TransactionID`),
    INDEX `idx_audit_timestamp`(`Timestamp`),
    PRIMARY KEY (`AuditID`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `corruption_detection` ADD CONSTRAINT `corruption_detection_PaymentID_fkey` FOREIGN KEY (`PaymentID`) REFERENCES `payments`(`PaymentID`) ON DELETE SET NULL ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `corruption_detection` ADD CONSTRAINT `corruption_detection_ViolationID_fkey` FOREIGN KEY (`ViolationID`) REFERENCES `violations`(`ViolationID`) ON DELETE SET NULL ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `corruption_detection` ADD CONSTRAINT `corruption_detection_OfficerID_fkey` FOREIGN KEY (`OfficerID`) REFERENCES `users`(`UserID`) ON DELETE SET NULL ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `corruption_detection` ADD CONSTRAINT `corruption_detection_ReviewedBy_fkey` FOREIGN KEY (`ReviewedBy`) REFERENCES `users`(`UserID`) ON DELETE SET NULL ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `encrypted_keys` ADD CONSTRAINT `encrypted_keys_PaymentID_fkey` FOREIGN KEY (`PaymentID`) REFERENCES `payments`(`PaymentID`) ON DELETE SET NULL ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `encrypted_keys` ADD CONSTRAINT `encrypted_keys_ViolationID_fkey` FOREIGN KEY (`ViolationID`) REFERENCES `violations`(`ViolationID`) ON DELETE SET NULL ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `encrypted_keys` ADD CONSTRAINT `encrypted_keys_DecryptedBy_fkey` FOREIGN KEY (`DecryptedBy`) REFERENCES `users`(`UserID`) ON DELETE SET NULL ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `ai_audit_logs` ADD CONSTRAINT `ai_audit_logs_UserID_fkey` FOREIGN KEY (`UserID`) REFERENCES `users`(`UserID`) ON DELETE SET NULL ON UPDATE RESTRICT;
