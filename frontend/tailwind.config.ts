import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'bg-page':        '#F4F6FA',
        'bg-card':        '#FFFFFF',
        'bg-sidebar':     '#111827',
        'sidebar-text':   '#9CA3AF',
        'sidebar-active': '#FFFFFF',
        'sidebar-accent': '#2563EB',
        'primary':        '#2563EB',
        'primary-hover':  '#1D4ED8',
        'success':        '#16A34A',
        'warning':        '#D97706',
        'danger':         '#DC2626',
        'neutral-50':     '#F9FAFB',
        'neutral-100':    '#F3F4F6',
        'neutral-200':    '#E5E7EB',
        'neutral-400':    '#9CA3AF',
        'neutral-700':    '#374151',
        'neutral-900':    '#111827',
        'text-primary':   '#111827',
        'text-secondary': '#6B7280',
        'border-col':     '#E5E7EB',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        'sm':   '6px',
        'md':   '10px',
        'lg':   '14px',
        'full': '9999px',
      },
      boxShadow: {
        'card':  '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
        'hover': '0 4px 12px rgba(0,0,0,0.10)',
      },
      spacing: {
        '1': '4px',
        '2': '8px',
        '3': '12px',
        '4': '16px',
        '5': '20px',
        '6': '24px',
        '8': '32px',
        '10': '40px',
        '12': '48px',
        '16': '64px',
      },
      keyframes: {
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition:  '200% 0' },
        },
        spin: {
          '0%':   { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.4s ease-in-out infinite',
        spin: 'spin 600ms linear infinite',
      },
    },
  },
  plugins: [],
}

export default config
