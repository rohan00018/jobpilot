'use client'
import React, { useCallback, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import {
  Upload, X, AlertTriangle,
  FileText, Check,
} from 'lucide-react'
import TopBar from '@/components/TopBar'
import Button from '@/components/Button'
import Input from '@/components/Input'
import Badge from '@/components/Badge'
import Spinner from '@/components/Spinner'
import { uploadResume, scrapeJob, generateApplication, JobData, GenerateResult } from '@/lib/api'

// ── Step progress bar ────────────────────────────────────────────────

const STEPS = ['Upload Resume', 'Analyse Job', 'Generate']

function StepBar({ current }: { current: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '40px' }}>
      {STEPS.map((label, i) => {
        const done   = i < current
        const active = i === current
        return (
          <React.Fragment key={i}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: done || active ? '#2563EB' : 'transparent',
                  border: done || active ? 'none' : '2px solid #E5E7EB',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: done || active ? '#FFFFFF' : '#9CA3AF',
                  fontSize: '13px',
                  fontWeight: 700,
                  transition: 'all 200ms ease',
                }}
              >
                {done ? <Check size={14} /> : i + 1}
              </div>
              <span
                style={{
                  fontSize: '12px',
                  color: active ? '#111827' : '#9CA3AF',
                  fontWeight: active ? 600 : 400,
                  whiteSpace: 'nowrap',
                }}
              >
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div
                style={{
                  flex: 1,
                  height: '1px',
                  background: i < current ? '#2563EB' : '#E5E7EB',
                  margin: '0 12px',
                  marginBottom: '24px',
                  transition: 'background 200ms ease',
                }}
              />
            )}
          </React.Fragment>
        )
      })}
    </div>
  )
}

// ── Progress steps (Gen phase) ────────────────────────────────────────

const GEN_STEPS = [
  'Parsing resume...',
  'Analysing job requirements...',
  'Tailoring your resume...',
  'Generating PDFs...',
]

type StepStatus = 'pending' | 'active' | 'done'

function GenProgress({ statuses }: { statuses: StepStatus[] }) {
  return (
    <div style={{ margin: '24px 0' }}>
      {GEN_STEPS.map((label, i) => {
        const status = statuses[i]
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div style={{ marginTop: '2px' }}>
                {status === 'done' && (
                  <div style={{
                    width: '16px', height: '16px', borderRadius: '50%',
                    background: '#16A34A', display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <Check size={10} color="white" />
                  </div>
                )}
                {status === 'active' && <Spinner size={16} white={false} />}
                {status === 'pending' && (
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#D1D5DB', margin: '4px' }} />
                )}
              </div>
              {i < GEN_STEPS.length - 1 && (
                <div style={{ width: '1px', height: '28px', background: '#E5E7EB', margin: '4px 0' }} />
              )}
            </div>
            <span
              style={{
                height: '40px',
                display: 'flex',
                alignItems: 'center',
                fontSize: '14px',
                color: status === 'pending' ? '#9CA3AF' : '#374151',
                fontWeight: status === 'active' ? 600 : 400,
              }}
            >
              {label}
            </span>
          </div>
        )
      })}
    </div>
  )
}

// ── Match score arc ───────────────────────────────────────────────────

function ScoreArc({ score }: { score: number }) {
  const r = 30
  const circ = 2 * Math.PI * r
  const offset = circ - (score / 100) * circ
  const color = score >= 80 ? '#16A34A' : score >= 60 ? '#D97706' : '#DC2626'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
      <svg width="72" height="72" viewBox="0 0 72 72">
        <circle cx="36" cy="36" r={r} fill="none" stroke="#E5E7EB" strokeWidth="6" />
        <circle
          cx="36" cy="36" r={r} fill="none"
          stroke={color} strokeWidth="6"
          strokeDasharray={`${circ}`}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 36 36)"
          style={{ transition: 'stroke-dashoffset 600ms ease' }}
        />
        <text x="36" y="38" textAnchor="middle" dominantBaseline="middle"
          fill={color} fontSize="15" fontWeight="800"
        >
          {score}
        </text>
      </svg>
      <span style={{ fontSize: '11px', color: '#6B7280' }}>Match Score</span>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────

export default function ApplyPage() {
  const router = useRouter()
  const [step, setStep] = useState(0)

  // Step 1
  const [file, setFile] = useState<File | null>(null)
  const [pages, setPages] = useState<number>(0)
  const [sessionId, setSessionId] = useState<string>('')
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  // Step 2
  const [jobUrl, setJobUrl] = useState('')
  const [jobData, setJobData] = useState<JobData | null>(null)
  const [scraping, setScraping] = useState(false)
  const [scrapeError, setScrapeError] = useState('')

  // Step 3
  const [genStatuses, setGenStatuses] = useState<StepStatus[]>(['pending','pending','pending','pending'])
  const [generating, setGenerating] = useState(false)
  const [result, setResult] = useState<GenerateResult | null>(null)

  // ── Drag handlers ──
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f?.type === 'application/pdf') handleFile(f)
    else toast.error('Please upload a PDF file.')
  }, [])

  async function handleFile(f: File) {
    if (f.size > 10 * 1024 * 1024) { toast.error('File exceeds 10MB limit.'); return }
    setFile(f)
    setUploading(true)
    try {
      const res = await uploadResume(f)
      setSessionId(res.session_id)
      setPages(res.pages)
      toast.success('Resume uploaded successfully!')
    } catch {
      toast.error('Failed to upload resume. Is the backend running?')
      setFile(null)
    } finally {
      setUploading(false)
    }
  }

  async function handleAnalyse() {
    if (!jobUrl) return
    setScraping(true)
    setScrapeError('')
    setJobData(null)
    try {
      const data = await scrapeJob(jobUrl)
      setJobData(data)
      toast.success('Job analysed!')
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      setScrapeError(msg ?? 'Failed to scrape job. Check the URL.')
    } finally {
      setScraping(false)
    }
  }

  async function handleGenerate() {
    setGenerating(true)
    const advance = (i: number) =>
      setGenStatuses(s => s.map((v, idx) => idx < i ? 'done' : idx === i ? 'active' : 'pending'))

    try {
      for (let i = 0; i < 4; i++) {
        advance(i)
        if (i < 3) await new Promise(r => setTimeout(r, 1200))
      }
      const res = await generateApplication(sessionId, jobUrl)
      setGenStatuses(['done','done','done','done'])
      setResult(res)
      toast.success('Documents generated!')
    } catch {
      toast.error('Generation failed. Ensure OPENAI_API_KEY is set.')
      setGenerating(false)
      setGenStatuses(['pending','pending','pending','pending'])
    }
  }

  const cardStyle: React.CSSProperties = {
    background: '#FFFFFF',
    borderRadius: '14px',
    padding: '40px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', marginLeft: '240px' }}>
      <TopBar title="New Application" />
      <div style={{ flex: 1, overflowY: 'auto', padding: '48px 40px' }}>
        <div style={{ maxWidth: '680px', margin: '0 auto' }}>
          <StepBar current={step} />

          {/* ── STEP 1: Upload ── */}
          {step === 0 && (
            <div style={cardStyle}>
              <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#111827', marginBottom: '8px' }}>
                Upload your resume
              </h2>
              <p style={{ fontSize: '14px', color: '#6B7280', marginBottom: '32px' }}>
                We&apos;ll parse your experience and skills to tailor applications.
              </p>

              {!file ? (
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileRef.current?.click()}
                  style={{
                    border: `2px dashed ${dragging ? '#2563EB' : '#CBD5E1'}`,
                    borderRadius: '12px',
                    background: dragging ? '#DBEAFE' : '#F8FAFC',
                    padding: '48px 32px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'all 200ms ease',
                    transform: dragging ? 'scale(1.01)' : 'scale(1)',
                  }}
                >
                  <Upload size={48} color="#94A3B8" style={{ margin: '0 auto 16px' }} />
                  <p style={{ fontSize: '15px', fontWeight: 500, color: '#374151' }}>
                    Drag &amp; drop your PDF here
                  </p>
                  <p style={{ fontSize: '13px', color: '#2563EB', marginTop: '4px' }}>
                    or click to browse
                  </p>
                  <p style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '8px' }}>
                    PDF only · Max 10MB
                  </p>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".pdf"
                    style={{ display: 'none' }}
                    onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
                    id="resume-upload"
                  />
                </div>
              ) : (
                <div
                  style={{
                    background: '#F0FDF4',
                    border: '1px solid #BBF7D0',
                    borderRadius: '10px',
                    padding: '16px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                  }}
                >
                  <div
                    style={{
                      width: '24px', height: '24px', borderRadius: '50%',
                      background: '#16A34A', display: 'flex', alignItems: 'center',
                      justifyContent: 'center', flexShrink: 0,
                    }}
                  >
                    <Check size={13} color="white" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <span style={{ fontWeight: 600, color: '#111827', fontSize: '14px' }}>{file.name}</span>
                    {pages > 0 && (
                      <span style={{ color: '#6B7280', fontSize: '14px' }}> · {pages} pages</span>
                    )}
                  </div>
                  <button
                    onClick={() => { setFile(null); setSessionId('') }}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', display: 'flex' }}
                  >
                    <X size={18} />
                  </button>
                </div>
              )}

              <Button
                fullWidth
                size="lg"
                style={{ marginTop: '32px', height: '44px', fontSize: '14px', fontWeight: 600 }}
                disabled={!file || uploading || !sessionId}
                loading={uploading}
                onClick={() => setStep(1)}
              >
                {uploading ? 'Uploading...' : 'Continue →'}
              </Button>
            </div>
          )}

          {/* ── STEP 2: Analyse ── */}
          {step === 1 && (
            <div style={cardStyle}>
              <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#111827', marginBottom: '8px' }}>
                Enter the job posting URL
              </h2>
              <p style={{ fontSize: '14px', color: '#6B7280', marginBottom: '32px' }}>
                Paste a link to the job you want to apply for.
              </p>

              <Input
                id="job-url"
                value={jobUrl}
                onChange={(e) => setJobUrl(e.target.value)}
                placeholder="https://careers.company.com/job/..."
                error={scrapeError || undefined}
              />

              <Button
                fullWidth
                size="lg"
                style={{ marginTop: '16px', height: '44px' }}
                loading={scraping}
                disabled={!jobUrl || scraping}
                onClick={handleAnalyse}
              >
                {scraping ? 'Analysing...' : 'Analyse Job'}
              </Button>

              {scrapeError && (
                <div
                  style={{
                    background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '8px',
                    padding: '12px 16px', marginTop: '16px',
                    display: 'flex', alignItems: 'center', gap: '8px',
                  }}
                >
                  <AlertTriangle size={16} color="#DC2626" />
                  <span style={{ fontSize: '13px', color: '#991B1B' }}>{scrapeError}</span>
                </div>
              )}

              {jobData && (
                <div
                  style={{
                    background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px',
                    padding: '20px', marginTop: '16px',
                  }}
                >
                  <div>
                    <p style={{ fontSize: '16px', fontWeight: 700, color: '#111827' }}>{jobData.title}</p>
                    <p style={{ fontSize: '14px', color: '#6B7280' }}>{jobData.company}</p>
                  </div>
                  <div style={{ borderTop: '1px solid #E5E7EB', margin: '12px 0' }} />
                  <p style={{ fontSize: '11px', fontWeight: 600, color: '#9CA3AF', letterSpacing: '0.08em', marginBottom: '8px', textTransform: 'uppercase' }}>
                    Required Skills
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {jobData.required_skills.map((s) => (
                      <Badge key={s} variant="primary">{s}</Badge>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: '12px', marginTop: '32px' }}>
                <Button variant="secondary" onClick={() => setStep(0)} style={{ flex: 1 }}>
                  ← Back
                </Button>
                <Button
                  onClick={() => setStep(2)}
                  disabled={!jobData}
                  style={{ flex: 2 }}
                >
                  Continue →
                </Button>
              </div>
            </div>
          )}

          {/* ── STEP 3: Generate ── */}
          {step === 2 && (
            <div style={cardStyle}>
              <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#111827', marginBottom: '8px' }}>
                Generate your tailored resume
              </h2>
              <p style={{ fontSize: '14px', color: '#6B7280', marginBottom: '32px' }}>
                JobPilot will tailor your resume and write a cover letter.
              </p>

              {!generating && !result && (
                <Button
                  fullWidth
                  style={{ height: '52px', fontSize: '15px', fontWeight: 700, borderRadius: '10px' }}
                  onClick={handleGenerate}
                >
                  ✦ Generate Tailored Resume
                </Button>
              )}

              {(generating || result) && (
                <GenProgress statuses={genStatuses} />
              )}

              {result && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '24px' }}>
                    <a
                      href={result.resume_url}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                        height: '44px', background: '#16A34A', color: '#FFFFFF',
                        borderRadius: '8px', fontSize: '14px', fontWeight: 600,
                        textDecoration: 'none', transition: 'background 150ms ease-in-out',
                      }}
                    >
                      <FileText size={16} /> Download Resume PDF
                    </a>
                    <a
                      href={result.cover_letter_url}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                        height: '44px', background: '#2563EB', color: '#FFFFFF',
                        borderRadius: '8px', fontSize: '14px', fontWeight: 600,
                        textDecoration: 'none', transition: 'background 150ms ease-in-out',
                      }}
                    >
                      <FileText size={16} /> Download Cover Letter
                    </a>
                  </div>

                  {/* Skill gap analysis */}
                  <div
                    style={{
                      marginTop: '24px', background: '#F8FAFC',
                      border: '1px solid #E2E8F0', borderRadius: '12px', padding: '24px',
                    }}
                  >
                    <p style={{ fontSize: '15px', fontWeight: 700, color: '#111827', marginBottom: '20px' }}>
                      Skill Match Analysis
                    </p>
                    <div style={{ display: 'flex', gap: '32px', alignItems: 'flex-start' }}>
                      <ScoreArc score={result.match_score} />
                      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div>
                          <p style={{ fontSize: '12px', fontWeight: 700, color: '#16A34A', marginBottom: '8px' }}>
                            Matched Skills
                          </p>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                            {result.matched_skills.map((s) => (
                              <Badge key={s} variant="success">{s}</Badge>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p style={{ fontSize: '12px', fontWeight: 700, color: '#D97706', marginBottom: '8px' }}>
                            Missing Skills
                          </p>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                            {result.missing_skills.map((s) => (
                              <Badge key={s} variant="warning">{s}</Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <Button
                    variant="secondary"
                    fullWidth
                    style={{ marginTop: '20px' }}
                    onClick={() => router.push('/dashboard')}
                  >
                    View in Dashboard →
                  </Button>
                </>
              )}

              {!generating && !result && (
                <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                  <Button variant="secondary" onClick={() => setStep(1)} style={{ flex: 1 }}>
                    ← Back
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
