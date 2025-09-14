import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { signSession, COOKIE_NAME } from '@/lib/auth'

// Try to import Prisma; if not available we'll fallback to stub
let prisma: any = null
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  prisma = require('@/lib/prisma').default
} catch (err) {
  // ignore - fallback
}

export async function POST(request: Request) {
  const body = await request.json()
  const { idNumber, password } = body || {}

  if (!idNumber || !password) return NextResponse.json({ message: 'Missing credentials' }, { status: 400 })

  // If Prisma is configured, check DB
  if (prisma) {
    try {
      const user = await prisma.users.findUnique({ where: { UserID: idNumber } })
      if (!user) return NextResponse.json({ message: 'Invalid credentials' }, { status: 401 })

      // If passwords are stored hashed, compare; otherwise allow demo match to 'password'
      const stored = user.PasswordHash || ''
      const isHashed = stored && stored !== 'hashed_password_1' && stored.startsWith('$2')

      let ok = false
      if (isHashed) {
        ok = await bcrypt.compare(password, stored)
      } else {
        // fallback: if the seed used 'hashed_password_1' treat 'password' as valid for seeded user
        if (stored === 'hashed_password_1' && password === 'password') ok = true
      }

      if (!ok) return NextResponse.json({ message: 'Invalid credentials' }, { status: 401 })

      // success: don't return password
      const { PasswordHash, ...safeRaw } = user

      // Normalize role tokens to human-friendly display names expected by client
      const roleMap: Record<string, string> = {
        Traffic_Officer: 'Traffic Officer',
        System_Administrator: 'System Administrator',
        Roadworthiness_Inspector: 'Roadworthiness Inspector',
        Government_Authority: 'Government Authority',
        Driver: 'Driver'
      }

      const safe = { ...safeRaw, Role: roleMap[safeRaw.Role] || safeRaw.Role }

      const token = signSession({ sub: safe.UserID, role: safe.Role })

      const res = NextResponse.json({ ok: true, user: safe })
      res.cookies.set(COOKIE_NAME, token, { httpOnly: true, path: '/', maxAge: 60 * 60 * 24 * 7 })
      return res
    } catch (err) {
      console.error('auth error', err)
      // fallback to stub below
    }
  }

  // Fallback demo stub
  if (idNumber === '8501015049083' && password === 'password') {
    const user = { UserID: '8501015049083', FirstName: 'John', LastName: 'Doe', Role: 'Traffic Officer' }
    const token = signSession({ sub: user.UserID, role: user.Role })
    const res = NextResponse.json({ ok: true, user })
    res.cookies.set(COOKIE_NAME, token, { httpOnly: true, path: '/', maxAge: 60 * 60 * 24 * 7 })
    return res
  }

  return NextResponse.json({ message: 'Invalid credentials' }, { status: 401 })
}

export async function DELETE() {
  // logout: clear cookie
  const res = NextResponse.json({ ok: true })
  res.cookies.set(COOKIE_NAME, '', { httpOnly: true, path: '/', maxAge: 0 })
  return res
}
