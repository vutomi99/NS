import { NextResponse } from 'next/server'

export async function POST(request: Request, { params }: any) {
  const { id } = params || {}
  try {
    const body = await request.json()
    // body should contain { fileName, fileType, url } in a real flow
    console.log('Received document upload metadata for vehicle', id, body)
    // In production we'd store a DB record and queue a review job
    return NextResponse.json({ ok: true, message: 'Uploaded metadata saved (stub)' })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'invalid' }, { status: 400 })
  }
}
