import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    // body: { vehicleId, amount, userId, fines }
    console.log('Create payment request', body)
    // Return a mock payment URL (in prod integrate with gateway)
    return NextResponse.json({ ok: true, paymentUrl: 'https://example-payments.local/checkout?session=mock123' })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'invalid' }, { status: 400 })
  }
}
