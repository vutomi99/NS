import { NextResponse } from 'next/server'

let prisma: any = null
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  prisma = require('@/lib/prisma').default
} catch (err) {
  // noop
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const ownerId = url.searchParams.get('ownerId')
  const vehicleId = url.searchParams.get('vehicleId')
  const idNumber = url.searchParams.get('idNumber')
  const officerSummary = url.searchParams.get('officerSummary')

  // If idNumber is present, use the sample placeholder logic
  if (idNumber) {
    // placeholder: fetch unpaid violations
    const sample = [
      { id: 'v_1', plate: 'ABC123', offenceType: 'Speeding', amount: 800, status: 'Unpaid' }
    ]
    return NextResponse.json(sample)
  }

  try {
    if (prisma) {
      if (officerSummary === 'true') {
        // aggregate counts for demo: total issued, paid and overdue (overdue = Unpaid with Date older than 30 days)
        const total = await prisma.violations.count()
        const paid = await prisma.violations.count({ where: { Status: 'Paid' } })
        const overdue = await prisma.violations.count({ where: { Status: 'Unpaid', Date: { lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } })
        return NextResponse.json({ issued: total, paid, overdue })
      }

      const where: any = {}
      if (ownerId) where.OfficerID = ownerId // keep stub behavior
      if (vehicleId) where.VehicleID = Number(vehicleId)
      const results = await prisma.violations.findMany({ where })
      return NextResponse.json(results)
    }

    // fallback empty
    return NextResponse.json([])
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'internal' }, { status: 500 })
  }
}
// POST /api/violations - create new violation
export async function POST(request: Request) {
  const body = await request.json()
  console.log('POST /api/violations received data:', JSON.stringify(body, null, 2))
  
  // Accept either plate or userId/officerId
  if (!body.offenceType || (!body.plate && !body.userId)) {
    console.log('Validation failed - missing required fields:', { 
      offenceType: body.offenceType, 
      plate: body.plate, 
      userId: body.userId 
    })
    return NextResponse.json({ error: 'offenceType and plate or userId required' }, { status: 400 })
  }

  try {
    if (prisma) {
      // Try to resolve vehicle ID - prioritize explicitly provided vehicleId
      let vehicleId = null
      if (body.vehicleId) {
        vehicleId = Number(body.vehicleId)
      } else if (body.plate) {
        const v = await prisma.vehicles.findUnique({ where: { RegistrationNumber: body.plate } })
        vehicleId = v ? v.VehicleID : null
      } else if (body.userId) {
        // If userId provided, try to find their first vehicle
        const userVehicle = await prisma.vehicles.findFirst({ where: { OwnerID: body.userId } })
        vehicleId = userVehicle ? userVehicle.VehicleID : null
      }

      // Ensure we have a valid vehicle for the violation
      if (!vehicleId) {
        return NextResponse.json({ 
          error: 'No valid vehicle found. Please select a vehicle or provide valid registration number.' 
        }, { status: 400 })
      }

      // Default fine amounts based on offence type
      const defaultFines = {
        'Speeding': 800,
        'Red_Light_Violation': 1200,
        'Illegal_Parking': 500,
        'Driving_Without_License': 1500,
        'Drunk_Driving': 2000,
        'Other': 500
      }
      const fineAmount = body.fineAmount || defaultFines[body.offenceType as keyof typeof defaultFines] || 500

      const created = await prisma.violations.create({ data: {
        VehicleID: vehicleId,
        OfficerID: body.officerId || '8501015049083',
        Date: body.date ? new Date(body.date) : new Date(),
        Location: body.location || 'Recorded at office',
        OffenceType: body.offenceType,
        FineAmount: fineAmount,
        Status: 'Unpaid',
        Description: body.description || null,
        EvidenceImageURL: body.evidence?.url || null
      }})

      // create notification for user if userId present
      if (body.userId) {
        try {
          // Generate a transaction ID for the violation
          const transactionId = `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
          
          const notificationMessage = `You have been issued a fine for ${body.offenceType} at ${body.location || 'recorded location'}. Fine amount: R${body.fineAmount || 500}. Transaction ID: ${transactionId}`
          
          await prisma.notifications.create({ 
            data: { 
              UserID: body.userId, // Keep as string since schema expects String
              Type: 'New_Fine', 
              Title: `New Traffic Violation - ${body.offenceType}`, 
              Message: notificationMessage
            } 
          })
        } catch (e) {
          console.error('notification create error', e)
        }
      }

      return NextResponse.json(created, { status: 201 })
    }

    const created = { id: 'v_' + Date.now(), ...body, status: 'Unpaid', createdAt: new Date().toISOString() }
    return NextResponse.json(created, { status: 201 })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'internal' }, { status: 500 })
  }
}
