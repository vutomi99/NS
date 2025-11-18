import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    // Fetch all vehicles with owner information
    const vehicles = await prisma.vehicles.findMany({
      include: {
        users: {
          select: {
            FirstName: true,
            LastName: true,
            Email: true
          }
        }
      },
      orderBy: { RegistrationNumber: 'asc' }
    });

    return NextResponse.json({
      success: true,
      vehicles
    });

  } catch (error) {
    console.error('Vehicles fetch error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch vehicles',
        vehicles: []
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}