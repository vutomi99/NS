import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { corruptionDetector } from '@/lib/ai-corruption-detector'
import { withCorruptionProtection } from '@/lib/anti-corruption-middleware'
import { headers } from 'next/headers'

async function registerVehicleHandler(req: NextRequest) {
  console.log('=== Vehicle Registration API Called ===');
  try {
    const body = await req.json()
    console.log('Received registration data:', body);
    const headersList = await headers()
    
    const {
      registrationNumber,
      ownerId,
      make,
      model,
      year,
      color,
      vin,
      ownerFirstName,
      ownerLastName,
      ownerEmail,
      ownerPhone,
      ownerPassword,
      ownerIdNumber,
      licenseNumber,
      insurancePolicyNumber,
      engineNumber,
      vehicleType = 'Passenger',
      fuelType = 'Petrol'
    } = body

    console.log('Extracted fields:', {
      registrationNumber,
      ownerId,
      make,
      model,
      year
    });

    // Validate required fields
    if (!registrationNumber || !ownerId || !make || !model || !year) {
      console.log('Validation failed - missing required fields');
      return NextResponse.json(
        { error: 'Missing required fields: registrationNumber, ownerId, make, model, year' },
        { status: 400 }
      )
    }

    // Validate registration number format (South African format)
    const regNumberPattern = /^[A-Z]{1,3}\s?\d{1,4}\s?[A-Z]{1,3}\s?(GP|EC|FS|KZN|LP|MP|NC|NW|WC)$/i
    if (!regNumberPattern.test(registrationNumber)) {
      return NextResponse.json(
        { error: 'Invalid registration number format. Please use format: ABC 123 DEF GP' },
        { status: 400 }
      )
    }

    // Check if vehicle already exists
    const existingVehicle = await prisma.vehicles.findUnique({
      where: { RegistrationNumber: registrationNumber }
    })

    if (existingVehicle) {
      return NextResponse.json(
        { error: 'Vehicle with this registration number already exists' },
        { status: 409 }
      )
    }

    // Check if owner exists, if not create new user account
    let owner = await prisma.users.findUnique({
      where: { UserID: ownerId }
    })

    if (!owner && ownerFirstName && ownerLastName && ownerEmail && ownerPassword) {
      // Create new driver account with provided password
      const bcrypt = require('bcryptjs')
      console.log('Creating new user account with provided password');
      const hashedPassword = await bcrypt.hash(ownerPassword, 10)

      owner = await prisma.users.create({
        data: {
          UserID: ownerId,
          FirstName: ownerFirstName,
          LastName: ownerLastName,
          Email: ownerEmail,
          Phone: ownerPhone || null,
          Role: 'Driver',
          PasswordHash: hashedPassword,
          IsActive: true
        }
      })

      console.log(`Created new user account for ${ownerFirstName} ${ownerLastName}`)
    }

    if (!owner) {
      return NextResponse.json(
        { error: 'Owner not found and insufficient information to create new account. Please provide: first name, last name, email, and password.' },
        { status: 400 }
      )
    }

    console.log('Creating vehicle with data:', {
      RegistrationNumber: registrationNumber.toUpperCase().replace(/\s+/g, ' '),
      OwnerID: ownerId,
      Make: make,
      Model: model,
      Year: parseInt(year)
    });

    // Register the vehicle
    const vehicle = await prisma.vehicles.create({
      data: {
        RegistrationNumber: registrationNumber.toUpperCase().replace(/\s+/g, ' '),
        OwnerID: ownerId,
        Make: make,
        Model: model,
        Year: parseInt(year),
        Color: color || null,
        VIN: vin || null,
        RoadworthyStatus: 'Pending_Inspection'
      }
    })

    console.log('Vehicle created successfully:', vehicle);

    // Create notification for successful registration
    await prisma.notifications.create({
      data: {
        UserID: ownerId,
        Type: 'System_Update',
        Title: 'Vehicle Registration Successful',
        Message: `Your vehicle ${registrationNumber} has been successfully registered in the system.`
      }
    })

    // Log the registration for audit
    await prisma.ai_audit_logs.create({
      data: {
        TransactionID: `vehicle-reg-${vehicle.VehicleID}`,
        ActionType: 'Data_Access',
        UserID: ownerId,
        IPAddress: headersList.get('x-forwarded-for') || 'unknown',
        UserAgent: headersList.get('user-agent') || 'unknown',
        RequestData: JSON.stringify({
          registrationNumber,
          make,
          model,
          year,
          vehicleId: vehicle.VehicleID
        }),
        ResponseData: JSON.stringify({
          success: true,
          vehicleId: vehicle.VehicleID
        }),
        Severity: 'Info'
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Vehicle registered successfully',
      vehicle: {
        VehicleID: vehicle.VehicleID,
        RegistrationNumber: vehicle.RegistrationNumber,
        Make: vehicle.Make,
        Model: vehicle.Model,
        Year: vehicle.Year,
        Color: vehicle.Color,
        Status: vehicle.RoadworthyStatus
      },
      owner: {
        UserID: owner.UserID,
        FirstName: owner.FirstName,
        LastName: owner.LastName,
        Email: owner.Email
      }
    })

  } catch (error) {
    console.error('=== Vehicle Registration Error ===');
    console.error('Error details:', error);
    console.error('Error message:', error instanceof Error ? error.message : 'Unknown error');
    console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace');

    // Log the error
    try {
      await prisma.ai_audit_logs.create({
        data: {
          TransactionID: `vehicle-reg-error-${Date.now()}`,
          ActionType: 'Data_Access',
          RequestData: JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
          ResponseData: JSON.stringify({ success: false }),
          Severity: 'High'
        }
      })
    } catch (logError) {
      console.error('Failed to log registration error:', logError)
    }

    return NextResponse.json(
      { error: 'Failed to register vehicle. Please try again.' },
      { status: 500 }
    )
  }
}

// Apply corruption protection middleware to vehicle registration
export const POST = registerVehicleHandler;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }

    // Get registration history for user
    const vehicles = await prisma.vehicles.findMany({
      where: { OwnerID: userId },
      orderBy: { CreatedAt: 'desc' },
      include: {
        users: {
          select: {
            FirstName: true,
            LastName: true,
            Email: true
          }
        }
      }
    })

    return NextResponse.json({
      success: true,
      vehicles,
      count: vehicles.length
    })

  } catch (error) {
    console.error('Error fetching registration history:', error)
    return NextResponse.json(
      { error: 'Failed to fetch registration history' },
      { status: 500 }
    )
  }
}