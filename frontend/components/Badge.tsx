import React from 'react'

type BadgeVariant = 'primary' | 'success' | 'warning' | 'danger' | 'neutral' | 'purple'

const variantStyles: Record<BadgeVariant, React.CSSProperties> = {
  primary: { background: '#EFF6FF', color: '#2563EB', border: '1px solid #BFDBFE' },
  success: { background: '#F0FDF4', color: '#16A34A', border: '1px solid #BBF7D0' },
  warning: { background: '#FFFBEB', color: '#D97706', border: '1px solid #FDE68A' },
  danger:  { background: '#FEF2F2', color: '#DC2626', border: '1px solid #FECACA' },
  neutral: { background: '#F9FAFB', color: '#6B7280', border: '1px solid #E5E7EB' },
  purple:  { background: '#FDF4FF', color: '#9333EA', border: '1px solid #E9D5FF' },
}

interface BadgeProps {
  variant?: BadgeVariant
  children: React.ReactNode
  style?: React.CSSProperties
}

export default function Badge({ variant = 'neutral', children, style }: BadgeProps) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        borderRadius: '9999px',
        padding: '3px 10px',
        fontSize: '12px',
        fontWeight: 600,
        whiteSpace: 'nowrap',
        ...variantStyles[variant],
        ...style,
      }}
    >
      {children}
    </span>
  )
}

export function statusBadge(status: string) {
  const map: Record<string, BadgeVariant> = {
    Applied:   'primary',
    Pending:   'neutral',
    Interview: 'warning',
    Rejected:  'danger',
    Offer:     'success',
  }
  return map[status] ?? 'neutral'
}

export function scoreBadge(score: number): BadgeVariant {
  if (score >= 80) return 'success'
  if (score >= 60) return 'warning'
  return 'danger'
}
