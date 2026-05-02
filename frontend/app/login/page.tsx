'use client'
import React, { useState } from 'react'
import { Zap, Eye, EyeOff, AlertCircle } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'

export default function LoginPage() {
  const { login } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!username || !password) { setError('Please enter your username and password.'); return }
    setLoading(true)
    setError('')
    try {
      await login(username, password)
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setError(detail ?? 'Login failed. Check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  const inputStyle = (focused: boolean): React.CSSProperties => ({
    width: '100%',
    height: '46px',
    border: `1.5px solid ${focused ? '#7C3AED' : '#2D1B5E'}`,
    borderRadius: '10px',
    padding: '0 14px',
    fontSize: '14px',
    color: '#F3F4F6',
    background: 'rgba(255,255,255,0.06)',
    outline: 'none',
    fontFamily: 'inherit',
    boxSizing: 'border-box',
    transition: 'border-color 150ms ease',
  })

  const [focusedField, setFocusedField] = useState<string | null>(null)

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0F0720 0%, #1a0a3e 50%, #0d1b3e 100%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '24px',
      position: 'relative', overflow: 'hidden',
    }}>
      {/* Background glow orbs */}
      <div style={{
        position: 'absolute', width: '500px', height: '500px', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(124,58,237,0.15) 0%, transparent 70%)',
        top: '-100px', left: '-100px', pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', width: '400px', height: '400px', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(37,99,235,0.12) 0%, transparent 70%)',
        bottom: '-50px', right: '-50px', pointerEvents: 'none',
      }} />

      <div style={{ width: '100%', maxWidth: '400px', position: 'relative', zIndex: 1 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{
            width: '56px', height: '56px', borderRadius: '16px',
            background: 'linear-gradient(135deg,#7C3AED,#2563EB)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px',
            boxShadow: '0 0 40px rgba(124,58,237,0.4)',
          }}>
            <Zap size={28} color="#fff" />
          </div>
          <h1 style={{ color: '#F9FAFB', fontSize: '26px', fontWeight: 800, margin: '0 0 6px', letterSpacing: '-0.5px' }}>
            Welcome to JobPilot
          </h1>
          <p style={{ color: '#9CA3AF', fontSize: '14px', margin: 0 }}>
            Sign in to your account to continue
          </p>
        </div>

        {/* Card */}
        <div style={{
          background: 'rgba(255,255,255,0.05)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(124,58,237,0.25)',
          borderRadius: '20px',
          padding: '36px',
          boxShadow: '0 25px 50px rgba(0,0,0,0.4)',
        }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {/* Error */}
            {error && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                background: 'rgba(220,38,38,0.15)', border: '1px solid rgba(220,38,38,0.3)',
                borderRadius: '8px', padding: '10px 14px',
              }}>
                <AlertCircle size={16} color="#F87171" />
                <p style={{ color: '#FCA5A5', fontSize: '13px', margin: 0 }}>{error}</p>
              </div>
            )}

            {/* Username */}
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#D1D5DB', marginBottom: '8px' }}>
                Username
              </label>
              <input
                id="login-username"
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={e => setUsername(e.target.value)}
                onFocus={() => setFocusedField('username')}
                onBlur={() => setFocusedField(null)}
                style={inputStyle(focusedField === 'username')}
                autoComplete="username"
              />
            </div>

            {/* Password */}
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#D1D5DB', marginBottom: '8px' }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="login-password"
                  type={showPw ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  style={{ ...inputStyle(focusedField === 'password'), paddingRight: '44px' }}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  style={{
                    position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280',
                    display: 'flex', padding: 0,
                  }}
                >
                  {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              id="login-submit"
              type="submit"
              disabled={loading}
              style={{
                height: '48px', borderRadius: '10px',
                background: loading
                  ? 'rgba(124,58,237,0.4)'
                  : 'linear-gradient(135deg,#7C3AED,#2563EB)',
                border: 'none', color: '#fff', fontWeight: 700, fontSize: '15px',
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'all 150ms ease',
                boxShadow: loading ? 'none' : '0 4px 20px rgba(124,58,237,0.4)',
                fontFamily: 'inherit',
              }}
            >
              {loading ? 'Signing in...' : 'Sign in →'}
            </button>

            <div style={{ textAlign: 'center', marginTop: '4px' }}>
              <a href="/register" style={{ color: '#9CA3AF', fontSize: '13px', textDecoration: 'none' }}>
                Don't have an account? <span style={{ color: '#A78BFA', fontWeight: 600 }}>Sign up</span>
              </a>
            </div>
          </form>

          {/* Demo credentials hint */}
          <div style={{
            marginTop: '24px', padding: '14px 16px',
            background: 'rgba(124,58,237,0.08)',
            border: '1px solid rgba(124,58,237,0.2)',
            borderRadius: '10px',
          }}>
            <p style={{ fontSize: '12px', fontWeight: 700, color: '#A78BFA', margin: '0 0 8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Demo Accounts
            </p>
            {[
              { label: 'Admin', user: 'admin', pass: 'admin123' },
              { label: 'User', user: 'demo', pass: 'demo123' },
            ].map(({ label, user, pass }) => (
              <button
                key={user}
                onClick={() => { setUsername(user); setPassword(pass) }}
                style={{
                  display: 'block', width: '100%', textAlign: 'left',
                  background: 'none', border: 'none', cursor: 'pointer',
                  padding: '3px 0', color: '#9CA3AF', fontSize: '12px', fontFamily: 'inherit',
                }}
              >
                <span style={{ color: '#C4B5FD', fontWeight: 600 }}>{label}:</span>{' '}
                {user} / {pass}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
