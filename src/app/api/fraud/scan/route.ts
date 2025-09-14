import { NextResponse } from 'next/server'

// POST /api/fraud/scan - trigger a fraud scan (used internally)
export async function POST(request: Request) {
  const body = await request.json()
  // body: payment event
  // placeholder: call ML service or enqueue
  const result = { fraudScore: 0.02, flagged: false }
  return NextResponse.json({ scanned: body, result })
}
