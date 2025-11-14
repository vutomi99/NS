import { NextRequest, NextResponse } from 'next/server';
import { antiCorruptionEncryption } from '@/lib/anti-corruption-encryption';
import { headers } from 'next/headers';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const headersList = await headers();
    
    const {
      transactionId,
      paymentVerified = false,
      adminUserId,
      paymentReference,
      paymentAmount
    } = body;

    // Validate required fields
    if (!transactionId) {
      return NextResponse.json(
        { error: 'Transaction ID is required' },
        { status: 400 }
      );
    }

    // Get client information
    const ipAddress = headersList.get('x-forwarded-for') || 
                     headersList.get('x-real-ip') || 
                     'unknown';
    const userAgent = headersList.get('user-agent') || 'unknown';

    let decryptionResult;

    // Check if this is a payment verification request
    if (paymentReference && paymentAmount) {
      decryptionResult = await antiCorruptionEncryption.verifyPaymentAndDecrypt(
        transactionId,
        paymentReference,
        paymentAmount
      );
    } else {
      // Standard decryption request
      decryptionResult = await antiCorruptionEncryption.decryptKey({
        transactionId,
        paymentVerified,
        adminUserId,
        userAgent,
        ipAddress
      });
    }

    if (!decryptionResult.success) {
      return NextResponse.json(
        { 
          error: decryptionResult.error,
          requiresPayment: 'requiresPayment' in decryptionResult ? decryptionResult.requiresPayment : undefined
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      decryptedData: decryptionResult.decryptedData,
      message: 'Data decrypted successfully'
    });

  } catch (error) {
    console.error('Error in decryption API:', error);
    return NextResponse.json(
      { error: 'Failed to decrypt data' },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const action = searchParams.get('action');

    if (action === 'cleanup') {
      // Cleanup expired keys (admin only operation)
      const cleanedCount = await antiCorruptionEncryption.cleanupExpiredKeys();
      
      return NextResponse.json({
        success: true,
        message: `Cleaned up ${cleanedCount} expired keys`
      });
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    );

  } catch (error) {
    console.error('Error in decrypt GET API:', error);
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 }
    );
  }
}