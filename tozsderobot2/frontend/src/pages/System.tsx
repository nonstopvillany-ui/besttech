import { useState } from 'react'
import { api, type Risk } from '../api'
import { INCIDENT_STATUS_LABELS, RISK_LABELS, RISKS, fmtDate, fmtUsd } from '../labels'
import { Badge, Card, Empty, ErrorBox, Field, Loading, RiskBadge, msg, useAsync } from '../ui'

const PROVIDER_LABELS: Record<string, string> = { openai: 'OpenAI', anthropic: 'Anthropic', claude_code: 'Claude Code' }

export function CostsPage() {
  const { data, error, loading } = useAsync(() => api.costs())
  if (loading && !data) return <Loading />
  if (!data) return <ErrorBox error={error} />
  const pct = data.budget_usd > 0 ? Math.min(100, (data.spent_usd / data.budget_usd) * 100) : 0
  return (
    <div className="stack">
      <Card title="Havi AI-költségkeret">
        <div className="row-between"><span>Elköltve: <strong>{fmtUsd(data.spent_usd)}</strong></span><span>Keret: <strong>{fmtUsd(data.budget_usd)}</strong></span></div>
        <div className="bar big"><div className={'bar-fill ' + (pct > 85 ? 'bad' : pct > 60 ? 'warn' : '')} style={{ width: pct + '%' }} /></div>
        <div className="muted small">Hátralévő: {fmtUsd(data.remaining_usd)} · a hónap kezdete: {fmtDate(data.month_start)}. A keret elfogyása esetén az AI Gateway minden további hívást megtagad.</div>
      </Card>
      <Card title="Szolgáltatónként (aktuális hónap)">
        {data.by_provider.length === 0 ? <Empty>Ebben a hónapban még nem volt AI-hívás.</Empty> : (
          <table className="table"><thead><tr><th>Szolgáltató</th><th className="num">Hívások</th><th className="num">Tokenek</th><th className="num">Költség</th></tr></thead>
            <tbody>{data.by_provider.map(p => <tr key={p.provider}><td>{PROVIDER_LABELS[p.provider] ?? p.provider}</td><td className="num">{p.calls}</td><td className="num">{p.tokens.toLocaleString('hu-HU')}</td><td className="num">{fmtUsd(p.cost_usd)}</td></tr>)}</tbody></table>
        )}
      </Card>
      <Card title="Legutóbbi hívások">
        {data.recent.length === 0 ? <Empty>Nincs adat.</Empty> : (
          <div className="table-wrap"><table className="table compact">
            <thead><tr><th>Időpont</th><th>Szolgáltató</th><th className="hide-sm">Modell</th><th>Cél</th><th className="num">Tokenek</th><th className="num">Költség</th><th></th></tr></thead>
            <tbody>{data.recent.map(u => (
              <tr key={u.id}><td className="muted">{fmtDate(u.ts)}</td><td>{PROVIDER_LABELS[u.provider] ?? u.provider}</td><td className="hide-sm"><code className="small">{u.model}</code></td>
                <td>{u.purpose}{u.task_id && <> · <a href={`#/fejlesztes/feladat/${u.task_id}`}>#{u.task_id}</a></>}</td>
                <td className="num">{u.tokens}</td><td className="num">{fmtUsd(u.cost_usd)}</td>
                <td>{u.success ? <Badge kind="ok">OK</Badge> : <span title={u.error}><Badge kind="bad">Hiba</Badge></span>}</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </Card>
    </div>
  )
}

export function IncidentsPage() {
  const { data, error, loading, reload } = useAsync(() => api.incidents())
  const [form, setForm] = useState({ title: '', description: '', severity: 'medium' as Risk, task_id: '' })
  const [err, setErr] = useState<string | null>(null)
  const create = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null)
    try {
      await api.createIncident({ title: form.title, description: form.description, severity: form.severity, task_id: form.task_id ? Number(form.task_id) : null })
      setForm({ title: '', description: '', severity: 'medium', task_id: '' }); reload(true)
    } catch (e2) { setErr(msg(e2)) }
  }
  const setStatus = async (id: number, status: string) => {
    try { await api.updateIncident(id, { status }); reload(true) } catch (e) { setErr(msg(e)) }
  }
  return (
    <div className="stack">
      <Card title="Hibajegyek">
        <ErrorBox error={error || err} />
        {loading && !data ? <Loading /> : !data?.length ? <Empty>Nincs hibajegy.</Empty> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>#</th><th>Cím</th><th>Súlyosság</th><th>Állapot</th><th className="hide-sm">Forrás</th><th className="hide-sm">Létrehozva</th></tr></thead>
            <tbody>{data.map(i => (
              <tr key={i.id}>
                <td className="muted">{i.id}</td>
                <td><strong>{i.title}</strong>{i.task_id && <> · <a href={`#/fejlesztes/feladat/${i.task_id}`}>feladat #{i.task_id}</a></>}
                  {i.description && <details><summary className="small">Részletek</summary><pre className="pre-wrap small">{i.description}</pre></details>}</td>
                <td><RiskBadge risk={i.severity} /></td>
                <td><select aria-label="Állapot" value={i.status} onChange={e => setStatus(i.id, e.target.value)}>
                  {Object.entries(INCIDENT_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select></td>
                <td className="hide-sm muted">{i.source}</td>
                <td className="hide-sm muted">{fmtDate(i.created_at)}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </Card>
      <Card title="Új hibajegy">
        <form className="stack" onSubmit={create}>
          <Field label="Cím"><input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required minLength={3} /></Field>
          <Field label="Leírás"><textarea rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></Field>
          <div className="grid-2">
            <Field label="Súlyosság"><select value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value as Risk })}>
              {RISKS.map(r => <option key={r} value={r}>{RISK_LABELS[r]}</option>)}</select></Field>
            <Field label="Kapcsolódó feladat (nem kötelező)"><input inputMode="numeric" value={form.task_id} onChange={e => setForm({ ...form, task_id: e.target.value.replace(/\D/g, '') })} /></Field>
          </div>
          <div className="row-end"><button className="btn btn-primary">Hibajegy rögzítése</button></div>
        </form>
      </Card>
    </div>
  )
}

export function AuditPage() {
  const [action, setAction] = useState('')
  const { data, error, loading } = useAsync(() => api.audit(action || undefined), [action])
  const [verify, setVerify] = useState<{ ok: boolean; checked: number; broken_at: number | null } | null>(null)
  const [verr, setVerr] = useState<string | null>(null)
  return (
    <Card title="Auditnapló (hash-láncolt)" actions={
      <>
        <select aria-label="Művelet szűrése" value={action} onChange={e => setAction(e.target.value)}>
          <option value="">Minden esemény</option>
          <option value="auth">Bejelentkezés</option>
          <option value="task">Feladatok</option>
          <option value="job">Futások</option>
          <option value="policy">Szabályzat</option>
          <option value="token">Tokenek</option>
          <option value="release">Kiadások</option>
        </select>
        <button className="btn btn-primary" onClick={async () => { setVerr(null); try { setVerify(await api.auditVerify()) } catch (e) { setVerr(msg(e)) } }}>Lánc ellenőrzése</button>
      </>
    }>
      {verify && (verify.ok
        ? <div className="alert alert-ok">A lánc ép: {verify.checked} bejegyzés ellenőrizve, módosítás nem található.</div>
        : <div className="alert alert-error">A lánc SÉRÜLT a(z) #{verify.broken_at} bejegyzésnél! ({verify.checked} ép bejegyzés előtte.)</div>)}
      <ErrorBox error={error || verr} />
      {loading && !data ? <Loading /> : !data?.length ? <Empty>Nincs bejegyzés.</Empty> : (
        <div className="table-wrap"><table className="table compact">
          <thead><tr><th>#</th><th>Időpont</th><th>Szereplő</th><th>Művelet</th><th className="hide-sm">Entitás</th><th className="hide-sm">Részletek</th><th className="hide-sm">Hash</th></tr></thead>
          <tbody>{data.map(a => (
            <tr key={a.id}><td className="muted">{a.id}</td><td className="muted">{fmtDate(a.ts)}</td><td>{a.actor}</td><td><code>{a.action}</code></td>
              <td className="hide-sm">{a.entity_type} {a.entity_id}</td>
              <td className="hide-sm"><code className="small details-cell">{Object.keys(a.details).length ? JSON.stringify(a.details) : ''}</code></td>
              <td className="hide-sm"><code className="hash small">{a.hash.slice(0, 10)}…</code></td></tr>
          ))}</tbody>
        </table></div>
      )}
    </Card>
  )
}

export function ResourcesPage() {
  return (
    <Card title="Erőforrások és mentések">
      <p>A CPU-, RAM- és tárhely-mutatók, valamint a mentések állapota <strong>a Proxmox VM-en a monitorozó ügynök telepítése után</strong> jelennek meg itt.</p>
      <ul>
        <li>CPU, RAM és tárhely (VM és a Mester ERP-t védő erőforrás-korlátok)</li>
        <li>Adatforrások állapota (3. fázis)</li>
        <li>PostgreSQL-, konfiguráció-, modell- és auditnapló-mentések, visszaállítási próbák eredménye</li>
      </ul>
    </Card>
  )
}
