import * as crypto from 'crypto';
import * as QRCode from 'qrcode';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '@/lib/prisma';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

interface EncryptionData {
  violationId?: number;
  paymentId?: number;
  sensitiveData: any;
  requiresPayment: boolean;
  expirationHours?: number;
  accessLevel?: 'payment_verification' | 'admin_authorization' | 'multi_factor_auth' | 'time_lock';
}

interface DecryptionRequest {
  transactionId: string;
  paymentVerified?: boolean;
  adminUserId?: string;
  userAgent?: string;
  ipAddress?: string;
}

export class AntiCorruptionEncryption {
  private readonly algorithm = 'aes-256-gcm';
  private readonly keyLength = 32;
  private readonly ivLength = 16;
  private readonly tagLength = 16;
  private readonly saltLength = 32;

  constructor() {}

  async generateEncryptedKey(data: EncryptionData): Promise<{
    transactionId: string;
    qrCodePath: string;
    encryptedData: string;
    expiresAt: Date | null;
  }> {
    const transactionId = uuidv4();
    
    try {
      // Generate encryption components
      const salt = crypto.randomBytes(this.saltLength);
      const iv = crypto.randomBytes(this.ivLength);
      const key = this.deriveKey(process.env.ENCRYPTION_KEY || 'default-key', salt);
      
      // Encrypt the sensitive data using modern Node.js crypto API
      const cipher = crypto.createCipheriv(this.algorithm, key, iv);
      
      const sensitiveDataString = JSON.stringify(data.sensitiveData);
      const encrypted = Buffer.concat([
        cipher.update(sensitiveDataString, 'utf8'),
        cipher.final()
      ]);
      
      // Get auth tag for GCM mode
      const tag = cipher.getAuthTag();
      
      // Combine all components: salt + iv + tag + encrypted data  
      const encryptedData = Buffer.concat([salt, iv, tag, encrypted]).toString('base64');
      
      // Calculate expiration
      const expiresAt = data.expirationHours 
        ? new Date(Date.now() + data.expirationHours * 60 * 60 * 1000)
        : null;
      
      // Generate QR code
      const qrCodePath = await this.generateQRCode(transactionId, {
        transactionId,
        requiresPayment: data.requiresPayment,
        expiresAt: expiresAt?.toISOString(),
        accessLevel: data.accessLevel || 'payment_verification'
      });
      
      // Store in database
      await prisma.encrypted_keys.create({
        data: {
          TransactionID: transactionId,
          PaymentID: data.paymentId || null,
          ViolationID: data.violationId || null,
          EncryptedData: encryptedData,
          QRCodePath: qrCodePath,
          EncryptionAlgorithm: this.algorithm,
          KeyDerivationSalt: salt.toString('base64'),
          InitializationVector: iv.toString('base64'),
          DecryptionRequirements: this.mapAccessLevel(data.accessLevel || 'payment_verification'),
          ExpiresAt: expiresAt
        }
      });

      // Log the encryption action
      await prisma.ai_audit_logs.create({
        data: {
          TransactionID: transactionId,
          ActionType: 'Key_Generation',
          RequestData: JSON.stringify({
            violationId: data.violationId,
            paymentId: data.paymentId,
            requiresPayment: data.requiresPayment,
            accessLevel: data.accessLevel
          }),
          Severity: 'Medium'
        }
      });

      return {
        transactionId,
        qrCodePath,
        encryptedData,
        expiresAt
      };
      
    } catch (error) {
      console.error('Error generating encrypted key:', error);
      throw new Error('Failed to generate encrypted key');
    }
  }

  async decryptKey(request: DecryptionRequest): Promise<{
    success: boolean;
    decryptedData?: any;
    error?: string;
    requiresPayment?: boolean;
  }> {
    try {
      // Retrieve encrypted key from database
      const encryptedKey = await prisma.encrypted_keys.findUnique({
        where: { TransactionID: request.transactionId },
        include: {
          payments: true,
          violations: true
        }
      });

      if (!encryptedKey) {
        return { success: false, error: 'Encrypted key not found' };
      }

      // Check if already decrypted
      if (encryptedKey.IsDecrypted) {
        return { success: false, error: 'Key has already been decrypted' };
      }

      // Check expiration
      if (encryptedKey.ExpiresAt && new Date() > encryptedKey.ExpiresAt) {
        return { success: false, error: 'Encrypted key has expired' };
      }

      // Verify decryption requirements
      const verificationResult = await this.verifyDecryptionRequirements(
        encryptedKey, 
        request
      );
      
      if (!verificationResult.canDecrypt) {
        return { 
          success: false, 
          error: verificationResult.reason,
          requiresPayment: verificationResult.requiresPayment
        };
      }

      // Perform decryption
      const decryptedData = await this.performDecryption(
        encryptedKey.EncryptedData,
        encryptedKey.KeyDerivationSalt,
        encryptedKey.InitializationVector,
        request.transactionId
      );

      // Mark as decrypted
      await prisma.encrypted_keys.update({
        where: { KeyID: encryptedKey.KeyID },
        data: {
          IsDecrypted: true,
          DecryptedAt: new Date(),
          DecryptedBy: request.adminUserId || null
        }
      });

      // Log the decryption
      await prisma.ai_audit_logs.create({
        data: {
          TransactionID: request.transactionId,
          ActionType: 'Key_Decryption',
          UserID: request.adminUserId || null,
          IPAddress: request.ipAddress || null,
          UserAgent: request.userAgent || null,
          RequestData: JSON.stringify(request),
          Severity: 'High'
        }
      });

      return {
        success: true,
        decryptedData: JSON.parse(decryptedData)
      };

    } catch (error) {
      console.error('Error decrypting key:', error);
      
      // Log failed decryption attempt
      await prisma.ai_audit_logs.create({
        data: {
          TransactionID: request.transactionId,
          ActionType: 'Key_Decryption',
          UserID: request.adminUserId || null,
          IPAddress: request.ipAddress || null,
          UserAgent: request.userAgent || null,
          RequestData: JSON.stringify(request),
          ResponseData: JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
          Severity: 'Critical'
        }
      });

      return { success: false, error: 'Decryption failed' };
    }
  }

  async verifyPaymentAndDecrypt(
    transactionId: string,
    paymentReference: string,
    paymentAmount: number
  ): Promise<{
    success: boolean;
    decryptedData?: any;
    error?: string;
  }> {
    try {
      // Verify payment exists and is completed
      const payment = await prisma.payments.findUnique({
        where: { PaymentReference: paymentReference },
        include: { violations: true }
      });

      if (!payment) {
        return { success: false, error: 'Payment not found' };
      }

      if (payment.Status !== 'Completed') {
        return { success: false, error: 'Payment not completed' };
      }

      // Get the encrypted key associated with this violation
      const encryptedKey = await prisma.encrypted_keys.findFirst({
        where: {
          OR: [
            { PaymentID: payment.PaymentID },
            { ViolationID: payment.ViolationID }
          ]
        }
      });

      if (!encryptedKey) {
        return { success: false, error: 'No encrypted data associated with this payment' };
      }

      // Verify payment amount matches expected amount
      if (payment.AmountPaid.toNumber() !== paymentAmount) {
        return { success: false, error: 'Payment amount mismatch' };
      }

      // Decrypt the data
      const decryptionResult = await this.decryptKey({
        transactionId: encryptedKey.TransactionID,
        paymentVerified: true,
        userAgent: 'payment-system'
      });

      return decryptionResult;

    } catch (error) {
      console.error('Error in payment verification and decryption:', error);
      return { success: false, error: 'Payment verification failed' };
    }
  }

  private deriveKey(masterKey: string, salt: Buffer): Buffer {
    return crypto.pbkdf2Sync(masterKey, salt, 10000, this.keyLength, 'sha256');
  }

  private async generateQRCode(transactionId: string, qrData: any): Promise<string> {
    try {
      // Ensure public/qrcodes directory exists
      const qrCodeDir = join(process.cwd(), 'public', 'qrcodes');
      await mkdir(qrCodeDir, { recursive: true });
      
      // Generate QR code data
      const qrContent = JSON.stringify({
        id: transactionId,
        timestamp: Date.now(),
        ...qrData
      });
      
      // Generate QR code
      const qrCodeBuffer = await QRCode.toBuffer(qrContent, {
        type: 'png',
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        },
        errorCorrectionLevel: 'M'
      });
      
      // Save QR code file
      const fileName = `qr_${transactionId}.png`;
      const filePath = join(qrCodeDir, fileName);
      await writeFile(filePath, qrCodeBuffer);
      
      return `/qrcodes/${fileName}`;
    } catch (error) {
      console.error('Error generating QR code:', error);
      throw new Error('Failed to generate QR code');
    }
  }

  private async verifyDecryptionRequirements(
    encryptedKey: any,
    request: DecryptionRequest
  ): Promise<{
    canDecrypt: boolean;
    reason?: string;
    requiresPayment?: boolean;
  }> {
    const requirement = encryptedKey.DecryptionRequirements;

    switch (requirement) {
      case 'Payment_Verification':
        if (!request.paymentVerified) {
          return {
            canDecrypt: false,
            reason: 'Payment verification required',
            requiresPayment: true
          };
        }
        break;

      case 'Admin_Authorization':
        if (!request.adminUserId) {
          return {
            canDecrypt: false,
            reason: 'Admin authorization required'
          };
        }
        // Verify admin user has proper role
        const admin = await prisma.users.findUnique({
          where: { UserID: request.adminUserId }
        });
        if (!admin || admin.Role !== 'System_Administrator') {
          return {
            canDecrypt: false,
            reason: 'Admin authorization required'
          };
        }
        break;

      case 'Multi_Factor_Auth':
        // In a real implementation, you'd verify MFA tokens
        if (!request.adminUserId) {
          return {
            canDecrypt: false,
            reason: 'Multi-factor authentication required'
          };
        }
        break;

      case 'Time_Lock':
        // Check if enough time has passed (e.g., 24 hours after creation)
        const timeLockHours = 24;
        const unlockTime = new Date(encryptedKey.CreatedAt.getTime() + timeLockHours * 60 * 60 * 1000);
        if (new Date() < unlockTime) {
          return {
            canDecrypt: false,
            reason: `Time lock active until ${unlockTime.toISOString()}`
          };
        }
        break;

      default:
        return {
          canDecrypt: false,
          reason: 'Unknown decryption requirement'
        };
    }

    return { canDecrypt: true };
  }

  private async performDecryption(
    encryptedData: string,
    saltBase64: string,
    ivBase64: string,
    transactionId: string
  ): Promise<string> {
    try {
      // Parse the encrypted data
      const dataBuffer = Buffer.from(encryptedData, 'base64');
      
      // Extract components
      const salt = dataBuffer.slice(0, 32);
      const iv = dataBuffer.slice(32, 44);
      const tag = dataBuffer.slice(44, 60); 
      const encrypted = dataBuffer.slice(60);
      
      // Derive decryption key
      const key = crypto.pbkdf2Sync(process.env.ENCRYPTION_KEY || 'default-key', salt, 100000, 32, 'sha256');
      
      // Decrypt using modern Node.js crypto API
      const decipher = crypto.createDecipheriv(this.algorithm, key, iv);
      decipher.setAuthTag(tag);
      
      const decrypted = Buffer.concat([
        decipher.update(encrypted),
        decipher.final()
      ]);
      
      return decrypted.toString('utf8');
    } catch (error) {
      console.error('Error in decryption process:', error);
      throw new Error('Decryption failed');
    }
  }

  private mapAccessLevel(level: string): any {
    const mapping: Record<string, string> = {
      'payment_verification': 'Payment_Verification',
      'admin_authorization': 'Admin_Authorization',
      'multi_factor_auth': 'Multi_Factor_Auth',
      'time_lock': 'Time_Lock'
    };
    return mapping[level] || 'Payment_Verification';
  }

  // Utility method to check if a transaction ID has an associated QR code
  async getQRCodeInfo(transactionId: string): Promise<{
    exists: boolean;
    qrCodePath?: string;
    isExpired?: boolean;
    isDecrypted?: boolean;
  }> {
    try {
      const encryptedKey = await prisma.encrypted_keys.findUnique({
        where: { TransactionID: transactionId }
      });

      if (!encryptedKey) {
        return { exists: false };
      }

      const isExpired = encryptedKey.ExpiresAt ? new Date() > encryptedKey.ExpiresAt : false;

      return {
        exists: true,
        qrCodePath: encryptedKey.QRCodePath || undefined,
        isExpired,
        isDecrypted: encryptedKey.IsDecrypted
      };
    } catch (error) {
      console.error('Error getting QR code info:', error);
      return { exists: false };
    }
  }

  // Method to cleanup expired keys
  async cleanupExpiredKeys(): Promise<number> {
    try {
      const result = await prisma.encrypted_keys.deleteMany({
        where: {
          ExpiresAt: {
            lt: new Date()
          },
          IsDecrypted: false
        }
      });

      console.log(`Cleaned up ${result.count} expired keys`);
      return result.count;
    } catch (error) {
      console.error('Error cleaning up expired keys:', error);
      return 0;
    }
  }
}

export const antiCorruptionEncryption = new AntiCorruptionEncryption();