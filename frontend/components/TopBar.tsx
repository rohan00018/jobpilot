'use client'
import { Bell } from 'lucide-react'
import Link from 'next/link'

export default function TopBar({ title }: { title: string }) {
  return (
    <header
      style={{
        height: '64px',
        background: '#FFFFFF',
        borderBottom: '1px solid #E5E7EB',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 32px',
        flexShrink: 0,
      }}
    >
      <h1 style={{ fontSize: '18px', fontWeight: 700, color: '#111827' }}>{title}</h1>
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <button
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: '#6B7280',
            padding: '6px',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <Bell size={20} />
        </button>
        <Link
          href="/apply"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: '#2563EB',
            color: '#FFFFFF',
            height: '36px',
            padding: '0 16px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: 600,
            textDecoration: 'none',
            transition: 'background 150ms ease-in-out',
          }}
        >
          + New Application
        </Link>
      </div>
    </header>
  )
}
