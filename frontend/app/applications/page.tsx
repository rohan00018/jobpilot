'use client'
import React, { useEffect, useState, useCallback } from 'react'
import toast from 'react-hot-toast'
import { Download, Edit2, Inbox, Search, Filter } from 'lucide-react'
import Link from 'next/link'
import TopBar from '@/components/TopBar'
import Card from '@/components/Card'
import Badge, { statusBadge, scoreBadge } from '@/components/Badge'
import SkeletonRow from '@/components/SkeletonRow'
import Modal from '@/components/Modal'
import Button from '@/components/Button'
import { getApplications, updateStatus, Application, downloadUrl } from '@/lib/api'

const STATUSES: Application['status'][] = ['Applied', 'Pending', 'Interview', 'Rejected', 'Offer']
const ALL_STATUSES = ['All', ...STATUSES]

export default function ApplicationsPage() {
  const [apps, setApps] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('All')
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

  const filtered = apps.filter((a) => {
    const matchSearch =
      a.company.toLowerCase().includes(search.toLowerCase()) ||
      a.job_title.toLowerCase().includes(search.toLowerCase())
    const matchStatus = filterStatus === 'All' || a.status === filterStatus
    return matchSearch && matchStatus
  })

  async function saveStatus() {
    if (!editApp) return
    setSaving(true)
    try {
      const updated = await updateStatus(editApp.id, editStatus)
      setApps((prev) => prev.map((a) => (a.id === updated.id ? updated : a)))
      toast.success('Status updated!')
      setEditApp(null)
    } catch {
      toast.error('Failed to update status.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', marginLeft: '240px' }}>
      <TopBar title="My Applications" />
      <div style={{ flex: 1, overflowY: 'auto', padding: '32px 40px' }}>

        {/* Search + filter bar */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search
              size={16}
              color="#9CA3AF"
              style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              id="applications-search"
              type="text"
              placeholder="Search by company or role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                height: '40px',
                border: '1.5px solid #E5E7EB',
                borderRadius: '8px',
                paddingLeft: '36px',
                paddingRight: '12px',
                fontSize: '14px',
                color: '#111827',
                background: '#FFFFFF',
                outline: 'none',
                fontFamily: 'inherit',
              }}
            />
          </div>
          <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
            {ALL_STATUSES.map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '9999px',
                  border: `1.5px solid ${filterStatus === s ? '#2563EB' : '#E5E7EB'}`,
                  background: filterStatus === s ? '#EFF6FF' : '#FFFFFF',
                  color: filterStatus === s ? '#2563EB' : '#6B7280',
                  fontSize: '12px',
                  fontWeight: filterStatus === s ? 600 : 400,
                  cursor: 'pointer',
                  transition: 'all 150ms ease',
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <Card style={{ overflow: 'hidden' }}>
          {/* Empty state */}
          {!loading && filtered.length === 0 && (
            <div style={{ textAlign: 'center', padding: '64px 24px' }}>
              <Inbox size={48} color="#E5E7EB" style={{ margin: '0 auto 16px' }} />
              <p style={{ fontSize: '15px', fontWeight: 600, color: '#374151' }}>
                {apps.length === 0 ? 'No applications yet' : 'No results match your search'}
              </p>
              <p style={{ fontSize: '13px', color: '#9CA3AF', marginTop: '4px', marginBottom: '24px' }}>
                {apps.length === 0
                  ? 'Click New Application to get started.'
                  : 'Try adjusting your search or filter.'}
              </p>
              {apps.length === 0 && (
                <Link href="/apply">
                  <Button size="sm">Start New Application</Button>
                </Link>
              )}
            </div>
          )}

          {(loading || filtered.length > 0) && (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#F9FAFB', borderBottom: '2px solid #E5E7EB' }}>
                    {['Company', 'Role', 'Match Score', 'Status', 'Date Applied', 'Notes', 'Actions'].map((col) => (
                      <th
                        key={col}
                        style={{
                          padding: '10px 16px',
                          textAlign: 'left',
                          fontSize: '11px',
                          fontWeight: 600,
                          color: '#6B7280',
                          textTransform: 'uppercase',
                          letterSpacing: '0.06em',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading
                    ? Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} cols={7} />)
                    : filtered.map((app) => (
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

          {/* Count footer */}
          {!loading && apps.length > 0 && (
            <div
              style={{
                borderTop: '1px solid #F3F4F6',
                padding: '12px 16px',
                fontSize: '12px',
                color: '#9CA3AF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span>
                Showing <strong style={{ color: '#374151' }}>{filtered.length}</strong> of{' '}
                <strong style={{ color: '#374151' }}>{apps.length}</strong> applications
              </span>
              <button
                onClick={load}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', display: 'flex', gap: '4px', alignItems: 'center', fontSize: '12px' }}
              >
                <Filter size={12} /> Refresh
              </button>
            </div>
          )}
        </Card>
      </div>

      {/* Edit status modal */}
      <Modal open={!!editApp} onClose={() => setEditApp(null)} title="Update Application Status">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <p style={{ fontSize: '13px', color: '#6B7280', marginBottom: '8px' }}>
            {editApp?.job_title} at {editApp?.company}
          </p>
          {STATUSES.map((s) => (
            <label
              key={s}
              style={{
                display: 'flex', alignItems: 'center', gap: '12px',
                padding: '10px 16px', borderRadius: '8px', cursor: 'pointer',
                background: editStatus === s ? '#EFF6FF' : '#F9FAFB',
                border: `1.5px solid ${editStatus === s ? '#BFDBFE' : '#E5E7EB'}`,
                transition: 'all 150ms ease',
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
      <td style={{ padding: '0 16px', height: '56px', fontSize: '14px', color: '#374151', fontWeight: 600 }}>
        {app.company}
      </td>
      <td style={{ padding: '0 16px', fontSize: '14px', color: '#374151' }}>
        <div style={{ maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {app.job_title}
        </div>
      </td>
      <td style={{ padding: '0 16px' }}>
        <Badge variant={scoreBadge(app.match_score)}>{app.match_score}%</Badge>
      </td>
      <td style={{ padding: '0 16px' }}>
        <Badge variant={statusBadge(app.status)}>{app.status}</Badge>
      </td>
      <td style={{ padding: '0 16px', fontSize: '13px', color: '#6B7280', whiteSpace: 'nowrap' }}>
        {new Date(app.date_applied).toLocaleDateString('en-US', {
          month: 'short', day: 'numeric', year: 'numeric',
        })}
      </td>
      <td style={{ padding: '0 16px', fontSize: '13px', color: '#9CA3AF', maxWidth: '160px' }}>
        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {app.notes ?? '—'}
        </div>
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
                color: '#6B7280', background: hover ? '#F3F4F6' : 'none', border: 'none',
                cursor: 'pointer', transition: 'all 150ms ease', textDecoration: 'none',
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
              color: '#6B7280', background: hover ? '#F3F4F6' : 'none', border: 'none',
              cursor: 'pointer', transition: 'all 150ms ease',
            }}
          >
            <Edit2 size={15} />
          </button>
        </div>
      </td>
    </tr>
  )
}
