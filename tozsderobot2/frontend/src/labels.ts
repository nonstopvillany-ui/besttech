import type { Risk, TaskStatus } from './api'

export const STATUS_LABELS: Record<TaskStatus, string> = {
  draft: 'Piszkozat',
  analyzing: 'Elemzés alatt',
  awaiting_approval: 'Jóváhagyásra vár',
  approved: 'Jóváhagyva',
  queued: 'Várakozik',
  running: 'Folyamatban',
  testing: 'Tesztelés alatt',
  done: 'Elkészült',
  failed: 'Sikertelen',
  awaiting_deploy: 'Élesítésre vár',
  closed: 'Lezárva',
}
export const ALL_STATUSES = Object.keys(STATUS_LABELS) as TaskStatus[]

export const RISK_LABELS: Record<Risk, string> = {
  low: 'Alacsony', medium: 'Közepes', high: 'Magas', critical: 'Kritikus',
}
export const RISKS = Object.keys(RISK_LABELS) as Risk[]

export const JOB_STATUS_LABELS: Record<string, string> = {
  queued: 'Várakozik', running: 'Fut', testing: 'Tesztelés', succeeded: 'Sikeres', failed: 'Sikertelen', cancelled: 'Visszavonva',
}
export const INCIDENT_STATUS_LABELS: Record<string, string> = {
  open: 'Nyitott', investigating: 'Vizsgálat alatt', resolved: 'Megoldva',
}
export const RELEASE_STATUS_LABELS: Record<string, string> = {
  draft: 'Piszkozat', released: 'Kiadva', rolled_back: 'Visszavonva',
}
export const ROLE_LABELS: Record<string, string> = {
  owner: 'Tulajdonos', dev_service: 'Fejlesztési szolgáltatás', ai_analyst: 'AI-elemző',
  monitoring: 'Rendszerfelügyelet', trading_sim: 'Kereskedési szimulátor',
}
export const ROLE_SCOPES: Record<string, string[]> = {
  dev_service: ['tasks:read', 'jobs:execute'],
  ai_analyst: ['tasks:read', 'analysis:write'],
  monitoring: ['tasks:read', 'system:read'],
}

export const statusLabel = (s: string) => STATUS_LABELS[s as TaskStatus] ?? s
export const riskLabel = (r: string) => RISK_LABELS[r as Risk] ?? r

/** Ezekben az állapotokban a feladat oldala 3 mp-enként frissül. */
export const POLLING_STATUSES: TaskStatus[] = ['analyzing', 'queued', 'running', 'testing']
export const isPolling = (s: TaskStatus) => POLLING_STATUSES.includes(s)

/** A backend workflow.EDITABLE halmazával egyezik. */
export const EDITABLE_STATUSES: TaskStatus[] = ['draft', 'analyzing', 'awaiting_approval', 'approved', 'failed', 'done']
export const isEditable = (s: TaskStatus) => EDITABLE_STATUSES.includes(s)

export type TaskAction =
  | 'analyze' | 'submit' | 'approve' | 'cancel' | 'request_deploy' | 'approve_deploy' | 'reopen' | 'close'

export const ACTION_LABELS: Record<TaskAction, string> = {
  analyze: 'OpenAI-elemzés kérése',
  submit: 'Jóváhagyásra küldés',
  approve: 'Jóváhagyás',
  cancel: 'Visszavonás a sorból',
  request_deploy: 'Élesítés kérése',
  approve_deploy: 'Élesítés jóváhagyása',
  reopen: 'Újranyitás',
  close: 'Lezárás',
}

/** Mely műveletgombok jelennek meg az adott állapotban (a backend állapotgépével összhangban). */
export function actionsFor(s: TaskStatus): TaskAction[] {
  switch (s) {
    case 'draft': return ['analyze', 'submit', 'close']
    case 'analyzing': return ['close']
    case 'awaiting_approval': return ['approve', 'analyze', 'reopen', 'close']
    case 'approved': return ['cancel', 'close']
    case 'queued': return ['cancel', 'close']
    case 'running': case 'testing': return []
    case 'done': return ['request_deploy', 'reopen', 'close']
    case 'failed': return ['reopen', 'close']
    case 'awaiting_deploy': return ['approve_deploy', 'reopen', 'close']
    case 'closed': return []
  }
}

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '–'
  const d = new Date(/[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : iso + 'Z')
  if (isNaN(d.getTime())) return iso
  return d.toLocaleString('hu-HU', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

export const fmtUsd = (x: number) => `${x.toFixed(2)} USD`

export const parsePaths = (text: string) =>
  text.split('\n').map(s => s.trim()).filter(Boolean)

export const isValidTotp = (c: string) => /^\d{6}$/.test(c.trim())
