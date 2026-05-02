import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { Toaster } from 'react-hot-toast'
import './globals.css'
import ClientShell from '@/components/ClientShell'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'JobPilot — Autonomous Job Application Agent',
  description: 'Upload your resume, paste a job URL, get a tailored resume and cover letter powered by AI.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className} style={{ margin: 0, background: '#F4F6FA' }}>
        <ClientShell>
          {children}
        </ClientShell>
        <Toaster
          position="top-right"
          toastOptions={{
            style: { background: '#1F2937', color: '#fff', fontSize: '14px' },
            duration: 3000,
          }}
        />
      </body>
    </html>
  )
}
