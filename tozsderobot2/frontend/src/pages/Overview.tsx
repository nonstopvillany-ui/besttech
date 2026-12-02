import { api } from '../api'
import { fmtDate, fmtUsd } from '../labels'
import { Card, ErrorBox, Loading, StatusBadge, useAsync } from '../ui'
import { useEffect } from 'react'

export function OverviewPage() {
  const { data, error, loading, reload } = useAsync(() => api.overview())
  useEffect(() => { const t = setInterval(() => reload(true), 10000); return () => clearInterval(t) }, [reload])
  if (loading && !data) return <Loading />
  if (!data) return <ErrorBox error={error} />
  const pct = data.ai_budget_usd > 0 ? Math.min(100, (data.ai_spent_usd / data.ai_budget_usd) * 100) : 0
  return (
    <div className="page">
      <h1>Áttekintés</h1>
      <ErrorBox error={error} />
      <div className="kpis">
        <div className="kpi"><div className="kpi-label">Rendszerállapot</div><div className={'kpi-value ' + (data.db_ok ? 'ok' : 'bad')}>{data.db_ok ? 'Működik' : 'Adatbázis-hiba'}</div><div className="kpi-sub">Környezet: {data.env}</div></div>
        <div className="kpi"><div className="kpi-label">Végrehajtási sor</div><div className="kpi-value">{data.queue_length}</div><div className="kpi-sub">{data.running_jobs} futás folyamatban</div></div>
        <div className="kpi"><div className="kpi-label">Nyitott hibajegyek</div><div className={'kpi-value ' + (data.open_incidents ? 'warn' : '')}>{data.open_incidents}</div><div className="kpi-sub"><a href="#/felugyelet/hibajegyek">Megnyitás</a></div></div>
        <div className="kpi"><div className="kpi-label">AI-költség (hónap)</div><div className="kpi-value">{fmtUsd(data.ai_spent_usd)}</div>
          <div className="bar"><div className={'bar-fill ' + (pct > 85 ? 'bad' : pct > 60 ? 'warn' : '')} style={{ width: pct + '%' }} /></div>
          <div className="kpi-sub">Keret: {fmtUsd(data.ai_budget_usd)}</div></div>
      </div>
      <div className="grid-2">
        <Card title="Fejlesztési feladatok állapot szerint" actions={<a href="#/fejlesztes/feladatok">Összes feladat →</a>}>
          <table className="table compact">
            <tbody>{data.tasks_by_status.map(s => (
              <tr key={s.status}><td><StatusBadge status={s.status} /></td><td className="num">{s.count}</td></tr>
            ))}</tbody>
          </table>
        </Card>
        <div className="stack">
          <Card title="AI-modellek és komponensek">
            <table className="table compact"><tbody>
              <tr><td>Claude Code végrehajtó</td><td>{data.executor_mode === 'fake' ? <span className="badge b-warn">Szimulált</span> : <span className="badge b-ok">Docker</span>}</td></tr>
              <tr><td>OpenAI (LiteLLM Gateway)</td><td>{data.ai_gateway_mode === 'fake' ? <span className="badge b-warn">Szimulált</span> : <span className="badge b-ok">LiteLLM</span>}</td></tr>
              <tr><td>XGBoost előrejelző</td><td><span className="badge b-muted">4. fázis</span></td></tr>
              <tr><td>River online tanulás</td><td><span className="badge b-muted">4. fázis</span></td></tr>
              <tr><td>Virtuális portfólió</td><td><span className="badge b-muted">5. fázis</span></td></tr>
            </tbody></table>
          </Card>
          <Card title="Fontos események" actions={<a href="#/felugyelet/audit">Auditnapló →</a>}>
            {data.recent_audit.length === 0 ? <div className="muted">Még nincs esemény.</div> : (
              <ul className="events">{data.recent_audit.map((a, i) => (
                <li key={i}><span className="muted small">{fmtDate(a.ts)}</span> <strong>{a.actor}</strong> <code>{a.action}</code> <span className="muted">{a.entity}</span></li>
              ))}</ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
