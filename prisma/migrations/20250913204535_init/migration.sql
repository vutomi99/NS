-- CreateTable
CREATE TABLE `alprlogs` (
    `LogID` INTEGER NOT NULL AUTO_INCREMENT,
    `CameraID` VARCHAR(100) NOT NULL,
    `VehicleID` INTEGER NULL,
    `RegistrationNumber` VARCHAR(20) NOT NULL,
    `ConfidenceScore` DECIMAL(5, 2) NOT NULL,
    `Timestamp` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `ImagePath` VARCHAR(255) NULL,
    `ProcessedStatus` ENUM('Success', 'Failed', 'Manual Review') NULL DEFAULT 'Success',
    `ViolationID` INTEGER NULL,
    `CreatedAt` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `VehicleID`(`VehicleID`),
    INDEX `ViolationID`(`ViolationID`),
    INDEX `idx_alprlogs_registration`(`RegistrationNumber`),
    INDEX `idx_alprlogs_timestamp`(`Timestamp`),
    PRIMARY KEY (`LogID`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `fraudflags` (
    `FlagID` INTEGER NOT NULL AUTO_INCREMENT,
    `PaymentID` INTEGER NOT NULL,
    `ReasonFlagged` TEXT NOT NULL,
    `DateFlagged` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `AdminAction` ENUM('Pending Review', 'Approved', 'Rejected', 'Under Investigation') NULL DEFAULT 'Pending Review',
    `AdminNotes` TEXT NULL,
    `ResolvedAt` TIMESTAMP(0) NULL,
    `CreatedAt` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `UpdatedAt` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_fraudflags_payment`(`PaymentID`),
    PRIMARY KEY (`FlagID`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notifications` (
    `NotificationID` INTEGER NOT NULL AUTO_INCREMENT,
    `UserID` VARCHAR(13) NOT NULL,
    `Type` ENUM('New Fine', 'Payment Confirmation', 'Roadworthiness Alert', 'System Update') NOT NULL,
    `Title` VARCHAR(255) NOT NULL,
    `Message` TEXT NOT NULL,
    `IsRead` BOOLEAN NULL DEFAULT false,
    `SentAt` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_notifications_sent`(`SentAt`),
    INDEX `idx_notifications_user`(`UserID`),
    PRIMARY KEY (`NotificationID`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payments` (
    `PaymentID` INTEGER NOT NULL AUTO_INCREMENT,
    `ViolationID` INTEGER NOT NULL,
    `AmountPaid` DECIMAL(10, 2) NOT NULL,
    `DatePaid` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `PaymentMethod` ENUM('Credit Card', 'Debit Card', 'Bank Transfer', 'Cash') NOT NULL,
    `PaymentReference` VARCHAR(100) NOT NULL,
    `Status` ENUM('Pending', 'Completed', 'Failed', 'Refunded') NULL DEFAULT 'Pending',
    `CreatedAt` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `PaymentReference`(`PaymentReference`),
    INDEX `idx_payments_violation`(`ViolationID`),
    PRIMARY KEY (`PaymentID`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `roadworthiness` (
    `InspectionID` INTEGER NOT NULL AUTO_INCREMENT,
    `VehicleID` INTEGER NOT NULL,
    `InspectionDate` DATE NOT NULL,
    `InspectorID` VARCHAR(13) NOT NULL,
    `Status` ENUM('Roadworthy', 'Not Roadworthy') NOT NULL,
    `Notes` TEXT NULL,
    `NextInspectionDate` DATE NULL,
    `CreatedAt` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `UpdatedAt` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_roadworthiness_inspector`(`InspectorID`),
    INDEX `idx_roadworthiness_vehicle`(`VehicleID`),
    PRIMARY KEY (`InspectionID`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `users` (
    `UserID` VARCHAR(13) NOT NULL,
    `FirstName` VARCHAR(100) NOT NULL,
    `LastName` VARCHAR(100) NOT NULL,
    `Email` VARCHAR(255) NOT NULL,
    `Phone` VARCHAR(15) NULL,
    `Role` ENUM('Traffic Officer', 'System Administrator', 'Roadworthiness Inspector', 'Government Authority', 'Driver') NOT NULL,
    `PasswordHash` VARCHAR(255) NOT NULL,
    `IsActive` BOOLEAN NULL DEFAULT true,
    `CreatedAt` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `UpdatedAt` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    PRIMARY KEY (`UserID`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `vehicles` (
    `VehicleID` INTEGER NOT NULL AUTO_INCREMENT,
    `RegistrationNumber` VARCHAR(20) NOT NULL,
    `OwnerID` VARCHAR(13) NOT NULL,
    `Make` VARCHAR(100) NOT NULL,
    `Model` VARCHAR(100) NOT NULL,
    `Year` YEAR NOT NULL,
    `Color` VARCHAR(50) NULL,
    `VIN` VARCHAR(17) NULL,
    `RoadworthyStatus` ENUM('Roadworthy', 'Not Roadworthy', 'Pending Inspection') NULL DEFAULT 'Pending Inspection',
    `CreatedAt` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `UpdatedAt` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `RegistrationNumber`(`RegistrationNumber`),
    UNIQUE INDEX `VIN`(`VIN`),
    INDEX `idx_vehicles_owner`(`OwnerID`),
    INDEX `idx_vehicles_registration`(`RegistrationNumber`),
    PRIMARY KEY (`VehicleID`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `violations` (
    `ViolationID` INTEGER NOT NULL AUTO_INCREMENT,
    `VehicleID` INTEGER NOT NULL,
    `OfficerID` VARCHAR(13) NOT NULL,
    `Date` DATETIME(0) NOT NULL,
    `Location` VARCHAR(255) NOT NULL,
    `OffenceType` ENUM('Speeding', 'Red Light Violation', 'Illegal Parking', 'Driving Without License', 'Drunk Driving', 'Other') NOT NULL,
    `FineAmount` DECIMAL(10, 2) NOT NULL,
    `Status` ENUM('Paid', 'Unpaid', 'Appealed', 'Cancelled') NULL DEFAULT 'Unpaid',
    `Description` TEXT NULL,
    `EvidenceImageURL` VARCHAR(500) NULL,
    `CreatedAt` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `UpdatedAt` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_violations_officer`(`OfficerID`),
    INDEX `idx_violations_status`(`Status`),
    INDEX `idx_violations_vehicle`(`VehicleID`),
    PRIMARY KEY (`ViolationID`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `alprlogs` ADD CONSTRAINT `alprlogs_ibfk_1` FOREIGN KEY (`VehicleID`) REFERENCES `vehicles`(`VehicleID`) ON DELETE SET NULL ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `alprlogs` ADD CONSTRAINT `alprlogs_ibfk_2` FOREIGN KEY (`ViolationID`) REFERENCES `violations`(`ViolationID`) ON DELETE SET NULL ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `fraudflags` ADD CONSTRAINT `fraudflags_ibfk_1` FOREIGN KEY (`PaymentID`) REFERENCES `payments`(`PaymentID`) ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`UserID`) REFERENCES `users`(`UserID`) ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `payments` ADD CONSTRAINT `payments_ibfk_1` FOREIGN KEY (`ViolationID`) REFERENCES `violations`(`ViolationID`) ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `roadworthiness` ADD CONSTRAINT `roadworthiness_ibfk_1` FOREIGN KEY (`VehicleID`) REFERENCES `vehicles`(`VehicleID`) ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `roadworthiness` ADD CONSTRAINT `roadworthiness_ibfk_2` FOREIGN KEY (`InspectorID`) REFERENCES `users`(`UserID`) ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `vehicles` ADD CONSTRAINT `vehicles_ibfk_1` FOREIGN KEY (`OwnerID`) REFERENCES `users`(`UserID`) ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `violations` ADD CONSTRAINT `violations_ibfk_1` FOREIGN KEY (`VehicleID`) REFERENCES `vehicles`(`VehicleID`) ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `violations` ADD CONSTRAINT `violations_ibfk_2` FOREIGN KEY (`OfficerID`) REFERENCES `users`(`UserID`) ON DELETE CASCADE ON UPDATE RESTRICT;
