import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ApiError } from './api'
import { isValidTotp, riskLabel, statusLabel } from './labels'

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const fnRef = useRef(fn)
  fnRef.current = fn
  const reload = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      setData(await fnRef.current())
      setError(null)
    } catch (e) {
      setError(msg(e))
    } finally {
      setLoading(false)
    }
  }, [])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { reload() }, deps)
  return { data, error, loading, reload, setData }
}

export const msg = (e: unknown) => (e instanceof ApiError || e instanceof Error ? e.message : 'Ismeretlen hiba.')

export function ErrorBox({ error }: { error: string | null | undefined }) {
  if (!error) return null
  return <div className="alert alert-error" role="alert">{error}</div>
}

export function Loading() {
  return <div className="muted">Betöltés…</div>
}

export function Card({ title, actions, children, className = '' }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={'card ' + className}>
      {(title || actions) && <header className="card-head"><h3>{title}</h3><div className="card-actions">{actions}</div></header>}
      <div className="card-body">{children}</div>
    </section>
  )
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge st-${status}`}>{statusLabel(status)}</span>
}

export function RiskBadge({ risk }: { risk: string }) {
  return <span className={`badge risk-${risk}`}>{riskLabel(risk)}</span>
}

export function Badge({ kind, children }: { kind: string; children: ReactNode }) {
  return <span className={`badge b-${kind}`}>{children}</span>
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  )
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <header className="modal-head"><h3>{title}</h3><button className="btn-icon" onClick={onClose} aria-label="Bezárás">×</button></header>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}

/** Friss TOTP-kódot kérő megerősítő ablak (művelet-szintű újrahitelesítés). */
export function TotpModal({ title, children, confirmLabel, withComment = false, danger = false, onConfirm, onClose }: {
  title: string; children?: ReactNode; confirmLabel: string; withComment?: boolean; danger?: boolean
  onConfirm: (code: string, comment: string) => Promise<void>; onClose: () => void
}) {
  const [code, setCode] = useState('')
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isValidTotp(code)) { setError('Adj meg egy 6 számjegyű hitelesítő kódot.'); return }
    setBusy(true); setError(null)
    try { await onConfirm(code.trim(), comment); onClose() } catch (err) { setError(msg(err)); setCode('') } finally { setBusy(false) }
  }
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} className="stack">
        {children}
        <Field label="Friss hitelesítő kód (TOTP)" hint="A hitelesítő alkalmazásban látható 6 számjegyű kód. Egy kód csak egyszer használható.">
          <input className="totp-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus
            value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} placeholder="••••••" />
        </Field>
        {withComment && (
          <Field label="Megjegyzés (nem kötelező)">
            <input value={comment} onChange={e => setComment(e.target.value)} maxLength={1000} />
          </Field>
        )}
        <ErrorBox error={error} />
        <div className="row-end">
          <button type="button" className="btn" onClick={onClose}>Mégse</button>
          <button type="submit" className={danger ? 'btn btn-danger' : 'btn btn-primary'} disabled={busy}>{busy ? 'Folyamatban…' : confirmLabel}</button>
        </div>
      </form>
    </Modal>
  )
}

export function Tabs({ tabs, active, base }: { tabs: { key: string; label: string }[]; active: string; base: string }) {
  return (
    <nav className="tabs">
      {tabs.map(t => <a key={t.key} href={`#/${base}/${t.key}`} className={t.key === active ? 'tab active' : 'tab'}>{t.label}</a>)}
    </nav>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>
}
