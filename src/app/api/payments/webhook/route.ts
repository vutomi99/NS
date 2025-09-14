import { NextResponse } from 'next/server'

// POST /api/payments/webhook
export async function POST(request: Request) {
  const event = await request.json()
  // In production, validate signature from gateway

  // Placeholder: record payment, update violations
  const payment = { id: 'p_' + Date.now(), ...event }

  // push to message queue for fraud detection (placeholder)

  return NextResponse.json({ recorded: payment }, { status: 200 })
}
