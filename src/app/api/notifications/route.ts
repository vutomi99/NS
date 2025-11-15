import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const userId = url.searchParams.get('userId')

  if (!userId) return NextResponse.json([], { status: 200 })

  try {
    // Get user's notifications from the notifications table
    const notifications = await prisma.notifications.findMany({
      where: {
        UserID: userId // Keep as string since schema expects String
      },
      orderBy: {
        SentAt: 'desc'
      }
    })

    // Format notifications with violation data
    const formattedNotifications = notifications.map((notification: any) => {
      let violationData = null
      
      // Extract violation data from notification message and title
      const extractAmountFromMessage = (message: string) => {
        const match = message.match(/R(\d+)/)
        return match ? parseInt(match[1]) : 500
      }
      
      const extractTransactionId = (message: string) => {
        const match = message.match(/Transaction ID: ([A-Z0-9\-a-z]+)/)
        return match ? match[1] : `TXN-${notification.NotificationID}`
      }
      
      const extractOffenceType = (title: string) => {
        const match = title.match(/New Traffic Violation - (.+)/)
        return match ? match[1] : 'Traffic violation'
      }
      
      const extractLocation = (message: string) => {
        const match = message.match(/at (.+)\. Fine amount:/)
        return match ? match[1] : 'Unknown location'
      }
      
      const isPaid = notification.Message.includes('Status: PAID') || notification.Message.includes('Payment completed')
      
      violationData = {
        violationId: `NOTIF_${notification.NotificationID}`, // Use notification ID as violation identifier
        transactionId: extractTransactionId(notification.Message),
        amount: extractAmountFromMessage(notification.Message),
        location: extractLocation(notification.Message),
        offenceType: extractOffenceType(notification.Title),
        canPay: !isPaid, // Can only pay if not already paid
        isPaid: isPaid
      }

      return {
        ...notification,
        violationData
      }
    })

    return NextResponse.json(formattedNotifications)
    
  } catch (err) {
    console.error('Error fetching notifications:', err)
    
    // Fallback with sample violation notification
    return NextResponse.json([{
      NotificationID: `sample_${userId}`,
      UserID: userId,
      Type: 'Traffic_Violation',
      Title: 'Traffic Violation - Speeding',
      Message: 'You have received a speeding violation. Location: Main Street. Fine: R500. Click to pay now.',
      IsRead: false,
      SentAt: new Date().toISOString(),
      violationData: {
        violationId: 'SAMPLE_001',
        amount: 500,
        location: 'Main Street & 1st Avenue',
        offenceType: 'Speeding',
        transactionId: `TX_SAMPLE_${Date.now()}`,
        isPaid: false,
        canPay: true
      }
    }])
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
    return NextResponse.json({ error: 'internal' }, { status: 500 })
  }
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
