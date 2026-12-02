import { useState } from 'react'
import type { Risk, TaskInput } from '../api'
import { RISK_LABELS, RISKS, parsePaths } from '../labels'
import { ErrorBox, Field, msg } from '../ui'

export const EMPTY_TASK: TaskInput = {
  title: '', description: '', prompt: '', acceptance_criteria: '', risk_level: 'medium', allowed_paths: [], base_branch: 'main',
}

export function TaskForm({ initial, submitLabel, onSubmit, onCancel }: {
  initial: TaskInput; submitLabel: string; onSubmit: (t: TaskInput) => Promise<void>; onCancel?: () => void
}) {
  const [t, setT] = useState<TaskInput>(initial)
  const [paths, setPaths] = useState(initial.allowed_paths.join('\n'))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const set = <K extends keyof TaskInput>(k: K, v: TaskInput[K]) => setT(p => ({ ...p, [k]: v }))
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError(null)
    try { await onSubmit({ ...t, allowed_paths: parsePaths(paths) }) } catch (err) { setError(msg(err)) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="stack">
      <Field label="Cím"><input name="title" value={t.title} onChange={e => set('title', e.target.value)} required minLength={3} maxLength={200} /></Field>
      <Field label="Leírás" hint="Mit szeretnél elérni, és miért? Az OpenAI-elemző ebből készít javaslatot.">
        <textarea name="description" rows={4} value={t.description} onChange={e => set('description', e.target.value)} />
      </Field>
      <Field label="Claude Code-utasítás" hint="A Claude Code-nak átadott pontos utasítás. Üresen is hagyhatod, és generáltathatod az OpenAI-elemzéssel.">
        <textarea name="prompt" rows={6} className="mono" value={t.prompt} onChange={e => set('prompt', e.target.value)} />
      </Field>
      <Field label="Elfogadási feltételek"><textarea name="acceptance_criteria" rows={3} value={t.acceptance_criteria} onChange={e => set('acceptance_criteria', e.target.value)} /></Field>
      <div className="grid-2">
        <Field label="Kockázati szint" hint="A rendszer az útvonalak alapján automatikusan megemelheti, csökkenteni nem lehet.">
          <select name="risk_level" value={t.risk_level} onChange={e => set('risk_level', e.target.value as Risk)}>
            {RISKS.map(r => <option key={r} value={r}>{RISK_LABELS[r]}</option>)}
          </select>
        </Field>
        <Field label="Alap ág"><input name="base_branch" value={t.base_branch} onChange={e => set('base_branch', e.target.value)} pattern="[A-Za-z0-9._\/\-]+" /></Field>
      </div>
      <Field label="Engedélyezett útvonalak (soronként egy)" hint="Pl. docs/** vagy backend/app/routers/**. Üresen hagyva a feladat legalább „Magas” kockázatú.">
        <textarea name="allowed_paths" rows={3} className="mono" value={paths} onChange={e => setPaths(e.target.value)} />
      </Field>
      <ErrorBox error={error} />
      <div className="row-end">
        {onCancel && <button type="button" className="btn" onClick={onCancel}>Mégse</button>}
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Mentés…' : submitLabel}</button>
      </div>
    </form>
  )
}
