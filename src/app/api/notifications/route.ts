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
  const userId = url.searchParams.get('userId')

  if (!userId) return NextResponse.json([], { status: 200 })

  try {
    if (prisma) {
      const notes = await prisma.notifications.findMany({ where: { UserID: userId }, orderBy: { SentAt: 'desc' } })
      return NextResponse.json(notes)
    }

    // fallback sample
    return NextResponse.json([{ NotificationID: 'n1', UserID: userId, Type: 'New_Fine', Title: 'Sample fine', Message: 'You have a new fine', IsRead: false, SentAt: new Date().toISOString() }])
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'internal' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const body = await request.json()
  if (!body?.UserID || !body?.Title) return NextResponse.json({ error: 'UserID and Title required' }, { status: 400 })
  try {
    if (prisma) {
      const created = await prisma.notifications.create({ data: { UserID: body.UserID, Type: body.Type || 'New_Fine', Title: body.Title, Message: body.Message || '', IsRead: false } })
      return NextResponse.json(created, { status: 201 })
    }
    return NextResponse.json({ ok: true }, { status: 201 })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'internal' }, { status: 500
}


export async function PUT(request: Request) {
  const body = await request.json()
  if (!body?.NotificationID) return NextResponse.json({ error: 'NotificationID required' }, { status: 400 })
  try {
    if (prisma) {
      const id = Number(body.NotificationID) || body.NotificationID
      const updated = await prisma.notifications.update({ where: { NotificationID: id }, data: { IsRead: true } })
      return NextResponse.json(updated)
    }
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'internal' }, { status: 500 })
  }
}
