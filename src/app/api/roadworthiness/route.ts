import { NextResponse } from 'next/server'

// PUT /api/roadworthiness?vehicleId=xxx
export async function PUT(request: Request) {
  const url = new URL(request.url)
  const vehicleId = url.searchParams.get('vehicleId')
  const body = await request.json()

  if (!vehicleId) return NextResponse.json({ error: 'vehicleId required' }, { status: 400 })

  // update vehicle record (placeholder)
  const updated = { vehicleId, roadworthy: body.roadworthy, notes: body.notes || null, updatedAt: new Date().toISOString() }

  // trigger notifications if failed (placeholder)

  return NextResponse.json(updated)
}
