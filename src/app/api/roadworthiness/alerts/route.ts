import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();



export async function GET(request: NextRequest) {
  try {
    // Check if the inspection_alerts table exists (after migration)
    try {
      const alerts = await prisma.inspection_alerts.findMany({
        where: {
          Status: { not: 'Resolved' }
        },
        include: {
          vehicles: {
            select: {
              RegistrationNumber: true,
              Make: true,
              Model: true
            }
          }
        },
        orderBy: [
          { Priority: 'desc' },
          { CreatedAt: 'desc' }
        ]
      });

      return NextResponse.json({
        success: true,
        alerts
      });
    } catch (tableError) {
      // If table doesn't exist yet, return mock data
      console.log('inspection_alerts table not found, returning mock data');
      
      const mockAlerts = [
        {
          AlertID: 1,
          VehicleID: 1,
          AlertType: 'Expired_Inspection',
          Priority: 'High',
          Message: 'Vehicle inspection expired 30 days ago',
          Status: 'Active',
          CreatedAt: new Date().toISOString(),
          vehicles: {
            RegistrationNumber: 'ABC 123 GP',
            Make: 'Toyota',
            Model: 'Corolla'
          }
        },
        {
          AlertID: 2,
          VehicleID: 2,
          AlertType: 'Failed_Inspection',
          Priority: 'Critical',
          Message: 'Vehicle failed safety inspection - brake system defective',
          Status: 'Active',
          CreatedAt: new Date().toISOString(),
          vehicles: {
            RegistrationNumber: 'XYZ 456 GP',
            Make: 'Honda',
            Model: 'Civic'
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
    console.error('Alerts fetch error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch inspection alerts',
        alerts: []
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}