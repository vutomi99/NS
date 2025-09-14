import { NextResponse } from 'next/server'

let prisma: any = null
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  prisma = require('@/lib/prisma').default
} catch (err) {
  // noop
}

export async function GET() {
  try {
    if (prisma) {
      const users = await prisma.users.findMany({ select: { UserID: true, FirstName: true, LastName: true, Email: true } })
      return NextResponse.json(users)
    }
    return NextResponse.json([])
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'internal' }, { status: 500 })
  }
}
