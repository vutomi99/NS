import { NextRequest, NextResponse } from 'next/server';
import { antiCorruptionEncryption } from '@/lib/anti-corruption-encryption';
import { headers } from 'next/headers';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const headersList = await headers();
    
    const {
      violationId,
      paymentId,
      sensitiveData,
      requiresPayment = true,
      expirationHours = 72, // Default 3 days
      accessLevel = 'payment_verification'
    } = body;

    // Validate required fields
    if (!sensitiveData) {
      return NextResponse.json(
        { error: 'Sensitive data is required' },
        { status: 400 }
      );
    }

    if (!violationId && !paymentId) {
      return NextResponse.json(
        { error: 'Either violationId or paymentId is required' },
        { status: 400 }
      );
    }

    // Generate encrypted key and QR code
    const encryptionResult = await antiCorruptionEncryption.generateEncryptedKey({
      violationId,
      paymentId,
      sensitiveData,
      requiresPayment,
      expirationHours,
      accessLevel
    });

    return NextResponse.json({
      success: true,
      transactionId: encryptionResult.transactionId,
      qrCodePath: encryptionResult.qrCodePath,
      expiresAt: encryptionResult.expiresAt,
      message: 'Encrypted key and QR code generated successfully'
    });

  } catch (error) {
    console.error('Error in encryption generation API:', error);
    return NextResponse.json(
      { error: 'Failed to generate encrypted key' },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const transactionId = searchParams.get('transactionId');

    if (!transactionId) {
      return NextResponse.json(
        { error: 'Transaction ID is required' },
        { status: 400 }
      );
    }

    // Get QR code information
    const qrInfo = await antiCorruptionEncryption.getQRCodeInfo(transactionId);

    if (!qrInfo.exists) {
      return NextResponse.json(
        { error: 'QR code not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      transactionId,
      qrCodePath: qrInfo.qrCodePath,
      isExpired: qrInfo.isExpired,
      isDecrypted: qrInfo.isDecrypted
    });

  } catch (error) {
    console.error('Error retrieving QR code info:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve QR code information' },
      { status: 500 }
    );
  }
}