"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

type User = {
  UserID: string
  FirstName?: string
  LastName?: string
  Role?: string
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const router = useRouter()

  useEffect(() => {
    const raw = localStorage.getItem('rtm_user')
    if (raw) setUser(JSON.parse(raw))
  }, [])

  const login = async (idNumber: string, password: string) => {
    const res = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idNumber, password }) })
    if (!res.ok) {
      const json = await res.json().catch(() => ({}))
      throw new Error(json?.message || 'Login failed')
    }
    const json = await res.json()
    setUser(json.user)
    localStorage.setItem('rtm_user', JSON.stringify(json.user))

    // role-based redirect
    const role = json.user?.Role || ''
    if (role === 'System Administrator' || role === 'Government Authority') router.push('/admin')
    else if (role === 'Traffic Officer') router.push('/office')
    else if (role === 'Roadworthiness Inspector') router.push('/roadworthiness')
    else router.push('/user')

    return json.user
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('rtm_user')
    router.push('/login')
  }

  return { user, login, logout }
}

export default useAuth
