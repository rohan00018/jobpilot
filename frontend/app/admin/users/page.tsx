'use client'
import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Search, MoreVertical, Shield, UserX, Trash2 } from 'lucide-react'
import { getAdminUsers, updateAdminUser, deleteAdminUser, AdminUser } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  // Modals / Dropdowns
  const [menuOpenId, setMenuOpenId] = useState<number | null>(null)
  
  async function load() {
    setLoading(true)
    try {
      const data = await getAdminUsers()
      setUsers(data)
    } catch {
      toast.error('Failed to load users.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  // Close dropdown on click outside
  useEffect(() => {
    const handleBodyClick = () => setMenuOpenId(null)
    document.body.addEventListener('click', handleBodyClick)
    return () => document.body.removeEventListener('click', handleBodyClick)
  }, [])

  const filtered = users.filter(u => 
    u.username.toLowerCase().includes(search.toLowerCase()) || 
    u.email.toLowerCase().includes(search.toLowerCase())
  )

  async function handleToggleRole(id: number, currentRole: string) {
    const newRole = currentRole === 'admin' ? 'user' : 'admin'
    try {
      const updated = await updateAdminUser(id, { role: newRole })
      setUsers(prev => prev.map(u => u.id === id ? updated : u))
      toast.success(`Role changed to ${newRole}`)
    } catch {
      toast.error('Failed to update role')
    }
  }

  async function handleToggleActive(id: number, currentActive: boolean) {
    try {
      const updated = await updateAdminUser(id, { is_active: !currentActive })
      setUsers(prev => prev.map(u => u.id === id ? updated : u))
      toast.success(updated.is_active ? 'User activated' : 'User deactivated')
    } catch {
      toast.error('Failed to update status')
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('Are you sure you want to delete this user? This cannot be undone.')) return
    try {
      await deleteAdminUser(id)
      setUsers(prev => prev.filter(u => u.id !== id))
      toast.success('User deleted')
    } catch {
      toast.error('Failed to delete user')
    }
  }

  return (
    <div style={{ padding: '32px 40px', flex: 1, overflowY: 'auto', background: '#F5F3FF' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '28px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#1E1130', margin: '0 0 4px' }}>Manage Users</h1>
          <p style={{ fontSize: '14px', color: '#7C3AED', margin: 0, fontWeight: 500 }}>
            View, edit roles, and suspend user accounts
          </p>
        </div>
        <div style={{ position: 'relative', width: '300px' }}>
          <Search size={16} color="#9CA3AF" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="Search users..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              width: '100%', height: '40px', padding: '0 12px 0 36px',
              borderRadius: '10px', border: '1px solid #EDE9FE',
              outline: 'none', fontSize: '14px', boxShadow: '0 1px 4px rgba(0,0,0,0.02)',
            }}
          />
        </div>
      </div>

      <div style={{
        background: '#fff', borderRadius: '16px', border: '1px solid #EDE9FE',
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)', overflow: 'visible', paddingBottom: '40px'
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#FAF5FF', borderBottom: '2px solid #EDE9FE' }}>
              {['User', 'Role', 'Status', 'Joined', 'Actions'].map(col => (
                <th key={col} style={{
                  padding: '14px 20px', textAlign: 'left', fontSize: '11px',
                  fontWeight: 700, color: '#7C3AED', textTransform: 'uppercase', letterSpacing: '0.06em',
                }}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
               <tr><td colSpan={5} style={{ padding: '40px', textAlign: 'center', color: '#9CA3AF' }}>Loading...</td></tr>
            ) : filtered.length === 0 ? (
               <tr><td colSpan={5} style={{ padding: '40px', textAlign: 'center', color: '#9CA3AF' }}>No users found.</td></tr>
            ) : filtered.map(u => {
              const isMe = u.id === currentUser?.id
              return (
                <tr key={u.id} style={{ borderBottom: '1px solid #F9FAFB' }}>
                  <td style={{ padding: '16px 20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{
                        width: '36px', height: '36px', borderRadius: '50%',
                        background: u.role === 'admin' ? 'linear-gradient(135deg,#7C3AED,#4F46E5)' : 'linear-gradient(135deg,#2563EB,#06B6D4)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '14px', fontWeight: 700, color: '#fff',
                      }}>
                        {u.username[0].toUpperCase()}
                      </div>
                      <div>
                        <p style={{ margin: 0, fontWeight: 700, fontSize: '14px', color: '#111827' }}>
                          {u.username} {isMe && <span style={{ fontSize: '11px', fontWeight: 600, color: '#9CA3AF', background: '#F3F4F6', padding: '2px 6px', borderRadius: '4px', marginLeft: '6px' }}>YOU</span>}
                        </p>
                        <p style={{ margin: 0, fontSize: '13px', color: '#6B7280' }}>{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '16px 20px' }}>
                    <span style={{
                      padding: '4px 12px', borderRadius: '9999px', fontSize: '12px', fontWeight: 700,
                      background: u.role === 'admin' ? '#EDE9FE' : '#DBEAFE',
                      color: u.role === 'admin' ? '#7C3AED' : '#1D4ED8',
                    }}>{u.role}</span>
                  </td>
                  <td style={{ padding: '16px 20px' }}>
                    <span style={{
                      padding: '4px 12px', borderRadius: '9999px', fontSize: '12px', fontWeight: 700,
                      background: u.is_active ? '#DCFCE7' : '#FEE2E2',
                      color: u.is_active ? '#16A34A' : '#DC2626',
                    }}>{u.is_active ? 'Active' : 'Inactive'}</span>
                  </td>
                  <td style={{ padding: '16px 20px', fontSize: '13px', color: '#6B7280' }}>
                    {new Date(u.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                  </td>
                  <td style={{ padding: '16px 20px', position: 'relative' }}>
                    {!isMe && (
                      <button
                        onClick={(e) => { e.stopPropagation(); setMenuOpenId(menuOpenId === u.id ? null : u.id) }}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', borderRadius: '6px', color: '#9CA3AF' }}
                      >
                        <MoreVertical size={18} />
                      </button>
                    )}
                    
                    {/* Dropdown Menu */}
                    {menuOpenId === u.id && (
                      <div style={{
                        position: 'absolute', right: '40px', top: '24px', width: '180px',
                        background: '#fff', borderRadius: '12px', border: '1px solid #E5E7EB',
                        boxShadow: '0 10px 25px rgba(0,0,0,0.1)', zIndex: 50, overflow: 'hidden',
                      }}>
                        <button
                          onClick={() => handleToggleRole(u.id, u.role)}
                          style={{
                            width: '100%', display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 16px',
                            background: 'none', border: 'none', borderBottom: '1px solid #F3F4F6',
                            cursor: 'pointer', fontSize: '13px', color: '#374151', textAlign: 'left',
                          }}
                        >
                          <Shield size={14} /> Make {u.role === 'admin' ? 'User' : 'Admin'}
                        </button>
                        <button
                          onClick={() => handleToggleActive(u.id, u.is_active)}
                          style={{
                            width: '100%', display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 16px',
                            background: 'none', border: 'none', borderBottom: '1px solid #F3F4F6',
                            cursor: 'pointer', fontSize: '13px', color: '#374151', textAlign: 'left',
                          }}
                        >
                          <UserX size={14} /> {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          onClick={() => handleDelete(u.id)}
                          style={{
                            width: '100%', display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 16px',
                            background: 'none', border: 'none', cursor: 'pointer',
                            fontSize: '13px', color: '#DC2626', textAlign: 'left', fontWeight: 600,
                          }}
                        >
                          <Trash2 size={14} /> Delete User
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
