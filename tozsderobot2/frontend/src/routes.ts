export interface MenuItem { key: string; label: string; icon: string; phase?: number; functional: boolean }

export const MENU: MenuItem[] = [
  { key: 'attekintes', label: 'Áttekintés', icon: '◎', functional: true },
  { key: 'piacfigyelo', label: 'Piacfigyelő', icon: '📈', phase: 3, functional: false },
  { key: 'tanulas', label: 'AI Tanulási központ', icon: '🧠', phase: 4, functional: false },
  { key: 'strategiak', label: 'Stratégiák', icon: '♟', phase: 6, functional: false },
  { key: 'kereskedes', label: 'Virtuális kereskedés', icon: '💼', phase: 5, functional: false },
  { key: 'visszateszt', label: 'Visszatesztelés', icon: '⏪', phase: 5, functional: false },
  { key: 'fejlesztes', label: 'Fejlesztési központ', icon: '🛠', functional: true },
  { key: 'felugyelet', label: 'Rendszerfelügyelet', icon: '🖥', functional: true },
]

export const DEV_TABS = [
  { key: 'feladatok', label: 'Feladatok' },
  { key: 'uj', label: 'Új feladat' },
  { key: 'sor', label: 'Végrehajtási sor' },
  { key: 'kiadasok', label: 'Kiadások' },
  { key: 'szabalyok', label: 'Jóváhagyási szabályok' },
  { key: 'fiokok', label: 'Szolgáltatásfiókok' },
]

export const SYS_TABS = [
  { key: 'koltsegek', label: 'AI-költségek' },
  { key: 'hibajegyek', label: 'Hibajegyek' },
  { key: 'audit', label: 'Auditnapló' },
  { key: 'eroforrasok', label: 'Erőforrások és mentések' },
]

export interface Route { section: string; sub: string; id: number | null }

export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  const section = MENU.some(m => m.key === parts[0]) ? parts[0] : 'attekintes'
  let sub = parts[1] ?? ''
  if (section === 'fejlesztes' && !sub) sub = 'feladatok'
  if (section === 'felugyelet' && !sub) sub = 'koltsegek'
  const id = parts[2] && /^\d+$/.test(parts[2]) ? Number(parts[2]) : null
  return { section, sub, id }
}

export const go = (path: string) => { window.location.hash = '#/' + path.replace(/^\/+/, '') }
