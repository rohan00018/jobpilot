'use client'
import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Save, Key, User, RefreshCw, Eye, EyeOff, CheckCircle } from 'lucide-react'
import TopBar from '@/components/TopBar'
import Card from '@/components/Card'
import Button from '@/components/Button'
import Input from '@/components/Input'
import { getSettings, saveSettings, Settings } from '@/lib/api'

const STATUS_OPTIONS = ['Applied', 'Pending', 'Interview', 'Rejected', 'Offer']

export default function SettingsPage() {
  const [form, setForm] = useState<Settings>({
    openai_api_key: '',
    candidate_name: '',
    candidate_email: '',
    default_status: 'Applied',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showKey, setShowKey] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    getSettings()
      .then((data) => setForm(data))
      .catch(() => toast.error('Could not load settings. Is the backend running?'))
      .finally(() => setLoading(false))
  }, [])

  function update(field: keyof Settings, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
    setSaved(false)
  }

  async function handleSave() {
    setSaving(true)
    try {
      await saveSettings(form)
      toast.success('Settings saved!')
      setSaved(true)
    } catch {
      toast.error('Failed to save settings.')
    } finally {
      setSaving(false)
    }
  }

  const section = (title: string, subtitle: string, icon: React.ReactNode) => (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', marginBottom: '8px' }}>
      <div style={{
        width: '36px', height: '36px', borderRadius: '8px', background: '#EFF6FF',
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        {icon}
      </div>
      <div>
        <p style={{ fontSize: '15px', fontWeight: 700, color: '#111827' }}>{title}</p>
        <p style={{ fontSize: '13px', color: '#6B7280', marginTop: '2px' }}>{subtitle}</p>
      </div>
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', marginLeft: '240px' }}>
      <TopBar title="Settings" />
      <div style={{ flex: 1, overflowY: 'auto', padding: '32px 40px' }}>
        <div style={{ maxWidth: '640px', display: 'flex', flexDirection: 'column', gap: '24px' }}>

          {/* OpenAI API Key */}
          <Card style={{ padding: '28px' }}>
            {section(
              'OpenAI API Key',
              'Required for job analysis, resume tailoring, and cover letter generation.',
              <Key size={18} color="#2563EB" />
            )}
            <div style={{ marginTop: '20px', position: 'relative' }}>
              <Input
                id="openai-key"
                type={showKey ? 'text' : 'password'}
                placeholder="sk-..."
                value={form.openai_api_key === '***' ? '' : form.openai_api_key}
                onChange={(e) => update('openai_api_key', e.target.value)}
              />
              <button
                onClick={() => setShowKey(!showKey)}
                style={{
                  position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', display: 'flex',
                }}
              >
                {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <p style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '8px' }}>
              Your key is stored in the backend <code style={{ background: '#F3F4F6', padding: '1px 4px', borderRadius: '4px' }}>.env</code> file and never sent to the frontend.
            </p>
          </Card>

          {/* Candidate Info */}
          <Card style={{ padding: '28px' }}>
            {section(
              'Your Profile',
              'Used in generated resumes and cover letters.',
              <User size={18} color="#2563EB" />
            )}
            <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <Input
                id="candidate-name"
                label="Full Name"
                placeholder="Jane Smith"
                value={form.candidate_name}
                onChange={(e) => update('candidate_name', e.target.value)}
              />
              <Input
                id="candidate-email"
                label="Email Address"
                type="email"
                placeholder="jane@example.com"
                value={form.candidate_email}
                onChange={(e) => update('candidate_email', e.target.value)}
              />
            </div>
          </Card>

          {/* Defaults */}
          <Card style={{ padding: '28px' }}>
            {section(
              'Application Defaults',
              'Set the default status for newly tracked applications.',
              <RefreshCw size={18} color="#2563EB" />
            )}
            <div style={{ marginTop: '20px' }}>
              <label style={{ fontSize: '13px', fontWeight: 600, color: '#374151', display: 'block', marginBottom: '8px' }}>
                Default Application Status
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {STATUS_OPTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => update('default_status', s)}
                    style={{
                      padding: '6px 16px',
                      borderRadius: '9999px',
                      border: `1.5px solid ${form.default_status === s ? '#2563EB' : '#E5E7EB'}`,
                      background: form.default_status === s ? '#EFF6FF' : '#FFFFFF',
                      color: form.default_status === s ? '#2563EB' : '#374151',
                      fontSize: '13px',
                      fontWeight: form.default_status === s ? 600 : 400,
                      cursor: 'pointer',
                      transition: 'all 150ms ease',
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          {/* Save button */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Button
              fullWidth
              loading={loading || saving}
              onClick={handleSave}
              disabled={loading}
              style={{ height: '44px', fontSize: '14px', fontWeight: 600 }}
            >
              <Save size={16} />
              {saving ? 'Saving...' : 'Save Settings'}
            </Button>
            {saved && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#16A34A', fontSize: '13px', fontWeight: 600, whiteSpace: 'nowrap' }}>
                <CheckCircle size={16} />
                Saved!
              </div>
            )}
          </div>

          {/* Info card */}
          <Card style={{ padding: '20px', background: '#F8FAFC', border: '1px solid #E2E8F0' }}>
            <p style={{ fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '8px' }}>
              Backend connection
            </p>
            <p style={{ fontSize: '13px', color: '#6B7280' }}>
              API URL: <code style={{ background: '#F3F4F6', padding: '1px 6px', borderRadius: '4px' }}>
                {process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'}
              </code>
            </p>
            <p style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '8px' }}>
              To change the API URL, edit <code style={{ background: '#F3F4F6', padding: '1px 4px', borderRadius: '4px' }}>frontend/.env.local</code> and restart the dev server.
            </p>
          </Card>
        </div>
      </div>
    </div>
  )
}
