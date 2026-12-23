// Villanyterv: szerelvények alaprajzon, beméretezett fali nézettel. A tervek IndexedDB-ben, kérésre a Drive-on is (drive.js), a megosztott terv magában a linkben (a # után) van.
import { GYARI, ALAP, ALAPNEV, OSZTAS, RAJZ } from './kat.js';
import { terulet, rendez, falak, pont, vetit, bent, nyilasok, falon, falE, szobaE, kozelFal, sugarak } from './geo.js';
import { ARAM, KESZ, FAJTA, ujTabla, foglalt, jeloles, sorszamok, MW, meret as tMeret, helye, ervenyesTabla, rajzTabla } from './tabla.js';
import * as D from './drive.js';
import { utak, VEG, MERET } from './cso.js';
const $ = s => document.querySelector(s), NS = 'http://www.w3.org/2000/svg';
const h = (n, o = {}, ...gy) => { const e = Object.assign(document.createElement(n), o); e.append(...gy.filter(g => g != null)); return e; };
const sv = (n, o = {}, ...gy) => { const e = document.createElementNS(NS, n); for (const k in o) if (o[k] != null) e.setAttribute(k, o[k]); e.append(...gy); return e; };
const tx = (o, s) => { const t = sv('text', o); t.textContent = s; return t; };
const cm = mm => String(Math.round(mm / 5) / 2).replace('.', ','), szam = s => parseFloat(String(s).replace(',', '.')), uj = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ---------- tárolás ---------- */
const db = new Promise((ok, no) => { const r = indexedDB.open('villanyterv', 1); r.onupgradeneeded = () => r.result.createObjectStore('terv', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); db.catch(() => {});
const tar = async (mod, f) => { const t = (await db).transaction('terv', mod), q = f(t.objectStore('terv')); return new Promise((ok, no) => { t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };

/* ---------- állapot ---------- */
let kot = null, cs = null, T = null, K = GYARI, nezo = false, mod = 'alap', eszkoz = null, ki = null, af = null, nez = null, elozmeny = [], utolso = '', kepUrl = null, hatterBe = true, vonalak = true, pontok = [], ido, idoT;
const pillanat = () => JSON.stringify([T.szobak, T.nyil, T.elemek, T.mmpx, T.nev, T.B, T.sajat, T.tabla, T.csovek]);
// Az alaprajz képe nyers bájtként kerül az adatbázisba: az iPad a Blobként eltett képet újranyitáskor néha nem tudja beolvasni.
const bajtok = new WeakMap(), kepJo = b => new Promise(ok => { const i = new Image(), u = URL.createObjectURL(b), v = x => { URL.revokeObjectURL(u); ok(x); }; i.onload = () => v(true); i.onerror = () => v(false); i.src = u; });
const kepElo = async t => {
  const { kepAdat, kepTip, kepRegi, ...m } = t, q = kepAdat ? new Blob([kepAdat], { type: kepTip }) : m.kep || kepRegi; delete m.kep; delete m.kepNincs; if (!q) return t.kepNincs ? { ...m, kepNincs: true } : m;
  for (let n = 0; n < 3; n++) { try { const a = kepAdat || await q.arrayBuffer(), b = new Blob([a], { type: q.type || 'image/png' }); if (a.byteLength && await kepJo(b)) { bajtok.set(b, a); return { ...m, kep: b }; } } catch (x) { console.warn(x); } await new Promise(v => setTimeout(v, 150)); }
  return { ...m, kepNincs: true, kepRegi: q };
};
const tarol = async t => { const { kep, kepRegi, ...m } = t, o = { ...m, ido: Date.now() }, a = kep && bajtok.get(kep); if (a) return tar('readwrite', s => s.put({ ...o, kepAdat: a, kepTip: kep.type })); if (!kep && !kepRegi) return tar('readwrite', s => s.put(o)); try { return await tar('readwrite', s => s.put({ ...o, kep: kep || kepRegi })); } catch { return tar('readwrite', s => s.put({ ...o, kepNincs: true })); } };
const ment = () => { if (nezo) return; if (T.drive) { T.drive.var = (T.drive.var || 0) + 1; driveKesobb(T); } clearTimeout(ido); const t = T; idoT = t; ido = setTimeout(() => { idoT = null; tarol(t).catch(() => sugo('A mentés nem sikerült ezen az eszközön. Használd a Mentés fájlba gombot.')); }, 400); };
const katalogus = () => { K = { ...GYARI }; for (const s of T.sajat) K[s.id] = { n: s.n, r: s.r, cs: s.cs, a: 'sajat', mag: s.mag, k: s.cs === 'Egyéb' ? 0 : 1, b: 1 }; };
const valtozott = () => { const p = pillanat(); if (p === utolso) return; elozmeny.push(utolso); if (elozmeny.length > 100) elozmeny.shift(); utolso = p; ment(); $('#vissza').disabled = false; };
const vissza = () => { if (!elozmeny.length) return; kot = null; if (cs) cs.a = cs.ki = null; utolso = elozmeny.pop(); [T.szobak, T.nyil, T.elemek, T.mmpx, T.nev, T.B, T.sajat, T.tabla, T.csovek] = JSON.parse(utolso); $('#nev').value = T.nev; $('#vissza').disabled = !elozmeny.length; ki = null; katalogus(); paletta(); hatter(); ment(); frissit(); };
const sugo = s => { $('#sugo').textContent = s || ''; };
const frissit = () => { if (mod === 'fal' && !aktFal()) mod = 'alap'; rajzol(); panel(); };

/* ---------- szerelvények ---------- */
const alapM = id => K[id].mag ?? T.B[K[id].m];
const modulok = (e, u = 0) => e.t === 'keret' ? e.mod.map((id, i, a) => ({ id, u: u + (e.ir === 'v' ? (i - (a.length - 1) / 2) * OSZTAS : 0), m: e.m * 10 - (e.ir === 'f' ? i * OSZTAS : 0) })) : [{ id: e.t, u, m: e.m * 10, d: K[e.t].d || (e.t === 'eloszto' ? 320 : 82) }];
const fel = e => e.t === 'keret' && e.ir === 'v' ? (e.mod.length - 1) * OSZTAS / 2 : 0;
const kisb = t => /^.[a-záéíóöőúüű]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;
// kapcsolások: e.kor[szerelvény][billentyű] = a kapcsolt lámpák azonosítói
const lampaE = e => ['lampa', 'spot', 'falil'].includes(e.t), lampak = () => T.elemek.filter(lampaE), lampJel = e => 'L' + (lampak().indexOf(e) + 1), lampNev = e => `${lampJel(e)} ${szobaE(T, e)?.nev || K[e.t].n}`;
const billDb = id => K[id].cs === 'Kapcsolók' ? K[id].b || 1 : 0, korE = (e, i, k) => { const o = e.kor?.[i]?.[k] || []; return lampak().filter(l => o.includes(l.id)); };
const kotesek = e => e.t !== 'keret' ? [] : e.mod.flatMap((id, i) => Array.from({ length: billDb(id) }, (_, k) => ({ e, id, i, k, L: korE(e, i, k) })));
const kapcsolok = l => T.elemek.flatMap(kotesek).filter(q => q.L.includes(l)), helyE = e => { const q = falE(T, e); return q ? `${q.f.s.nev}, ${iranyN(q.f)}` : ''; };
const koti = (q, l, be) => { const { e, i, k } = q, m = korE(e, i, k).map(x => x.id).filter(x => x !== l.id); e.kor = e.mod.map((_, a) => e.kor?.[a] || []); e.kor[i] = Array.from({ length: billDb(e.mod[i]) }, (_, b) => e.kor[i][b] || []); e.kor[i][k] = be ? [...m, l.id] : m; };
// áramkörök: azok a lámpák tartoznak össze, amiket pontosan ugyanazok a billentyűk kapcsolnak
const kulcsQ = q => `${q.e.id}/${q.i}/${q.k}`, aramkorok = () => { const G = {}; for (const l of lampak()) { const Q = kapcsolok(l); if (Q.length) (G[Q.map(kulcsQ).sort().join()] ||= { Q, L: [] }).L.push(l); } return Object.values(G); };
// a vonal útja: 106 → 107-esek → 106 → lámpák, mindig a legközelebbivel folytatva
const lanc = ({ Q, L }, hol) => { const h2 = o => hol.get((o.e || o).id), t = (a, b) => Math.hypot(h2(a)[0] - h2(b)[0], h2(a)[1] - h2(b)[1]), v = Q.filter(q => !/^k107/.test(q.id)).sort((a, b) => Math.min(...L.map(l => t(b, l))) - Math.min(...L.map(l => t(a, l)))), x = Q.filter(q => /^k107/.test(q.id)), ut = v.length ? [v.shift()] : [x.shift()], sor = M => { M = [...M]; while (M.length) { M.sort((a, b) => t(a, ut.at(-1)) - t(b, ut.at(-1))); ut.push(M.shift()); } }; sor(x); ut.push(...v); sor(L); return ut; };
// e.egyk[szerelvény][billentyű]: a váltó- vagy keresztkapcsoló itt szándékosan sima 101-esként működik (csak addig számít, amíg egyedül kapcsolja a lámpát)
const egykent = q => !!q.e.egyk?.[q.i]?.[q.k] && /^k10[67]/.test(q.id) && q.L.every(l => kapcsolok(l).length === 1);
const egykentAllit = (q, be) => { q.e.egyk = q.e.mod.map((_, i) => Array.from({ length: 3 }, (_, k) => i === q.i && k === q.k ? (be ? 1 : 0) : q.e.egyk?.[i]?.[k] || 0)); kesz(); };
const kotNev = q => `${q.e.mod.length > 1 ? K[q.id].r + ' ' : ''}${billDb(q.id) > 1 ? `${q.k + 1}. billentyű ` : ''}${egykent(q) ? '(101-esként) ' : ''}`;
const kotSzoveg = e => { const L = kotesek(e).filter(q => q.L.length); if (!L.length) return ''; const m = [...new Set(L.flatMap(q => q.L).flatMap(kapcsolok).filter(q => q.e !== e).map(q => helyE(q.e)))]; return `Kapcsolja: ${L.map(q => kotNev(q) + q.L.map(lampNev).join(', ')).join('; ')}${m.length ? `. Innen is kapcsolható: ${m.join('; ')}` : ''}`; };
const kotHiba = l => { const Q = kapcsolok(l), n = Q.length; if (n === 1 && egykent(Q[0])) return ''; const v = Q.filter(q => /^k106/.test(q.id)).length, x = Q.filter(q => /^k107/.test(q.id)).length, m = Q.filter(q => !/^k/.test(q.id)).length; if (!n || (n === 1 && !v && !x) || (n > 1 && v <= 2 && x <= n - 2 && v + x + m === n)) return ''; return n === 1 ? `A ${K[Q[0].id].r} párja hiányzik: több helyről kapcsoláshoz kell még egy 106-os.` : `${n} helyről kapcsoláshoz két 106-os${n > 2 ? ` és ${n - 2} db 107-es` : ''} kell.`; };
const honnan = l => kapcsolok(l).map(q => `${helyE(q.e)} (${K[q.id].r}${billDb(q.id) > 1 ? `, ${q.k + 1}. billentyű` : ''}${egykent(q) ? ', 101-esként' : ''})`).join('; ');
const hibaSor = l => { const t = kotHiba(l), Q = kapcsolok(l), egy = Q.length === 1; if (t) return h('div', { className: 'hibasor' }, h('p', { className: 'hiba', textContent: `${lampJel(l)}: ${t}` }), egy ? gomb('101-esként használom', () => egykentAllit(Q[0], true)) : null); return egy && egykent(Q[0]) ? h('div', { className: 'hibasor' }, bek(`${lampJel(l)}: 101-esként használva.`), gomb('Mégsem 101-esként', () => egykentAllit(Q[0], false))) : null; };
const jelNev = e => e.t === 'keret' ? e.mod.map((id, i) => { const L = [...new Set(kotesek(e).filter(q => q.i === i).flatMap(q => q.L.map(lampJel)))]; return K[id].r + (L.length ? ` (${L.join(',')})` : ''); }).join(' + ') : lampaE(e) ? lampJel(e) : K[e.t].r || K[e.t].n;
const hossz = e => { if (e.t !== 'keret') return K[e.t].n; const o = {}; e.mod.forEach(i => { o[i] = (o[i] || 0) + 1; }); const l = Object.entries(o).map(([i, n]) => (n > 1 ? `${n} db ` : '') + (/^\d/.test(K[i].r) ? `${K[i].r} ` : '') + kisb(K[i].n)).join(', '); return e.mod.length > 1 ? `${e.mod.length}-es ${e.ir === 'v' ? 'vízszintes' : 'függőleges'} keret: ${l}` : l[0].toUpperCase() + l.slice(1); };
// viszonyítási élek egy falon: sarkok és nyílások szélei
const elek = f => [{ u: 0, n: 'bal saroktól' }, ...nyilasok(T, f).flatMap(q => { const n = { ajto: 'ajtótól', ablak: 'ablaktól', nyilas: 'nyílástól' }[q.o.t]; return [{ u: q.u0, n, q }, { u: q.u1, n, q }]; }), { u: f.L, n: 'jobb saroktól' }];
const falElemei = (f, nem) => T.elemek.filter(e => e.id !== nem).map(e => ({ e, u: falon(T, f, e) })).filter(q => q.u != null);
// igazítás: 1. meglévő szerelvény függőlegese, 2. a beállított távolság nyílástól vagy saroktól, 3. egész centi
const illeszt = (f, u, m, e) => {
  const F = fel(e), ig = T.B.igaz * 10, utban = v => nyilasok(T, f).some(q => m * 10 > q.y0 - 40 && m * 10 < q.y1 + 40 && v + F > q.u0 - 30 && v - F < q.u1 + 30);
  const o = falElemei(f, e.id).filter(q => Math.abs(q.u - u) <= ig && !utban(q.u)).sort((a, b) => Math.abs(a.u - u) - Math.abs(b.u - u))[0]; if (o) return o.u;
  const j = elek(f).flatMap(r => [r.u - T.B.szel * 10 - F, r.u + T.B.szel * 10 + F]).filter(v => v - F > 0 && v + F < f.L && !utban(v)).sort((a, b) => Math.abs(a - u) - Math.abs(b - u));
  if (j.length && (Math.abs(j[0] - u) <= 200 || utban(u))) return j[0];
  return Math.min(f.L - F, Math.max(F, Math.round(u / 10) * 10));
};
const falra = (e, f, u) => { const [x, y] = pont(f, u); Object.assign(e, { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, f: f.f }); };
const kozepre = e => { const s = T.szobak.find(q => bent(q.p, e.x, e.y)); if (!s) return; for (let k = 0; k < 2; k++) { const r = sugarak(s, e.x, e.y), x = e.x + (r[1] - r[0]) / 2, y = e.y + (r[3] - r[2]) / 2; if (Math.abs(e.x - x) < 200) e.x = x; if (Math.abs(e.y - y) < 200) e.y = y; } };
const lerak = (id, f, u, x, y) => {                       // új szerelvény, vagy a már ott lévő keret bővítése
  if (K[id].plafon) { const e = { id: uj(), t: id, x, y, jegyzet: '' }; kozepre(e); T.elemek.push(e); return e; }
  if (!f) { sugo('Ide nem kerülhet: koppints egy kijelölt helyiség fala mellé.'); return null; }
  const m = alapM(id);
  if (K[id].k) { const v = falElemei(f).find(q => q.e.t === 'keret' && Math.abs(q.u - u) <= fel(q.e) + 130 && Math.abs(q.e.m - m) <= 20); if (v) { if (v.e.mod.length > 4) { sugo('Ez a keret megtelt, legfeljebb ötös lehet.'); return null; } v.e.mod.push(id); if (v.e.ir === 'v') { const F = fel(v.e); falra(v.e, f, Math.min(f.L - F, Math.max(F, illeszt(f, v.u, v.e.m, v.e)))); } sugo(`${v.e.mod.length}-es keret lett belőle. Az irányát az oldalsávon állíthatod.`); return v.e; } }
  const e = { id: uj(), ...(K[id].k ? { t: 'keret', ir: K[id].cs === 'Dugaljak' ? 'v' : 'f', mod: [id] } : { t: id }), m, jegyzet: '', x: 0, y: 0, f: 0 }; falra(e, f, illeszt(f, u, m, e)); T.elemek.push(e); return e;
};
const NYILAS = { ajto: ['Ajtó', 900, 2100, 0], ablak: ['Ablak', 1500, 1500, 900], nyilas: ['Falnyílás', 1100, 2100, 0] };
const nyilasRak = (t, f, u) => { const [, w, m, p] = NYILAS[t], [x, y] = pont(f, Math.min(f.L - Math.min(w, f.L) / 2, Math.max(Math.min(w, f.L) / 2, Math.round(u / 10) * 10))), o = { id: uj(), t, x, y, v: Math.abs(f.dx) < .5 ? 1 : 0, w, m, p }; T.nyil.push(o); return o; };

/* ---------- alaprajz ---------- */
const G = n => $('#g' + n);
const meretvonal = (g, x0, y0, x1, y1, fs = 110) => {
  const L = Math.hypot(x1 - x0, y1 - y0); if (L < 15) return; const v = Math.abs(x1 - x0) < 1, k = 40;
  g.append(sv('path', { class: 'mv', d: `M${x0} ${y0}L${x1} ${y1}M${x0 - k} ${y0 + k}l${2 * k} ${-2 * k}M${x1 - k} ${y1 + k}l${2 * k} ${-2 * k}` }));
  const a = (x0 + x1) / 2, b = (y0 + y1) / 2; g.append(tx({ class: 'mt', 'font-size': fs, x: a, y: b - 36, transform: v ? `rotate(-90 ${a} ${b})` : null }, cm(L)));
};
const jel = a => { const g = sv('g', { class: 'jel' }); g.innerHTML = RAJZ[a]; return g; };
const alaprajz = () => {
  G('szoba').replaceChildren(...T.szobak.map(s => { const d = 'M' + s.p.map(q => q.join(' ')).join('L') + 'Z', g = sv('g', { class: 'szoba' + (ki === s.id ? ' ki' : '') + (T.kep && hatterBe ? '' : ' tiszta'), 'data-id': s.id }, sv('path', { d }));
    if (!(T.kep && hatterBe)) { const x = s.p.map(q => q[0]), y = s.p.map(q => q[1]), c = bent(s.p, (Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2) ? [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2] : [(s.p[0][0] + s.p[1][0]) / 2, (s.p[0][1] + s.p[1][1]) / 2 + 700]; g.append(tx({ class: 'sznev', x: c[0], y: c[1] - 230 }, s.nev)); } return g; }));
  G('fal').replaceChildren(...(T.kep && hatterBe ? [] : [...(T.kulso ? [sv('path', { class: 'tomor', d: 'M' + T.kulso.map(q => q.join(' ')).join('L') + 'Z' })] : []), ...T.szobak.map(s => sv('path', { class: 'falvonal', d: falak(s).filter(f => !f.nyitott).map(f => `M${f.a}L${f.b}`).join('') }))]));
  G('nyil').replaceChildren(...T.nyil.map(o => { const w = o.w / 2, g = sv('g', { class: `nyil ${o.t}` + (ki === o.id ? ' ki' : ''), 'data-id': o.id, transform: `translate(${o.x} ${o.y}) rotate(${o.v ? 90 : 0})` }, sv('rect', { x: -w, y: -70, width: o.w, height: 140 })); if (o.t === 'ablak') g.append(sv('path', { d: `M${-w} 0H${w}` })); return g; }));
  const M = G('meret'); M.replaceChildren(); const E = [];
  const kv = T.elemek.find(x => x.id === ki), kor = aramkorok(), ezek = !kv ? [] : kor.filter(g => lampaE(kv) ? g.L.includes(kv) : g.Q.some(q => q.e === kv && (!kot || (q.i === kot.i && q.k === kot.k)))), kotott = new Set([...ezek.flatMap(g => [...g.L, ...g.Q.map(q => q.e)]).map(x => x.id), ...(kot?.l || [])]); if (kv && !kot) kotott.delete(kv.id);
  const hol = new Map(T.elemek.map(x => [x.id, [x.x, x.y]]));
  const oszlop = [];                                      // egymás feletti szerelvények az alaprajzon a faltól befelé sorakoznak
  for (const e of [...T.elemek].sort((a, b) => (a.m || 0) - (b.m || 0))) {
    const q = falE(T, e), g = sv('g', { class: 'elem' + (ki === e.id ? ' ki' : '') + (kotott.has(e.id) ? ' kot' : ''), 'data-id': e.id });
    if (!q) { g.setAttribute('transform', `translate(${e.x} ${e.y}) scale(1.3)`); g.append(sv('circle', { class: 'fog', r: 200 }), jel(K[e.t]?.a || 'sajat')); if (lampaE(e)) g.append(tx({ class: 'm', x: 125, y: -50, 'text-anchor': 'start' }, lampJel(e))); const s = szobaE(T, e); if (s && ki === e.id && !kot) { const r = sugarak(s, e.x, e.y); if (r[0] < 1e8) { meretvonal(M, e.x - r[0], e.y, e.x, e.y); meretvonal(M, e.x, e.y, e.x + r[1], e.y); meretvonal(M, e.x, e.y - r[2], e.x, e.y); meretvonal(M, e.x, e.y, e.x, e.y + r[3]); } } E.push(g); continue; }
    const f = q.f, kk = f.s.id + f.i, n = oszlop.filter(o => o.kk === kk && Math.abs(o.u - q.u) < 230).length; oszlop.push({ kk, u: q.u }); const c = n * 330; hol.set(e.id, [e.x + f.nx * (c + (lampaE(e) ? 130 : 70)), e.y + f.ny * (c + (lampaE(e) ? 130 : 70))]); const a = e.t === 'keret' ? K[e.mod[0]].a : K[e.t].a;
    const b = sv('g', { transform: `translate(${e.x + f.nx * c} ${e.y + f.ny * c}) rotate(${e.f}) scale(1.55)` }, sv('circle', { class: 'fog', cy: -85, r: 120 }), jel(a)); if (a === 'termo') b.querySelector('text').setAttribute('transform', `rotate(${-e.f} 0 -85)`); g.append(b);
    const s = e.t === 'keret' ? (e.mod.length > 1 || K[e.mod[0]].cs === 'Kapcsolók' || ['sajat', 'net', 'vak', 'kabkiv'].includes(K[e.mod[0]].a) ? jelNev(e) : '') : /dob|sajat|falil/.test(a) ? jelNev(e) : a === 'kiall' ? e.jegyzet || '' : '';
    if (s) { const viz = Math.abs(f.dx) > .5, X = e.x + f.nx * (c + (viz ? 130 : 290)), Y = e.y + f.ny * (c + 130); g.append(tx({ class: 'm', x: viz ? X + 215 : X, y: Y + 50, 'text-anchor': viz || f.nx > 0 ? 'start' : 'end' }, s)); }
    if (ki === e.id && !kot) { const R = elek(f), l = R.filter(r => r.u <= q.u + 1).pop(), j = R.find(r => r.u >= q.u - 1), P = (u, d) => { const [x, y] = pont(f, u); return [x + f.nx * d, y + f.ny * d]; }, D = 420 + c; if (l) meretvonal(M, ...P(l.u, D), ...P(q.u, D)); if (j) meretvonal(M, ...P(q.u, D), ...P(j.u, D)); }
    E.push(g);
  }
  // villanyszerelői jelölés: görbe vonal a kapcsolótól minden lámpához, amit kapcsol
  if (vonalak) kor.forEach((g, n) => { const ut = lanc(g, hol), ez = ezek.includes(g); for (let z = 1; z < ut.length; z++) { const [ax, ay] = hol.get((ut[z - 1].e || ut[z - 1]).id), [bx, by] = hol.get((ut[z].e || ut[z]).id), dx = bx - ax, dy = by - ay, iv = .22 + n % 3 * .06; if (Math.hypot(dx, dy) > 1) G('kot').append(sv('path', { class: 'kotv' + (ez ? ' ez' : ''), d: `M${ax} ${ay}Q${ax + dx / 2 - dy * iv} ${ay + dy / 2 + dx * iv} ${bx} ${by}` })); } });
  G('elem').replaceChildren(...E);
};
const hatter = () => { const i = $('#hatter'), be = mod === 'alap' && T.kep && hatterBe; i.style.display = be ? '' : 'none'; if (be) for (const [k, v] of Object.entries({ href: kepUrl, x: 0, y: 0, width: T.w * T.mmpx, height: T.h * T.mmpx })) i.setAttribute(k, v); };

/* ---------- fali nézet ---------- */
const aktFal = () => { const s = af && T.szobak.find(q => q.id === af.s); return s ? falak(s)[af.i] || falak(s)[0] : null; };
const sorrend = f => falElemei(f).sort((a, b) => a.u - b.u || b.e.m - a.e.m);
const lapRajz = (o, H) => {                                // egy szerelvény szemből, valódi méretben
  const k = K[o.id], g = sv('g', { transform: `translate(${o.u} ${H - o.m})` });
  if (o.d) { const d = o.d / 2; if (k.a === 'eloszto') g.append(sv('rect', { x: -d, y: -d * .8, width: 2 * d, height: 1.6 * d, rx: 8 }), sv('path', { d: `M${-d + 30} 0H${d - 30}` })); else if (k.a === 'termo') g.append(sv('rect', { x: -d, y: -d, width: 2 * d, height: 2 * d, rx: 10 }), sv('rect', { class: 'kij', x: -28, y: -22, width: 56, height: 34 }), tx({ class: 'apro', y: 4, 'font-size': 26 }, '21°')); else if (k.a === 'falil') g.append(sv('circle', { r: d + 10 }), sv('path', { d: 'M-36-36L36 36M-36 36L36-36' })); else if (k.a === 'dobk') g.append(sv('circle', { r: d }), sv('path', { d: `M${-d * .7} ${d * .7}L${d * .7} ${-d * .7}M${-d * .7} ${-d * .7}L${d * .7} ${d * .7}` })); else g.append(sv('rect', { x: -d, y: -d, width: 2 * d, height: 2 * d, rx: 6 }), ...k.f ? k.f.map((t, i) => tx({ class: 'apro', y: i * 26 - 5, 'font-size': 24 }, t)) : [k.a === 'dob' ? sv('path', { d: `M${-d} ${d}L${d} ${-d}M${-d} ${-d}L${d} ${d}` }) : tx({ class: 'apro', y: 12, 'font-size': 34 }, k.r)]); return g; }
  g.append(sv('rect', { x: -27.5, y: -27.5, width: 55, height: 55, rx: 3 }));
  if (k.a.startsWith('dug')) { g.append(sv('circle', { r: 21 }), sv('path', { class: 'v', d: 'M-9 0h.1M9 0h.1' })); if (k.a === 'dugcs') g.append(sv('path', { d: 'M-27.500-22H27.500' })); }
  else if (k.a === 'kabkiv') g.append(sv('circle', { r: 10 })); else if (k.a === 'vak') { /* sima lap */ } else if (k.a === 'dim') g.append(sv('circle', { r: 17 }), sv('path', { d: 'M0 0V-14' })); else if (k.a === 'net' || k.a === 'sajat') g.append(tx({ class: 'apro', y: 7, 'font-size': 19 }, k.r));
  else { for (let i = 1; i < (k.b || 1); i++) { const x = -27.5 + 55 * i / k.b; g.append(sv('path', { d: `M${x}-27.500V27.500` })); } g.append(tx({ class: 'apro', y: 6, 'font-size': k.r.length > 3 ? 15 : 19 }, k.r)); }
  return g;
};
const csoUtak = f => { const H = T.B.belmag * 10, Q = new Map(falElemei(f).map(q => [q.e.id, q])), doboz = id => { const q = Q.get(id); if (!q) return null; const M = modulok(q.e, q.u).map(o => ({ u: o.u, y: H - o.m, d: (o.d || 82) / 2 })); return { mod: M, x0: Math.min(...M.map(o => o.u - o.d)), x1: Math.max(...M.map(o => o.u + o.d)), y0: Math.min(...M.map(o => o.y - o.d)), y1: Math.max(...M.map(o => o.y + o.d)) }; }; return utak(T.csovek, doboz, f.L, H); };
const csoRajz = (f, kcs) => { const volt = []; return csoUtak(f).map(({ c, S }) => { let [x, y] = S.at(-1).c; while (volt.some(q => Math.abs(q[0] - x) < 200 && Math.abs(q[1] - y) < 60)) y += 62; volt.push([x, y]); return sv('g', { class: 'cso' + (kcs === c.id ? ' ki' : ''), 'data-id': c.id }, ...S.flatMap(q => [sv('path', { class: 'csofog', d: q.d }), sv('path', { class: 'csov', d: q.d, 'stroke-width': c.d })]), tx({ class: 'csot', x: x + 30 + c.d / 2, y: y - 14 - c.d / 2 }, `${c.n > 1 ? `${c.n}×` : ''}Ø${c.d}`)); }); };
const falRajz = (f, kiv, kcs) => {
  const H = T.B.belmag * 10, g = sv('g', {}), N = nyilasok(T, f), S = sorrend(f);
  g.append(sv('rect', { class: 'fallap', x: 0, y: 0, width: f.L, height: H }), sv('path', { class: 'padlo', d: `M-60 ${H}H${f.L + 60}` }));
  for (const q of N) { const y = H - Math.min(q.y1, H), w = q.u1 - q.u0, m = Math.min(q.y1, H) - q.y0; const n = sv('g', { class: 'fnyil ' + q.o.t + (kiv === q.o.id ? ' ki' : ''), 'data-id': q.o.id }, sv('rect', { x: q.u0, y, width: w, height: m }), sv('path', { d: q.o.t === 'ablak' ? `M${q.u0 + w / 2} ${y}v${m}` : q.o.t === 'ajto' ? `M${q.u0} ${y}l${w} ${m / 2}l${-w} ${m / 2}` : '' }), tx({ class: 'fcim', x: q.u0 + w / 2, y: y + Math.min(m / 2, 700) }, `${NYILAS[q.o.t][0]} ${cm(q.o.w)}×${cm(q.o.m)}`)); if (q.y0 > 0) n.append(tx({ class: 'fcim', x: q.u0 + w / 2, y: y + Math.min(m / 2, 700) + 110 }, `parapet ${cm(q.y0)}`)); g.append(n); }
  g.append(...csoRajz(f, kcs));
  const osz = []; for (const { e, u } of S) { const o = osz.find(x => Math.abs(x.u - u) < 12); if (o) o.m = Math.max(o.m, e.m); else osz.push({ u, m: e.m }); }
  for (const o of osz) g.append(sv('path', { class: 'ejto', d: `M${o.u} ${H - o.m * 10}V${H + 150}` }));
  S.forEach(({ e, u }, i) => {
    const M = modulok(e, u), c = sv('g', { class: 'fe' + (kiv === e.id ? ' ki' : ''), 'data-id': e.id }), F = fel(e), D = M[0].d ? M[0].d / 2 : 41, al = e.t === 'keret' && e.ir === 'f' ? (M.length - 1) * OSZTAS : 0;
    c.append(sv('rect', { class: 'fog', x: u - F - D - 45, y: H - M[0].m - D - 25, width: 2 * (F + D + 45), height: 2 * D + al + 50 })); if (e.t === 'keret') c.append(sv('rect', { class: 'keret', x: u - F - 41, y: H - M[0].m - 41, width: 2 * F + 82, height: al + 82, rx: 9 })); c.append(...M.map(o => lapRajz(o, H)));
    const kozel = (el) => S.some(q => q.e !== e && Math.abs(q.e.m - e.m) < 14 && (q.u - u) * el > 12 && (q.u - u) * el < 560), jobb = (!kozel(1) || kozel(-1)) && u + F + 420 < f.L + 250, x = u + (jobb ? 1 : -1) * (F + D + 75), y = H - M[0].m;
    c.append(sv('circle', { class: 'sorsz', cx: x, cy: y, r: 52 }), tx({ class: 'sorszt', x, y: y + 24 }, i + 1), tx({ class: 'mag', x: x + (jobb ? 68 : -68), y: y + 30, 'text-anchor': jobb ? 'start' : 'end' }, `${e.m}`)); g.append(c);
  });
  const P = [...new Set([0, f.L, ...N.flatMap(q => [q.u0, q.u1]), ...S.flatMap(({ e, u }) => fel(e) ? [u - fel(e), u + fel(e)] : [u])].map(v => Math.round(v)))].sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > 14);
  const y = H + 190; let le = 0; for (let i = 1; i < P.length; i++) { const L = P[i] - P[i - 1], a = (P[i] + P[i - 1]) / 2; g.append(sv('path', { class: 'mv', d: `M${P[i - 1]} ${y}H${P[i]}` })); le = L < 260 ? (le + 1) % 3 : 0; g.append(tx({ class: 'mt', 'font-size': 95, x: a, y: L < 260 ? y + 125 + 95 * ((le + 2) % 3) : y - 30 }, cm(L))); } for (const v of P) g.append(sv('path', { class: 'mv', d: `M${v - 35} ${y + 35}l70-70` }));
  if (P.length > 2) meretvonal(g, 0, H + 560, f.L, H + 560, 95); meretvonal(g, -190, H, -190, 0, 95); return g;
};
const falSzoveg = (f, { e, u }) => { const F = fel(e), t = elek(f).map(r => ({ n: r.n, d: Math.abs(r.u - u) - F })).filter(r => r.d > 0).sort((a, b) => a.d - b.d); return `${e.m} cm magasan, ${t[0] ? `${t[0].n} ${cm(t[0].d)} cm` : ''}${kotSzoveg(e) ? `. ${kotSzoveg(e)}` : ''}${e.jegyzet ? `. ${e.jegyzet}` : ''}`; };
const iranyN = f => `${f.i + 1}. fal`;
const terkep = f => { const X = T.szobak.flatMap(s => s.p.map(q => q[0])), Y = T.szobak.flatMap(s => s.p.map(q => q[1])), x = Math.min(...X), y = Math.min(...Y); return sv('svg', { class: 'terkep', viewBox: `${x - 300} ${y - 300} ${Math.max(...X) - x + 600} ${Math.max(...Y) - y + 600}`, role: 'img', 'aria-label': `${f.s.nev}, ${iranyN(f)} helye az alaprajzon` }, ...T.szobak.map(s => sv('path', { class: s === f.s ? 'ez' : '', d: 'M' + s.p.map(q => q.join(' ')).join('L') + 'Z' })), sv('path', { class: 'fv', d: `M${f.a}L${f.b}` })); };

/* ---------- nézetkezelés ---------- */
const R = $('#rajz');
const rajzol = () => {
  for (const b of $('#nezetek').children) b.setAttribute('aria-pressed', b.dataset.n === mod); $('#szerk').dataset.mod = mod; R.classList.toggle('csomod', !!cs && mod === 'fal'); $('#eszkozok').inert = !!cs && mod !== 'tabla';
  const rajzos = ['alap', 'fal', 'tabla'].includes(mod); R.style.display = rajzos ? '' : 'none'; $('#ter').hidden = mod !== '3d'; $('#lista').hidden = mod !== 'lista'; $('#nagyit').hidden = !rajzos; hatter();
  for (const n of ['kot', 'szoba', 'fal', 'nyil', 'meret', 'elem', 'falnezet']) G(n).replaceChildren();
  if (mod === 'alap') alaprajz(); else if (mod === 'fal') G('falnezet').append(falRajz(aktFal(), cs ? cs.a : ki, cs?.ki)); else if (mod === 'tabla') G('falnezet').append(rajzTabla(T.tabla, ki, sv, tx, tordel, nevE)); else if (mod === 'lista') $('#lista').replaceChildren(...listaTart());
};
const nezet = () => R.setAttribute('viewBox', `${nez.x} ${nez.y} ${nez.w} ${nez.h}`);
const hatarok = () => { if (mod === 'tabla') { const q = tMeret(T.tabla); return [-80, -80, q.w + 80, q.h + 80]; } if (mod === 'fal') return [-420, -200, aktFal().L + 260, T.B.belmag * 10 + 680]; if (T.kep && hatterBe) return [0, 0, T.w * T.mmpx, T.h * T.mmpx]; const P = [...T.szobak.flatMap(s => s.p), ...(T.kulso || [])]; if (!P.length) return [0, 0, 10000, 8000]; const X = P.map(q => q[0]), Y = P.map(q => q[1]); return [Math.min(...X) - 300, Math.min(...Y) - 300, Math.max(...X) + 300, Math.max(...Y) + 300]; };
const teljes = () => { const r = R.getBoundingClientRect(), a = r.width / r.height || 1, [x0, y0, x1, y1] = hatarok(), w = Math.max(x1 - x0, (y1 - y0) * a) * 1.03; nez = { w, h: w / a, x: (x0 + x1 - w) / 2, y: (y0 + y1 - w / a) / 2 }; nezet(); };
const nagyit = (k, px, py) => { const w = Math.min(60000, Math.max(500, nez.w / k)); k = nez.w / w; nez = { x: px - (px - nez.x) / k, y: py - (py - nez.y) / k, w, h: nez.h / k }; nezet(); };
let h3 = null;
const valt = async (m, o = {}) => {
  if (m === 'fal') { af = o.f ? { s: o.f.s.id, i: o.f.i } : af; if (!aktFal()) { const e = T.elemek.map(q => falE(T, q)).find(Boolean), s = T.szobak[0]; if (!s) return sugo('Előbb jelöld ki a helyiségeket a Helyiség eszközzel.'); af = e ? { s: e.f.s.id, i: e.f.i } : { s: s.id, i: 0 }; } }
  kot = null; cs = cs && !nezo ? { ...cs, a: null, ki: null } : null; mod = m; if (!o.tart) ki = null; if (['szoba', 'vagas', 'meret'].includes(eszkoz) || m === '3d' || m === 'lista') eszkozre(null); sugo(''); paletta(); frissit(); if (m === 'alap' || m === 'fal' || m === 'tabla') teljes();
  if (m === '3d') { if (!T.szobak.length) return sugo('Előbb jelöld ki a helyiségeket a Helyiség eszközzel.'); try { h3 ||= await import('./harom.min.js'); if (mod === '3d') h3.harom($('#ter'), T, K, { modulok, m0: e => e.m, nev: jelNev }); } catch (x) { console.error(x); sugo('A 3D nézet ezen az eszközön nem indul el.'); } }
};
new ResizeObserver(() => { if (!T) return; if (mod === '3d') h3?.meretez3(); else if (nez) { const r = $('#lap').getBoundingClientRect(); if (r.height) { nez.h = nez.w * r.height / r.width; nezet(); } } }).observe($('#lap'));
$('#nezetek').onclick = e => { const n = e.target.dataset.n; if (n) valt(n); };

/* ---------- elosztótábla ---------- */
// o.kor: a biztosítékra kötött áramkörök, „helyiség azonosító:d” (dugalj) vagy „:v” (világítás)
const KOR = { d: 'dugalj', v: 'világítás' }, nevE = o => { const L = T.szobak.map(s => { const m = Object.keys(KOR).filter(x => o.kor?.includes(`${s.id}:${x}`)); return m.length ? `${s.nev} ${m.map(x => KOR[x]).join(' és ')}` : ''; }).filter(Boolean); return [...L, o.nev].filter(Boolean).join(', '); };
const biztE = (s, x) => { const N = sorszamok(T.tabla); return T.tabla.sor.flat().filter(o => o.kor?.includes(`${s.id}:${x}`)).map(o => N.get(o)).join(', '); };
const biztSzoba = s => { const L = Object.keys(KOR).map(x => [KOR[x], biztE(s, x)]).filter(q => q[1]); return L.length ? h('p', {}, h('strong', { textContent: 'Biztosíték: ' }), L.map(q => `${q[0]} ${q[1]}`).join(', ')) : null; };
const keszulek = id => T.tabla.sor.flat().find(o => o.id === id), sora = o => T.tabla.sor.findIndex(S => S.includes(o)), szabad = i => T.tabla.modul - foglalt(T.tabla.sor[i]);
const tablaba = o => { const a = keszulek(ki), s = a ? sora(a) : -1, i = a && szabad(s) >= o.w ? s : T.tabla.sor.findIndex((_, n) => szabad(n) >= o.w); if (i < 0) return sugo('Nincs elég szabad hely. Növeld a sorok vagy a modulok számát.'); const u = { id: uj(), nev: '', ...o }, S = T.tabla.sor[i]; S.splice(i === s ? S.indexOf(a) + 1 : S.length, 0, u); ki = u.id; sugo(''); kesz(); };
const tablaHuz = (o, p) => { const { s, m } = helye(T.tabla, p.x, p.y), r = sora(o); if (s !== r && szabad(s) < o.w) return; T.tabla.sor[r] = T.tabla.sor[r].filter(x => x !== o); let v = 0, i = 0; for (const x of T.tabla.sor[s]) { if (v + x.w / 2 > m) break; v += x.w; i++; } T.tabla.sor[s].splice(i, 0, o); };
const tablaPanel = () => {
  const t = T.tabla, o = keszulek(ki), N = sorszamok(t), egesz = (f, v, be, max) => mezo(f, v, x => { const n = Math.round(szam(x)); sugo(''); if (n > 0 && n <= max) be(n); }, { szam: true });
  const L = t.sor.map((S, i) => [i, S.filter(x => x.k !== 'ures')]).filter(q => q[1].length).flatMap(([i, S]) => [h('h3', { className: 'tcim', textContent: `${i + 1}. sor` }), h('ul', { className: 'tlista' }, ...S.map(x => h('li', { className: ki === x.id ? 'ki' : '' }, h('button', { type: 'button', onclick: () => { ki = x.id; frissit(); } }, h('b', { textContent: N.get(x) }), h('span', { textContent: jeloles(x) }), h('span', { className: 'halk', textContent: nevE(x) })))))]);
  if (nezo) return [cim('Elosztótábla'), ...L];
  if (o) {
    const i = sora(o), S = t.sor[i], n = S.indexOf(o), szel = v => { if (v - o.w > szabad(i)) { sugo('Ennyi hely nincs ebben a sorban.'); return; } o.w = v; };
    const valaszt3 = (L, v, be) => h('div', { className: 'szeg' }, ...L.map(([a, f]) => { const b = gomb(f, () => be(a)); b.setAttribute('aria-pressed', a === v); return b; })), polus = h('fieldset', {}, h('legend', { textContent: 'Pólus' }), valaszt3((o.k === 'fi' ? [2, 4] : [1, 2, 3, 4]).map(v => [v, String(v)]), o.p, v => { if (v - o.w > szabad(i)) return sugo('Ennyi hely nincs ebben a sorban.'); sugo(''); o.p = o.w = v; kesz(); }));
    const korok = h('fieldset', {}, h('legend', { textContent: 'Mit biztosít?' }), ...T.szobak.map(s2 => h('div', { className: 'korsor' }, h('span', { textContent: s2.nev }), ...Object.keys(KOR).map(x => { const a = `${s2.id}:${x}`, be = !!o.kor?.includes(a), m = biztE(s2, x), b = gomb(KOR[x][0].toUpperCase() + KOR[x].slice(1), () => { o.kor = be ? o.kor.filter(z => z !== a) : [...(o.kor || []), a]; kesz(); }); b.setAttribute('aria-pressed', be); if (m && !be) b.append(h('small', { textContent: m })); return b; }))), mezo('Más fogyasztó, például sütő', o.nev, v => { o.nev = v.trim(); }));
    const lep = (d, m) => { const c = i + d; if (d) { if (szabad(c) < o.w) return sugo('Abban a sorban nincs elég hely.'); S.splice(n, 1); t.sor[c].push(o); } else { S.splice(n, 1); S.splice(n + m, 0, o); } kesz(); }, ny = (t2, l, f, tilt) => h('button', { type: 'button', textContent: t2, ariaLabel: l, disabled: tilt, onclick: f });
    return [cim(`${N.get(o)} ${FAJTA[o.k]}`.trim()), ...(o.k === 'ures' ? [egesz('Szélesség (modul)', o.w, szel, 60)] : o.k === 'kism' ? [h('fieldset', {}, h('legend', { textContent: 'Milyen biztosíték?' }), valaszt3(ARAM.map(v => [v, v]), o.f, v => { o.f = v; kesz(); })), mezo('Vagy írd be, például B16', o.f, v => { o.f = v.trim().slice(0, 12) || o.f; }), polus, korok] : o.k === 'fi' ? [par(egesz('Áram (A)', parseInt(o.f), v => { o.f = `${v} A`; }, 999), egesz('Hibaáram (mA)', o.mA, v => { o.mA = v; }, 999)), polus, mezo('Megjegyzés', o.nev, v => { o.nev = v.trim(); })] : [mezo('Felirat', o.f, v => { o.f = v.trim().slice(0, 20) || o.f; }), egesz('Szélesség (modul)', o.w, szel, 60), korok]),
      h('div', { className: 'lepes' }, ny('‹', 'Balra', () => lep(0, -1), !n), ny('›', 'Jobbra', () => lep(0, 1), n === S.length - 1), ny('↑', 'Fölötte lévő sorba', () => lep(-1), !i), ny('↓', 'Alatta lévő sorba', () => lep(1), i === t.sor.length - 1)), gombok(gomb('Másolat mellé', () => { const { id, kor, ...m } = o; tablaba({ ...m, nev: '' }); }), gomb('Törlés', torol)), gomb('Vissza a listához', () => { ki = null; frissit(); })];
  }
  return [cim('Elosztótábla'), par(egesz('Sorok száma', t.sor.length, v => { if (t.sor.slice(v).some(S => S.length)) return sugo('Az alsó sorokban még van készülék, előbb tedd át vagy töröld.'); t.sor = Array.from({ length: v }, (_, i) => t.sor[i] || []); setTimeout(teljes); }, 12), egesz('Modul egy sorban', t.modul, v => { if (t.sor.some(S => foglalt(S) > v)) return sugo('Ennyi modulba nem férnek bele a mostani készülékek.'); t.modul = v; setTimeout(teljes); }, 60)), ...(L.length ? L : [bek('Koppints bal oldalt egy biztosítékra, és bekerül a táblába. Utána megadhatod, milyen és mit biztosít.')])];
};

/* ---------- eszközök ---------- */
const SUGO = { szoba: 'Húzz egy téglalapot a helyiség belső falaira. Ha nem téglalap, koppints sorban a sarkaira, végül újra az elsőre.', meret: 'Koppints egy ismert távolság egyik végére, majd a másikra.', vagas: 'Húzz egy téglalapot a megtartandó rész köré.', ajto: 'Ajtó: koppints a falra.', ablak: 'Ablak: koppints a falra.', nyilas: 'Falnyílás: koppints a falra.' };
const eszkozre = e => { eszkoz = e; pontok = []; G('seged').replaceChildren(); for (const b of document.querySelectorAll('#eszkozok button')) b.setAttribute('aria-pressed', b.dataset.e === String(e)); };
const kotKezd = async (e, i, k) => { if (mod !== 'alap') await valt('alap'); eszkozre(null); ki = e.id; kot = { i, k }; sugo('Koppints azokra a lámpákra, amiket ez kapcsol.'); frissit(); };
const kotValt = l => { const e = T.elemek.find(x => x.id === ki), { i, k } = kot; koti({ e, i, k }, l, !korE(e, i, k).includes(l)); kesz(); };
// a lámpa felől: kot.l az együtt kapcsolt lámpák listája
const lampaKezd = async l => { if (mod !== 'alap') await valt('alap'); eszkozre(null); ki = l.id; const g = aramkorok().find(a => a.L.includes(l)); kot = { l: g ? g.L.map(x => x.id) : [l.id] }; sugo('Koppints a kapcsolókra. Ha több lámpa megy együtt, azokra is koppints.'); frissit(); };
const egyutt = () => lampak().filter(l => kot.l.includes(l.id));
const kapcsValt = q => { const L = egyutt(), be = !L.every(l => q.L.includes(l)); L.forEach(l => koti(q, l, be)); kesz(); };
const lampaValt = l => { const Q = kapcsolok(egyutt()[0] || l), van = kot.l.includes(l.id); if (van && kot.l.length === 1) return; for (const q of van ? Q : kapcsolok(l)) koti(q, l, false); if (!van) for (const q of Q) koti(q, l, true); kot.l = van ? kot.l.filter(x => x !== l.id) : [...kot.l, l.id]; if (!kot.l.includes(ki)) ki = kot.l[0]; kesz(); };
const valaszt = e => { kot = null; cs = null; eszkozre(e); ki = null; if (['szoba', 'vagas', 'meret'].includes(e) && mod !== 'alap') { mod = 'alap'; frissit(); teljes(); } else if (e && mod !== 'alap' && mod !== 'fal') { mod = 'alap'; frissit(); teljes(); } else frissit(); sugo(!e ? '' : SUGO[e] ?? (K[e].plafon ? `${K[e].n}: koppints a helyére, a közepére igazítom.` : `${K[e].n}: koppints a fal mellé. ${alapM(e)} cm magasra kerül.`)); };
const paletta = () => {
  const ikon = d => { const s = sv('svg', { viewBox: '0 0 28 28', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linejoin': 'round', 'aria-hidden': 'true' }); s.innerHTML = d; return s; };
  const kis = a => { const s = sv('svg', { viewBox: /lampa|spot/.test(a) ? '-150 -150 300 300' : '-190 -230 380 350', 'aria-hidden': 'true' }); s.append(jel(a)); return s; };
  const gomb = (e, nev, kep) => { const b = h('button', { type: 'button', onclick: () => valaszt(e) }); b.dataset.e = String(e); b.setAttribute('aria-pressed', String(eszkoz === e)); b.append(kep, nev); return b; }, cs = {};
  if (mod === 'tabla') return $('#eszkozok').replaceChildren(...['Biztosíték', 'Fi-relé', 'Egyéb'].flatMap(c => [h('h3', { textContent: c }), ...KESZ.filter(q => q.cs === c).map(q => h('button', { type: 'button', textContent: q.n, className: 'tk', onclick: () => tablaba(q.o) }))]));
  for (const id in K) (cs[K[id].cs] ||= []).push(gomb(id, (/^\d/.test(K[id].r) && K[id].cs === 'Kapcsolók' && id !== 'k3' ? `${K[id].r} ` : '') + K[id].n, kis(K[id].a)));
  $('#eszkozok').replaceChildren(gomb(null, 'Kijelölés', ikon('<path d="M8 5l13 9-6 1 4 7-3 1.500-3.500-7L8 21z"/>')), ...['Kapcsolók', 'Dugaljak', 'Kötődobozok', 'Lámpák', 'Egyéb'].flatMap(c => [h('h3', { textContent: c }), ...(cs[c] || [])]),
    h('h3', { textContent: 'Alaprajz' }), gomb('szoba', 'Helyiség', ikon('<path d="M5 6h18v16H5z" stroke-dasharray="4 2.500"/>')), gomb('ajto', 'Ajtó', ikon('<path d="M8 23V5h12v18M4 23h20M17 14v1"/>')), gomb('ablak', 'Ablak', ikon('<path d="M5 6h18v16H5zM14 6v16"/>')), gomb('nyilas', 'Falnyílás', ikon('<path d="M3 23h6V6h10v17h6"/>')), gomb('vagas', 'Kivágás', ikon('<path d="M8 3v17h17M3 8h17v17"/>')), gomb('meret', 'Méretarány', ikon('<path d="M4 14h20M4 9v10M24 9v10"/>')));
};

/* ---------- mutató: egy ujj szerkeszt vagy tol, két ujj nagyít ---------- */
let hz = null, csip = null; const ujjak = new Map();
const hely = e => { const r = R.getBoundingClientRect(); return { x: nez.x + (e.clientX - r.left) / r.width * nez.w, y: nez.y + (e.clientY - r.top) / r.height * nez.h }; };
const keres = id => mod === 'tabla' ? keszulek(id) : T.elemek.find(e => e.id === id) || T.nyil.find(o => o.id === id);
const kozep = () => { const [a, b] = [...ujjak.values()]; return { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2, d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) }; };
const meg = () => { if (hz?.sorok) T.tabla.sor = hz.sorok; else if (hz?.elem) Object.assign(hz.elem, hz.regi); G('seged').replaceChildren(); segedPont(); };
const segedPont = () => { if (pontok.length) G('seged').replaceChildren(sv('path', { class: 'vazlat', d: 'M' + pontok.map(q => `${q.x} ${q.y}`).join('L') }), ...pontok.map((q, i) => sv('circle', { cx: q.x, cy: q.y, r: nez.w / 130, class: i ? 'sp' : 'sp elso' }))); };
R.addEventListener('pointerdown', e => {
  if (e.button > 1) return; R.setPointerCapture(e.pointerId); ujjak.set(e.pointerId, e); if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) document.activeElement.blur();
  if (ujjak.size === 2) { meg(); hz = null; rajzol(); const k = kozep(); csip = { d: k.d, p: hely(k) }; return; } if (ujjak.size > 2) return;
  const id = e.target.closest?.('[data-id]')?.dataset.id, el = !nezo && !eszkoz && !kot && !(cs && mod !== 'tabla') && !e.button ? keres(id) : null; hz = { p: hely(e), cx: e.clientX, cy: e.clientY, id, elem: el, regi: el && { ...el, mod: el.mod && [...el.mod] }, sorok: mod === 'tabla' && T.tabla.sor.map(S => [...S]), nez: { ...nez } };
});
R.addEventListener('pointermove', e => {
  if (!ujjak.has(e.pointerId)) return; ujjak.set(e.pointerId, e);
  if (csip && ujjak.size === 2) { const k = kozep(); nagyit(k.d / csip.d, csip.p.x, csip.p.y); csip.d = k.d; const q = hely(k); nez.x += csip.p.x - q.x; nez.y += csip.p.y - q.y; nezet(); return; }
  if (!hz || (!hz.moz && Math.hypot(e.clientX - hz.cx, e.clientY - hz.cy) < 8)) return; hz.moz = true; const p = hely(e), el = hz.elem, o = hz.regi;
  if (el) {
    ki = el.id;
    if (mod === 'tabla') tablaHuz(el, p); else if (mod === 'fal') { const f = aktFal(), u = vetit(f, o.x, o.y).u + p.x - hz.p.x; if (el.w) { const v = Math.min(f.L - el.w / 2, Math.max(el.w / 2, Math.round(u / 10) * 10)), d = vetit(f, o.x, o.y).d, [x, y] = pont(f, v); el.x = x + f.nx * d; el.y = y + f.ny * d; } else { let m = o.m - (p.y - hz.p.y) / 10; const c = [alapM(el.t === 'keret' ? el.mod[0] : el.t), ...falElemei(f, el.id).map(q => q.e.m)].sort((a, b) => Math.abs(a - m) - Math.abs(b - m))[0]; el.m = Math.max(5, Math.min(T.B.belmag - 5, Math.abs(c - m) < 9 ? c : Math.round(m))); falra(el, f, illeszt(f, u, el.m, el)); } }
    else if (el.w) { const q = kozelFal(T, o.x + p.x - hz.p.x, o.y + p.y - hz.p.y, 700); if (q) { const [x, y] = pont(q.f, Math.round(q.u / 10) * 10); Object.assign(el, { x, y, v: Math.abs(q.f.dx) < .5 ? 1 : 0 }); } }
    else if (K[el.t]?.plafon) { el.x = o.x + p.x - hz.p.x; el.y = o.y + p.y - hz.p.y; kozepre(el); }
    else { const q = kozelFal(T, p.x, p.y, 700); if (q) falra(el, q.f, illeszt(q.f, q.u, el.m, el)); }
    rajzol();
  } else if (eszkoz === 'szoba' && !pontok.length || eszkoz === 'vagas') G('seged').replaceChildren(sv('rect', { class: 'vazlat', x: Math.min(p.x, hz.p.x), y: Math.min(p.y, hz.p.y), width: Math.abs(p.x - hz.p.x), height: Math.abs(p.y - hz.p.y) }));
  else { const r = R.getBoundingClientRect(); nez.x = hz.nez.x - (e.clientX - hz.cx) / r.width * nez.w; nez.y = hz.nez.y - (e.clientY - hz.cy) / r.height * nez.h; nezet(); }
});
const ujSzoba = p => { p = rendez(p.map(q => q.map(v => Math.round(v / 10) * 10))); if (p.length < 4 || terulet(p) < 1e5) { sugo('Ez túl kicsi. Próbáld újra.'); pontok = []; G('seged').replaceChildren(); return; } const s = { id: uj(), nev: `Helyiség ${T.szobak.length + 1}`, p, jegyzet: '' }; T.szobak.push(s); valaszt(null); ki = s.id; valtozott(); frissit(); $('#panel input')?.select(); };
const veg = e => {
  if (!ujjak.delete(e.pointerId)) return; if (csip) { if (!ujjak.size) csip = null; return; } if (!hz) return; const f = hz, p = hely(e); if (e.type === 'pointercancel') { meg(); hz = null; rajzol(); return; } hz = null;
  if (f.moz) { if (f.elem) { valtozott(); panel(); } else if (eszkoz === 'vagas') { pontok = [f.p, p]; panel(); } else if (eszkoz === 'szoba' && !pontok.length) { G('seged').replaceChildren(); ujSzoba([[f.p.x, f.p.y], [p.x, f.p.y], [p.x, p.y], [f.p.x, p.y]]); } return; }
  if (cs && mod === 'fal') return csoKoppint(f.id);
  if (kot?.l) { const l = lampak().find(x => x.id === f.id), Q = l ? [] : T.elemek.filter(x => x.id === f.id).flatMap(kotesek); if (l) lampaValt(l); else if (Q.length) kapcsValt(Q.find(q => egyutt().some(x => q.L.includes(x))) || Q.find(q => !q.L.length) || Q[0]); return; }
  if (kot) {
    if (kot.uj) { const q = kozelFal(T, p.x, p.y, 700), l = lerak(kot.uj, q?.f, q?.u, p.x, p.y); if (!l) return; kot.uj = null; kot.friss = l.id; sugo('A lámpa a helyén van, és ez kapcsolja. Oldalt pontosíthatod a helyét.'); return kotValt(l); }
    const l = lampak().find(x => x.id === f.id); if (l) kotValt(l); return;
  }
  if (eszkoz === 'vagas') return;
  if (eszkoz === 'szoba') {                               // sarkonként, derékszögben
    const u = pontok.at(-1), a = pontok[0], t = nez.w / 45;
    if (pontok.length > 3 && Math.hypot(p.x - a.x, p.y - a.y) < t * 1.6) { const P = pontok.map(q => [q.x, q.y]), z = P.at(-1), y = P.at(-2); if (Math.abs(z[0] - y[0]) < 1) z[1] = a.y; else z[0] = a.x; return ujSzoba(P); }
    if (u) { if (Math.abs(p.x - u.x) > Math.abs(p.y - u.y)) p.y = u.y; else p.x = u.x; if (Math.abs(p.x - a.x) < t / 2) p.x = a.x; if (Math.abs(p.y - a.y) < t / 2) p.y = a.y; } pontok.push(p); segedPont(); return;
  }
  if (eszkoz === 'meret') { if (pontok.length > 1) pontok = []; pontok.push(p); segedPont(); if (pontok.length === 2) panel(); return; }
  if (eszkoz) {
    let fa, u; if (mod === 'fal') { fa = aktFal(); u = Math.min(fa.L, Math.max(0, p.x)); if (K[eszkoz]?.plafon) return sugo('A mennyezeti lámpát az alaprajzon teheted le.'); } else { const q = kozelFal(T, p.x, p.y, 700); fa = q?.f; u = q?.u; }
    sugo(''); let n; if (NYILAS[eszkoz]) { if (!fa) return sugo('Koppints egy kijelölt helyiség falára.'); n = nyilasRak(eszkoz, fa, u); } else n = lerak(eszkoz, fa, u, p.x, p.y); if (n) { ki = n.id; valtozott(); } frissit(); return;
  }
  ki = f.id || null; if ((nezo || cs) && ki && mod === 'alap') { const q = keres(ki), s = T.szobak.find(x => x.id === ki), w = q && !q.w && falE(T, q); if (w) return valt('fal', { f: w.f, tart: 1 }); if (s) return valt('fal', { f: falak(s).find(x => falElemei(x).length) || falak(s)[0] }); if (cs) ki = null; } frissit();
};
R.addEventListener('pointerup', veg); R.addEventListener('pointercancel', veg);
R.addEventListener('wheel', e => { e.preventDefault(); const p = hely(e); nagyit(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016)), p.x, p.y); }, { passive: false });
$('#nagyit').onclick = e => { const z = e.target.dataset.z; if (z === '0') teljes(); else if (z) nagyit(+z, nez.x + nez.w / 2, nez.y + nez.h / 2); };
const torol = () => { if (mod === 'tabla') { T.tabla.sor = T.tabla.sor.map(S => S.filter(o => o.id !== ki)); ki = null; return kesz(); } for (const k of ['elemek', 'szobak', 'nyil']) T[k] = T[k].filter(e => e.id !== ki); T.csovek = T.csovek.filter(c => c.a !== ki && c.b !== ki); for (const e of T.elemek) if (e.kor) e.kor = e.kor.map(m => (m || []).map(b => (b || []).filter(x => x !== ki))); for (const o of T.tabla.sor.flat()) if (o.kor) o.kor = o.kor.filter(x => x.split(':')[0] !== ki); ki = null; valtozott(); frissit(); };
addEventListener('keydown', e => { if (!T || nezo) return; const ir = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName); if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !ir) { e.preventDefault(); vissza(); } else if (e.key === 'Escape') { if (cs) { cs.a = cs.ki = null; frissit(); } else valaszt(null); } else if ((e.key === 'Delete' || e.key === 'Backspace') && !ir && cs?.ki) { e.preventDefault(); csoTorol(); } else if ((e.key === 'Delete' || e.key === 'Backspace') && !ir && ki) { e.preventDefault(); torol(); } });

/* ---------- oldalsáv ---------- */
const kesz = () => { valtozott(); frissit(); };
const mezo = (felirat, ertek, be, o = {}) => { const i = h(o.hosszu ? 'textarea' : 'input', { value: ertek ?? '', ...(o.szam ? { inputMode: 'decimal' } : {}) }); i.onchange = () => { be(i.value); kesz(); }; return h('label', {}, felirat, i); };
const mm = (felirat, v, be) => mezo(felirat, cm(v), s => { const n = szam(s); if (n >= 0) be(n * 10); }, { szam: true });
const gomb = (t, f, fo) => h('button', { type: 'button', textContent: t, className: fo ? 'fo' : '', onclick: f });
const gombok = (...g) => h('div', { className: 'gombok' }, ...g), par = (...g) => h('div', { className: 'par' }, ...g), cim = t => h('h2', { textContent: t }), bek = t => h('p', { textContent: t });
const valaszto = (felirat, L, v, be) => { const s = h('select', { onchange: () => be(s.value) }, ...L.map(([a, n]) => h('option', { value: a, textContent: n, selected: a === v }))); return h('label', {}, felirat, s); };
const keretbe = () => Object.keys(K).filter(i => K[i].k).map(i => [i, `${K[i].r} · ${K[i].n}`]);
const falLista = f => { const S = sorrend(f); return S.length ? h('ol', { className: 'falista' }, ...S.map(q => h('li', { className: ki === q.e.id ? 'ki' : '' }, h('button', { type: 'button', onclick: () => { ki = q.e.id; frissit(); } }, h('strong', { textContent: hossz(q.e) }), h('span', { textContent: falSzoveg(f, q) }))))) : bek('Ezen a falon nincs szerelvény.'); };
const falValaszto = f => { const F = T.szobak.flatMap(falak).filter(x => !x.nyitott && (!nezo || falElemei(x).length)), i = F.findIndex(x => x.s === f.s && x.i === f.i), lep = d => valt('fal', { f: F[(i + d + F.length) % F.length] });
  return [valaszto('Helyiség', T.szobak.map(s => [s.id, s.nev]), f.s.id, v => { const s = T.szobak.find(x => x.id === v), W = falak(s); valt('fal', { f: W.find(x => falElemei(x).length) || W[0] }); }), h('div', { className: 'lapoz' }, h('button', { type: 'button', textContent: '‹', ariaLabel: 'Előző fal', disabled: !F.length, onclick: () => lep(-1) }), h('strong', { textContent: `${iranyN(f)} · ${cm(f.L)} cm` }), h('button', { type: 'button', textContent: '›', ariaLabel: 'Következő fal', disabled: !F.length, onclick: () => lep(1) })), terkep(f)]; };
// magasság és távolságok: falon a két legközelebbi éltől, mennyezeten a bal és a felső faltól
const helyMezok = e => {
  const q = falE(T, e), M = [], sz = !q && T.szobak.find(x => bent(x.p, e.x, e.y)), r = sz && sugarak(sz, e.x, e.y);
  if (e.m != null) M.push(mezo(e.t === 'keret' && e.ir === 'f' && e.mod.length > 1 ? 'A legfelső közepének magassága (cm)' : 'Közepének magassága (cm)', e.m, v => { const n = szam(v); if (n >= 0) e.m = Math.min(n, T.B.belmag); }, { szam: true }));
  if (q) { const F = fel(e), E = elek(q.f), b = E.filter(x => x.u <= q.u + 1).pop(), j = E.find(x => x.u >= q.u - 1); M.push(par(mm(`Balra: ${b.n} (cm)`, q.u - F - b.u, n => falra(e, q.f, b.u + n + F)), mm(`Jobbra: ${j.n} (cm)`, j.u - q.u - F, n => falra(e, q.f, j.u - n - F)))); }
  if (r) M.push(par(mm('Bal faltól (cm)', r[0], n => { e.x += n - r[0]; }), mm('Felső faltól (cm)', r[2], n => { e.y += n - r[2]; }))); return { sz, r, M };
};
// csövezés mód: két koppintás két szerelvényre egy csövet (köteget) húz; a kijelölt cső mérete, darabja, útvonala utólag is állítható. Közben a szerelvények rögzítve vannak, az alaprajzon is
const modValto = () => h('div', { className: 'szeg' }, ...[[0, 'Szerelvények'], [1, 'Csövezés']].map(([v, n]) => { const b = gomb(n, () => { if (v === (cs ? 1 : 0)) return; eszkozre(null); ki = null; cs = v ? { n: 1, d: 16, a: null, ki: null } : null; sugo(''); frissit(); }); b.setAttribute('aria-pressed', v === (cs ? 1 : 0)); return b; }));
const csoTorol = () => { T.csovek = T.csovek.filter(c => c.id !== cs.ki); cs.ki = null; kesz(); };
const csoUj = b => { const c = { id: uj(), a: cs.a, b, n: cs.n, d: cs.d }; T.csovek.push(c); cs.a = null; cs.ki = null; sugo(''); kesz(); };
const csoKoppint = id => { if (T.csovek.some(c => c.id === id)) { cs.ki = id; cs.a = null; } else if (id && T.elemek.some(e => e.id === id)) { cs.ki = null; if (cs.a && cs.a !== id) return csoUj(id); cs.a = cs.a === id ? null : id; } else cs.ki = cs.a = null; frissit(); };
const csoPanel = f => {
  const S = sorrend(f), nev = id => { const i = S.findIndex(q => q.e.id === id); return i < 0 ? '' : `${i + 1}. ${hossz(S[i].e)}`; }, U = csoUtak(f), k = U.find(q => q.c.id === cs.ki), c = k?.c;
  const sor = (cimke, L, v, be) => h('fieldset', {}, h('legend', { textContent: cimke }), h('div', { className: 'szeg' }, ...L.map(([a, n]) => { const b = gomb(n, () => be(a)); b.setAttribute('aria-pressed', a === v); return b; }))), all = (m, v) => { cs[m] = v; if (c) { c[m] = v; kesz(); } else panel(); };
  return [cim(c ? 'Kijelölt cső' : 'Csövezés'), sor('Cső mérete', MERET.map(d => [d, `Ø${d}`]), c ? c.d : cs.d, v => all('d', v)), sor('Hány cső?', [1, 2, 3].map(n => [n, String(n)]), c ? c.n : cs.n, v => all('n', v)),
    ...(c ? [bek(`${nev(c.a)} → ${VEG[c.b] || nev(c.b)}`), k.L ? gomb('Másik útvonal', () => { c.ir = c.ir ? 0 : 1; kesz(); }) : null, gombok(gomb('Vissza', () => { cs.ki = null; frissit(); }), gomb('Cső törlése', csoTorol))]
      : cs.a ? [h('p', {}, h('strong', { textContent: nev(cs.a) })), bek('Koppints a másik dobozra a rajzon, vagy válassz:'), h('div', { className: 'ujl' }, ...Object.entries(VEG).map(([b, n]) => gomb(n, () => csoUj(b))), gomb('Mégse', () => { cs.a = null; frissit(); }))]
        : [bek('Koppints a rajzon az egyik dobozra, aztán a másikra. A 40-es a TV és az alatta lévő doboz közé való, a HDMI-kábelnek.'), U.length ? h('ol', { className: 'falista' }, ...U.map(q => h('li', {}, h('button', { type: 'button', onclick: () => { cs.ki = q.c.id; frissit(); } }, h('strong', { textContent: `${q.c.n} db Ø${q.c.d}` }), h('span', { textContent: `${nev(q.c.a)} → ${VEG[q.c.b] || nev(q.c.b)}` }))))) : null, bek('A szerelvények most rögzítve vannak. Módosításhoz fent válts a Szerelvények módra.')])];
};
let lapNyit = null;                                        // 'beall' | 'link'
const panel = () => {
  const P = $('#panel'), e = T.elemek.find(x => x.id === ki), s = T.szobak.find(x => x.id === ki), o = T.nyil.find(x => x.id === ki), tart = P.scrollTop; P.hidden = mod === '3d' || mod === 'lista'; const ki2 = (...g) => { P.replaceChildren(...g.flat().filter(Boolean)); P.scrollTop = tart; };
  if (mod === 'tabla' && !['beall', 'link'].includes(lapNyit)) return ki2(tablaPanel());
  const lampInfo = l => [bek(honnan(l) ? `Kapcsolja: ${honnan(l)}` : 'Még nincs megadva, mi kapcsolja.'), nezo ? null : hibaSor(l), nezo ? null : gomb('Mi kapcsolja?', () => lampaKezd(l), 1)];
  if (nezo && mod === 'alap' && e && lampaE(e)) return ki2(cim(`${lampNev(e)}, ${kisb(K[e.t].n)}`), lampInfo(e), e.jegyzet ? bek(e.jegyzet) : null, gomb('Vissza', () => { ki = null; frissit(); }));
  if (nezo) return mod === 'fal' ? ki2(falValaszto(aktFal()), biztSzoba(aktFal().s), falLista(aktFal())) : ki2(cim(T.nev), bek('Koppints egy helyiségre vagy szerelvényre, és megnyílik a beméretezett fali nézet.'), h('div', { className: 'szobagombok' }, ...T.szobak.filter(x => falak(x).some(f => falElemei(f).length)).map(x => gomb(x.nev, () => valt('fal', { f: falak(x).find(f => falElemei(f).length) })))));
  if (lapNyit === 'beall') return ki2(beallitas()); if (lapNyit === 'link') return;
  if (eszkoz === 'vagas') return ki2(cim('Kivágás'), bek('A téglalapon kívüli rész végleg lekerül erről a tervről. Az eredeti fájl nem változik.'), h('button', { className: 'fo', textContent: 'Kivágás', disabled: pontok.length < 2 || !T.kep, onclick: kivag }));
  if (eszkoz === 'meret' && pontok.length === 2) {
    const L = Math.hypot(pontok[1].x - pontok[0].x, pontok[1].y - pontok[0].y), i = h('input', { value: cm(L), inputMode: 'decimal' });
    ki2(cim('Méretarány'), h('form', { className: 'urlap', onsubmit: v => { v.preventDefault(); const n = szam(i.value) * 10; if (!(n > 0)) return; const k = n / L; T.mmpx *= k; for (const x of T.szobak) x.p = x.p.map(q => q.map(w => w * k)); for (const x of [...T.elemek, ...T.nyil]) { x.x *= k; x.y *= k; } valaszt(null); kesz(); teljes(); } }, h('label', {}, 'A két pont valódi távolsága (cm)', i), h('button', { className: 'fo', textContent: 'Méretarány beállítása' }))); i.select(); return;
  }
  const fv = mod === 'fal' ? falValaszto(aktFal()) : [];
  if (kot?.l && e) {
    const E = egyutt(), Q = T.elemek.flatMap(kotesek), hb = hibaSor(E[0]), sajat = szobaE(T, e), masik = lampak().filter(l => szobaE(T, l) === sajat || E.includes(l));
    return ki2(cim(`Mi kapcsolja: ${E.map(lampJel).join(' + ')}?`), Q.length ? bek('Koppints a kapcsolókra az alaprajzon, vagy pipáld ki itt.') : bek('Még nincs kapcsoló a terven. Előbb tegyél le egyet.'), ...Q.map(q => h('label', { className: 'kap' }, h('input', { type: 'checkbox', checked: E.every(l => q.L.includes(l)), onchange: () => kapcsValt(q) }), `${K[q.id].r}${billDb(q.id) > 1 ? ` ${q.k + 1}. billentyű` : ''} · ${helyE(q.e)}`)), hb,
      masik.length > 1 ? h('h2', { textContent: 'Együtt kapcsolt lámpák' }) : null, ...(masik.length > 1 ? masik.map(l => h('label', { className: 'kap' }, h('input', { type: 'checkbox', checked: E.includes(l), onchange: () => { lampaValt(l); panel(); } }), `${lampNev(l)}, ${kisb(K[l.t].n)}`)) : []), h('button', { type: 'button', className: 'fo', textContent: 'Kész', onclick: () => { kot = null; sugo(''); frissit(); } }));
  }
  if (kot && e) {
    const id = e.mod[kot.i], sajat = szobaE(T, e), L = lampak().sort((a, b) => (szobaE(T, b) === sajat) - (szobaE(T, a) === sajat)), be = korE(e, kot.i, kot.k), fr = L.find(l => l.id === kot.friss);
    return ki2(cim(`Mit kapcsol a ${K[id].r}${billDb(id) > 1 ? ` ${kot.k + 1}. billentyűje` : ''}?`), L.length ? bek('Koppints a lámpákra az alaprajzon, vagy pipáld ki itt.') : null, h('div', { className: 'ujl' }, ...[['lampa', 'Új mennyezeti lámpa'], ['falil', 'Új fali lámpa'], ['spot', 'Új spotlámpa']].map(([t, n]) => { const b = gomb(n, () => { kot.uj = kot.uj === t ? null : t; sugo(kot.uj ? (t === 'falil' ? 'Fali lámpa: koppints a fal mellé.' : `${K[t].n}: koppints a helyére.`) : ''); panel(); }); b.setAttribute('aria-pressed', kot.uj === t); return b; })), ...(fr ? [h('fieldset', { className: 'friss' }, h('legend', { textContent: `${lampNev(fr)}, ${kisb(K[fr.t].n)} helye` }), ...helyMezok(fr).M)] : []), ...L.map(l => h('label', { className: 'kap' }, h('input', { type: 'checkbox', checked: be.includes(l), onchange: () => kotValt(l) }), `${lampNev(l)}, ${kisb(K[l.t].n)}`)), h('button', { type: 'button', className: 'fo', textContent: 'Kész', onclick: () => { kot = null; sugo(''); frissit(); } }));
  }
  if (e) {
    const q = falE(T, e), keret = e.t === 'keret', { sz, r, M } = helyMezok(e);
    return ki2(cim((lampaE(e) ? lampJel(e) + ' ' : '') + hossz(e)), lampaE(e) ? lampInfo(e) : null, bek(q ? `${q.f.s.nev}, ${iranyN(q.f)}` : sz ? `${sz.nev}, mennyezet` : 'Nincs falon vagy helyiségben.'), ...M,
      keret ? h('fieldset', {}, h('legend', { textContent: `Keret: ${e.mod.length}-es` }), h('div', { className: 'szeg' }, ...[['f', 'Függőleges'], ['v', 'Vízszintes']].map(([v, n]) => { const b = gomb(n, () => { const u = q?.u; e.ir = v; if (q) falra(e, q.f, Math.min(q.f.L - fel(e), Math.max(fel(e), u))); kesz(); }); b.setAttribute('aria-pressed', e.ir === v); return b; })),
        ...e.mod.flatMap((id, i) => { const l = valaszto('', keretbe(), id, v => { e.mod[i] = v; if (e.egyk) e.egyk[i] = []; kesz(); }); l.querySelector('select').setAttribute('aria-label', `${i + 1}. szerelvény`); const kb = Array.from({ length: billDb(id) }, (_, k) => { const L = korE(e, i, k), n = billDb(id) > 1 ? `${k + 1}. billentyű: ` : ''; const b = gomb(L.length ? `${n || 'Kapcsolja: '}${L.map(lampNev).join(', ')}` : `${n}Mit kapcsol?`, () => kotKezd(e, i, k)); b.classList.add('kotg'); return b; }), kh = kotesek(e).filter(q => q.i === i && q.L.length).map(q => hibaSor(q.L[0])).filter(Boolean); return [h('div', { className: 'modsor' }, l, h('button', { type: 'button', textContent: '×', ariaLabel: `${i + 1}. szerelvény kivétele`, onclick: () => { e.mod.splice(i, 1); e.kor?.splice(i, 1); e.egyk?.splice(i, 1); e.mod.length ? kesz() : torol(); } })), ...kb, ...kh]; }),
        e.mod.length < 5 ? valaszto('Szerelvény hozzáadása', [['', 'Válassz…'], ...keretbe()], '', v => { if (v) { e.mod.push(v); if (q) falra(e, q.f, Math.min(q.f.L - fel(e), Math.max(fel(e), q.u))); kesz(); } }) : null) : null,
      mezo(e.t === 'kiallas' ? 'Mihez kell? (pl. gardrób világítás)' : 'Megjegyzés', e.jegyzet, v => { e.jegyzet = v.trim(); }), e.t === 'eloszto' ? gomb('Elosztótábla megnyitása', () => valt('tabla')) : null, gombok(q && mod === 'alap' ? gomb('Fali nézet', () => valt('fal', { f: q.f, tart: 1 }), 1) : null, sz ? gomb('Középre', () => { e.x += (r[1] - r[0]) / 2; e.y += (r[3] - r[2]) / 2; kesz(); }) : null, gomb('Törlés', torol)), mod === 'fal' ? gomb('Vissza a fal listájához', () => { ki = null; frissit(); }) : null);
  }
  if (o) return ki2(cim(NYILAS[o.t][0]), par(mm('Szélesség (cm)', o.w, n => { if (n) o.w = n; }), mm('Magasság (cm)', o.m, n => { if (n) o.m = n; })), o.t === 'ablak' ? mm('Parapet a padlótól (cm)', o.p, n => { o.p = n; }) : null, ...(mod === 'fal' ? (() => { const f = aktFal(), u = vetit(f, o.x, o.y).u; return [par(mm('Bal saroktól (cm)', u - o.w / 2, n => { const d = n - (u - o.w / 2); o.x += f.dx * d; o.y += f.dy * d; }), mm('Jobb saroktól (cm)', f.L - u - o.w / 2, n => { const d = f.L - u - o.w / 2 - n; o.x += f.dx * d; o.y += f.dy * d; }))]; })() : []), gombok(gomb('Törlés', torol)));
  if (s && mod === 'alap') { const X = s.p.map(q => q[0]), Y = s.p.map(q => q[1]), W = Math.max(...X), H = Math.max(...Y), nyu = (i, m, n) => { s.p = s.p.map(q => { const w = [...q]; if (Math.abs(w[i] - m) < 1) w[i] = Math.min(...(i ? Y : X)) + n; return w; }); };
    return ki2(cim('Helyiség'), mezo('Név', s.nev, v => { s.nev = v.trim() || s.nev; }), s.p.length === 4 ? par(mm('Szélesség (cm)', W - Math.min(...X), n => { if (n) nyu(0, W, n); }), mm('Hosszúság (cm)', H - Math.min(...Y), n => { if (n) nyu(1, H, n); })) : null, bek(`${(terulet(s.p) / 1e6).toFixed(2).replace('.', ',')} m²`), gombok(gomb('Falak megnyitása', () => valt('fal', { f: falak(s)[0] }), 1), gomb('Lámpa középre', () => { const e = { id: uj(), t: 'lampa', x: (Math.min(...X) + W) / 2, y: (Math.min(...Y) + H) / 2, jegyzet: '' }; if (!bent(s.p, e.x, e.y)) { const f = falak(s).sort((a, b) => b.L - a.L)[0], q = pont(f, f.L / 2); e.x = q[0] + f.nx * 300; e.y = q[1] + f.ny * 300; const r = sugarak(s, e.x, e.y); e.x += (r[1] - r[0]) / 2; e.y += (r[3] - r[2]) / 2; } T.elemek.push(e); kesz(); })), biztSzoba(s), mezo('Megjegyzés, darabszámok', s.jegyzet, v => { s.jegyzet = v.trim(); }, { hosszu: true }), gombok(gomb('Helyiség törlése', torol))); }
  if (mod === 'fal') { const f = aktFal(), i = h('input', { type: 'checkbox', checked: f.nyitott, onchange: () => { f.s.ny = i.checked ? [...(f.s.ny || []), f.i] : f.s.ny.filter(x => x !== f.i); kesz(); } }); if (cs) return ki2(modValto(), fv, csoPanel(f)); return ki2(falElemei(f).length ? modValto() : null, fv, falLista(f), f.s.jegyzet ? h('p', {}, h('strong', { textContent: 'Terv szerint: ' }), f.s.jegyzet) : null, h('label', { className: 'kap' }, i, 'Itt nincs fal, nyitott oldal')); }
  if (cs) return ki2(modValto(), bek('Csövezés közben a szerelvények rögzítve vannak. Koppints egy falra vagy szerelvényre a csövek rajzolásához.'));
  const kap = h('input', { type: 'checkbox', checked: hatterBe, onchange: () => { hatterBe = kap.checked; frissit(); teljes(); } });
  ki2(T.kep ? h('label', { className: 'kap' }, kap, 'Eredeti alaprajz mutatása') : T.kepNincs ? h('div', { className: 'hibasor' }, h('p', { className: 'hiba', textContent: 'Az alaprajz képét ez az eszköz nem tudta betölteni. A terved megvan, csak a háttérkép hiányzik.' }), h('label', { className: 'gomb fo' }, 'Alaprajz visszatöltése', h('input', { type: 'file', accept: '.pdf,.json,.villanyterv,application/pdf,application/json,image/*', hidden: true, onchange: v => { const f = v.target.files[0]; if (f) kepPotlas(f); } })), bek('Válaszd a terv korábban mentett fájlját vagy az alaprajz képét.')) : null, lampak().some(l => kapcsolok(l).length) ? h('label', { className: 'kap' }, h('input', { type: 'checkbox', checked: vonalak, onchange: v => { vonalak = v.target.checked; frissit(); } }), 'Kapcsolási vonalak mutatása') : null, cim('Összesítő'), T.elemek.length ? tabla(['Szerelvény', 'Db'], osszes()) : bek(T.szobak.length ? 'Válassz szerelvényt, és koppints a helyére.' : 'Először jelöld ki a helyiségeket a Helyiség eszközzel, majd tedd rá az ajtókat és ablakokat. Ezekből lesz a fali nézet.'), gomb('Beállítások', () => { lapNyit = 'beall'; panel(); }), ...T.szobak.filter(x => x.jegyzet).map(x => h('p', {}, h('strong', { textContent: x.nev + ': ' }), x.jegyzet)));
};
const beallitas = () => { const alap = () => { try { localStorage.setItem('villanyterv-alap', JSON.stringify([T.B, T.sajat])); } catch {} }, B = (k, n) => mezo(n, T.B[k], v => { const x = szam(v); if (x >= 0) { T.B[k] = x; alap(); } }, { szam: true });
  const n = h('input', { required: true, maxLength: 40 }), r = h('input', { required: true, maxLength: 6 }), m = h('input', { inputMode: 'decimal', value: T.B.kapcs, required: true }), cs = h('select', {}, ...[['Kapcsolók', 'Kapcsoló, keretbe tehető'], ['Dugaljak', 'Dugalj, csatlakozó, keretbe tehető'], ['Egyéb', 'Önálló, nincs keretben']].map(([v, t]) => h('option', { value: v, textContent: t }))); cs.onchange = () => { m.value = T.B[cs.value === 'Kapcsolók' ? 'kapcs' : 'dugalj']; };
  return [gomb('Vissza', () => { lapNyit = null; panel(); }), cim('Alapmagasságok (cm)'), bek('Új szerelvény ezekre a magasságokra kerül. A már letetteket nem mozdítja el.'), par(...Object.entries(ALAPNEV).map(([k, v]) => B(k, v))), cim('Igazítás (cm)'), B('szel', 'Távolság ajtótól, ablaktól, saroktól'), B('igaz', 'Ennyin belül kerül egy függőlegesbe'), B('belmag', 'Belmagasság'), cim('Saját szerelvények'),
    ...T.sajat.map(x => h('div', { className: 'modsor' }, h('span', { textContent: `${x.r} · ${x.n}, ${x.mag} cm` }), h('button', { type: 'button', textContent: '×', ariaLabel: `${x.n} törlése`, onclick: () => { if (T.elemek.some(e => e.t === x.id || e.mod?.includes(x.id))) return sugo(`${x.n} szerepel a terven, előbb onnan vedd le.`); T.sajat = T.sajat.filter(y => y !== x); alap(); katalogus(); paletta(); kesz(); } }))),
    h('form', { className: 'urlap', onsubmit: v => { v.preventDefault(); const g = szam(m.value); T.sajat = [...T.sajat, { id: 's' + uj(), n: n.value.trim(), r: r.value.trim(), cs: cs.value, mag: g >= 0 ? g : 35 }]; alap(); katalogus(); paletta(); kesz(); } }, h('label', {}, 'Név', n), h('label', {}, 'Rövid jel a rajzra', r), h('label', {}, 'Fajta', cs), h('label', {}, 'Magasság (cm)', m), h('button', { className: 'fo', textContent: 'Hozzáadás' }))]; };

/* ---------- lista ---------- */
const tabla = (fej, sorok) => h('table', {}, h('thead', {}, h('tr', {}, ...fej.map(t => h('th', { textContent: t })))), h('tbody', {}, ...sorok.map(s => h('tr', {}, ...s.map(c => h('td', {}, ...[c].flat()))))));
// anyaglista csoportokban: a kapcsolómechanizmusokhoz a billenőket (K[…].b: hány részes), az ajzatokhoz a fedlapokat is összeszámolja; a kábelkivezető vakfedél ajzatra kerül
const CSNEV = { Kapcsolók: 'Kapcsolómechanizmusok' }, BILL = ['', 'Egyes', 'Kettes', 'Hármas'];
const anyag = () => {
  const o = {}, k = {}, b = {}, G = new Map(), be = (c, ...x) => G.set(c, [...(G.get(c) || []), x]);
  for (const e of T.elemek) { if (e.t === 'keret') k[e.mod.length] = (k[e.mod.length] || 0) + 1; for (const i of e.t === 'keret' ? e.mod : [e.t]) o[i] = (o[i] || 0) + 1; }
  const I = Object.keys(K).filter(i => o[i]); for (const i of I) if (K[i].cs === 'Kapcsolók' && K[i].b && K[i].a !== 'sajat') (b[K[i].b] ||= []).push(i);
  const sor = i => be(CSNEV[K[i].cs] || K[i].cs, (/^\d.*\d/.test(K[i].r) && K[i].cs === 'Kapcsolók' ? `${K[i].r} ` : '') + K[i].n, String(o[i]));
  I.filter(i => K[i].cs === 'Kapcsolók').forEach(sor);
  for (const n in b) be('Billenők', `${BILL[n]} billenő (${b[n].map(i => K[i].r).join(', ')})`, String(b[n].reduce((a, i) => a + o[i], 0)));
  const db = (...L) => L.reduce((a, i) => a + (o[i] || 0), 0), ha = (c, n, d) => d && be(c, n, String(d));
  ha('Ajzatok', 'Dugalj ajzat', db('dug', 'dugcsap')); ha('Ajzatok', 'Vakfedél ajzat', db('vakfed', 'kabkiv'));
  I.filter(i => K[i].cs === 'Dugaljak' && !['dug', 'dugcsap', 'vakfed', 'kabkiv'].includes(i)).forEach(i => be('Ajzatok', K[i].n, String(o[i])));
  ha('Fedlapok', 'Sima dugalj fedlap', db('dug')); ha('Fedlapok', 'Csapfedeles dugalj fedlap', db('dugcsap')); ha('Fedlapok', 'Vakfedél fedlap', db('vakfed')); ha('Fedlapok', 'Kábelkivezető fedlap', db('kabkiv'));
  for (const n in k) be('Keretek', `${n}-es keret`, String(k[n]));
  I.filter(i => !['Kapcsolók', 'Dugaljak'].includes(K[i].cs)).forEach(sor);
  const m = {}; for (const f of T.csovek.length ? T.szobak.flatMap(falak) : []) for (const { c, S } of csoUtak(f)) m[c.d] = (m[c.d] || 0) + S.reduce((a, q) => a + q.h, 0);
  for (const d of MERET) if (m[d]) be('Csövek, falra rajzolt hossz', `${d}-${d === 13 ? 'a' : d === 16 ? 'o' : 'e'}s cső`, `${Math.ceil(m[d] / 1000)} m`); return [...G];
};
const osszes = () => anyag().flatMap(([, S]) => S);
const kotSorok = () => lampak().some(l => kapcsolok(l).length) ? lampak().map(l => [lampNev(l), honnan(l) || 'nincs megadva']) : [];
const listaTart = () => { const A = anyag(), W = T.szobak.map(s => [s, falak(s).filter(f => falElemei(f).length), T.elemek.filter(e => !falE(T, e) && bent(s.p, e.x, e.y))]).filter(q => q[1].length || q[2].length); return [cim('Szerelvénylista'), ...(A.length ? [h('div', { className: 'gombok' }, gomb('Szerelvénylista nyomtatása', () => nyomtat(anyagLapok()), 1), gomb('Szerelvénylista PDF', () => pdfAd(anyagLapok, ' szerelvénylista.pdf'))), ...A.map(([c, S]) => tabla([c, 'Db'], S))] : [bek('Még nincs szerelvény a terven.')]), ...(kotSorok().length ? [cim('Mit mi kapcsol'), tabla(['Lámpa', 'Honnan'], kotSorok())] : []), ...W.flatMap(([s, F, P]) => [cim(s.nev), biztSzoba(s), ...F.flatMap(f => [h('div', { className: 'falcim' }, h('strong', { textContent: iranyN(f) }), gomb('Fali nézet', () => valt('fal', { f }))), h('ol', {}, ...sorrend(f).map(q => h('li', {}, hossz(q.e), h('span', { textContent: falSzoveg(f, q) }))))]), P.length ? h('p', {}, h('strong', { textContent: 'Mennyezet: ' }), P.map(e => { const r = sugarak(s, e.x, e.y); return `${lampaE(e) ? lampJel(e) + ' ' : ''}${kisb(hossz(e))} (bal faltól ${cm(r[0])}, felső faltól ${cm(r[2])} cm)`; }).join('; ')) : null].filter(Boolean))]; };

/* ---------- megosztás linkkel ---------- */
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const folyam = async (b, f) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(f)).arrayBuffer());
const linkbe = async () => { const k = v => Math.round(v * 10) / 10, nm = {}; let i = 0; const r = x => nm[x] ||= (i++).toString(36), d = { v: 2, nev: T.nev, B: T.B, sajat: T.sajat, kulso: T.kulso, tabla: T.tabla.sor.flat().length ? { modul: T.tabla.modul, sor: T.tabla.sor.map(S => S.map(({ id, ...o }) => ({ ...o, kor: o.kor?.map(x => { const [a, b] = x.split(':'); return `${r(a)}:${b}`; }) }))) } : undefined, szobak: T.szobak.map(s => ({ id: r(s.id), nev: s.nev, p: s.p.map(q => q.map(k)), ny: s.ny })), nyil: T.nyil.map(o => ({ ...o, id: r(o.id), x: k(o.x), y: k(o.y) })), elemek: T.elemek.map(e => ({ ...e, id: r(e.id), x: k(e.x), y: k(e.y), jegyzet: e.jegyzet || undefined, kor: e.kor?.map(m => (m || []).map(b => (b || []).map(r))) })), csovek: T.csovek.length ? T.csovek.map(({ id, ...c }) => ({ ...c, a: r(c.a), b: VEG[c.b] ? c.b : r(c.b) })) : undefined };
  return folyam(JSON.stringify(d), new CompressionStream('deflate-raw')); };
// a kolléga linkje a jelszóval titkosítva viszi a tervet: só (16) + iv (12) + AES-GCM
const jelszoKulcs = async (j, so) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: so, iterations: 300000 }, await crypto.subtle.importKey('raw', new TextEncoder().encode(j.trim().toLowerCase()), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
const vedettLink = async j => { const so = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await jelszoKulcs(j, so), await linkbe())), u = new Uint8Array(28 + c.length); u.set(so); u.set(iv, 16); u.set(c, 28); return `${location.origin}${location.pathname}#k=${b64(u)}`; };
const bajt = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), kibont = async (u, j) => new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(16, 28) }, await jelszoKulcs(j, u.slice(0, 16)), u.slice(28)));
const linkbol = async u => { const t = JSON.parse(new TextDecoder().decode(await folyam(u, new DecompressionStream('deflate-raw')))); if (!ervenyes(t)) throw 0; return t; };
const emlek = (k, v) => { try { return v === undefined ? localStorage.getItem(k) || '' : localStorage.setItem(k, v); } catch { return ''; } };
$('#oszt').onclick = async () => {
  if (!T.szobak.length) return sugo('Előbb jelöld ki a helyiségeket a Helyiség eszközzel.'); await oldalsavra(); kot = null; lapNyit = 'link'; const j = h('input', { value: emlek('kollega-jelszo-kuldo'), required: true, autocomplete: 'off', autocapitalize: 'off', maxLength: 60 }), ki2 = h('div', { className: 'urlap' });
  const f = h('form', { className: 'urlap', onsubmit: async v => { v.preventDefault(); if (!j.value.trim()) return; emlek('kollega-jelszo-kuldo', j.value.trim()); const l = await vedettLink(j.value), i = h('input', { value: l, readOnly: true, onfocus: () => i.select() }), m = gomb('Link másolása', async () => { try { await navigator.clipboard.writeText(l); m.textContent = 'Másolva'; } catch { i.select(); } }, 1); ki2.replaceChildren(h('label', {}, 'Link', i), gombok(m, navigator.share ? gomb('Küldés', () => navigator.share({ title: T.nev, url: l }).catch(() => {})) : null), bek('A jelszót külön küldd el vagy mondd meg neki. A link a mostani állapotot mutatja, változtatás után küldj újat.')); } }, h('label', {}, 'Jelszó a kollégának', j), h('button', { className: 'fo', textContent: 'Link készítése' })); j.oninput = () => ki2.replaceChildren();
  $('#panel').hidden = false; $('#panel').replaceChildren(gomb('Vissza', () => { lapNyit = null; panel(); }), cim('Link a kollégának'), bek('Telefonon is megnyílik. A kolléga a jelszóval mindent megnézhet, de módosítani nem tud.'), f, ki2);
};
// Nézőmód: a saját terv úgy, ahogy a kolléga látja, módosítás nélkül
let elozo = null;
const nezomod = async be => { if (be) { elozo = { hatterBe, vonalak }; hatterBe = false; vonalak = true; eszkozre(null); } else ({ hatterBe, vonalak } = elozo); nezo = be; kot = null; lapNyit = null; $('#nev').readOnly = be; $('#szerk').classList.toggle('nezo', be); $('#szerkeszt').hidden = !be; $('#nezetek [data-n=tabla]').hidden = be && !T.tabla.sor.flat().length; await valt(be && mod === 'tabla' && !T.tabla.sor.flat().length ? 'alap' : mod); };
$('#nezo').onclick = () => nezomod(true); $('#szerkeszt').onclick = () => nezomod(false);

/* ---------- megnyitás, mentés, nyomtatás ---------- */
const ervenyes = t => { const n = v => Number.isFinite(v), kat = new Set([...Object.keys(GYARI), ...(t?.sajat || []).map(s => s.id)]); return !!t && Array.isArray(t.szobak) && t.szobak.every(s => Array.isArray(s.p) && s.p.length > 2 && s.p.every(q => q.length === 2 && q.every(n))) && Array.isArray(t.nyil) && t.nyil.every(o => NYILAS[o.t] && [o.x, o.y, o.w, o.m].every(n)) && Array.isArray(t.elemek) && t.elemek.every(e => n(e.x) && n(e.y) && (e.t === 'keret' ? Array.isArray(e.mod) && e.mod.length > 0 && e.mod.length < 6 && e.mod.every(i => kat.has(i)) && (e.kor == null || (Array.isArray(e.kor) && e.kor.every(m => m == null || (Array.isArray(m) && m.every(b => b == null || Array.isArray(b)))))) : kat.has(e.t))) && ervenyesTabla(t.tabla) && (t.csovek == null || (Array.isArray(t.csovek) && t.csovek.every(c => MERET.includes(c?.d) && [1, 2, 3].includes(c.n) && typeof c.a === 'string' && typeof c.b === 'string'))); };
const alapok = () => { try { const [b, s] = JSON.parse(localStorage.getItem('villanyterv-alap')); return { B: { ...ALAP, ...b }, sajat: s }; } catch { return { B: { ...ALAP }, sajat: [] }; } };
const megnyit = t => { T = t; elozo = null; $('#szerkeszt').hidden = true; T.B = { ...ALAP, ...T.B }; T.sajat ||= []; T.csovek ||= []; for (const c of T.csovek) c.id ||= uj(); cs = null; T.tabla ||= ujTabla(); for (const o of T.tabla.sor.flat()) o.id ||= uj(); katalogus(); mod = 'alap'; ki = null; kot = null; lapNyit = null; elozmeny = []; $('#vissza').disabled = true; if (kepUrl) URL.revokeObjectURL(kepUrl); kepUrl = T.kep ? URL.createObjectURL(T.kep) : null; hatterBe = !!T.kep; utolso = pillanat(); $('#nev').value = T.nev; $('#nev').readOnly = nezo; document.title = T.nev; $('#nezetek [data-n=tabla]').hidden = nezo && !T.tabla.sor.flat().length; $('#kezdo').hidden = true; $('#szerk').hidden = false; $('#szerk').classList.toggle('nezo', nezo); paletta(); eszkozre(null); sugo(''); frissit(); teljes(); };
const lista = async () => {
  let L = []; try { L = await tar('readonly', s => s.getAll()); } catch { $('#kezdohiba').textContent = 'Ebben a böngészőben nem menthetők a tervek. A Mentés fájlba gomb így is működik.'; } L.sort((a, b) => b.ido - a.ido); $('#tervek').hidden = !L.length;
  $('#tervlista').replaceChildren(...L.map(t => h('li', {}, h('span', {}, h('strong', { textContent: t.nev }), bek(`${t.drive ? 'Drive-on is · ' : ''}${t.elemek.length} szerelvény · ${new Date(t.ido).toLocaleString('hu-HU', { dateStyle: 'medium', timeStyle: 'short' })}`)), gombok(gomb('Megnyitás', async () => { megnyit(await kepElo(t)); driveNyitva(T); }), gomb('Törlés', async () => { if (confirm(`Törlöd ezt a tervet erről az eszközről: ${t.nev}?`)) { await tar('readwrite', s => s.delete(t.id)); lista(); } })))));
  driveLista(L);
};
const ujTerv = (nev, o) => ({ id: uj(), nev, szobak: [], nyil: [], elemek: [], ...alapok(), ...o });
const kepbol = (kep, nev, mmpx) => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(kep); i.onload = () => { URL.revokeObjectURL(u); ok(ujTerv(nev, { kep, w: i.naturalWidth, h: i.naturalHeight, mmpx: mmpx || 10000 / i.naturalWidth })); }; i.onerror = no; i.src = u; });
const pdfbol = async (f, nev) => {
  const P = await import('./pdfjs/pdf.min.mjs'), U = s => new URL(s, import.meta.url).href; P.GlobalWorkerOptions.workerSrc = U('./pdfjs/pdf.worker.min.mjs'); const d = await P.getDocument({ data: await f.arrayBuffer(), standardFontDataUrl: U('./pdfjs/fonts/') }).promise;
  let n = 1; if (d.numPages > 1) { const v = prompt(`A PDF ${d.numPages} oldalas. Melyik oldal az alaprajz?`, '1'); if (v === null) return null; n = Math.min(d.numPages, Math.max(1, parseInt(v) || 1)); }
  const o = await d.getPage(n), M = (await o.getTextContent()).items.map(i => i.str).join(' ').match(/1\s*:\s*(20|25|50|75|100|125|200|250|500)\b/), lep = M ? +M[1] : 100, v1 = o.getViewport({ scale: 1 }), sc = Math.min(4, 4800 / Math.max(v1.width, v1.height)), v = o.getViewport({ scale: sc }), c = h('canvas', { width: Math.round(v.width), height: Math.round(v.height) });
  await o.render({ canvas: c, viewport: v, background: '#fff' }).promise; const t = await kepbol(await new Promise(r => c.toBlob(r, 'image/png')), nev, 25.4 / 72 * lep / sc); t.lep = M ? `A PDF szerint 1:${lep} a méretarány. A Kivágás eszközzel levághatod a felesleges részt.` : 'A PDF-ben nem találtam méretarányt, 1:100-zal számolok. Állítsd be a Méretarány eszközzel.'; return t;
};
const jsonE = f => /\.json$/i.test(f.name) || f.type === 'application/json', nevE2 = f => f.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ');
const fajlbol = async f => { if (!jsonE(f)) return (/\.pdf$/i.test(f.name) || f.type === 'application/pdf' ? pdfbol : kepbol)(f, nevE2(f)); return szovegbol(await f.text()); };
const szovegbol = async x => { const t = JSON.parse(x); delete t.drive; if (!ervenyes(t)) throw new Error('hibás terv'); if (t.kep) { if (!String(t.kep).startsWith('data:image/')) throw new Error('hibás kép'); t.kep = await (await fetch(t.kep)).blob(); } t.id ||= uj(); return t; };
// elveszett háttérkép pótlása: csak a kép cserélődik, a terv elemei maradnak
const kepPotlas = async f => { try { const t = await fajlbol(f), e = t && await kepElo(t); if (!t) return; if (!e.kep) return sugo('Ebben a fájlban nincs alaprajz.'); if (Math.abs(e.w / e.h / (T.w / T.h) - 1) > .01) return sugo('Ez nem ugyanaz az alaprajz: mások az arányai. A tervhez használt, ugyanúgy kivágott képet válaszd.'); T.mmpx *= T.w / e.w; T.w = e.w; T.h = e.h; T.kep = e.kep; delete T.kepNincs; delete T.kepRegi; if (kepUrl) URL.revokeObjectURL(kepUrl); kepUrl = URL.createObjectURL(T.kep); hatterBe = true; ment(); frissit(); teljes(); sugo('Az alaprajz visszakerült.'); } catch (x) { console.error(x); sugo('Ezt a fájlt nem sikerült megnyitni.'); } };
const kivag = async () => {
  const [a, b] = pontok, k = T.mmpx, x0 = Math.max(0, Math.round(Math.min(a.x, b.x) / k)), y0 = Math.max(0, Math.round(Math.min(a.y, b.y) / k)), w = Math.min(T.w, Math.round(Math.max(a.x, b.x) / k)) - x0, m = Math.min(T.h, Math.round(Math.max(a.y, b.y) / k)) - y0; if (w < 50 || m < 50) return sugo('Ez túl kicsi. Húzz nagyobb téglalapot.');
  const i = new Image(); i.src = kepUrl; await i.decode(); const c = h('canvas', { width: w, height: m }); c.getContext('2d').drawImage(i, -x0, -y0); const kep = await new Promise(q => c.toBlob(q, 'image/png')), dx = x0 * k, dy = y0 * k, tol = o => ({ ...o, x: o.x - dx, y: o.y - dy });
  megnyit(await kepElo({ ...T, kep, w, h: m, szobak: T.szobak.map(s => ({ ...s, p: s.p.map(q => [q[0] - dx, q[1] - dy]) })), elemek: T.elemek.map(tol), nyil: T.nyil.map(tol) })); ment();
};
// ha már van ilyen azonosítójú terv az eszközön, a megnyitott fájl külön tervként kerül mellé
const ujAzon = async t => { try { if (await tar('readonly', s => s.get(t.id))) t.id = uj(); } catch { /* nincs adatbázis */ } };
$('#fajl').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const hb = $('#kezdohiba'), g = $('#nyitGomb').firstChild, js = jsonE(f); hb.textContent = ''; const regi = g.textContent; g.textContent = 'Megnyitás…';
  try { const t = await fajlbol(f); if (t) { if (js) await ujAzon(t); const u = t.lep || (js ? '' : 'Képnél állítsd be a méretarányt a Méretarány eszközzel.'); delete t.lep; megnyit(await kepElo(t)); ment(); sugo(u); } } catch (x) { console.error(x); hb.textContent = 'Ezt a fájlt nem sikerült megnyitni. PDF, kép vagy innen mentett terv nyitható meg.'; }
  g.textContent = regi;
};
$('#nev').onchange = e => { T.nev = e.target.value.trim() || 'Villanyterv'; e.target.value = T.nev; valtozott(); };
$('#vissza').onclick = vissza;
$('#bezar').onclick = async () => { clearTimeout(ido); try { await tarol(T); } catch {} if (T.drive?.var) driveMost(T); T = null; driveJel(); document.title = 'Villanyterv'; $('#szerk').hidden = true; $('#kezdo').hidden = false; lista(); };
addEventListener('pagehide', () => { if (idoT) tarol(idoT).catch(() => {}); });
const adatUrl = b => new Promise((r, no) => { const o = new FileReader(); o.onload = () => r(o.result); o.onerror = () => no(o.error); o.readAsDataURL(b); });
const szoveg = async t => { const kep = t.kep ? await adatUrl(t.kep) : undefined; return JSON.stringify({ ...t, kep, kepRegi: undefined, drive: undefined, ido: undefined }); };
$('#mentes').onclick = async () => { await oldalsavra(); mentPanel(new File([await szoveg(T)], fajlNev('.json'), { type: 'application/json' }), 'A terv fájlja kész'); };
/* ---------- PDF: minden lap egy A4 fekvő SVG (0,1 mm egységben), ezt használja a nyomtatás és a PDF is ---------- */
const PW = 2970, PH = 2100, mero = document.createElement('canvas').getContext('2d');
const tordel = (t, w, fs, v) => { mero.font = `${v} ${fs}px system-ui`; const L = ['']; for (const s of t.split(' ')) { const p = (L.at(-1) + ' ' + s).trim(); if (mero.measureText(p).width * 1.04 > w && L.at(-1)) L.push(s); else L[L.length - 1] = p; } return L; };
const ujLap = (c, lab = ' · méretek cm-ben, magasság a padlótól a közepéig. A méreteket a helyszínen ellenőrizni kell.') => sv('svg', { viewBox: `0 0 ${PW} ${PH}`, width: PW, height: PH }, sv('rect', { width: PW, height: PH, fill: '#fff' }), tx({ class: 'pc', x: 90, y: 145 }, c), tx({ class: 'pl', x: 90, y: PH - 60 }, T.nev + lab));
const befer = (s, x, y, w, h) => { for (const [k, v] of Object.entries({ x, y, width: w, height: h })) s.setAttribute(k, v); s.style.cssText = `width:${w}px;height:${h}px;max-height:none`; return s; };
const anyagLapok = () => {                                  // két hasáb; egy csoport egyben marad, ha elfér egy hasábban
  const L = []; let l, x = 0, y = 1e9; const hely = n => { if (y + n * 74 <= PH - 130) return; if (l && x === 90) x = 1490; else { l = ujLap('Szerelvénylista', ''); L.push(l); x = 90; } y = 270; };
  for (const [c, S] of anyag()) { hely(Math.min(S.length + 1, 22)); l.append(tx({ class: 'pf', x, y }, c)); y += 74; for (const [n, d] of S) { hely(1); l.append(tx({ class: 'ps', x, y }, tordel(n, 1060, 40, 400)[0]), tx({ class: 'pf', x: x + 1100, y }, / m$/.test(d) ? d : `${d} db`), sv('path', { d: `M${x} ${y + 24}h1260`, stroke: '#d8d2c8', 'stroke-width': 2 })); y += 74; } y += 50; } return L;
};
const oldalak = () => {
  const m0 = mod, k0 = ki; mod = 'alap'; ki = null; rajzol(); const r = R.cloneNode(true); r.querySelectorAll('#gseged,#gfalnezet,#gmeret').forEach(x => x.remove()); r.querySelectorAll('[id]').forEach(x => { if (x.id !== 'hatter') x.removeAttribute('id'); }); r.removeAttribute('id'); if (!(T.kep && hatterBe)) r.querySelector('#hatter').remove(); mod = m0; ki = k0; rajzol();
  const P = T.szobak.flatMap(s => s.p), [x0, y0, x1, y1] = P.length ? [Math.min(...P.map(q => q[0])) - 700, Math.min(...P.map(q => q[1])) - 700, Math.max(...P.map(q => q[0])) + 700, Math.max(...P.map(q => q[1])) + 700] : hatarok(), k = Math.min((PW - 180) / (x1 - x0), (PH - 320) / (y1 - y0)), w = (x1 - x0) * k, m = (y1 - y0) * k, bx = (PW - w) / 2; r.setAttribute('viewBox', `${x0} ${y0} ${x1 - x0} ${y1 - y0}`);
  const elso = ujLap(T.nev); elso.append(befer(r, bx, 190, w, m)); elso.kepHely = T.kep && hatterBe ? { x: bx, y: 190, w, h: m, kx: bx - x0 * k, ky: 190 - y0 * k, kw: T.w * T.mmpx * k, kh: T.h * T.mmpx * k } : null; const L = [elso];
  for (const f of T.szobak.flatMap(falak).filter(q => falElemei(q).length)) {
    const c = `${f.s.nev}, ${iranyN(f)}`; let l = ujLap(c), x = 2150, sw = 730, y = 610; const v = sv('svg', { viewBox: `-420 -220 ${f.L + 900} ${T.B.belmag * 10 + 900}` }); v.append(falRajz(f)); l.append(befer(v, 60, 190, 2030, 1780), befer(terkep(f), x, 190, sw, 340)); L.push(l);
    sorrend(f).forEach((q, i) => { const a = tordel(hossz(q.e), sw - 90, 44, 650), b = tordel(falSzoveg(f, q), sw - 90, 40, 400), mag = a.length * 54 + b.length * 50 + 34; if (y + mag > PH - 110) { l = ujLap(c + ', folytatás'); L.push(l); x = 90; sw = 2700; y = 260; } l.append(tx({ class: 'pf', x, y }, `${i + 1}.`)); for (const t of a) { l.append(tx({ class: 'pf', x: x + 80, y }, t)); y += 54; } for (const t of b) { l.append(tx({ class: 'ps', x: x + 80, y }, t)); y += 50; } y += 34; });
  }
  L.push(...anyagLapok());
  if (T.tabla.sor.flat().length) {
    let q = ujLap('Elosztótábla'), n = 0; const v = sv('svg', { viewBox: `0 0 ${tMeret(T.tabla).w} ${tMeret(T.tabla).h}` }), N = sorszamok(T.tabla); v.append(rajzTabla(T.tabla, null, sv, tx, tordel, nevE)); q.append(befer(v, 90, 190, PW - 180, 1780)); L.push(q);
    for (const o of T.tabla.sor.flat().filter(o => o.k !== 'ures')) { if (n % 50 === 0) { q = ujLap('Elosztótábla, áramkörök'); L.push(q); } const x = 90 + Math.floor(n % 50 / 25) * 1420, y = 270 + n % 25 * 68; q.append(tx({ class: 'pf', x, y }, N.get(o)), tx({ class: 'ps', x: x + 120, y }, jeloles(o)), tx({ class: 'ps', x: x + 420, y }, tordel(nevE(o), 920, 40, 400).slice(0, 1).join(''))); if (tordel(nevE(o), 920, 40, 400).length > 1) q.append(tx({ class: 'pl', x: x + 420, y: y + 32 }, tordel(nevE(o), 1200, 32, 400).slice(0).join(' ').slice(tordel(nevE(o), 920, 40, 400)[0].length + 1))); n++; }
  }
  const S = kotSorok(); let kl, y = 1e9; for (const [a, b] of S) { const t = tordel(b, 1900, 40, 400); if (y + t.length * 50 > PH - 120) { kl = ujLap('Mit mi kapcsol'); L.push(kl); y = 270; } kl.append(tx({ class: 'pf', x: 90, y }, a), ...t.map((q, i) => tx({ class: 'ps', x: 950, y: y + i * 50 }, q)), sv('path', { d: `M90 ${y + t.length * 50 - 26}h2790`, stroke: '#d8d2c8', 'stroke-width': 2 })); y += t.length * 50 + 24; } return L;
};
const pdfKesz = async (lapok = oldalak) => {                               // kézzel összerakott PDF, oldalanként egy JPEG képpel
  const css = [...document.styleSheets].flatMap(s => [...s.cssRules]).filter(r => !(r instanceof CSSMediaRule)).map(r => r.cssText).join('') + '#papir{display:block!important}', W = 2480, H = Math.round(W * PH / PW), k = W / PW, kepek = [], hk = new Image(); if (T.kep && hatterBe) { hk.src = kepUrl; await hk.decode(); }
  for (const l of lapok()) {
    const c = h('canvas', { width: W, height: H }), g = c.getContext('2d'), q = l.kepHely; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    l.firstChild.remove(); if (q) { l.querySelector('#hatter')?.remove(); g.save(); g.beginPath(); g.rect(q.x * k, q.y * k, q.w * k, q.h * k); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(hk, q.kx * k, q.ky * k, q.kw * k, q.kh * k); g.restore(); }
    l.id = 'papir'; const st = sv('style'); st.textContent = css; l.prepend(st); l.setAttribute('width', W); l.setAttribute('height', H);
    const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(l)); await i.decode(); g.drawImage(i, 0, 0, W, H);
    kepek.push(new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', .9))).arrayBuffer())); c.width = 0;
  }
  const E = new TextEncoder(), B = [], hol = []; let n = 0; const ki2 = x => { const b = typeof x === 'string' ? E.encode(x) : x; B.push(b); n += b.length; }, obj = (i, ...t) => { hol[i] = n; ki2(`${i} 0 obj\n`); t.forEach(ki2); ki2('\nendobj\n'); }, N = kepek.length, w = 841.89, m = 595.28;
  ki2('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${N}/Kids[${kepek.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
  kepek.forEach((j, i) => { const a = 3 + i * 3, s = `q ${w} 0 0 ${m} 0 0 cm /I Do Q`; obj(a, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${m}]/Resources<</XObject<</I ${a + 2} 0 R>>>>/Contents ${a + 1} 0 R>>`); obj(a + 1, `<</Length ${s.length}>>stream\n${s}\nendstream`); obj(a + 2, `<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>stream\n`, j, '\nendstream'); });
  const x = n, db2 = 3 + N * 3; ki2(`xref\n0 ${db2}\n0000000000 65535 f \n${hol.slice(1).map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${db2}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`); return new Blob(B, { type: 'application/pdf' });
};
const fajlNev = (v, t = T) => t.nev.replace(/[\\/:*?"<>|]/g, '') + (/villanyterv/i.test(t.nev) ? '' : ' villanyterv') + v;
const letolt = f => { const u = URL.createObjectURL(f); h('a', { href: u, download: f.name }).click(); setTimeout(() => URL.revokeObjectURL(u), 10000); };
const mentPanel = (f, c) => { const megoszt = navigator.canShare?.({ files: [f] }); lapNyit = 'link'; $('#panel').replaceChildren(gomb('Vissza', () => { lapNyit = null; panel(); }), cim(c), bek(f.name), megoszt ? gomb('Mentés a Drive-ra vagy küldés', () => navigator.share({ files: [f] }).catch(() => {}), 1) : null, gomb(megoszt ? 'Letöltés erre az eszközre' : 'Letöltés', () => letolt(f), !megoszt), bek(megoszt ? 'Az első gombnál válaszd a Drive-ot, majd a munka 21 Villanyterv mappáját.' : 'Letöltés után a fájlt a munka 21 Villanyterv mappájába tedd.')); };
const oldalsavra = async () => { if (mod === '3d' || mod === 'lista') await valt('alap'); };
const pdfAd = async (lapok, v) => { await oldalsavra(); lapNyit = 'link'; $('#panel').replaceChildren(cim('PDF készül…')); await new Promise(r => setTimeout(r, 30)); try { mentPanel(pdfUt = new File([await pdfKesz(lapok)], fajlNev(v), { type: 'application/pdf' }), 'PDF kész'); await drivePdf(); } catch (x) { console.error(x); lapNyit = null; panel(); sugo('A PDF nem készült el. Próbáld a Nyomtatás gombot.'); } };
$('#pdf').onclick = () => pdfAd(oldalak, '.pdf');
const nyomtat = async L => { $('#papir').replaceChildren(...L); if (T.kep && hatterBe) { const q = new Image(); q.src = kepUrl; await q.decode().catch(() => {}); } print(); };
$('#nyomtat').onclick = () => nyomtat(oldalak());
/* ---------- Drive ---------- */
let pdfUt = null, driveIdo = null, driveMegy = null, driveHiba = '';
const DH = { cim: 'Ez nem a jó cím. A /exec végű címet másold be.', valasz: 'A Google nem adott hozzáférést. Nézd meg, hogy a „Hozzáférés” Bárki legyen.', kulcs: 'A kód nem ehhez az oldalhoz való. Másold ki újra a kódot, és készíts új üzembe helyezést.' }, dHiba = x => DH[x.message] || (/fetch|network|load failed/i.test(x.message) ? 'Nem érem el a Drive-ot. Van internet?' : /fajl|mappa/.test(x.message) ? 'Nem találom a mappát vagy a fájlt a Drive-on.' : 'A Drive hibát jelzett.');
const driveJel = () => { const d = T?.drive, b = $('#drive'); b.textContent = !d ? 'Drive' : driveMegy === T ? 'Drive: mentés…' : driveHiba ? 'Drive: nincs mentve' : d.var ? 'Drive: vár' : 'Drive: mentve'; b.classList.toggle('hiba', !!d && !!driveHiba); };
const driveKesobb = t => { clearTimeout(driveIdo); driveIdo = setTimeout(() => driveMost(t), 3000); driveJel(); };
const driveMost = async (t, felul) => {
  clearTimeout(driveIdo); if (!t?.drive || !D.be()) return false; while (driveMegy) { const m = driveMegy; await m.driveIgeret; if (driveMegy === m) driveMegy = null; }
  const d = t.drive, n = d.var || 0; let kesz2; Object.defineProperty(t, 'driveIgeret', { value: new Promise(q => { kesz2 = q; }), configurable: true }); driveMegy = t; driveJel();
  try {
    if (t.kepNincs && !t.kep) { driveHiba = 'Az alaprajz képe hiányzik, ezért nem írom felül a Drive-on lévő tervet. Előbb töltsd vissza a képet.'; return false; }
    const v = await D.hiv('ment', { mappa: d.mappa, id: d.id, v: d.v, nev: fajlNev('.json', t), adat: await szoveg(t), felul: !!felul });
    if (v.utkozes) { driveHiba = 'A Drive-on másik változat van ebből a tervből.'; d.masik = v.id; if (T === t) utkozes(t); return false; }
    d.id = v.id; d.v = v.v; delete d.masik; driveHiba = ''; if ((d.var || 0) === n) d.var = 0; else driveKesobb(t); return true;
  } catch (x) { console.warn(x); driveHiba = dHiba(x); return false; } finally { driveMegy = null; kesz2(); tarol(t).catch(() => {}); driveJel(); }
};
const driveHoz = async (id, helyi) => { const v = await D.hiv('nyit', { id }), t = await szovegbol(v.adat); if (helyi) t.id = helyi; else await ujAzon(t); t.drive = { mappa: v.mappa, nev: v.mappaNev, id, v: v.v, var: 0 }; driveHiba = ''; megnyit(await kepElo(t)); await tarol(T); driveJel(); };
const lapra = async (...g) => { await oldalsavra(); kot = null; lapNyit = 'link'; $('#panel').hidden = false; $('#panel').replaceChildren(gomb('Vissza', () => { lapNyit = null; panel(); }), ...g.filter(Boolean)); };
const utkozes = t => lapra(cim('Két változat van'), bek(t.drive.id ? 'A Drive-on másik változat van ebből a tervből, talán egy másik eszközről mentve. Melyik maradjon?' : 'Ebben a mappában már van ilyen nevű terv. Melyik maradjon?'), h('div', { className: 'urlap' }, gomb('Az itteni maradjon', async () => { t.drive.id = t.drive.masik; if (await driveMost(t, true)) drivePanel(); }, 1), gomb('A Drive-on lévő maradjon', () => driveHoz(t.drive.masik, t.id).catch(x => sugo(dHiba(x))))), bek('Az itteni választásakor a Drive a felülírt változatot egy ideig megőrzi a fájl verzióelőzményeiben.'));
// megnyitáskor: ami itt várt, felmegy; ha a Drive-on frissebb van, az jön le
const driveNyitva = async t => { driveHiba = ''; driveJel(); if (!t.drive || !D.be()) return; if (t.drive.var || !t.drive.id) return driveMost(t); try { const v = await D.hiv('allapot', { id: t.drive.id }); if (v.v !== t.drive.v && T === t) { if (t.drive.var) return driveMost(t); await driveHoz(t.drive.id, t.id); sugo('A Drive-ról a frissebb változatot nyitottam meg.'); } } catch (x) { driveHiba = dHiba(x); driveJel(); } };
const drivePdf = async () => { if (!T.drive || !D.be()) return; const p = bek('Mentés a Drive-ra…'); $('#panel').append(p); try { await D.hiv('pdf', { mappa: T.drive.mappa, nev: pdfUt.name, b64: (await adatUrl(pdfUt)).split(',')[1] }); p.textContent = `A PDF a Drive-ra is felkerült: ${T.drive.nev}`; } catch (x) { p.textContent = x.message === 'foglalt' ? 'A Drive-on már van ilyen nevű PDF, amit nem ez a program készített, ezért nem írtam felül.' : dHiba(x); } };
const masol = async (b, s) => { try { await navigator.clipboard.writeText(s); b.textContent = 'Másolva'; } catch { const x = h('textarea', { value: s, readOnly: true, rows: 6 }); b.after(x); x.select(); } };
const drivePanel = async () => {
  if (!D.be()) {
    const i = h('input', { placeholder: 'https://script.google.com/…/exec', autocomplete: 'off', required: true }), p = h('p', { className: 'hiba' }), kb = gomb('Kód másolása', () => masol(kb, D.kod()), 1), g = h('button', { className: 'fo', textContent: 'Bekapcsolás' }), l = (...x) => h('li', {}, ...x);
    return lapra(cim('Mentés a Drive-ra'), bek('Egyszer kell beállítani, gépen a legkönnyebb. Utána nem kér újra belépést.'), h('ol', { className: 'lepesek' }, l('Másold ki ezt a kódot.', kb), l(h('a', { href: 'https://script.google.com/create', target: '_blank', rel: 'noopener', textContent: 'Nyisd meg a Google Apps Scriptet' }), ' azzal a fiókkal, amelyiknél a munkák vannak. Töröld, ami ott van, illeszd be a kódot, és mentsd el.'), l('Jobb fent: Üzembe helyezés, Új üzembe helyezés. A fogaskeréknél válaszd: Webalkalmazás.'), l('Végrehajtás: a saját nevedben. Hozzáférés: Bárki. A kódban lévő hosszú kulcs nélkül más nem tudja használni.'), l('Üzembe helyezés, majd engedélyezd a hozzáférést.'), l('Másold ide a webalkalmazás címét.')), h('form', { className: 'urlap', onsubmit: async v => { v.preventDefault(); g.disabled = true; p.textContent = ''; try { await D.bekapcsol(i.value); drivePanel(); } catch (x) { p.textContent = dHiba(x); } g.disabled = false; } }, h('label', {}, 'Webalkalmazás címe', i), g, p));
  }
  const d = T.drive, hely2 = h('div', { className: 'urlap' }, bek('Mappák betöltése…')), eb = gomb('Link a másik eszközömhöz', () => masol(eb, D.eszkozLink()));
  await lapra(cim('Drive'), d ? bek(`Ide mentődik magától: ${d.nev}`) : bek(`Válaszd ki a munkát. A terv annak a ${D.MAPPA} mappájába mentődik.`), d && driveHiba ? h('p', { className: 'hiba', textContent: driveHiba }) : null, d ? gomb('Mentés most', async () => { if (await driveMost(T)) drivePanel(); else if (!T.drive.masik) drivePanel(); }, 1) : null, hely2, eb, bek('Ezt a linket csak a saját eszközödön nyisd meg, és ne küldd el másnak: azzal a tervek a Drive-on is elérhetők.'));
  try { const L = (await D.hiv('mappak')).L.sort((a, b) => a.nev.localeCompare(b.nev, 'hu')); if (!L.length) return hely2.replaceChildren(bek(`Nincs ${D.MAPPA} nevű mappa a Drive-on.`));
    const s = h('select', {}, h('option', { value: '', textContent: 'Válassz munkát…' }), ...L.map(m => h('option', { value: m.id, textContent: m.nev }))); hely2.replaceChildren(h('label', {}, d ? 'Áthelyezés másik munkához' : 'Munka', s), gomb('Mentés ebbe a mappába', async () => { const m = L.find(x => x.id === s.value); if (!m || m.id === T.drive?.mappa) return; T.drive = { mappa: m.id, nev: m.nev, var: 1 }; driveHiba = ''; const jo2 = await driveMost(T); if (jo2 || !T.drive.masik) drivePanel(); }, !d)); if (d) hely2.append(bek('Az eddigi mappában a fájl megmarad.'));
  } catch (x) { hely2.replaceChildren(h('p', { className: 'hiba', textContent: dHiba(x) })); }
};
$('#drive').onclick = drivePanel;
addEventListener('online', () => { if (T?.drive?.var) driveMost(T); });
const driveLista = async L => {
  const u = $('#drivelista'); $('#drivetervek').hidden = !D.be(); if (!D.be()) return; u.replaceChildren(h('li', {}, 'Betöltés…'));
  for (const t of L) if (t.drive?.var && !t.drive.masik && T?.id !== t.id) await driveMost(await kepElo(t));
  try { const itt = new Set((await tar('readonly', s => s.getAll()).catch(() => L)).map(t => t.drive?.id)), M = (await D.hiv('lista')).L.filter(f => !itt.has(f.id)).sort((a, b) => b.ido - a.ido); u.replaceChildren(...(M.length ? M.map(f => h('li', {}, h('span', {}, h('strong', { textContent: f.nev.replace(/( villanyterv)?\.json$/i, '') }), bek(`${f.mappaNev} · ${new Date(f.ido).toLocaleString('hu-HU', { dateStyle: 'medium', timeStyle: 'short' })}`)), gomb('Megnyitás', async () => { try { await driveHoz(f.id); } catch (x) { console.error(x); $('#kezdohiba').textContent = dHiba(x); } }))) : [h('li', {}, 'Minden Drive-on lévő terved megvan ezen az eszközön is.')])); } catch (x) { u.replaceChildren(h('li', { className: 'hiba', textContent: dHiba(x) })); }
};
if (location.hash.startsWith('#d=')) { const s = location.hash.slice(3); history.replaceState(null, '', location.pathname); if (confirm('Bekapcsolod ezen az eszközön a saját Drive-mentésedet? Csak akkor engedd, ha a linket te készítetted.')) try { D.linkBe(s); } catch { $('#kezdohiba').textContent = 'Ez a link hiányos vagy hibás.'; } }
const vendegNyit = t => { nezo = true; megnyit(t); }, hibas = x => { console.error(x); $('#kezdohiba').textContent = 'Ez a link hiányos vagy hibás. Kérj újat.'; $('#nyitGomb').hidden = $('#jelszo').hidden = true; };
if (/^#[tk]=/.test(location.hash)) {
  $('#fooldal').hidden = $('#nyitGomb').hidden = $('#bevezeto').hidden = $('#kezdo .fej a').hidden = true; addEventListener('hashchange', () => location.reload());
  let u = null; try { u = bajt(location.hash.slice(3)); } catch (x) { hibas(x); }
  if (u && location.hash[1] === 't') linkbol(u).then(vendegNyit, hibas);
  else if (u) {
    const f = $('#jelszo'), i = f.querySelector('input'), nyit = async j => { let d; try { d = await kibont(u, j); } catch { return false; } emlek('kollega-jelszo', j); await linkbol(d).then(vendegNyit, hibas); return true; };
    f.onsubmit = async v => { v.preventDefault(); $('#kezdohiba').textContent = ''; if (!await nyit(i.value)) { $('#kezdohiba').textContent = 'Nem jó a jelszó.'; i.select(); } };
    (async () => { const j = emlek('kollega-jelszo'); if (!j || !await nyit(j)) { f.hidden = false; i.focus(); } })();
  }
} else lista();
