'use client'
import React from 'react'
import { usePathname } from 'next/navigation'
import { AuthProvider } from '@/contexts/AuthContext'
import Sidebar from '@/components/Sidebar'
import AdminSidebar from '@/components/AdminSidebar'

export default function ClientShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  const isLogin  = pathname === '/login'
  const isAdmin  = pathname.startsWith('/admin')

  return (
    <AuthProvider>
      {isLogin ? (
        // Full-screen, no sidebar
        <div style={{ minHeight: '100vh' }}>{children}</div>
      ) : isAdmin ? (
        // Admin layout with purple sidebar
        <div style={{ display: 'flex', minHeight: '100vh' }}>
          <AdminSidebar />
          <main style={{ flex: 1, marginLeft: '240px', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            {children}
          </main>
        </div>
      ) : (
        // Main app layout with navy sidebar
        <div style={{ display: 'flex', minHeight: '100vh' }}>
          <Sidebar />
          <main style={{ flex: 1, marginLeft: '240px', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            {children}
          </main>
        </div>
      )}
    </AuthProvider>
  )
}
