import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    // Fetch roadworthiness inspections with vehicle details
    const inspections = await prisma.roadworthiness.findMany({
      include: {
        vehicles: {
          select: {
            RegistrationNumber: true,
            Make: true,
            Model: true
          }
        }
      },
      orderBy: { InspectionDate: 'desc' }
    });

    return NextResponse.json({
      success: true,
      inspections
    });

  } catch (error) {
    console.error('Inspections fetch error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch inspections',
        inspections: []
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
    const { VehicleID, Status, Notes, NextInspectionDate, InspectionDate } = body;

    // Create new inspection record
    const inspection = await prisma.roadworthiness.create({
      data: {
        VehicleID: parseInt(VehicleID),
        InspectionDate: new Date(InspectionDate || new Date()),
        InspectorID: '8202025049083', // Should come from authenticated user session
        Status: Status,
        Notes: Notes || null,
        NextInspectionDate: NextInspectionDate ? new Date(NextInspectionDate) : null
      }
    });

    // Update vehicle roadworthy status
    await prisma.vehicles.update({
      where: { VehicleID: parseInt(VehicleID) },
      data: { RoadworthyStatus: Status }
    });

    // Create alert if vehicle failed inspection
    if (Status === 'Not_Roadworthy') {
      try {
        await prisma.inspection_alerts.create({
          data: {
            VehicleID: parseInt(VehicleID),
            InspectionID: inspection.InspectionID,
            AlertType: 'Failed_Inspection',
            Priority: 'High',
            Message: `Vehicle failed roadworthiness inspection. Immediate action required.`,
            ActionRequired: 'Vehicle must be repaired and re-inspected before use',
            Status: 'Active'
          }
        });
      } catch (alertError) {
        console.log('inspection_alerts table not available yet, skipping alert creation');
      }

      // Create notification for vehicle owner
      const vehicle = await prisma.vehicles.findUnique({
        where: { VehicleID: parseInt(VehicleID) },
        select: { OwnerID: true, RegistrationNumber: true }
      });

      if (vehicle) {
        await prisma.notifications.create({
          data: {
            UserID: vehicle.OwnerID,
            Type: 'Roadworthiness_Alert',
            Title: 'Vehicle Failed Inspection',
            Message: `Your vehicle ${vehicle.RegistrationNumber} has failed its roadworthiness inspection. Please repair the issues and schedule a re-inspection.`
          }
        });
      }
    }

    return NextResponse.json({
      success: true,
      inspection
    });

  } catch (error) {
    console.error('Inspection creation error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to create inspection record'
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}