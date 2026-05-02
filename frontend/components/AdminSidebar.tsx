'use client'
import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Users, Briefcase, Server, LogOut, Shield } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'

const NAV = [
  { href: '/admin',        label: 'Overview',    icon: LayoutDashboard },
  { href: '/admin/users',  label: 'Users',       icon: Users },
  { href: '/admin/apps',   label: 'Applications',icon: Briefcase },
  { href: '/admin/system', label: 'System',      icon: Server },
]

export default function AdminSidebar() {
  const pathname = usePathname()
  const { user, logout } = useAuth()

  return (
    <aside style={{
      position: 'fixed', left: 0, top: 0, bottom: 0, width: '240px',
      background: '#1E1130',
      display: 'flex', flexDirection: 'column',
      zIndex: 40, borderRight: '1px solid rgba(124,58,237,0.2)',
    }}>
      {/* Logo */}
      <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid rgba(124,58,237,0.15)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: '8px',
            background: 'linear-gradient(135deg,#7C3AED,#4F46E5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Shield size={18} color="#fff" />
          </div>
          <div>
            <p style={{ color: '#fff', fontWeight: 800, fontSize: '15px', margin: 0 }}>JobPilot</p>
            <p style={{ color: '#A78BFA', fontWeight: 600, fontSize: '10px', margin: 0, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Admin Panel</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href
          return (
            <Link key={href} href={href} style={{ textDecoration: 'none' }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: '10px',
                padding: '9px 12px', borderRadius: '8px', cursor: 'pointer',
                background: active ? 'rgba(124,58,237,0.2)' : 'transparent',
                borderLeft: active ? '3px solid #7C3AED' : '3px solid transparent',
                transition: 'all 150ms ease',
              }}>
                <Icon size={17} color={active ? '#A78BFA' : '#6B7280'} />
                <span style={{
                  fontSize: '14px', fontWeight: active ? 600 : 400,
                  color: active ? '#E5E7EB' : '#9CA3AF',
                }}>
                  {label}
                </span>
              </div>
            </Link>
          )
        })}

        {/* Back to app */}
        <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid rgba(124,58,237,0.15)' }}>
          <Link href="/dashboard" style={{ textDecoration: 'none' }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: '10px',
              padding: '9px 12px', borderRadius: '8px',
              background: 'transparent', transition: 'all 150ms ease',
            }}>
              <LayoutDashboard size={17} color="#6B7280" />
              <span style={{ fontSize: '13px', color: '#6B7280' }}>← Back to App</span>
            </div>
          </Link>
        </div>
      </nav>

      {/* User zone */}
      <div style={{ padding: '16px 12px', borderTop: '1px solid rgba(124,58,237,0.15)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: '50%',
            background: 'linear-gradient(135deg,#7C3AED,#4F46E5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '13px', fontWeight: 700, color: '#fff', flexShrink: 0,
          }}>
            {user?.username?.[0]?.toUpperCase() ?? 'A'}
          </div>
          <div>
            <p style={{ fontSize: '13px', fontWeight: 600, color: '#E5E7EB', margin: 0 }}>{user?.username}</p>
            <p style={{ fontSize: '11px', color: '#A78BFA', margin: 0, fontWeight: 600 }}>Administrator</p>
          </div>
        </div>
        <button
          onClick={logout}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: '8px',
            padding: '8px 12px', borderRadius: '8px', background: 'none',
            border: '1px solid rgba(124,58,237,0.2)', cursor: 'pointer',
            color: '#9CA3AF', fontSize: '13px', transition: 'all 150ms ease',
          }}
        >
          <LogOut size={14} />
          Sign out
        </button>
      </div>
    </aside>
  )
}
