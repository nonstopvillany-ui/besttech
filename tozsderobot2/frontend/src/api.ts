// Központi API-kliens. Süti-alapú munkamenet + CSRF-fejléc minden módosító kérésnél.

export type TaskStatus =
  | 'draft' | 'analyzing' | 'awaiting_approval' | 'approved' | 'queued' | 'running'
  | 'testing' | 'done' | 'failed' | 'awaiting_deploy' | 'closed'
export type Risk = 'low' | 'medium' | 'high' | 'critical'

export interface Me {
  username: string; display_name: string; role: string
  mfa_enabled: boolean; mfa_verified: boolean; csrf_token: string | null
}
export interface Task {
  id: number; title: string; description: string; prompt: string; acceptance_criteria: string
  risk_level: Risk; allowed_paths: string[]; base_branch: string; work_branch: string
  status: TaskStatus; status_label: string; spec_version: number; created_at: string; updated_at: string
}
export interface TaskEvent { id: number; ts: string; from_status: string; to_status: string; actor: string; note: string }
export interface Analysis {
  id: number; kind: string; model: string; status: string; output: Record<string, any>
  error: string; cost_usd: number; applied: boolean; created_at: string
}
export interface Approval {
  id: number; kind: string; spec_hash: string; approved_at: string; expires_at: string
  comment: string; consumed_at: string | null; revoked_at: string | null
}
export interface Job {
  id: number; task_id: number; status: string; worker_id: string; queued_at: string
  started_at: string | null; finished_at: string | null; work_branch: string; commit_sha: string
  changed_files: string[]; diff_stat: string; policy_violations: string[]; error: string; cost_usd: number
}
export interface TestReport {
  id: number; success: boolean; passed: number; failed: number; skipped: number; errors: number
  duration_s: number; command: string; output: string; created_at: string
}
export interface JobDetail extends Job { diff_excerpt: string; report: string; agent_output: string; tests: TestReport[] }
export interface TaskDetail extends Task {
  events: TaskEvent[]; analyses: Analysis[]; approvals: Approval[]; jobs: Job[]
  effective_risk: Risk; auto_executable: boolean; spec_hash: string
}
export interface TaskInput {
  title: string; description: string; prompt: string; acceptance_criteria: string
  risk_level: Risk; allowed_paths: string[]; base_branch: string
}
export interface Release {
  id: number; version: string; title: string; notes: string; status: string
  task_ids: number[]; created_at: string; released_at: string | null
}
export interface Incident {
  id: number; title: string; description: string; severity: Risk; status: string
  source: string; task_id: number | null; created_at: string; resolved_at: string | null
}
export interface AuditEntry {
  id: number; ts: string; actor: string; action: string; entity_type: string; entity_id: string
  details: Record<string, any>; hash: string
}
export interface Policy { auto_execute_levels: Risk[]; max_attempts: number; monthly_run_limit: number; require_deploy_approval: boolean }
export interface PolicyResponse {
  policy: Policy; protected_rules: { pattern: string; min_risk: Risk }[]; forbidden_paths: string[]
}
export interface ServiceToken {
  id: number; name: string; username: string; role: string; scopes: string[]
  created_at: string; expires_at: string | null; last_used: string | null; revoked: boolean
}
export interface CostSummary {
  month_start: string; budget_usd: number; spent_usd: number; remaining_usd: number
  by_provider: { provider: string; calls: number; cost_usd: number; tokens: number }[]
  recent: { id: number; ts: string; provider: string; model: string; purpose: string; tokens: number
    cost_usd: number; success: boolean; error: string; task_id: number | null }[]
}
export interface Overview {
  db_ok: boolean; env: string; executor_mode: string; ai_gateway_mode: string; paper_only: boolean
  tasks_by_status: { status: TaskStatus; label: string; count: number }[]
  queue_length: number; running_jobs: number; open_incidents: number
  ai_spent_usd: number; ai_budget_usd: number
  recent_audit: { ts: string; actor: string; action: string; entity: string }[]
}

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

let csrfToken: string | null = null
export const setCsrf = (t: string | null | undefined) => { csrfToken = t ?? null }

export function errorMessage(status: number, body: any): string {
  const d = body?.detail
  if (typeof d === 'string') return d
  if (Array.isArray(d)) {
    return 'Hibás adatok: ' + d.map((e: any) => `${(e.loc || []).slice(1).join('.')}: ${e.msg}`).join('; ')
  }
  if (status === 401) return 'Bejelentkezés szükséges.'
  if (status === 403) return 'Nincs jogosultság ehhez a művelethez.'
  if (status >= 500) return 'Szerverhiba történt.'
  return `Váratlan hiba (${status}).`
}

async function req<T>(method: string, url: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (method !== 'GET' && csrfToken) headers['X-CSRF-Token'] = csrfToken
  let r: Response
  try {
    r = await fetch(url, { method, headers, credentials: 'include', body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError(0, 'A szerver nem érhető el.')
  }
  const text = await r.text()
  let data: any = null
  try { data = text ? JSON.parse(text) : null } catch { data = null }
  if (!r.ok) throw new ApiError(r.status, errorMessage(r.status, data))
  return data as T
}

const get = <T>(u: string) => req<T>('GET', u)
const post = <T>(u: string, b: unknown = {}) => req<T>('POST', u, b)

export const api = {
  // auth
  me: async () => { const m = await get<Me>('/api/auth/me'); setCsrf(m.csrf_token); return m },
  login: async (username: string, password: string) => {
    const r = await post<{ mfa_required: boolean; mfa_setup_required: boolean; csrf_token: string }>('/api/auth/login', { username, password })
    setCsrf(r.csrf_token); return r
  },
  mfaVerify: async (code: string) => { const r = await post<{ csrf_token: string }>('/api/auth/mfa/verify', { code }); setCsrf(r.csrf_token); return r },
  mfaSetup: () => get<{ otpauth_uri: string; secret: string; qr_svg: string }>('/api/auth/mfa/setup'),
  mfaEnable: async (code: string) => { const r = await post<{ csrf_token: string }>('/api/auth/mfa/enable', { code }); setCsrf(r.csrf_token); return r },
  logout: async () => { await post('/api/auth/logout'); setCsrf(null) },

  // tasks
  tasks: (status?: string) => get<Task[]>('/api/tasks' + (status ? `?status=${encodeURIComponent(status)}` : '')),
  task: (id: number) => get<TaskDetail>(`/api/tasks/${id}`),
  createTask: (t: TaskInput) => post<Task>('/api/tasks', t),
  updateTask: (id: number, t: Partial<TaskInput>) => req<Task>('PATCH', `/api/tasks/${id}`, t),
  submitTask: (id: number) => post<Task>(`/api/tasks/${id}/submit`),
  analyzeTask: (id: number) => post<Task>(`/api/tasks/${id}/analyze`),
  applyAnalysis: (id: number, aid: number, fields: string[]) => post<Task>(`/api/tasks/${id}/analyses/${aid}/apply`, { fields }),
  approveTask: (id: number, totp_code: string, comment: string) => post<Job>(`/api/tasks/${id}/approve`, { totp_code, comment }),
  cancelTask: (id: number) => post<Task>(`/api/tasks/${id}/cancel`),
  requestDeploy: (id: number) => post<Task>(`/api/tasks/${id}/request-deploy`),
  approveDeploy: (id: number, totp_code: string, comment: string) => post<Approval>(`/api/tasks/${id}/approve-deploy`, { totp_code, comment }),
  closeTask: (id: number) => post<Task>(`/api/tasks/${id}/close`),
  reopenTask: (id: number) => post<Task>(`/api/tasks/${id}/reopen`),

  // jobs
  jobs: () => get<Job[]>('/api/jobs'),
  job: (id: number) => get<JobDetail>(`/api/jobs/${id}`),

  // releases
  releases: () => get<Release[]>('/api/releases'),
  createRelease: (r: { version: string; title: string; notes: string; task_ids: number[] }) => post<Release>('/api/releases', r),
  publishRelease: (id: number, totp_code: string) => post<Release>(`/api/releases/${id}/publish`, { totp_code }),

  // incidents
  incidents: () => get<Incident[]>('/api/incidents'),
  createIncident: (i: { title: string; description: string; severity: Risk; task_id: number | null }) => post<Incident>('/api/incidents', i),
  updateIncident: (id: number, p: Partial<Pick<Incident, 'status' | 'severity' | 'description'>>) => req<Incident>('PATCH', `/api/incidents/${id}`, p),

  // system
  costs: () => get<CostSummary>('/api/costs/summary'),
  audit: (action?: string) => get<AuditEntry[]>('/api/audit' + (action ? `?action=${encodeURIComponent(action)}` : '')),
  auditVerify: () => get<{ ok: boolean; checked: number; broken_at: number | null }>('/api/audit/verify'),
  policy: () => get<PolicyResponse>('/api/policy'),
  updatePolicy: (p: { auto_execute_levels: Risk[]; max_attempts: number; monthly_run_limit: number; totp_code: string }) =>
    req<{ policy: Policy }>('PUT', '/api/policy', p),
  tokens: () => get<ServiceToken[]>('/api/service-tokens'),
  createToken: (t: { username: string; role: string; name: string; scopes: string[]; expires_days: number; totp_code: string }) =>
    post<{ id: number; token: string; note: string }>('/api/service-tokens', t),
  revokeToken: (id: number) => req<{ ok: boolean }>('DELETE', `/api/service-tokens/${id}`),
  overview: () => get<Overview>('/api/overview'),
}
