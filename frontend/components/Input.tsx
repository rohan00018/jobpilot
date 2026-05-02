'use client'
import React from 'react'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string
  label?: string
}

export default function Input({ error, label, id, style, ...props }: InputProps) {
  const [focused, setFocused] = React.useState(false)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      {label && (
        <label htmlFor={id} style={{ fontSize: '13px', fontWeight: 600, color: '#374151' }}>
          {label}
        </label>
      )}
      <input
        id={id}
        {...props}
        onFocus={(e) => { setFocused(true); props.onFocus?.(e) }}
        onBlur={(e)  => { setFocused(false); props.onBlur?.(e) }}
        style={{
          height: '44px',
          border: `1.5px solid ${error ? '#DC2626' : focused ? '#2563EB' : '#E5E7EB'}`,
          borderRadius: '8px',
          padding: '0 12px',
          fontSize: '14px',
          color: '#111827',
          background: '#FFFFFF',
          outline: 'none',
          width: '100%',
          fontFamily: 'inherit',
          boxShadow: focused ? '0 0 0 3px rgba(37,99,235,0.15)' : 'none',
          transition: 'all 150ms ease-in-out',
          ...style,
        }}
      />
      {error && (
        <span style={{ fontSize: '12px', color: '#DC2626' }}>{error}</span>
      )}
    </div>
  )
}
