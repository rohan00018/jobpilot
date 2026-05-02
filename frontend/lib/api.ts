import axios from 'axios'

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'

const api = axios.create({ baseURL: BASE })

// Auto-attach JWT from localStorage on every request
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('jp_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// ── Types ──────────────────────────────────────────────────────────────

export interface JobData {
  title: string
  company: string
  required_skills: string[]
  preferred_skills: string[]
  responsibilities: string[]
  qualifications: string[]
}

export interface GenerateResult {
  resume_url: string
  cover_letter_url: string
  match_score: number
  matched_skills: string[]
  missing_skills: string[]
  application_id: number
}

export interface Application {
  id: number
  job_title: string
  company: string
  url: string
  match_score: number
  status: 'Applied' | 'Pending' | 'Interview' | 'Rejected' | 'Offer'
  date_applied: string
  resume_path: string | null
  cover_letter_path: string | null
  notes: string | null
}

export interface AdminUser {
  id: number
  username: string
  email: string
  role: 'admin' | 'user'
  is_active: boolean
  created_at: string
  last_login: string | null
}

export interface AdminStats {
  total_users: number
  active_users: number
  admin_users: number
  total_applications: number
  has_openai_key: boolean
  faiss_index_exists: boolean
  db_size_kb: number
}

// ── Auth calls ────────────────────────────────────────────────────────

export async function apiLogin(username: string, password: string) {
  const { data } = await api.post('/api/auth/login', { username, password })
  return data
}

export async function apiRegister(username: string, email: string, password: string) {
  const { data } = await api.post('/api/auth/register', { username, email, password })
  return data
}

export async function getMe() {
  const { data } = await api.get('/api/auth/me')
  return data
}

// ── Application API calls ─────────────────────────────────────────────

export async function uploadResume(file: File): Promise<{ session_id: string; pages: number }> {
  const form = new FormData()
  form.append('file', file)
  const { data } = await api.post('/api/upload-resume', form)
  return data
}

export async function scrapeJob(url: string): Promise<JobData> {
  const { data } = await api.post('/api/scrape', { url })
  return data
}

export async function generateApplication(
  sessionId: string,
  jobUrl: string
): Promise<GenerateResult> {
  const { data } = await api.post('/api/generate', {
    session_id: sessionId,
    job_url: jobUrl,
  })
  return data
}

export async function getApplications(): Promise<Application[]> {
  const { data } = await api.get('/api/applications')
  return data
}

export async function updateStatus(id: number, status: Application['status']): Promise<Application> {
  const { data } = await api.patch(`/api/applications/${id}`, { status })
  return data
}

export function downloadUrl(fileId: string): string {
  return `${BASE}/api/download/${fileId}`
}

// ── Settings ──────────────────────────────────────────────────────────

export interface Settings {
  openai_api_key: string
  candidate_name: string
  candidate_email: string
  default_status: string
}

export async function getSettings(): Promise<Settings> {
  const { data } = await api.get('/api/settings')
  return data
}

export async function saveSettings(settings: Settings): Promise<{ ok: boolean; message: string }> {
  const { data } = await api.post('/api/settings', settings)
  return data
}

// ── Admin ─────────────────────────────────────────────────────────────

export async function getAdminStats(): Promise<AdminStats> {
  const { data } = await api.get('/api/admin/stats')
  return data
}

export async function getAdminUsers(): Promise<AdminUser[]> {
  const { data } = await api.get('/api/admin/users')
  return data
}

export async function updateAdminUser(
  id: number,
  body: { role?: string; is_active?: boolean }
): Promise<AdminUser> {
  const { data } = await api.patch(`/api/admin/users/${id}`, body)
  return data
}

export async function deleteAdminUser(id: number): Promise<void> {
  await api.delete(`/api/admin/users/${id}`)
}
