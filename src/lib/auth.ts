import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'replace_with_a_strong_secret'
const COOKIE_NAME = 'rtm_session'

export function signSession(payload: Record<string, any>) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' })
}

export function verifySession(token: string) {
  try {
    return jwt.verify(token, JWT_SECRET) as Record<string, any>
  } catch (err) {
    return null
  }
}

export { COOKIE_NAME }
