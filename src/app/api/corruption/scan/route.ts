import { NextRequest, NextResponse } from 'next/server';
import { getCorruptionDetector } from '@/lib/ai-corruption-detector-fast';
import { prisma } from '@/lib/prisma';
import { headers } from 'next/headers';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const headersList = await headers();
    
    const {
      userId,
      paymentAmount,
      violationId,
      transactionType,
      location,
      sessionDuration
    } = body;

    // Validate required fields
    if (!transactionType) {
      return NextResponse.json(
        { error: 'Transaction type is required' },
        { status: 400 }
      );
    }

    // Get client information from headers
    const ipAddress = headersList.get('x-forwarded-for') || 
                     headersList.get('x-real-ip') || 
                     'unknown';
    const userAgent = headersList.get('user-agent') || 'unknown';

    // Prepare transaction data for AI analysis
    const transactionData = {
      userId,
      paymentAmount,
      violationId,
      timestamp: new Date(),
      location,
      ipAddress,
      userAgent,
      sessionDuration,
      transactionType
    };

    // Scan transaction with AI corruption detector
    const detector = await getCorruptionDetector();
    const scanResult = await detector.scanTransaction(transactionData);

    // Return detailed scan results
    return NextResponse.json({
      success: true,
      transactionId: scanResult.transactionId,
      riskScore: scanResult.riskScore,
      recommendation: scanResult.recommendation,
      anomalyFactors: scanResult.anomalyFactors,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error in corruption scan API:', error);
    return NextResponse.json(
      { error: 'Failed to scan for corruption indicators' },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const transactionId = searchParams.get('transactionId');
    const userId = searchParams.get('userId');
    const limit = parseInt(searchParams.get('limit') || '10');
    const offset = parseInt(searchParams.get('offset') || '0');

    if (!transactionId && !userId) {
      return NextResponse.json(
        { error: 'Either transactionId or userId is required' },
        { status: 400 }
      );
    }

    // Retrieve corruption detection results
    const detections = await prisma.corruption_detection.findMany({
      where: {
        ...(transactionId && { TransactionID: transactionId }),
        ...(userId && { OfficerID: userId })
      },
      include: {
        payments: true,
        violations: true,
        officer: {
          select: {
            UserID: true,
            FirstName: true,
            LastName: true,
            Role: true
          }
        },
        reviewer: {
          select: {
            UserID: true,
            FirstName: true,
            LastName: true,
            Role: true
          }
        }
      },
      orderBy: { CreatedAt: 'desc' },
      skip: offset,
      take: limit
    });

    // Parse anomaly factors from JSON strings
    const processedDetections = detections.map(detection => ({
      ...detection,
      AnomalyFactors: JSON.parse(detection.AnomalyFactors),
      RiskScore: detection.RiskScore.toNumber()
    }));

    return NextResponse.json({
      success: true,
      detections: processedDetections,
      total: detections.length
    });

  } catch (error) {
    console.error('Error retrieving corruption detection data:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve corruption detection data' },
      { status: 500 }
    );
  }
}