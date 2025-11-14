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
        UserID: Number(userId)
      },
      orderBy: {
        SentAt: 'desc'
      }
    })

    // Format notifications with violation data
    const formattedNotifications = notifications.map((notification: any) => {
      let violationData = null
      
      // Parse metadata if it exists
      if (notification.Metadata) {
        try {
          const metadata = JSON.parse(notification.Metadata)
          violationData = {
            transactionId: metadata.transactionId || `TXN-${notification.NotificationID}`,
            amount: metadata.amount || 500,
            location: metadata.location || 'Unknown location',
            offenceType: metadata.offenceType || 'Traffic violation',
            canPay: metadata.canPay !== false, // Default to true unless explicitly false
            isPaid: metadata.isPaid === true   // Default to false unless explicitly true
          }
        } catch (e) {
          // Fallback for notifications without proper metadata
          violationData = {
            transactionId: `TXN-${notification.NotificationID}`,
            amount: 500,
            location: 'Unknown location',
            offenceType: 'Traffic violation',
            canPay: true,
            isPaid: false
          }
        }
      } else {
        // Fallback for notifications without metadata
        violationData = {
          transactionId: `TXN-${notification.NotificationID}`,
          amount: 500,
          location: 'Unknown location', 
          offenceType: 'Traffic violation',
          canPay: true,
          isPaid: false
        }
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
