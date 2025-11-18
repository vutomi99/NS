import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { verifySession, COOKIE_NAME } from './src/lib/auth'

export function middleware(req: NextRequest) {
  const url = req.nextUrl.clone()
  const protectedPaths = ['/admin', '/office', '/roadworthiness']
  if (!protectedPaths.some(p => url.pathname.startsWith(p))) return NextResponse.next()

  const token = req.cookies.get(COOKIE_NAME)?.value
  if (!token) {
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  const payload = verifySession(token)
  if (!payload) {
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // Optionally, role-based gating could be added here
  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*', '/office/:path*', '/roadworthiness/:path*']
}
