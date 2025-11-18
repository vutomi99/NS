import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const resolvedParams = await params;
    const detectionId = parseInt(resolvedParams.id);
    const body = await request.json();
    const { status, notes } = body;

    // Update the alert with review information
    const updatedAlert = await prisma.corruption_detection.update({
      where: { DetectionID: detectionId },
      data: {
        DetectionStatus: status,
        ReviewNotes: notes,
        ReviewedAt: new Date(),
        // ReviewedBy would be set from authenticated user session
      }
    });

    return NextResponse.json({
      success: true,
      alert: updatedAlert
    });

  } catch (error) {
    console.error('Alert review error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to update alert'
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}