'use client'
import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import {
  Users, Briefcase, ShieldCheck, Database, Cpu,
  CheckCircle, XCircle, TrendingUp,
} from 'lucide-react'
import { getAdminStats, getAdminUsers, AdminStats, AdminUser } from '@/lib/api'

// ── Stat card ─────────────────────────────────────────────────────────

function StatCard({
  label, value, sub, icon: Icon, accent,
}: {
  label: string
  value: string | number
  sub?: string
  icon: React.ComponentType<{ size?: number | string; color?: string }>
  accent: string
}) {
  return (
    <div style={{
      background: '#fff',
      border: '1px solid #EDE9FE',
      borderRadius: '16px',
      padding: '24px',
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
        <span style={{ fontSize: '11px', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          {label}
        </span>
        <div style={{
          width: '34px', height: '34px', borderRadius: '10px',
          background: `${accent}18`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon size={18} color={accent} />
        </div>
      </div>
      <div style={{ fontSize: '34px', fontWeight: 800, color: '#111827', lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '6px' }}>{sub}</div>}
    </div>
  )
}

// ── Status pill ───────────────────────────────────────────────────────

function Pill({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
      {ok
        ? <CheckCircle size={15} color="#16A34A" />
        : <XCircle size={15} color="#DC2626" />}
      <span style={{ fontSize: '13px', color: ok ? '#16A34A' : '#DC2626', fontWeight: 600 }}>{label}</span>
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────

export default function AdminPage() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([getAdminStats(), getAdminUsers()])
      .then(([s, u]) => { setStats(s); setUsers(u) })
      .catch(() => toast.error('Failed to load admin data.'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div style={{ padding: '32px 40px', flex: 1, overflowY: 'auto', background: '#F5F3FF' }}>
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#1E1130', margin: '0 0 4px' }}>Admin Overview</h1>
        <p style={{ fontSize: '14px', color: '#7C3AED', margin: 0, fontWeight: 500 }}>
          System health and user management summary
        </p>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '28px' }}>
        <StatCard label="Total Users"       value={loading ? '—' : stats!.total_users}        sub={`${stats?.active_users ?? 0} active`}   icon={Users}       accent="#7C3AED" />
        <StatCard label="Admin Users"       value={loading ? '—' : stats!.admin_users}         sub="with full access"                         icon={ShieldCheck}  accent="#4F46E5" />
        <StatCard label="Total Applications" value={loading ? '—' : stats!.total_applications} sub="across all users"                         icon={Briefcase}    accent="#2563EB" />
        <StatCard label="DB Size"           value={loading ? '—' : `${stats?.db_size_kb} KB`} sub="users.db"                                 icon={Database}     accent="#059669" />
      </div>

      {/* System health + Recent users */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '20px' }}>

        {/* System health */}
        <div style={{
          background: '#fff', borderRadius: '16px', border: '1px solid #EDE9FE',
          padding: '24px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
            <Cpu size={18} color="#7C3AED" />
            <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#111827', margin: 0 }}>System Health</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <p style={{ fontSize: '11px', fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 6px' }}>Services</p>
              <Pill ok={true}  label="FastAPI backend running" />
              <div style={{ marginTop: '6px' }}>
                <Pill ok={!loading && !!stats?.has_openai_key}  label={stats?.has_openai_key ? 'OpenAI API key set' : 'OpenAI API key missing'} />
              </div>
              <div style={{ marginTop: '6px' }}>
                <Pill ok={!loading && !!stats?.faiss_index_exists} label={stats?.faiss_index_exists ? 'FAISS index exists' : 'No FAISS index yet'} />
              </div>
            </div>
            <div style={{ borderTop: '1px solid #F3F4F6', paddingTop: '14px' }}>
              <p style={{ fontSize: '11px', fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 6px' }}>Database</p>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <Database size={14} color="#9CA3AF" />
                <span style={{ fontSize: '13px', color: '#374151' }}>SQLite — users.db ({stats?.db_size_kb ?? '?'} KB)</span>
              </div>
            </div>
            <div style={{ borderTop: '1px solid #F3F4F6', paddingTop: '14px' }}>
              <p style={{ fontSize: '11px', fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 6px' }}>Quick actions</p>
              <a
                href="/admin/users"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '6px',
                  padding: '7px 14px', borderRadius: '8px',
                  background: 'linear-gradient(135deg,#7C3AED,#4F46E5)',
                  color: '#fff', fontSize: '13px', fontWeight: 600,
                  textDecoration: 'none', transition: 'opacity 150ms',
                }}
              >
                <Users size={14} /> Manage Users
              </a>
            </div>
          </div>
        </div>

        {/* Recent users table */}
        <div style={{
          background: '#fff', borderRadius: '16px', border: '1px solid #EDE9FE',
          padding: '24px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', overflow: 'hidden',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <TrendingUp size={18} color="#7C3AED" />
              <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#111827', margin: 0 }}>Recent Users</h2>
            </div>
            <a href="/admin/users" style={{ fontSize: '13px', color: '#7C3AED', fontWeight: 600, textDecoration: 'none' }}>
              View all →
            </a>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#FAF5FF', borderBottom: '2px solid #EDE9FE' }}>
                {['User', 'Email', 'Role', 'Status', 'Last Login'].map(col => (
                  <th key={col} style={{
                    padding: '8px 12px', textAlign: 'left', fontSize: '11px',
                    fontWeight: 700, color: '#7C3AED', textTransform: 'uppercase', letterSpacing: '0.06em',
                  }}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 3 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 5 }).map((_, j) => (
                        <td key={j} style={{ padding: '12px' }}>
                          <div style={{ height: '14px', background: '#F3F4F6', borderRadius: '4px', animation: 'shimmer 1.5s infinite' }} />
                        </td>
                      ))}
                    </tr>
                  ))
                : users.slice(0, 6).map(u => (
                    <tr key={u.id} style={{ borderBottom: '1px solid #F9FAFB' }}>
                      <td style={{ padding: '12px', fontWeight: 600, fontSize: '13px', color: '#111827' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{
                            width: '28px', height: '28px', borderRadius: '50%',
                            background: u.role === 'admin' ? 'linear-gradient(135deg,#7C3AED,#4F46E5)' : 'linear-gradient(135deg,#2563EB,#06B6D4)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: '12px', fontWeight: 700, color: '#fff',
                          }}>
                            {u.username[0].toUpperCase()}
                          </div>
                          {u.username}
                        </div>
                      </td>
                      <td style={{ padding: '12px', fontSize: '13px', color: '#6B7280' }}>{u.email}</td>
                      <td style={{ padding: '12px' }}>
                        <span style={{
                          padding: '3px 10px', borderRadius: '9999px', fontSize: '11px', fontWeight: 700,
                          background: u.role === 'admin' ? '#EDE9FE' : '#DBEAFE',
                          color: u.role === 'admin' ? '#7C3AED' : '#1D4ED8',
                        }}>{u.role}</span>
                      </td>
                      <td style={{ padding: '12px' }}>
                        <span style={{
                          padding: '3px 10px', borderRadius: '9999px', fontSize: '11px', fontWeight: 700,
                          background: u.is_active ? '#DCFCE7' : '#FEE2E2',
                          color: u.is_active ? '#16A34A' : '#DC2626',
                        }}>{u.is_active ? 'Active' : 'Inactive'}</span>
                      </td>
                      <td style={{ padding: '12px', fontSize: '12px', color: '#9CA3AF' }}>
                        {u.last_login
                          ? new Date(u.last_login).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                          : 'Never'}
                      </td>
                    </tr>
                  ))
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
