import { Card } from '../ui'

const CONTENT: Record<string, { title: string; phase: number; items: string[] }> = {
  piacfigyelo: { title: 'Piacfigyelő', phase: 3, items: ['Figyelt eszközök (10–20 piac)', 'Grafikonok (1, 5, 15, 30 perces gyertyák)', 'AI-előrejelzések', 'Lehetőségek rangsorolása', 'Adatforrások és adatminőség'] },
  tanulas: { title: 'AI Tanulási központ', phase: 4, items: ['Tanítási napló (XGBoost, River)', 'Előrejelzési pontosság', 'Modellváltozatok és verziózás', 'Modellromlás és figyelmeztetések', 'Lezárult időtávú előrejelzések kiértékelése'] },
  strategiak: { title: 'Stratégiák', phase: 6, items: ['Alapstratégiák', 'AI-javaslatok (OpenAI-elemzés)', 'Stratégia-összehasonlítás'] },
  kereskedes: { title: 'Virtuális kereskedés', phase: 5, items: ['Nyitott pozíciók', 'Lezárt ügyletek', 'Eredménykimutatás', 'Kockázatkezelő ellenőrzések', 'Automatikus leállítás'] },
  visszateszt: { title: 'Visszatesztelés', phase: 5, items: ['Historikus tesztek', 'Walk-forward eredmények', 'Költség- és kockázati elemzés'] },
}

export function Placeholder({ section }: { section: string }) {
  const c = CONTENT[section]
  if (!c) return null
  return (
    <div className="page">
      <h1>{c.title}</h1>
      <Card title={<>Későbbi fázisban <span className="badge b-info">{c.phase}. fázis</span></>}>
        <p>Ez a modul a projektterv szerint a(z) <strong>{c.phase}. fázisban</strong> készül el. A fejlesztés alapelve: előbb a biztonságos fejlesztési platform, utána az AI-kereskedési rendszer.</p>
        <p className="muted">Tervezett tartalom:</p>
        <ul>{c.items.map(i => <li key={i}>{i}</li>)}</ul>
        <p className="muted small">Az első kiadás kizárólag virtuális (PAPER) kereskedést támogat.</p>
      </Card>
    </div>
  )
}
