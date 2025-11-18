import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const resolvedParams = await params;
    const vehicleId = parseInt(resolvedParams.id);
    const body = await request.json();
    const { RoadworthyStatus } = body;

    if (!RoadworthyStatus) {
      return NextResponse.json({ error: 'RoadworthyStatus is required' }, { status: 400 });
    }

    // Validate that the status is one of the allowed enum values
    const validStatuses = ['Roadworthy', 'Not_Roadworthy', 'Pending_Inspection'];
    if (!validStatuses.includes(RoadworthyStatus)) {
      return NextResponse.json({ 
        error: `Invalid RoadworthyStatus. Must be one of: ${validStatuses.join(', ')}` 
      }, { status: 400 });
    }

    // Update vehicle roadworthy status
    try {
      console.log(`Updating vehicle ${vehicleId} with status: ${RoadworthyStatus}`);
      
      const updatedVehicle = await prisma.vehicles.update({
        where: { VehicleID: vehicleId },
        data: { RoadworthyStatus }
      });

      console.log(`Successfully updated vehicle ${vehicleId}`);

      // If status is set to Not_Roadworthy, create an alert
      if (RoadworthyStatus === 'Not_Roadworthy') {
        try {
          await prisma.inspection_alerts.create({
            data: {
              VehicleID: vehicleId,
              AlertType: 'Critical_Safety_Issue',
              Priority: 'High',
              Message: `Vehicle status manually updated to Not Roadworthy`,
              ActionRequired: 'Vehicle requires immediate inspection and repair',
              Status: 'Active'
            }
          });
        } catch (alertError) {
          console.log('inspection_alerts table not available, skipping alert creation');
        }
      }

      return NextResponse.json({
        success: true,
        vehicle: updatedVehicle
      });
    } catch (dbError) {
      console.error('Database update error:', dbError);
      return NextResponse.json({ error: 'Failed to update vehicle status' }, { status: 500 });
    }
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}