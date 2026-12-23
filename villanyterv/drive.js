// Mentés a Google Drive-ra egy saját Apps Script segéden át: a felhasználó fiókjában fut, ezért a Google-belépés nem jár le óránként.
export const MAPPA = '21 Villanyterv';
const KOD = k => `// Villanyterv mentése a Drive-ra. Csak a(z) "${MAPPA}" nevű mappákkal dolgozik.
const KULCS = '${k}';
const MAPPA = '${MAPPA}';
const JEL = 'Villanyterv program ';

function doPost(e) {
  let v;
  try {
    const q = JSON.parse(e.postData.contents);
    v = q.k === KULCS && KEZEL[q.m] ? KEZEL[q.m](q) : { hiba: 'kulcs' };
  } catch (x) { v = { hiba: String(x) }; }
  return ContentService.createTextOutput(JSON.stringify(v)).setMimeType(ContentService.MimeType.JSON);
}
function engedely() { DriveApp.getRootFolder(); }

const verzio = f => { const l = f.getDescription() || ''; return l.indexOf(JEL) === 0 ? l.slice(JEL.length) : ''; };
const mappa = id => { const m = DriveApp.getFolderById(id); if (m.getName() !== MAPPA || m.isTrashed()) throw new Error('mappa'); return m; };
const szulo = f => { const p = f.getParents(); return p.hasNext() ? p.next() : null; };
const cimke = m => { const a = szulo(m), b = a && szulo(a); return [b && b.getName(), a && a.getName()].filter(Boolean).join(' / '); };
const fajl = id => { const f = DriveApp.getFileById(id), p = szulo(f); if (!p || p.getName() !== MAPPA || f.isTrashed()) throw new Error('fajl'); return f; };
const azonos = (m, nev) => { const i = m.getFilesByName(nev); while (i.hasNext()) { const f = i.next(); if (!f.isTrashed()) return f; } return null; };
const zarolva = f => { const l = LockService.getScriptLock(); l.waitLock(20000); try { return f(); } finally { l.releaseLock(); } };

const KEZEL = {
  mappak: () => { const L = [], i = DriveApp.getFoldersByName(MAPPA); while (i.hasNext()) { const m = i.next(); if (!m.isTrashed()) L.push({ id: m.getId(), nev: cimke(m) }); } return { L }; },
  lista: () => {
    const L = [], i = DriveApp.searchFiles('title contains "villanyterv" and trashed = false');
    while (i.hasNext()) { const f = i.next(); if (!/\\.json$/i.test(f.getName())) continue; const p = szulo(f); if (p && p.getName() === MAPPA) L.push({ id: f.getId(), nev: f.getName(), mappa: p.getId(), mappaNev: cimke(p), ido: f.getLastUpdated().getTime(), v: verzio(f) }); }
    return { L };
  },
  allapot: q => ({ v: verzio(fajl(q.id)) }),
  nyit: q => { const f = fajl(q.id), p = szulo(f); return { v: verzio(f), mappa: p.getId(), mappaNev: cimke(p), adat: f.getBlob().getDataAsString('UTF-8') }; },
  ment: q => zarolva(() => {
    const m = mappa(q.mappa); let f = q.id ? fajl(q.id) : azonos(m, q.nev);
    if (f && !q.felul && (!q.id || verzio(f) !== q.v)) return { utkozes: true, id: f.getId() };
    if (f) { f.setContent(q.adat); if (f.getName() !== q.nev) f.setName(q.nev); } else f = m.createFile(q.nev, q.adat, 'application/json');
    const v = Date.now() + '-' + Math.random().toString(36).slice(2, 8); f.setDescription(JEL + v); return { id: f.getId(), v };
  }),
  pdf: q => zarolva(() => {
    const m = mappa(q.mappa), r = azonos(m, q.nev); if (r && !verzio(r)) return { hiba: 'foglalt' };
    const f = m.createFile(Utilities.newBlob(Utilities.base64Decode(q.b64), 'application/pdf', q.nev)); f.setDescription(JEL + 'pdf'); if (r) r.setTrashed(true); return { id: f.getId() };
  }),
};
`;
const olvas = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, ir = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch { /* privát mód */ } };
const jo = u => /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/.test(u) || (location.hostname === 'localhost' && /^http:\/\/localhost:\d+\/exec$/.test(u));
export const be = () => jo(olvas('drive-cim')) && !!olvas('drive-kulcs');
export const kod = () => { if (!olvas('drive-kulcs')) ir('drive-kulcs', [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join('')); return KOD(olvas('drive-kulcs')); };
export const hiv = async (m, o = {}) => {
  let v; const r = await fetch(olvas('drive-cim'), { method: 'POST', body: JSON.stringify({ ...o, m, k: olvas('drive-kulcs') }) });
  try { v = JSON.parse(await r.text()); } catch { throw new Error('valasz'); } if (v.hiba) throw new Error(v.hiba); return v;
};
export const bekapcsol = async u => { u = u.trim(); if (!jo(u)) throw new Error('cim'); const regi = olvas('drive-cim'); ir('drive-cim', u); try { return (await hiv('mappak')).L; } catch (x) { ir('drive-cim', regi); throw x; } };
export const eszkozLink = () => `${location.origin}${location.pathname}#d=${btoa(JSON.stringify([olvas('drive-cim'), olvas('drive-kulcs')])).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
export const linkBe = s => { const [u, k] = JSON.parse(atob(s.replace(/-/g, '+').replace(/_/g, '/'))); if (!jo(u) || !/^[0-9a-f]{48}$/.test(k)) throw new Error('hibás link'); ir('drive-cim', u); ir('drive-kulcs', k); };
