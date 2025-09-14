import { NextResponse } from 'next/server'

// POST /api/alpr/scan
export async function POST(request: Request) {
  const body = await request.json()
  // expected: { plate, timestamp, cameraId, location, imageUrl? }
  if (!body.plate || !body.cameraId) {
    return NextResponse.json({ error: 'plate and cameraId required' }, { status: 400 })
  }

  // validate vehicle, create violation automatically (placeholder)
  const violation = { id: 'v_' + Date.now(), plate: body.plate, offenceType: body.offenceType || 'ALPR_AUTO', amount: body.amount || 500, createdAt: new Date().toISOString() }

  // store ALPR log (placeholder)
  const alprLog = { id: 'alpr_' + Date.now(), ...body, violationId: violation.id }

  return NextResponse.json({ violation, alprLog }, { status: 201 })
}
