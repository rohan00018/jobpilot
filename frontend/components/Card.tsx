import React from 'react'

interface CardProps {
  children: React.ReactNode
  className?: string
  style?: React.CSSProperties
  hover?: boolean
}

export default function Card({ children, style, hover }: CardProps) {
  return (
    <div
      style={{
        background: '#FFFFFF',
        borderRadius: '12px',
        border: '1px solid #F3F4F6',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
        transition: hover ? 'box-shadow 150ms ease-in-out' : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  )
}
