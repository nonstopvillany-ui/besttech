// Elmondott mondatból készlettétel: „süllyesztett LED panel tíz darab a padláson a bal oldali polcon az ötödiken”
import { sima } from './xlsx.js';
const EGY = { egy: 1, ketto: 2, ket: 2, harom: 3, negy: 4, ot: 5, hat: 6, het: 7, nyolc: 8, kilenc: 9 }, TIZ = { tizen: 10, huszon: 20, harminc: 30, negyven: 40, otven: 50, hatvan: 60, hetven: 70, nyolcvan: 80, kilencven: 90, tiz: 10, husz: 20 };
const E = Object.keys(EGY).join('|'), SZAM = new RegExp(`^(?:(${E})?(szaz|ezer))?(${Object.keys(TIZ).join('|')})?(${E})?$`);
const SORSZ = { elso: 1, masodik: 2, harmadik: 3, negyedik: 4, otodik: 5, hatodik: 6, hetedik: 7, nyolcadik: 8, kilencedik: 9, tizedik: 10, tizenegyedik: 11, tizenkettedik: 12, egyes: 1, kettes: 2, harmas: 3, negyes: 4, otos: 5, hatos: 6, hetes: 7, nyolcas: 8, kilences: 9, tizes: 10 };
const RAG = '(?:ban|ben|nal|nel|on|en|an|ba|be|ra|re|n)', ME = { db: 'db', darab: 'db', m: 'm', meter: 'm', csomag: 'csomag', doboz: 'doboz', tekercs: 'tekercs', par: 'pár', liter: 'l', l: 'l', kilo: 'kg', kg: 'kg', keszlet: 'készlet', szal: 'szál', tubus: 'tubus', flakon: 'flakon', zacsko: 'zacskó' };
const HELY = 'padlas|garazs|pince|muhely|kamra|spajz|konyha|furdo|furdoszoba|nappali|halo|haloszoba|gyerekszoba|dolgozoszoba|dolgozo|szoba|eloszoba|gardrob|folyoso|kozlekedo|erkely|terasz|kert|udvar|auto|kocsi|furgon|raktar|iroda|tarolo|feszer|sufni|mosokonyha|kazanhaz|lepcsohaz|emelet|foldszint|telephely|haz|lakas', BUTOR = 'polc|allvany|szekreny|fiok|doboz|lada|rekesz|kosar|asztal|komod|taska|borond|vodor|szatyor|oldal|sarok|sark';
const NEVELO = new Set(['a', 'az', 'egy', 'es', 'ott', 'itt', 'van', 'vannak', 'bent', 'fent', 'lent', 'azon', 'annak']), JELZO = /^(bal|jobb|(bal|jobb)?oldali|also|felso|kozepso|legalso|legfelso|hatso|elulso|kis|nagy|fem|fa|muanyag|kek|piros|zold|sarga|feher|fekete|szurke|barna)$/, SZINT = /^(also|felso|kozepso|legalso|legfelso)$/;
const TOLT = new Set('a az egy van vannak ott itt es belole ebbol tettem tedd teszem raktam rakd rakom vedd vegyel vegyunk veszek felveszek fel hozzaadok add hozza uj termek targy eszkoz neve megnevezese megnevezes helyezkedik el talalhato legyen hely helye helyen mennyiseg meg pedig akkor na jo tehat'.split(' '));
const nagy = s => s ? s[0].toUpperCase() + s.slice(1) : '';
function kard(t) { if (/^\d+([.,]\d+)?$/.test(t.w)) return +t.w.replace(',', '.'); const m = t.s && SZAM.exec(t.s); return m ? (m[2] ? (EGY[m[1]] || 1) * (m[2] === 'ezer' ? 1000 : 100) : 0) + (TIZ[m[3]] || 0) + (EGY[m[4]] || 0) : null; }
const SR = new RegExp(`^(${Object.keys(SORSZ).join('|')})(${RAG})?$`);
function sorsz(t) { let m = SR.exec(t.s); if (m) return { n: SORSZ[m[1]], rag: !!m[2] }; m = /^(\d+)\.?(?:-?\s?([a-zöőé]+))?$/i.exec(t.nyers); if (!m || !m[2] && !t.pont) return null; const r = sima(m[2] || ''); return !r || /^(ik|os|es|as|s|dik|odik|edik|adik)$/.test(r) ? { n: +m[1], rag: false } : new RegExp(`^(?:ik|os|es|as|dik|odik|edik|adik)?${RAG}$`).test(r) ? { n: +m[1], rag: true } : null; }

export function ertelmez(szoveg, { kat = [], hely = [] } = {}) {
  const ki = { nev: '', kat: '', db: null, me: '', hely: '', allv: '', polc: '', megj: '' }; let sz = String(szoveg).replace(/\s+/g, ' ').trim(); const mj = /[,.]?\s*megjegyzés(?:be|e|:)?[\s:,]+(.*)$/i.exec(sz); if (mj) { ki.megj = nagy(mj[1].trim()); sz = sz.slice(0, mj.index); }
  const T = []; for (const r of sz.replace(/([,;!?:])(?=\s|$)/g, ' ¦ ').replace(/[„”"()]/g, ' ').split(' ').filter(Boolean)) { if (r === '¦') { T.push({ sep: 1, u: 1, w: '', s: '' }); continue; } const w = r.replace(/\.+$/, ''); if (!w) continue; const pont = r !== w; T.push({ w, nyers: w, s: sima(w), pont: pont && /^\d+$/.test(w), u: 0 }); if (pont && !/^\d+$/.test(w)) T.push({ sep: 1, u: 1, w: '', s: '' }); }
  const szabad = i => T[i] && !T[i].u;
  // mennyiség
  let q = T.findIndex((t, i) => !t.u && !t.pont && kard(t) !== null && szabad(i + 1) && ME[T[i + 1].s]); if (q >= 0) { ki.db = kard(T[q]); ki.me = ME[T[q + 1].s]; T[q].u = T[q + 1].u = 1; }
  else { q = T.findIndex((t, i) => !t.u && kard(t) !== null && (T[i - 1]?.s === 'belole' || T[i + 1]?.s === 'van' && T[i + 2]?.s === 'belole' || T[i + 1]?.s === 'belole')); if (q < 0) { q = T.findIndex(t => t.u || !TOLT.has(t.s) || t.s === 'egy'); if (q >= 0 && (T[q].u || T[q].pont || kard(T[q]) === null || !szabad(q + 1) || new RegExp(`^(${BUTOR})`).test(T[q + 1].s))) q = -1; } if (q >= 0) { ki.db = kard(T[q]); ki.me = 'db'; T[q].u = 1; } }
  // kategória
  const talal = s => kat.find(k => sima(k) === s) || (s.length > 3 ? kat.find(k => sima(k).startsWith(s.slice(0, -1)) || s.startsWith(sima(k).slice(0, -1))) : ''), k = T.findIndex(t => /^kategoria/.test(t.s));
  if (k >= 0) { T[k].u = 1; const e = [k - 1, k - 2].find(i => szabad(i) && talal(T[i].s)), u = [k + 1, k + 2, k + 3].find(i => szabad(i) && !NEVELO.has(T[i].s) && T[i].s !== 'legyen'), i = e ?? (u !== undefined && (talal(T[u].s) || !szabad(k - 1)) ? u : szabad(k - 1) ? k - 1 : u); if (i !== undefined && T[i]) { ki.kat = talal(T[i].s) || nagy(T[i].w); T[i].u = 1; } }
  // hely: a főnév előtti jelzők a névelőig hozzá tartoznak
  const jelzok = i => { const L = []; let j = i - 1; while (szabad(j) && !NEVELO.has(T[j].s) && i - j <= 4) j--; const nev = T[j] && !T[j].u && NEVELO.has(T[j].s); if (!nev) { j = i - 1; while (szabad(j) && (JELZO.test(T[j].s) || sorsz(T[j]) || kard(T[j]) !== null)) j--; } for (let n = j + 1; n < i; n++) L.push(T[n]); return L; };
  const alap = (w, r) => w.slice(0, w.length - r).replace(/á$/, 'a').replace(/é$/, 'e'), sajat = hely.map(h => sima(h).split(' ').pop()).filter(h => h.length > 2), HR = new RegExp(`^(${[...sajat, ...HELY.split('|')].join('|')})(${RAG})$`), HP = new RegExp(`^(${[...sajat, ...HELY.split('|')].join('|')})$`), BR = new RegExp(`^(.*(?:${BUTOR}))(${RAG}|t)$`), BP = new RegExp(`^(?:${BUTOR})$`);
  let hi = -1; for (const enged of [0, 1]) if (hi < 0) hi = T.findIndex((t, i) => { if (t.u) return false; if (HR.test(t.s)) return true; return enged && HP.test(t.s) && q >= 0 && i > q; });
  if (hi >= 0) { const t = T[hi], m = HR.exec(t.s), J = jelzok(hi); ki.hely = nagy([...J.map(j => j.w), m ? alap(t.w, m[2].length) : t.w].join(' ')); t.u = 1; J.forEach(j => { j.u = 1; }); }
  for (let i = 0; i < T.length; i++) {
    const t = T[i]; if (t.u) continue; const m = BR.exec(t.s), szam = sorsz(t), elott = szabad(i - 1) && sorsz(T[i - 1]), utan = szabad(i + 1) && /^(polc|fiok)$/.test(t.s) && (sorsz(T[i + 1])?.n ?? kard(T[i + 1]));
    if (m || BP.test(t.s) && (elott || utan || hi >= 0 && i > hi)) {
      const nev = m ? alap(t.w, m[2].length).replace(/sark$/, 'sarok') : t.w, J = jelzok(i), N = J.map(j => ({ j, n: sorsz(j)?.n ?? kard(j) })), n = N.find(x => x.n !== null)?.n ?? (utan || null), M = N.filter(x => x.n === null).map(x => x.j.w.replace(/^(bal|jobb)oldali$/i, '$1 oldali')); t.u = 1; J.forEach(j => { j.u = 1; }); if (utan) T[i + 1].u = 1;
      if (utan && M.length && !ki.allv && /^polc$/i.test(nev)) { ki.allv = nagy([...M, nev].join(' ')); ki.polc = String(utan); } else if (n !== null) { const p = /^polc$/i.test(nev) ? [...M, n].join(' ') : `${[...M, n].join(' ')}. ${nev}`; ki.polc = ki.polc ? `${ki.polc}, ${p}` : p; } else { const p = nagy([...M, nev].join(' ')); if (!ki.allv && !(M.length && /polc/i.test(nev) && M.every(x => SZINT.test(sima(x))))) ki.allv = p; else ki.polc = ki.polc ? `${ki.polc}, ${p}` : p; }
    } else if (szam?.rag) { ki.polc = ki.polc ? `${ki.polc}, ${szam.n}` : String(szam.n); t.u = 1; }
  }
  // név: az első összefüggő maradék, a többi megjegyzés
  const R = [[]]; for (const t of T) t.u ? R.push([]) : R.at(-1).push(t); const V = R.map(r => { while (r.length && TOLT.has(r[0].s)) r.shift(); while (r.length && TOLT.has(r.at(-1).s)) r.pop(); return r.map(t => t.nyers + (t.pont ? '.' : '')).join(' '); }).filter(Boolean);
  if (!ki.kat) { const i = V.findIndex((v, n) => n && kat.some(c => sima(c) === sima(v))); if (i > 0) ki.kat = kat.find(c => sima(c) === sima(V.splice(i, 1)[0])); }
  ki.nev = nagy(V.shift() || ''); if (V.length) ki.megj = [ki.megj, nagy(V.join(', '))].filter(Boolean).join('; '); if (!ki.kat && ki.nev) ki.kat = tippel(ki.nev, kat); return ki;
}
const TIPP = [[/csavar|dubel|tipli|anya|alatet|bit\b|szeg\b/, 'csavaroz'], [/tolto|akku|powerbank|adapter/, 'tolto'], [/led|lampa|izzo|panel|spot|reflektor|vilagit/, 'vilagit'], [/kabel|vezetek|konnektor|dugalj|kapcsolo|biztositek|rele|elosztó|eloszto|hosszabbito|usb|router|elem\b/, 'elektron']];
export const tippel = (nev, kat) => { const s = sima(nev), t = TIPP.find(([r]) => r.test(s)); return t ? kat.find(k => sima(k).startsWith(t[1])) || '' : ''; };
