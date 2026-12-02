import { useEffect, useState } from 'react'
import { api, type Risk } from '../api'
import { JOB_STATUS_LABELS, RELEASE_STATUS_LABELS, RISK_LABELS, ROLE_LABELS, ROLE_SCOPES, fmtDate, fmtUsd } from '../labels'
import { go } from '../routes'
import { Badge, Card, Empty, ErrorBox, Field, Loading, RiskBadge, TotpModal, msg, useAsync } from '../ui'

const JobBadge = ({ s }: { s: string }) => <span className={`badge job-${s}`}>{JOB_STATUS_LABELS[s] ?? s}</span>

export function JobDetailPage({ id }: { id: number }) {
  const { data: j, error, loading, reload } = useAsync(() => api.job(id), [id])
  useEffect(() => {
    if (!j || !['queued', 'running', 'testing'].includes(j.status)) return
    const t = setInterval(() => reload(true), 3000)
    return () => clearInterval(t)
  }, [j?.status, reload])
  if (loading && !j) return <Loading />
  if (!j) return <ErrorBox error={error} />
  return (
    <div className="stack">
      <div className="task-head"><div>
        <div className="muted small"><a href={`#/fejlesztes/feladat/${j.task_id}`}>← Feladat #{j.task_id}</a></div>
        <h2>Claude Code-futás #{j.id}</h2>
        <div className="row-wrap"><JobBadge s={j.status} /> <span className="muted small">Worker: {j.worker_id || '–'}</span></div>
      </div></div>
      <ErrorBox error={error} />
      <div className="kpis">
        <div className="kpi"><div className="kpi-label">Sorba állítva</div><div className="kpi-sub">{fmtDate(j.queued_at)}</div></div>
        <div className="kpi"><div className="kpi-label">Indult / befejeződött</div><div className="kpi-sub">{fmtDate(j.started_at)} – {fmtDate(j.finished_at)}</div></div>
        <div className="kpi"><div className="kpi-label">Munkaág</div><div className="kpi-sub"><code>{j.work_branch || '–'}</code></div><div className="kpi-sub">commit: <code>{j.commit_sha ? j.commit_sha.slice(0, 12) : '–'}</code></div></div>
        <div className="kpi"><div className="kpi-label">Költség</div><div className="kpi-value">{fmtUsd(j.cost_usd)}</div></div>
      </div>
      {j.error && <div className="alert alert-error pre-wrap"><strong>Hiba:</strong> {j.error}</div>}
      {j.policy_violations.length > 0 && <Card title="Szabálysértések – a módosítás elvetve" className="card-bad"><ul>{j.policy_violations.map((v, i) => <li key={i}>{v}</li>)}</ul></Card>}
      <Card title={`Tesztek (${j.tests.length})`}>
        {j.tests.length === 0 ? <Empty>Nem futottak tesztek.</Empty> : j.tests.map(t => (
          <div key={t.id} className="stack-sm">
            <div className="row-wrap">
              {t.success ? <Badge kind="ok">Sikeres</Badge> : <Badge kind="bad">Sikertelen</Badge>}
              <span className="test-count ok">{t.passed} sikeres</span>
              <span className="test-count bad">{t.failed} hibás</span>
              <span className="test-count">{t.skipped} kihagyva</span>
              <span className="test-count">{t.errors} hiba</span>
              <span className="muted small">{t.duration_s.toFixed(1)} mp · <code>{t.command}</code></span>
            </div>
            <details><summary>Tesztkimenet</summary><pre className="log">{t.output}</pre></details>
          </div>
        ))}
      </Card>
      <Card title={`Módosított fájlok (${j.changed_files.length})`}>
        {j.changed_files.length === 0 ? <Empty>Nincs módosított fájl.</Empty> : <ul className="files">{j.changed_files.map(f => <li key={f}><code>{f}</code></li>)}</ul>}
        {j.diff_stat && <pre className="log">{j.diff_stat}</pre>}
        {j.diff_excerpt && <details><summary>Változások (diff-részlet)</summary><pre className="log diff">{j.diff_excerpt}</pre></details>}
      </Card>
      <Card title="Fejlesztési jelentés">
        {j.report ? <div className="pre-wrap report">{j.report}</div> : <Empty>Nincs jelentés.</Empty>}
        {j.agent_output && <details><summary>Ügynök nyers kimenete</summary><pre className="log">{j.agent_output}</pre></details>}
      </Card>
    </div>
  )
}

export function QueuePage() {
  const { data, error, loading, reload } = useAsync(() => api.jobs())
  useEffect(() => { const t = setInterval(() => reload(true), 5000); return () => clearInterval(t) }, [reload])
  return (
    <Card title="Végrehajtási sor és futások" actions={<button className="btn btn-sm" onClick={() => reload()}>Frissítés</button>}>
      <ErrorBox error={error} />
      {loading && !data ? <Loading /> : !data?.length ? <Empty>A sor üres.</Empty> : (
        <div className="table-wrap"><table className="table clickable">
          <thead><tr><th>#</th><th>Feladat</th><th>Állapot</th><th className="hide-sm">Ág</th><th className="hide-sm">Sorba állítva</th><th className="hide-sm">Befejezve</th></tr></thead>
          <tbody>{data.map(j => (
            <tr key={j.id} onClick={() => go(`fejlesztes/futas/${j.id}`)}>
              <td><a href={`#/fejlesztes/futas/${j.id}`}>{j.id}</a></td>
              <td><a href={`#/fejlesztes/feladat/${j.task_id}`} onClick={e => e.stopPropagation()}>#{j.task_id}</a></td>
              <td><JobBadge s={j.status} /></td>
              <td className="hide-sm"><code className="small">{j.work_branch || '–'}</code></td>
              <td className="hide-sm muted">{fmtDate(j.queued_at)}</td>
              <td className="hide-sm muted">{fmtDate(j.finished_at)}</td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </Card>
  )
}

export function ReleasesPage() {
  const { data, error, loading, reload } = useAsync(() => api.releases())
  const [form, setForm] = useState({ version: '', title: '', notes: '', task_ids: '' })
  const [formError, setFormError] = useState<string | null>(null)
  const [publishId, setPublishId] = useState<number | null>(null)
  const create = async (e: React.FormEvent) => {
    e.preventDefault(); setFormError(null)
    try {
      await api.createRelease({ version: form.version.trim(), title: form.title, notes: form.notes,
        task_ids: form.task_ids.split(/[,\s]+/).filter(Boolean).map(Number).filter(n => !isNaN(n)) })
      setForm({ version: '', title: '', notes: '', task_ids: '' }); reload(true)
    } catch (err) { setFormError(msg(err)) }
  }
  return (
    <div className="stack">
      <Card title="Kiadások">
        <ErrorBox error={error} />
        {loading && !data ? <Loading /> : !data?.length ? <Empty>Még nincs kiadás.</Empty> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Verzió</th><th>Cím</th><th>Állapot</th><th className="hide-sm">Feladatok</th><th className="hide-sm">Kiadva</th><th></th></tr></thead>
            <tbody>{data.map(r => (
              <tr key={r.id}>
                <td><strong>{r.version}</strong></td><td>{r.title}<div className="muted small pre-wrap">{r.notes}</div></td>
                <td><Badge kind={r.status === 'released' ? 'ok' : 'muted'}>{RELEASE_STATUS_LABELS[r.status] ?? r.status}</Badge></td>
                <td className="hide-sm">{r.task_ids.map(id => <a key={id} className="chip" href={`#/fejlesztes/feladat/${id}`}>#{id}</a>)}</td>
                <td className="hide-sm muted">{fmtDate(r.released_at)}</td>
                <td>{r.status === 'draft' && <button className="btn btn-sm btn-primary" onClick={() => setPublishId(r.id)}>Közzététel</button>}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </Card>
      <Card title="Új kiadás">
        <form onSubmit={create} className="stack">
          <div className="grid-2">
            <Field label="Verziószám" hint="Szemantikus verzió, pl. 0.2.0"><input value={form.version} onChange={e => setForm({ ...form, version: e.target.value })} required /></Field>
            <Field label="Cím"><input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></Field>
          </div>
          <Field label="Kiadási megjegyzések"><textarea rows={3} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></Field>
          <Field label="Kapcsolódó feladatok azonosítói" hint="Vesszővel elválasztva, pl. 3, 5, 8"><input value={form.task_ids} onChange={e => setForm({ ...form, task_ids: e.target.value })} /></Field>
          <ErrorBox error={formError} />
          <div className="row-end"><button className="btn btn-primary">Kiadás létrehozása</button></div>
        </form>
      </Card>
      {publishId !== null && (
        <TotpModal title="Kiadás közzététele" confirmLabel="Közzéteszem" onClose={() => setPublishId(null)}
          onConfirm={async code => { await api.publishRelease(publishId, code); await reload(true) }}>
          <p>A kiadás közzététele hitelesített tulajdonosi döntésként kerül az auditnaplóba.</p>
        </TotpModal>
      )}
    </div>
  )
}

export function PolicyPage() {
  const { data, error, loading, reload } = useAsync(() => api.policy())
  const [draft, setDraft] = useState<{ levels: Risk[]; max_attempts: number; monthly_run_limit: number } | null>(null)
  const [confirm, setConfirm] = useState(false)
  useEffect(() => { if (data) setDraft({ levels: data.policy.auto_execute_levels, max_attempts: data.policy.max_attempts, monthly_run_limit: data.policy.monthly_run_limit }) }, [data])
  if (loading && !data) return <Loading />
  if (!data || !draft) return <ErrorBox error={error} />
  const toggle = (r: Risk) => setDraft({ ...draft, levels: draft.levels.includes(r) ? draft.levels.filter(x => x !== r) : [...draft.levels, r] })
  return (
    <div className="stack">
      <Card title="Jóváhagyási határok">
        <p className="muted">Melyik kockázati szintű feladatot indíthatja a Claude Code automatikusan a te jóváhagyásod után. A „Kritikus” szint (kockázatkezelés, kereskedési motor, biztonság, infrastruktúra) soha nem automatizálható.</p>
        <div className="stack">
          <div className="row-wrap">
            {(['low', 'medium', 'high', 'critical'] as Risk[]).map(r => (
              <label key={r} className={'check ' + (r === 'critical' ? 'disabled' : '')}>
                <input type="checkbox" disabled={r === 'critical'} checked={r !== 'critical' && draft.levels.includes(r)} onChange={() => toggle(r)} />
                {RISK_LABELS[r]}
              </label>
            ))}
          </div>
          <div className="grid-2">
            <Field label="Max. próbálkozás feladatonként (1–5)"><input type="number" min={1} max={5} value={draft.max_attempts} onChange={e => setDraft({ ...draft, max_attempts: Number(e.target.value) })} /></Field>
            <Field label="Havi Claude Code-futáskeret"><input type="number" min={0} value={draft.monthly_run_limit} onChange={e => setDraft({ ...draft, monthly_run_limit: Number(e.target.value) })} /></Field>
          </div>
          <div className="muted small">Élesítési jóváhagyás: <strong>mindig kötelező</strong> (nem kapcsolható ki).</div>
          <div className="row-end"><button className="btn btn-primary" onClick={() => setConfirm(true)}>Módosítások mentése</button></div>
        </div>
      </Card>
      <div className="grid-2">
        <Card title="Védett útvonal-szabályok">
          <p className="muted small">Ha egy feladat ezekre az útvonalakra írhat, a kockázati szintje legalább a megadott.</p>
          <table className="table compact"><thead><tr><th>Minta</th><th>Min. kockázat</th></tr></thead>
            <tbody>{data.protected_rules.map(r => <tr key={r.pattern}><td><code>{r.pattern}</code></td><td><RiskBadge risk={r.min_risk} /></td></tr>)}</tbody></table>
        </Card>
        <Card title="Tiltott útvonalak">
          <p className="muted small">Ezeket az AI-fejlesztő semmilyen jóváhagyással nem módosíthatja; ha mégis hozzájuk nyúl, a futás eredménye elvetésre kerül.</p>
          <ul className="files">{data.forbidden_paths.map(p => <li key={p}><code>{p}</code></li>)}</ul>
        </Card>
      </div>
      {confirm && (
        <TotpModal title="Szabályzat módosítása" confirmLabel="Mentés" onClose={() => setConfirm(false)}
          onConfirm={async code => { await api.updatePolicy({ auto_execute_levels: draft.levels, max_attempts: draft.max_attempts, monthly_run_limit: draft.monthly_run_limit, totp_code: code }); await reload(true) }}>
          <p>Automatikusan indítható szintek: <strong>{draft.levels.map(l => RISK_LABELS[l]).join(', ') || 'egyik sem'}</strong></p>
        </TotpModal>
      )}
    </div>
  )
}

export function TokensPage() {
  const { data, error, loading, reload } = useAsync(() => api.tokens())
  const [form, setForm] = useState({ username: '', role: 'ai_analyst', name: '', scopes: ROLE_SCOPES.ai_analyst, expires_days: 90 })
  const [confirm, setConfirm] = useState(false)
  const [created, setCreated] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const setRole = (role: string) => setForm({ ...form, role, scopes: ROLE_SCOPES[role] })
  const toggleScope = (s: string) => setForm({ ...form, scopes: form.scopes.includes(s) ? form.scopes.filter(x => x !== s) : [...form.scopes, s] })
  return (
    <div className="stack">
      {created && (
        <div className="alert alert-warn">
          <strong>Az új token (csak most látható – tárold biztonságos titokkezelőben):</strong>
          <code className="secret">{created}</code>
          <div className="row-end"><button className="btn btn-sm" onClick={() => setCreated(null)}>Elmentettem</button></div>
        </div>
      )}
      <Card title="Szolgáltatásfiókok és API-tokenek">
        <p className="muted small">A szolgáltatásfiókok (worker, AI-elemző, monitorozás) soha nem kaphatnak jóváhagyási jogot. Egy API-üzenet önmagában nem minősül tulajdonosi jóváhagyásnak.</p>
        <ErrorBox error={error || err} />
        {loading && !data ? <Loading /> : !data?.length ? <Empty>Nincs szolgáltatásfiók.</Empty> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Név</th><th>Fiók / szerepkör</th><th>Jogosultságok</th><th className="hide-sm">Lejár</th><th className="hide-sm">Utoljára</th><th></th></tr></thead>
            <tbody>{data.map(t => (
              <tr key={t.id} className={t.revoked ? 'revoked' : ''}>
                <td>{t.name}</td><td>{t.username}<div className="muted small">{ROLE_LABELS[t.role] ?? t.role}</div></td>
                <td>{t.scopes.map(s => <code key={s} className="chip">{s}</code>)}</td>
                <td className="hide-sm muted">{fmtDate(t.expires_at)}</td><td className="hide-sm muted">{fmtDate(t.last_used)}</td>
                <td>{t.revoked ? <Badge kind="bad">Visszavonva</Badge> : <button className="btn btn-sm btn-ghost-danger" onClick={async () => {
                  if (!window.confirm('Biztosan visszavonod a tokent?')) return
                  try { await api.revokeToken(t.id); reload(true) } catch (e) { setErr(msg(e)) }
                }}>Visszavonás</button>}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </Card>
      <Card title="Új szolgáltatásfiók-token">
        <form className="stack" onSubmit={e => { e.preventDefault(); setConfirm(true) }}>
          <div className="grid-2">
            <Field label="Fiók azonosító" hint="kisbetű, szám, - és _"><input value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} pattern="[a-z0-9_\-]{3,64}" required /></Field>
            <Field label="Megnevezés"><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required /></Field>
            <Field label="Szerepkör"><select value={form.role} onChange={e => setRole(e.target.value)}>
              {Object.keys(ROLE_SCOPES).map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
            </select></Field>
            <Field label="Érvényesség (nap)"><input type="number" min={1} max={365} value={form.expires_days} onChange={e => setForm({ ...form, expires_days: Number(e.target.value) })} /></Field>
          </div>
          <div className="row-wrap">{ROLE_SCOPES[form.role].map(s => (
            <label key={s} className="check"><input type="checkbox" checked={form.scopes.includes(s)} onChange={() => toggleScope(s)} /> <code>{s}</code></label>
          ))}</div>
          <div className="row-end"><button className="btn btn-primary">Token létrehozása</button></div>
        </form>
      </Card>
      {confirm && (
        <TotpModal title="Szolgáltatásfiók-token létrehozása" confirmLabel="Létrehozás" onClose={() => setConfirm(false)}
          onConfirm={async code => { const r = await api.createToken({ ...form, totp_code: code }); setCreated(r.token); await reload(true) }}>
          <p><strong>{form.username}</strong> ({ROLE_LABELS[form.role]}) – {form.scopes.join(', ')}</p>
        </TotpModal>
      )}
    </div>
  )
}
