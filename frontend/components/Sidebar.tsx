'use client'
import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  BarChart2, PlusCircle, Briefcase, Settings, LogOut, Zap, Shield,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'

const NAV = [
  { href: '/dashboard',    label: 'Dashboard',        icon: BarChart2 },
  { href: '/apply',        label: 'New Application',  icon: PlusCircle },
  { href: '/applications', label: 'My Applications',  icon: Briefcase },
  { href: '/settings',     label: 'Settings',         icon: Settings },
]

export default function Sidebar() {
  const pathname = usePathname()
  const { user, logout } = useAuth()

  return (
    <aside style={{
      position: 'fixed', left: 0, top: 0, bottom: 0, width: '240px',
      background: '#111827', display: 'flex', flexDirection: 'column',
      zIndex: 40, borderRight: '1px solid rgba(255,255,255,0.06)',
    }}>
      {/* Logo */}
      <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: '8px',
            background: 'linear-gradient(135deg,#2563EB,#7C3AED)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Zap size={18} color="#fff" />
          </div>
          <span style={{ color: '#fff', fontWeight: 800, fontSize: '17px', letterSpacing: '-0.3px' }}>
            JobPilot
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href))
          return (
            <Link key={href} href={href} style={{ textDecoration: 'none' }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: '10px',
                padding: '9px 12px', borderRadius: '8px', cursor: 'pointer',
                background: active ? 'rgba(37,99,235,0.15)' : 'transparent',
                borderLeft: active ? '3px solid #2563EB' : '3px solid transparent',
                transition: 'all 150ms ease',
              }}>
                <Icon size={17} color={active ? '#60A5FA' : '#6B7280'} />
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

        {/* Admin link — only for admins */}
        {user?.role === 'admin' && (
          <Link href="/admin" style={{ textDecoration: 'none', marginTop: '8px' }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: '10px',
              padding: '9px 12px', borderRadius: '8px', cursor: 'pointer',
              background: 'rgba(124,58,237,0.12)',
              borderLeft: '3px solid #7C3AED',
              transition: 'all 150ms ease',
            }}>
              <Shield size={17} color="#A78BFA" />
              <span style={{ fontSize: '14px', fontWeight: 600, color: '#C4B5FD' }}>
                Admin Panel
              </span>
            </div>
          </Link>
        )}
      </nav>

      {/* User zone */}
      <div style={{ padding: '16px 12px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: '50%',
            background: 'linear-gradient(135deg,#2563EB,#7C3AED)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '13px', fontWeight: 700, color: '#fff', flexShrink: 0,
          }}>
            {user?.username?.[0]?.toUpperCase() ?? 'U'}
          </div>
          <div style={{ overflow: 'hidden' }}>
            <p style={{ fontSize: '13px', fontWeight: 600, color: '#E5E7EB', margin: 0, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
              {user?.username ?? '...'}
            </p>
            <p style={{ fontSize: '11px', color: '#6B7280', margin: 0 }}>
              {user?.role ?? 'user'}
            </p>
          </div>
        </div>
        <button
          onClick={logout}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: '8px',
            padding: '8px 12px', borderRadius: '8px', background: 'none',
            border: '1px solid rgba(255,255,255,0.08)', cursor: 'pointer',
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
