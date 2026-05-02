'use client'
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import axios from 'axios'

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'

export interface AuthUser {
  id: number
  username: string
  email: string
  role: 'admin' | 'user'
  is_active: boolean
}

interface AuthContextValue {
  user: AuthUser | null
  token: string | null
  loading: boolean
  login: (username: string, password: string) => Promise<void>
  register: (username: string, email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue>({
  user: null, token: null, loading: true,
  login: async () => {}, register: async () => {}, logout: () => {},
})

const PUBLIC_ROUTES = ['/login', '/register']
const ADMIN_ROUTES  = ['/admin']

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser]   = useState<AuthUser | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const router   = useRouter()
  const pathname = usePathname()

  // On mount — restore token from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('jp_token')
    const storedUser = localStorage.getItem('jp_user')
    if (stored && storedUser) {
      setToken(stored)
      setUser(JSON.parse(storedUser))
    }
    setLoading(false)
  }, [])

  // Route guard
  useEffect(() => {
    if (loading) return
    const isPublic = PUBLIC_ROUTES.some(r => pathname.startsWith(r))
    const isAdmin  = ADMIN_ROUTES.some(r => pathname.startsWith(r))

    if (!isPublic && !user) {
      router.replace('/login')
      return
    }
    if (isAdmin && user?.role !== 'admin') {
      router.replace('/dashboard')
      return
    }
    if (isPublic && user) {
      router.replace(user.role === 'admin' ? '/admin' : '/dashboard')
    }
  }, [loading, user, pathname, router])

  const login = useCallback(async (username: string, password: string) => {
    const { data } = await axios.post(`${BASE}/api/auth/login`, { username, password })
    const { access_token, user: u } = data
    localStorage.setItem('jp_token', access_token)
    localStorage.setItem('jp_user', JSON.stringify(u))
    setToken(access_token)
    setUser(u)
    router.replace(u.role === 'admin' ? '/admin' : '/dashboard')
  }, [router])

  const register = useCallback(async (username: string, email: string, password: string) => {
    const { data } = await axios.post(`${BASE}/api/auth/register`, { username, email, password })
    const { access_token, user: u } = data
    localStorage.setItem('jp_token', access_token)
    localStorage.setItem('jp_user', JSON.stringify(u))
    setToken(access_token)
    setUser(u)
    router.replace(u.role === 'admin' ? '/admin' : '/dashboard')
  }, [router])

  const logout = useCallback(() => {
    localStorage.removeItem('jp_token')
    localStorage.removeItem('jp_user')
    setToken(null)
    setUser(null)
    router.replace('/login')
  }, [router])

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
