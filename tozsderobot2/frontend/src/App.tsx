import { useCallback, useEffect, useState } from 'react'
import { api, ApiError, type Me } from './api'
import { DEV_TABS, MENU, SYS_TABS, parseRoute, type Route } from './routes'
import { Tabs } from './ui'
import { LoginPage, MfaPage, MfaSetupPage } from './pages/Auth'
import { OverviewPage } from './pages/Overview'
import { Placeholder } from './pages/Placeholder'
import { TaskListPage, TaskNewPage } from './pages/Tasks'
import { TaskDetailPage } from './pages/TaskDetail'
import { JobDetailPage, PolicyPage, QueuePage, ReleasesPage, TokensPage } from './pages/DevOther'
import { AuditPage, CostsPage, IncidentsPage, ResourcesPage } from './pages/System'

type AuthState = 'loading' | 'login' | 'mfa' | 'setup' | 'in'

function useRoute(): Route {
  const [r, setR] = useState(() => parseRoute(window.location.hash))
  useEffect(() => {
    const h = () => setR(parseRoute(window.location.hash))
    window.addEventListener('hashchange', h)
    return () => window.removeEventListener('hashchange', h)
  }, [])
  return r
}

function DevSection({ r }: { r: Route }) {
  const tabKey = r.sub === 'feladat' ? 'feladatok' : r.sub === 'futas' ? 'sor' : r.sub
  let body
  if (r.sub === 'feladat' && r.id) body = <TaskDetailPage id={r.id} />
  else if (r.sub === 'futas' && r.id) body = <JobDetailPage id={r.id} />
  else if (r.sub === 'uj') body = <TaskNewPage />
  else if (r.sub === 'sor') body = <QueuePage />
  else if (r.sub === 'kiadasok') body = <ReleasesPage />
  else if (r.sub === 'szabalyok') body = <PolicyPage />
  else if (r.sub === 'fiokok') body = <TokensPage />
  else body = <TaskListPage />
  return (
    <div className="page">
      <h1>Fejlesztési központ</h1>
      <Tabs tabs={DEV_TABS} active={tabKey} base="fejlesztes" />
      {body}
    </div>
  )
}

function SysSection({ r }: { r: Route }) {
  const body = r.sub === 'hibajegyek' ? <IncidentsPage /> : r.sub === 'audit' ? <AuditPage /> : r.sub === 'eroforrasok' ? <ResourcesPage /> : <CostsPage />
  return (
    <div className="page">
      <h1>Rendszerfelügyelet</h1>
      <Tabs tabs={SYS_TABS} active={r.sub} base="felugyelet" />
      {body}
    </div>
  )
}

export default function App() {
  const [auth, setAuth] = useState<AuthState>('loading')
  const [me, setMe] = useState<Me | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const route = useRoute()

  const refreshMe = useCallback(async () => {
    try {
      const m = await api.me()
      setMe(m)
      if (m.role !== 'owner') setAuth('login')
      else if (!m.mfa_enabled) setAuth('setup')
      else if (!m.mfa_verified) setAuth('mfa')
      else setAuth('in')
    } catch (e) {
      setMe(null)
      setAuth(e instanceof ApiError && e.status === 401 ? 'login' : 'login')
    }
  }, [])
  useEffect(() => { refreshMe() }, [refreshMe])
  useEffect(() => { setMenuOpen(false) }, [route.section, route.sub, route.id])

  if (auth === 'loading') return <div className="auth-wrap"><div className="muted">Betöltés…</div></div>
  if (auth === 'login') return <LoginPage onDone={n => setAuth(n)} />
  if (auth === 'mfa') return <MfaPage onDone={refreshMe} onBack={() => setAuth('login')} />
  if (auth === 'setup') return <MfaSetupPage onDone={refreshMe} />

  const logout = async () => { try { await api.logout() } finally { setAuth('login'); setMe(null) } }
  let content
  if (route.section === 'fejlesztes') content = <DevSection r={route} />
  else if (route.section === 'felugyelet') content = <SysSection r={route} />
  else if (route.section === 'attekintes') content = <OverviewPage />
  else content = <Placeholder section={route.section} />

  return (
    <div className={'app ' + (menuOpen ? 'menu-open' : '')}>
      <header className="topbar">
        <button className="btn-icon menu-toggle" aria-label="Menü" onClick={() => setMenuOpen(o => !o)}>☰</button>
        <a href="#/attekintes" className="brand">TŐZSDEROBOT <span>2.0</span></a>
        <span className="paper-badge" title="PAPER mód – valós kereskedés tiltva. Az első kiadás kizárólag virtuális kereskedést engedélyez."><span className="hide-sm">PAPER mód – valós kereskedés tiltva</span><span className="show-sm">PAPER – csak virtuális</span></span>
        <div className="topbar-right">
          <span className="user hide-sm">{me?.display_name || me?.username} · Tulajdonos</span>
          <button className="btn btn-sm" onClick={logout} aria-label="Kijelentkezés" title="Kijelentkezés"><span className="hide-sm">Kijelentkezés</span><span className="show-sm">Kilépés</span></button>
        </div>
      </header>
      <aside className="sidebar">
        <nav>
          {MENU.map(m => (
            <a key={m.key} href={`#/${m.key}`} className={'nav-item ' + (route.section === m.key ? 'active' : '') + (m.functional ? '' : ' later')}>
              <span className="nav-icon" aria-hidden>{m.icon}</span>
              <span>{m.label}</span>
              {!m.functional && <span className="nav-phase">{m.phase}. f.</span>}
            </a>
          ))}
        </nav>
        <div className="sidebar-foot muted small">2. fázis – Admin és AI-fejlesztési központ</div>
      </aside>
      <div className="backdrop" onClick={() => setMenuOpen(false)} />
      <main className="main">{content}</main>
    </div>
  )
}
