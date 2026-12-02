import { useState } from 'react'
import { api } from '../api'
import { ALL_STATUSES, STATUS_LABELS, fmtDate } from '../labels'
import { go } from '../routes'
import { Card, Empty, ErrorBox, Loading, RiskBadge, StatusBadge, useAsync } from '../ui'
import { EMPTY_TASK, TaskForm } from './TaskForm'

export function TaskListPage() {
  const [filter, setFilter] = useState('')
  const { data, error, loading } = useAsync(() => api.tasks(filter || undefined), [filter])
  return (
    <Card title="Fejlesztési feladatok" actions={
      <>
        <select aria-label="Szűrés állapot szerint" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">Minden állapot</option>
          <option value="draft,analyzing,awaiting_approval">Aktív előkészítés</option>
          <option value="approved,queued,running,testing">Végrehajtás alatt</option>
          {ALL_STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
        <a className="btn btn-primary" href="#/fejlesztes/uj">+ Új feladat</a>
      </>
    }>
      <ErrorBox error={error} />
      {loading && !data ? <Loading /> : !data?.length ? <Empty>Nincs a szűrésnek megfelelő feladat.</Empty> : (
        <div className="table-wrap">
          <table className="table clickable">
            <thead><tr><th>#</th><th>Cím</th><th>Állapot</th><th>Kockázat</th><th className="hide-sm">Verzió</th><th className="hide-sm">Módosítva</th></tr></thead>
            <tbody>{data.map(t => (
              <tr key={t.id} onClick={() => go(`fejlesztes/feladat/${t.id}`)}>
                <td className="muted">{t.id}</td>
                <td><a href={`#/fejlesztes/feladat/${t.id}`}>{t.title}</a></td>
                <td><StatusBadge status={t.status} /></td>
                <td><RiskBadge risk={t.risk_level} /></td>
                <td className="hide-sm muted">v{t.spec_version}</td>
                <td className="hide-sm muted">{fmtDate(t.updated_at)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

export function TaskNewPage() {
  return (
    <Card title="Új fejlesztési feladat">
      <p className="muted">A feladat piszkozatként jön létre. Futtatni csak a te hitelesített (TOTP-vel megerősített) jóváhagyásod után lehet.</p>
      <TaskForm initial={EMPTY_TASK} submitLabel="Feladat létrehozása" onSubmit={async t => {
        const created = await api.createTask(t)
        go(`fejlesztes/feladat/${created.id}`)
      }} />
    </Card>
  )
}
