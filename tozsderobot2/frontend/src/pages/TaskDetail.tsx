import { useEffect, useState } from 'react'
import { api, type Analysis, type TaskDetail } from '../api'
import { ACTION_LABELS, JOB_STATUS_LABELS, actionsFor, fmtDate, fmtUsd, isEditable, isPolling, statusLabel, type TaskAction } from '../labels'
import { Badge, Card, Empty, ErrorBox, Loading, RiskBadge, StatusBadge, TotpModal, msg, useAsync } from '../ui'
import { TaskForm } from './TaskForm'

function AnalysisCard({ a, task, onApply }: { a: Analysis; task: TaskDetail; onApply: (fields: string[]) => Promise<void> }) {
  const o = a.output || {}
  const canApply = a.kind === 'task_spec' && a.status === 'ok' && isEditable(task.status)
  const applyBtn = (field: string) => canApply && (
    <button className="btn btn-sm" onClick={() => onApply([field])}>Alkalmazás</button>
  )
  return (
    <div className="analysis">
      <div className="analysis-head">
        <strong>{a.kind === 'task_spec' ? 'Feladat-elemzés' : 'Tesztjelentés-értelmezés'}</strong>
        <span className="muted small">{a.model || '–'} · {fmtDate(a.created_at)} · {fmtUsd(a.cost_usd)}</span>
        {a.status === 'error' && <Badge kind="bad">Hiba</Badge>}
        {a.applied && <Badge kind="ok">Alkalmazva</Badge>}
        {String(a.model).startsWith('külső:') && <Badge kind="warn">Külső javaslat</Badge>}
      </div>
      {a.status === 'error' ? <div className="alert alert-error">{a.error}</div> : (
        <div className="stack-sm">
          {o.summary && <p>{o.summary}</p>}
          {o.prompt && <div><div className="row-between"><span className="field-label">Javasolt utasítás</span>{applyBtn('prompt')}</div><pre className="pre-wrap">{o.prompt}</pre></div>}
          {o.acceptance_criteria && <div><div className="row-between"><span className="field-label">Javasolt elfogadási feltételek</span>{applyBtn('acceptance_criteria')}</div><pre className="pre-wrap">{o.acceptance_criteria}</pre></div>}
          {o.suggested_risk && <div className="row-between"><span>Javasolt kockázat: <RiskBadge risk={o.suggested_risk} /></span>{applyBtn('risk_level')}</div>}
          {o.suggested_paths?.length > 0 && <div className="row-between"><span>Javasolt útvonalak: <code>{o.suggested_paths.join(', ')}</code></span>{applyBtn('allowed_paths')}</div>}
          {o.risks?.length > 0 && <div><span className="field-label">Kockázatok</span><ul>{o.risks.map((r: string, i: number) => <li key={i}>{r}</li>)}</ul></div>}
          {o.questions?.length > 0 && <div><span className="field-label">Nyitott kérdések</span><ul>{o.questions.map((r: string, i: number) => <li key={i}>{r}</li>)}</ul></div>}
          {o.problems?.length > 0 && <div><span className="field-label">Problémák</span><ul>{o.problems.map((r: string, i: number) => <li key={i}>{r}</li>)}</ul></div>}
          {o.recommendation && <p><strong>Javaslat:</strong> {o.recommendation}</p>}
          {o.next_step && <p><strong>Következő lépés:</strong> {o.next_step}</p>}
          {canApply && (o.prompt || o.acceptance_criteria) && <div className="row-end"><button className="btn btn-sm" onClick={() => onApply(['prompt', 'acceptance_criteria'])}>Utasítás + feltételek alkalmazása</button></div>}
        </div>
      )}
    </div>
  )
}

export function TaskDetailPage({ id }: { id: number }) {
  const { data: t, error, loading, reload } = useAsync(() => api.task(id), [id])
  const [editing, setEditing] = useState(false)
  const [modal, setModal] = useState<'approve' | 'deploy' | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!t || !isPolling(t.status)) return
    const timer = setInterval(() => reload(true), 3000)
    return () => clearInterval(timer)
  }, [t?.status, reload])

  if (loading && !t) return <Loading />
  if (!t) return <ErrorBox error={error} />

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true); setActionError(null)
    try { await fn(); await reload(true) } catch (e) { setActionError(msg(e)) } finally { setBusy(false) }
  }
  const doAction = (a: TaskAction) => {
    switch (a) {
      case 'analyze': return run(() => api.analyzeTask(t.id))
      case 'submit': return run(() => api.submitTask(t.id))
      case 'approve': return setModal('approve')
      case 'approve_deploy': return setModal('deploy')
      case 'cancel': return run(() => api.cancelTask(t.id))
      case 'request_deploy': return run(() => api.requestDeploy(t.id))
      case 'reopen': return run(() => api.reopenTask(t.id))
      case 'close':
        if (!window.confirm('Biztosan lezárod a feladatot? Lezárt feladat nem nyitható újra.')) return
        return run(() => api.closeTask(t.id))
    }
  }
  const actions = actionsFor(t.status)
  const lastOkJob = t.jobs.find(j => j.status === 'succeeded')

  return (
    <div className="stack">
      <div className="task-head">
        <div>
          <div className="muted small"><a href="#/fejlesztes/feladatok">← Feladatok</a> · #{t.id} · specifikáció v{t.spec_version}</div>
          <h2>{t.title}</h2>
          <div className="row-wrap"><StatusBadge status={t.status} /> <RiskBadge risk={t.risk_level} />
            {!t.auto_executable && <Badge kind="warn">Nem automatizálható – kézi fejlesztés</Badge>}
            {isPolling(t.status) && <span className="muted small pulse">● automatikus frissítés</span>}
          </div>
        </div>
        <div className="row-wrap actions">
          {actions.map(a => (
            <button key={a} disabled={busy} onClick={() => doAction(a)}
              className={a === 'approve' || a === 'approve_deploy' ? 'btn btn-primary' : a === 'close' ? 'btn btn-ghost-danger' : 'btn'}>{ACTION_LABELS[a]}</button>
          ))}
        </div>
      </div>
      <ErrorBox error={actionError || error} />

      <div className="grid-main">
        <div className="stack">
          <Card title="Specifikáció" actions={isEditable(t.status) && !editing ? <button className="btn btn-sm" onClick={() => setEditing(true)}>Szerkesztés</button> : null}>
            {editing ? (
              <>
                {t.approvals.some(a => !a.revoked_at && !a.consumed_at) && <div className="alert alert-warn">A módosítás érvényteleníti a meglévő jóváhagyást.</div>}
                <TaskForm initial={t} submitLabel="Mentés" onCancel={() => setEditing(false)} onSubmit={async v => {
                  await api.updateTask(t.id, v); setEditing(false); await reload(true)
                }} />
              </>
            ) : (
              <dl className="spec">
                <dt>Leírás</dt><dd className="pre-wrap">{t.description || <span className="muted">–</span>}</dd>
                <dt>Claude Code-utasítás</dt><dd>{t.prompt ? <pre className="pre-wrap">{t.prompt}</pre> : <span className="muted">Még nincs megadva – kérj OpenAI-elemzést vagy írd meg.</span>}</dd>
                <dt>Elfogadási feltételek</dt><dd className="pre-wrap">{t.acceptance_criteria || '–'}</dd>
                <dt>Engedélyezett útvonalak</dt><dd>{t.allowed_paths.length ? t.allowed_paths.map(p => <code key={p} className="chip">{p}</code>) : <span className="muted">nincs korlátozva</span>}</dd>
                <dt>Alap ág / munkaág</dt><dd><code>{t.base_branch}</code>{t.work_branch && <> → <code>{t.work_branch}</code></>}</dd>
                <dt>Effektív kockázat</dt><dd><RiskBadge risk={t.effective_risk} /></dd>
                <dt>Specifikáció-hash</dt><dd><code className="hash">{t.spec_hash}</code></dd>
              </dl>
            )}
          </Card>

          <Card title="AI-elemzések (csak javaslatok)">
            {t.analyses.length === 0 ? <Empty>Még nincs elemzés. Az „OpenAI-elemzés kérése” gombbal indíthatsz egyet.</Empty> :
              t.analyses.map(a => <AnalysisCard key={a.id} a={a} task={t} onApply={fields => run(() => api.applyAnalysis(t.id, a.id, fields))} />)}
          </Card>

          <Card title="Claude Code-futások">
            {t.jobs.length === 0 ? <Empty>Még nem volt futás.</Empty> : (
              <div className="table-wrap"><table className="table clickable">
                <thead><tr><th>#</th><th>Állapot</th><th>Ág</th><th className="hide-sm">Fájlok</th><th className="hide-sm">Befejezve</th></tr></thead>
                <tbody>{t.jobs.map(j => (
                  <tr key={j.id} onClick={() => { window.location.hash = `#/fejlesztes/futas/${j.id}` }}>
                    <td><a href={`#/fejlesztes/futas/${j.id}`}>{j.id}</a></td>
                    <td><span className={`badge job-${j.status}`}>{JOB_STATUS_LABELS[j.status] ?? j.status}</span></td>
                    <td><code className="small">{j.work_branch || '–'}</code></td>
                    <td className="hide-sm">{j.changed_files.length}</td>
                    <td className="hide-sm muted">{fmtDate(j.finished_at)}</td>
                  </tr>
                ))}</tbody>
              </table></div>
            )}
          </Card>
        </div>

        <div className="stack">
          <Card title="Jóváhagyások">
            {t.approvals.length === 0 ? <Empty>Nincs jóváhagyás.</Empty> : (
              <ul className="approvals">{t.approvals.map(a => (
                <li key={a.id}>
                  <div className="row-between"><strong>#{a.id} {a.kind === 'execute' ? 'Végrehajtás' : 'Élesítés'}</strong>
                    {a.revoked_at ? <Badge kind="bad">Visszavonva</Badge> : a.consumed_at ? <Badge kind="muted">Felhasználva</Badge> : <Badge kind="ok">Érvényes</Badge>}</div>
                  <div className="muted small">{fmtDate(a.approved_at)} · lejár: {fmtDate(a.expires_at)}</div>
                  <div className="small"><code className="hash">{a.spec_hash.slice(0, 16)}…</code></div>
                  {a.comment && <div className="small">{a.comment}</div>}
                </li>
              ))}</ul>
            )}
          </Card>
          <Card title="Idővonal">
            <ol className="timeline">{[...t.events].reverse().map(e => (
              <li key={e.id}>
                <div className="muted small">{fmtDate(e.ts)} · {e.actor}</div>
                {e.from_status !== e.to_status && <div className="small">{e.from_status ? statusLabel(e.from_status) + ' → ' : ''}<strong>{statusLabel(e.to_status)}</strong></div>}
                {e.note && <div className="small">{e.note}</div>}
              </li>
            ))}</ol>
          </Card>
        </div>
      </div>

      {modal === 'approve' && (
        <TotpModal title="Végrehajtás jóváhagyása" confirmLabel="Jóváhagyom és sorba állítom" withComment onClose={() => setModal(null)}
          onConfirm={async (code, comment) => { await api.approveTask(t.id, code, comment); await reload(true) }}>
          <div className="alert alert-warn">
            <strong>Figyelem:</strong> a jóváhagyás után a Claude Code elkülönített munkaterületen, a(z) <code>{t.base_branch}</code> ágról
            leágaztatott munkaágon automatikusan végrehajtja az alábbi utasítást, majd lefuttatja a teszteket. A fő ágra semmi nem kerül
            élesítési jóváhagyás nélkül.
          </div>
          <dl className="spec small">
            <dt>Feladat</dt><dd>#{t.id} {t.title}</dd>
            <dt>Effektív kockázat</dt><dd><RiskBadge risk={t.effective_risk} /></dd>
            <dt>Útvonalak</dt><dd>{t.allowed_paths.join(', ') || 'nincs korlátozva'}</dd>
            <dt>Specifikáció-hash</dt><dd><code className="hash">{t.spec_hash}</code></dd>
          </dl>
          <pre className="pre-wrap prompt-preview">{t.prompt}</pre>
          <p className="muted small">A jóváhagyás ehhez a pontos specifikációhoz kötött és aláírt; bármilyen későbbi módosítás érvényteleníti.</p>
        </TotpModal>
      )}
      {modal === 'deploy' && (
        <TotpModal title="Élesítés jóváhagyása" confirmLabel="Élesítést jóváhagyom" withComment onClose={() => setModal(null)}
          onConfirm={async (code, comment) => { await api.approveDeploy(t.id, code, comment); await reload(true) }}>
          <div className="alert alert-warn">
            A rendszer aláírva rögzíti az élesítési döntést. Az összevonás a fő ágba Pull Requesten keresztül történik.
          </div>
          {lastOkJob && <dl className="spec small">
            <dt>Munkaág</dt><dd><code>{lastOkJob.work_branch}</code></dd>
            <dt>Commit</dt><dd><code>{lastOkJob.commit_sha}</code></dd>
            <dt>Módosított fájlok</dt><dd>{lastOkJob.changed_files.length}</dd>
          </dl>}
        </TotpModal>
      )}
    </div>
  )
}
