import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    // Check if corruption_detection table exists and fetch fraud alerts
    try {
      const alerts = await prisma.corruption_detection.findMany({
        orderBy: { CreatedAt: 'desc' },
        take: 50,
        include: {
          officer: {
            select: {
              FirstName: true,
              LastName: true
            }
          }
        }
      });

      return NextResponse.json({
        success: true,
        alerts
      });
    } catch (tableError) {
      // Return mock data if table doesn't exist
      console.log('corruption_detection table not found, returning mock data');
      
      const mockAlerts = [
        {
          DetectionID: 1,
          TransactionID: 'demo-txn-001',
          TransactionType: 'Payment_Transaction',
          OfficerID: '8501015049083',
          RiskScore: 0.15,
          DetectionStatus: 'Cleared',
          AnomalyFactors: JSON.stringify({
            timeAnomalies: [],
            patternAnomalies: [],
            behavioralAnomalies: [],
            financialAnomalies: [],
            technicalAnomalies: []
          }),
          CreatedAt: new Date().toISOString(),
          officer: {
            FirstName: 'John',
            LastName: 'Doe'
          }
        },
        {
          DetectionID: 2,
          TransactionID: 'demo-txn-002',
          TransactionType: 'Violation_Recording',
          OfficerID: '8501015049083',
          RiskScore: 0.65,
          DetectionStatus: 'Flagged',
          AnomalyFactors: JSON.stringify({
            timeAnomalies: ['Transaction occurred outside normal business hours'],
            patternAnomalies: [],
            behavioralAnomalies: [],
            financialAnomalies: ['Unusually large payment amount'],
            technicalAnomalies: []
          }),
          CreatedAt: new Date().toISOString(),
          officer: {
            FirstName: 'John',
            LastName: 'Doe'
          }
        }
      ];

      return NextResponse.json({
        success: true,
        alerts: mockAlerts,
        note: 'Mock data - run database migration to enable full functionality'
      });
    }

  } catch (error) {
    console.error('Fraud alerts fetch error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch fraud alerts',
        alerts: []
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { transactionId, transactionType, officerId, riskScore, anomalyFactors } = body;

    // Create new fraud alert
    const alert = await prisma.corruption_detection.create({
      data: {
        TransactionID: transactionId,
        TransactionType: transactionType,
        OfficerID: officerId,
        RiskScore: riskScore,
        AnomalyFactors: JSON.stringify(anomalyFactors),
        AIModelVersion: '1.0.0',
        DetectionStatus: riskScore > 0.6 ? 'Flagged' : 'Cleared'
      }
    });

    return NextResponse.json({
      success: true,
      alert
    });

  } catch (error) {
    console.error('Fraud alert creation error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to create fraud alert'
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}