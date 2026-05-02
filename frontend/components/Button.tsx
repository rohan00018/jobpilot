'use client'
import React from 'react'

type Variant = 'primary' | 'secondary' | 'danger' | 'success'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  loading?: boolean
  fullWidth?: boolean
  size?: 'sm' | 'md' | 'lg'
  children: React.ReactNode
}

const styles: Record<Variant, React.CSSProperties> = {
  primary: {
    background: '#2563EB',
    color: '#FFFFFF',
    border: 'none',
  },
  secondary: {
    background: '#FFFFFF',
    color: '#374151',
    border: '1.5px solid #E5E7EB',
  },
  danger: {
    background: '#DC2626',
    color: '#FFFFFF',
    border: 'none',
  },
  success: {
    background: '#16A34A',
    color: '#FFFFFF',
    border: 'none',
  },
}

const hoverStyles: Record<Variant, string> = {
  primary: '#1D4ED8',
  secondary: '#F9FAFB',
  danger: '#B91C1C',
  success: '#15803D',
}

const sizes = {
  sm: { height: '32px', padding: '0 12px', fontSize: '12px', borderRadius: '6px' },
  md: { height: '40px', padding: '0 20px', fontSize: '14px', borderRadius: '8px' },
  lg: { height: '44px', padding: '0 24px', fontSize: '15px', borderRadius: '10px' },
}

export default function Button({
  variant = 'primary',
  loading = false,
  fullWidth = false,
  size = 'md',
  children,
  disabled,
  style,
  ...props
}: ButtonProps) {
  const [hover, setHover] = React.useState(false)
  const isDisabled = disabled || loading

  const baseStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    fontWeight: 600,
    fontFamily: 'inherit',
    cursor: isDisabled ? 'not-allowed' : 'pointer',
    transition: 'all 150ms ease-in-out',
    width: fullWidth ? '100%' : undefined,
    opacity: isDisabled && variant !== 'primary' ? 0.6 : 1,
    ...styles[variant],
    ...sizes[size],
    ...(variant === 'primary' && isDisabled ? { background: '#94A3B8' } : {}),
    ...(hover && !isDisabled ? { background: hoverStyles[variant] } : {}),
    ...style,
  }

  return (
    <button
      {...props}
      disabled={isDisabled}
      style={baseStyle}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      {loading && <span className="spinner" />}
      {children}
    </button>
  )
}
