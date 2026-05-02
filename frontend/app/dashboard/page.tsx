'use client'
import React, { useEffect, useState, useCallback } from 'react'
import toast from 'react-hot-toast'
import {
  BarChart2, Briefcase, Calendar, Trophy,
  Download, Edit2, Inbox,
  ArrowUpDown, ArrowUp, ArrowDown, type LucideIcon,
} from 'lucide-react'
import Link from 'next/link'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip as RTooltip,
  ResponsiveContainer, Cell
} from 'recharts'
import TopBar from '@/components/TopBar'
import Card from '@/components/Card'
import Badge, { statusBadge, scoreBadge } from '@/components/Badge'
import SkeletonRow from '@/components/SkeletonRow'
import Modal from '@/components/Modal'
import Button from '@/components/Button'
import { getApplications, updateStatus, Application, downloadUrl } from '@/lib/api'

// ── Stat card ────────────────────────────────────────────────────────

function StatCard({
  label, value, icon: Icon, iconBg, iconColor, trend,
}: {
  label: string; value: string | number;
  icon: LucideIcon;
  iconBg: string; iconColor: string; trend?: string;
}) {
  return (
    <Card style={{ padding: '24px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '16px' }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          {label}
        </span>
        <div
          style={{
            width: '32px', height: '32px', borderRadius: '8px',
            background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <Icon size={18} color={iconColor} />
        </div>
      </div>
      <div style={{ fontSize: '32px', fontWeight: 800, color: '#111827', lineHeight: 1 }}>
        {value}
      </div>
      {trend && (
        <div style={{ marginTop: '8px', fontSize: '12px', color: '#16A34A', fontWeight: 600 }}>
          {trend}
        </div>
      )}
    </Card>
  )
}

// ── Status dropdown in modal ─────────────────────────────────────────

const STATUSES: Application['status'][] = ['Applied', 'Pending', 'Interview', 'Rejected', 'Offer']

// ── Custom tooltip for recharts ───────────────────────────────────────

function CustomTooltip({ active, payload, label }: {
  active?: boolean;
  payload?: { value: number }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: '#1F2937', color: '#FFFFFF', fontSize: '12px',
      borderRadius: '6px', padding: '6px 10px',
    }}>
      <p style={{ fontWeight: 600 }}>{label}</p>
      <p>{payload[0].value} apps</p>
    </div>
  )
}

// ── Main ─────────────────────────────────────────────────────────────

const BAR_COLORS: Record<string, string> = {
  Applied: '#2563EB', Pending: '#D97706', Interview: '#16A34A',
  Rejected: '#DC2626', Offer: '#9333EA',
}

type SortKey = 'match_score' | 'date_applied'
type SortDir = 'asc' | 'desc'

export default function DashboardPage() {
  const [apps, setApps] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)
  const [sortKey, setSortKey] = useState<SortKey>('date_applied')
  const [sortDir, setSortDir] = useState<SortDir>('desc')
  const [editApp, setEditApp] = useState<Application | null>(null)
  const [editStatus, setEditStatus] = useState<Application['status']>('Applied')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getApplications()
      setApps(data)
    } catch {
      toast.error('Could not load applications. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('desc') }
  }

  const sorted = [...apps].sort((a, b) => {
    const mul = sortDir === 'asc' ? 1 : -1
    if (sortKey === 'match_score') return (a.match_score - b.match_score) * mul
    return (new Date(a.date_applied).getTime() - new Date(b.date_applied).getTime()) * mul
  })

  // Stat computations
  const total = apps.length
  const avgScore = total ? Math.round(apps.reduce((s, a) => s + a.match_score, 0) / total) : 0
  const interviews = apps.filter(a => a.status === 'Interview').length
  const offers = apps.filter(a => a.status === 'Offer').length

  // Chart data
  const chartData = ['Applied', 'Pending', 'Interview', 'Rejected', 'Offer'].map(s => ({
    status: s,
    count: apps.filter(a => a.status === s).length,
  }))

  async function saveStatus() {
    if (!editApp) return
    setSaving(true)
    try {
      const updated = await updateStatus(editApp.id, editStatus)
      setApps(prev => prev.map(a => a.id === updated.id ? updated : a))
      toast.success('Status updated!')
      setEditApp(null)
    } catch {
      toast.error('Failed to update status.')
    } finally {
      setSaving(false)
    }
  }

  function SortIcon({ col }: { col: SortKey }) {
    if (sortKey !== col) return <ArrowUpDown size={12} color="#9CA3AF" />
    return sortDir === 'asc'
      ? <ArrowUp size={12} color="#2563EB" />
      : <ArrowDown size={12} color="#2563EB" />
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', marginLeft: '240px' }}>
      <TopBar title="Dashboard" />
      <div style={{ flex: 1, overflowY: 'auto', padding: '32px 40px' }}>

        {/* Stat cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px', marginBottom: '32px' }}>
          <StatCard label="Total Applications" value={total} icon={Briefcase} iconBg="#EFF6FF" iconColor="#2563EB" trend="↑ All time" />
          <StatCard label="Avg Match Score" value={`${avgScore}%`} icon={BarChart2} iconBg="#F0FDF4" iconColor="#16A34A" />
          <StatCard label="Interviews" value={interviews} icon={Calendar} iconBg="#FFFBEB" iconColor="#D97706" />
          <StatCard label="Offers" value={offers} icon={Trophy} iconBg="#FDF4FF" iconColor="#9333EA" />
        </div>

        {/* Chart + Table */}
        <div style={{ display: 'grid', gridTemplateColumns: '40fr 60fr', gap: '24px' }}>

          {/* Bar chart */}
          <Card style={{ padding: '24px' }}>
            <p style={{ fontSize: '15px', fontWeight: 700, color: '#111827', marginBottom: '20px' }}>
              Applications by Status
            </p>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={chartData} barSize={28}>
                <XAxis
                  dataKey="status"
                  tick={{ fontSize: 11, fill: '#9CA3AF' }}
                  axisLine={false} tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#9CA3AF' }}
                  axisLine={false} tickLine={false}
                  allowDecimals={false}
                />
                <RTooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry) => (
                    <Cell key={entry.status} fill={BAR_COLORS[entry.status]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>

          {/* Applications table */}
          <Card style={{ padding: '24px', overflow: 'hidden' }}>
            <p style={{ fontSize: '15px', fontWeight: 700, color: '#111827', marginBottom: '16px' }}>
              All Applications
            </p>

            {/* Empty state */}
            {!loading && apps.length === 0 && (
              <div style={{ textAlign: 'center', padding: '48px 24px' }}>
                <Inbox size={48} color="#E5E7EB" style={{ margin: '0 auto 16px' }} />
                <p style={{ fontSize: '15px', fontWeight: 600, color: '#374151' }}>No applications yet</p>
                <p style={{ fontSize: '13px', color: '#9CA3AF', marginTop: '4px', marginBottom: '24px' }}>
                  Click New Application to get started.
                </p>
                <Link href="/apply">
                  <Button size="sm">Start New Application</Button>
                </Link>
              </div>
            )}

            {/* Table */}
            {(loading || apps.length > 0) && (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#F9FAFB', borderBottom: '2px solid #E5E7EB' }}>
                      {['Company', 'Role', 'Match Score', 'Status', 'Date', 'Actions'].map((col) => {
                        const isSortable = col === 'Match Score' || col === 'Date'
                        const sortK: SortKey = col === 'Match Score' ? 'match_score' : 'date_applied'
                        return (
                          <th
                            key={col}
                            onClick={isSortable ? () => toggleSort(sortK) : undefined}
                            style={{
                              padding: '10px 16px',
                              textAlign: 'left',
                              fontSize: '11px',
                              fontWeight: 600,
                              color: '#6B7280',
                              textTransform: 'uppercase',
                              letterSpacing: '0.06em',
                              cursor: isSortable ? 'pointer' : 'default',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              {col}
                              {isSortable && <SortIcon col={sortK} />}
                            </span>
                          </th>
                        )
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {loading
                      ? Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} cols={6} />)
                      : sorted.map((app) => (
                          <AppRow
                            key={app.id}
                            app={app}
                            onEdit={() => { setEditApp(app); setEditStatus(app.status) }}
                          />
                        ))
                    }
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Edit status modal */}
      <Modal open={!!editApp} onClose={() => setEditApp(null)} title="Update Application Status">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {STATUSES.map(s => (
            <label
              key={s}
              style={{
                display: 'flex', alignItems: 'center', gap: '12px',
                padding: '12px 16px', borderRadius: '8px', cursor: 'pointer',
                background: editStatus === s ? '#EFF6FF' : '#F9FAFB',
                border: `1.5px solid ${editStatus === s ? '#BFDBFE' : '#E5E7EB'}`,
              }}
            >
              <input
                type="radio"
                name="status"
                value={s}
                checked={editStatus === s}
                onChange={() => setEditStatus(s)}
                style={{ accentColor: '#2563EB' }}
              />
              <Badge variant={statusBadge(s)}>{s}</Badge>
            </label>
          ))}
          <Button fullWidth loading={saving} onClick={saveStatus} style={{ marginTop: '8px' }}>
            Save Status
          </Button>
        </div>
      </Modal>
    </div>
  )
}

function AppRow({ app, onEdit }: { app: Application; onEdit: () => void }) {
  const [hover, setHover] = useState(false)

  return (
    <tr
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        borderBottom: '1px solid #F3F4F6',
        background: hover ? '#F9FAFB' : '#FFFFFF',
        transition: 'background 150ms ease',
      }}
    >
      <td style={{ padding: '0 16px', height: '56px', fontSize: '14px', color: '#374151', fontWeight: 500 }}>
        {app.company}
      </td>
      <td style={{ padding: '0 16px', fontSize: '14px', color: '#374151' }}>
        <div style={{ maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {app.job_title}
        </div>
      </td>
      <td style={{ padding: '0 16px' }}>
        <Badge variant={scoreBadge(app.match_score)}>{app.match_score}%</Badge>
      </td>
      <td style={{ padding: '0 16px' }}>
        <Badge variant={statusBadge(app.status)}>{app.status}</Badge>
      </td>
      <td style={{ padding: '0 16px', fontSize: '13px', color: '#6B7280' }}>
        {new Date(app.date_applied).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
      </td>
      <td style={{ padding: '0 16px' }}>
        <div style={{ display: 'flex', gap: '4px' }}>
          {app.resume_path && (
            <a
              href={downloadUrl(app.resume_path)}
              target="_blank"
              rel="noreferrer"
              title="Download resume"
              style={{
                width: '30px', height: '30px', borderRadius: '6px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#6B7280', background: 'none', border: 'none', cursor: 'pointer',
                transition: 'all 150ms ease',
              }}
            >
              <Download size={15} />
            </a>
          )}
          <button
            onClick={onEdit}
            title="Edit status"
            style={{
              width: '30px', height: '30px', borderRadius: '6px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#6B7280', background: 'none', border: 'none', cursor: 'pointer',
              transition: 'all 150ms ease',
            }}
          >
            <Edit2 size={15} />
          </button>
        </div>
      </td>
    </tr>
  )
}
