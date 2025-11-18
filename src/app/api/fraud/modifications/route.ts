import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    // Check if fine_modifications table exists
    try {
      const modifications = await prisma.fine_modifications.findMany({
        orderBy: { CreatedAt: 'desc' },
        take: 50,
        include: {
          modifier: {
            select: {
              FirstName: true,
              LastName: true
            }
          },
          violations: {
            select: {
              ViolationID: true,
              OffenceType: true,
              Location: true
            }
          }
        }
      });

      return NextResponse.json({
        success: true,
        modifications
      });
    } catch (tableError) {
      // Return mock data if table doesn't exist
      console.log('fine_modifications table not found, returning mock data');
      
      const mockModifications = [
        {
          ModificationID: 1,
          ViolationID: 1,
          OriginalAmount: 1200,
          NewAmount: 600,
          ReasonCode: 'Administrative_Error',
          Status: 'Pending_Review',
          CreatedAt: new Date().toISOString(),
          modifier: {
            FirstName: 'John',
            LastName: 'Doe'
          }
        }
      ];

      return NextResponse.json({
        success: true,
        modifications: mockModifications,
        note: 'Mock data - run database migration to enable full functionality'
      });
    }

  } catch (error) {
    console.error('Fine modifications fetch error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch fine modifications',
        modifications: []
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}