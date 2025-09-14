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
  // Accept either plate or userId/officerId
  if (!body.offenceType || (!body.plate && !body.userId)) {
    return NextResponse.json({ error: 'offenceType and plate or userId required' }, { status: 400 })
  }

  try {
    if (prisma) {
      // Try to resolve vehicle if plate provided
      let vehicleId = null
      if (body.plate) {
        const v = await prisma.vehicles.findUnique({ where: { RegistrationNumber: body.plate } })
        vehicleId = v ? v.VehicleID : null
      }

      const created = await prisma.violations.create({ data: {
        VehicleID: vehicleId || (body.vehicleId ? Number(body.vehicleId) : 0),
        OfficerID: body.officerId || null,
        Date: body.date ? new Date(body.date) : new Date(),
        Location: body.location || 'Recorded at office',
        OffenceType: body.offenceType,
        FineAmount: body.fineAmount || 0,
        Status: 'Unpaid',
        Description: body.description || null,
        EvidenceImageURL: body.evidence?.url || null
      }})

      // create notification for user if userId present
      if (body.userId) {
        try {
          await prisma.notifications.create({ data: { UserID: body.userId, Type: 'New_Fine', Title: 'New fine issued', Message: `A new fine was issued: ${body.offenceType}` } })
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
