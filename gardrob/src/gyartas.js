// Gyártmányterv: a modell lapjaiból szabásjegyzék, élzárás, vasalat és műhelyrajz. Minden méret mm.
import * as M from './model.js';

const { V, HDF, SZEKRENYEK, ALSO_FAKK, FELSO_FAKK, LIFT, KILINCS, FURDO, hatlap } = M;
export const HATLAP_KI = 5;                                         // a 3 mm-es hátlap ennyivel kisebb a korpusz szélességénél és magasságánál
export const TABLA = [2800, 2070];                                  // bútorlaptábla
// el: a látható élek élzárója; fiok: szekrényenként, hogy az alsó korpusz melyik rekeszében van fiók (alulról, soronként balról)
export const rekesz = c => (c.lift ? 2 : 1) * ALSO_FAKK.length;
export const ALAP = { el: 1, fiok: { 6: Array(4).fill(1), 7: Array(4).fill(1) } };
// Választható színek és fogantyúk. A fa: igaz színekre erezet kerül. A 'korpusz' érték: ugyanaz, mint a korpusz.
export const SZIN = {
  korpusz: { 'fehér': '#f3f3f2', 'világosszürke': '#c4c5c3', homok: '#cbbba3', antracit: '#4a4e52', 'világos tölgy': '#d9b88b', 'natúr tölgy': '#c6a275', 'füstölt tölgy': '#8a6544', 'dió': '#6f4a30' },
  fogo: { fekete: '#1a1a1b', 'szálcsiszolt acél': '#a9acae', 'sárgaréz': '#b08a4a', bronz: '#5f4a38', 'fehér': '#efeeea' },
};
SZIN.fiok = SZIN.korpusz;
export const FAS = new Set(['világos tölgy', 'natúr tölgy', 'füstölt tölgy', 'dió']);
// h: hossz, sz: szélesség, ki: kiállás a fiók elejéből; az előlap tetejétől a közepéig FOGO_Y mm (javaslat)
export const FOGOK = { nincs: { n: 'Nincs, a fiók fölötti résen át nyílik' }, rud160: { n: 'Vékony rúd, 160 mm', h: 160, sz: 8, ki: 22 }, rud320: { n: 'Hosszú rúd, 320 mm', h: 320, sz: 8, ki: 28 }, szeles: { n: 'Széles, lapos, 160 mm', h: 160, sz: 24, ki: 20 }, gomb: { n: 'Kerek gomb, 30 mm', h: 30, sz: 30, ki: 25 } };
export const FOGO_Y = 44;
const kulcsSzin = (be, k) => { const v = be.szin?.[k] || (k === 'fogo' ? 'fekete' : k === 'fiok' ? 'korpusz' : 'fehér'); return v === 'korpusz' ? kulcsSzin(be, 'korpusz') : v; };
export const szinKod = (be, k) => { const v = kulcsSzin(be, k); return SZIN[k][v] || v; };
export const szinNev = (be, k) => { const v = kulcsSzin(be, k); return v[0] === '#' ? `egyedi színű (${v})` : v; };
export const fas = (be, k) => FAS.has(kulcsSzin(be, k));
const nagy = s => s[0].toUpperCase() + s.slice(1), lapNev = (be, k = 'korpusz') => `${szinNev(be, k)} bútorlap`, tip = (be, k) => be.tipus?.[k] || '';
export const fogoNev = be => tip(be, 'fogantyu') || `${FOGOK[be.fogo || 'nincs'].n}, ${szinNev(be, 'fogo')}`;
const fogoja = be => { const f = FOGOK[be.fogo || 'nincs']; return f.h ? f : null; };
export const vanFiok = (be, c) => !!be.fiok[c.n]?.some(Boolean);
export const sz = v => (Math.round(v * 10) / 10).toLocaleString('hu-HU', { maximumFractionDigits: 1, useGrouping: false });

// Belecsúszó fiók: nincs külön előlap, a doboz első lapja a nagyobb. A nyílásba csúszik be, síkban a korpusszal, oldalt és alul 3 mm hézaggal.
// Fölötte 50 mm nyúlórés. Kétoldali golyós teleszkópsín, oldalanként 12,7 mm hellyel.
export const FIOK = { res: 50, hezag: 3, sinHely: 13, sinY: 60, alj: 20, mag: 200 };
export const sinHossz = c => c.d >= 600 ? 550 : 350;
// A fürdőajtó kilincse a 2. szekrény kihúzott fiókjainak útjában: melyik sor ütközik (alulról 1-től), illetve mekkora a függőleges hely fölötte és alatta
export function kilincsUt(be) {
  const c = SZEKRENYEK[1], K = KILINCS, y0 = K.y - K.v / 2, y1 = K.y + K.v / 2, z0 = FURDO.z1 - K.u1, z1 = FURDO.z1 - K.u0;
  const L = fiokok(c, be).filter(f => c.kezd + f.elo.u0 < K.ki && c.hat - c.d - (f.doboz.hossz - 30) < z1 && c.hat - c.d > z0);
  return { utkozik: L.filter(f => f.elo.y0 < y1 && f.elo.y1 > y0).map(f => f.sor + 1), folul: Math.min(...L.filter(f => f.elo.y0 >= y1).map(f => f.elo.y0 - y1)), alul: Math.min(...L.filter(f => f.elo.y1 <= y0).map(f => y0 - f.elo.y1)) };
}
export function fiokok(c, be) {
  const L = [], w = c.w, sin = sinHossz(c), osz = c.lift ? 2 : 1, nyil = (w - (osz + 1) * V) / osz; let y = 100 + V;
  ALSO_FAKK.forEach((f, sor) => {
    for (let o = 0; o < osz; o++) if (be.fiok[c.n]?.[sor * osz + o]) {
      const u = V + o * (nyil + V), y0 = y + FIOK.hezag, y1 = y + f - FIOK.res;
      L.push({ sor, o, polc: y, nyil, fakk: f, elo: { u0: u + FIOK.hezag, w: nyil - 2 * FIOK.hezag, y0, y1, h: y1 - y0 },
        doboz: { u0: u + FIOK.sinHely, w: nyil - 2 * FIOK.sinHely, h: FIOK.mag, m0: c.d - V - sin, hossz: sin, y0: y + FIOK.alj } });
    }
    y += f + V;
  });
  return L;
}

const T = M.testek(), F = M.feluletek(T);
// A lap látható élei. Ahol két lap vagy két szekrény összeér, ott nincs élzárás; oldalt csak az 1. és a 6. szekrény látszik.
function lapbol(be, id, nev, mer, tengely, elol, oldalt) {
  const v = mer.indexOf(Math.min(...mer)), [a, b] = [0, 1, 2].filter(i => i !== v), h = mer[a] >= mer[b] ? a : b, s = h === a ? b : a, hdf = mer[v] < V;
  const el = [0, 0], lat = hdf ? [] : new Set(F.filter(f => f.id === id && !f.kulso && Math.min(f.p1 - f.p0, f.q1 - f.q0) > 1 && Math.max(f.p1 - f.p0, f.q1 - f.q0) > 5).map(f => tengely[f.ax] + (f.s > 0 ? '+' : '-')).filter(k => k[0] === '0' ? oldalt : k[0] !== '1' || k[1] === elol));
  for (const k of lat) { if (+k[0] === s) el[0]++; if (+k[0] === h) el[1]++; }
  const ki = hdf ? HATLAP_KI : 0;
  return { nev, h: mer[h] - ki, s: mer[s] - ki, v: mer[v], elH: el[0], elS: el[1], el3: [...lat].filter(k => +k[0] !== v), anyag: nagy(szinNev(be, 'korpusz')) + (hdf ? ' HDF 3' : ' bútorlap 18') };
}
// A lap helye a szekrényben, szemből nézve: x balról jobbra, y a padlótól, z hátulról előre
const tukros = c => c.dir !== '-x', tukX = (c, u, w) => tukros(c) ? c.w - u - w : u;
function helyi(c, t) {
  const U = c.dir === '-z' ? 0 : 2, W = 2 - U, u = tukX(c, t.a[U] - c.kezd, t.b[U] - t.a[U]), m = [t.a[W], t.b[W]].map(v => Math.abs(v - c.hat)).sort((p, q) => p - q);
  return { a: [u, t.a[1], m[0]], b: [u + t.b[U] - t.a[U], t.b[1], m[1]] };
}
// a látható él tengelye (0 szélesség, 1 mélység, 2 magasság) és iránya a szobában -> a fenti helyi irány
const helyiEl = c => k => [+k[0] === 1 ? 2 : +k[0] === 2 ? 1 : 0, (k[1] === '+' ? 1 : -1) * (k[0] === '0' ? tukros(c) ? -1 : 1 : k[0] === '1' ? c.dir === '+x' ? 1 : -1 : 1)];
// Minden méret szabásméret: az élzáró rákerül. Kivétel a fiók eleje, ott a hézag miatt az élzáró le van vonva.
export function lapok(be) {
  const L = [];
  for (const c of SZEKRENYEK) {
    const tg = c.dir === '-z' ? [0, 2, 1] : [1, 2, 0], K = [];
    T.forEach((t, id) => {
      if (t.cab !== c.n || t.tipus !== 'lap' || t.resz) return;
      const l = lapbol(be, id, t.nev.replace(/^(Alsó|Felső) korpusz (\S+)$/, (_, a, b) => `${b[0].toUpperCase()}${b.slice(1)}, ${a.toLowerCase()} korpusz`).replace(/^Polc \((.*)\)/, 'Polc, $1'), t.mer, tg, c.dir[0], c.n === 1 || c.n === 6);
      if (c.n === 5 && t.teto) Object.assign(l, { h: c.teto - HDF, elS: 1, megj: 'az átjáró felőli elülső sarkán 150 × 18 mm kivágás a hátfal 01-es lapjának' });
      const korp = t.a[1] < 1403 ? 'also' : 'felso', d = { r: korp, ...helyi(c, t), el: l.el3.map(helyiEl(c)) }, D = [d], r = t.teto && T.find(q => q.cab === c.n && q.resz);
      if (r) { d.ures = [[2, 1]]; d.el = []; D.push({ r: korp, ...helyi(c, r), el: [[2, 1]], ures: [[2, -1]], kp: d, folyt: 1 }); }   // a kivágott tetőlap két darabból rajzolva
      K.push({ ...l, korp, D });
    });
    fiokok(c, be).forEach((f, i) => {
      const { elo: E, doboz: Q } = f, u1 = Q.u0 + Q.w, y1 = Q.y0 + Q.h, m1 = Q.m0 + Q.hossz, fent = [[1, 1]];
      const l = (nev, h, s, elH, elS, [u, w, p, q, m, n], el, szin = 'korpusz') => { const x = tukX(c, u, w); K.push({ nev, h: Math.max(h, s), s: Math.min(h, s), v: V, elH: h >= s ? elH : elS, elS: h >= s ? elS : elH, anyag: `${nagy(szinNev(be, szin))} bútorlap 18`, fiok: 1, D: [{ r: i, a: [x, p, m], b: [x + w, q, n], el, szin }] }); };
      l('Fiók eleje', E.w - 2 * be.el, E.h - 2 * be.el, 2, 2, [E.u0, E.w, E.y0, E.y1, c.d - V, c.d], [[0, 1], [0, -1], [1, 1], [1, -1]], 'fiok');
      for (const u of [Q.u0, u1 - V]) l('Fiók oldala', Q.hossz, Q.h, 1, 0, [u, V, Q.y0, y1, Q.m0, m1], fent);
      l('Fiók hátulja', Q.w - 2 * V, Q.h, 1, 0, [Q.u0 + V, Q.w - 2 * V, Q.y0, y1, Q.m0, Q.m0 + V], fent); l('Fiók alja', Q.hossz - V, Q.w - 2 * V, 0, 0, [Q.u0 + V, Q.w - 2 * V, Q.y0, Q.y0 + V, Q.m0 + V, m1], []);
    });
    const m = new Map();
    for (const l of K) { const k = [l.nev, l.korp, l.h, l.s, l.elH, l.elS].join('|'); if (m.has(k)) { m.get(k).db++; m.get(k).mind.push(...l.D); } else m.set(k, { ...l, db: 1, mind: [...l.D], hol: `${c.n}. szekrény`, cab: c.n }); }
    [...m.values()].forEach((l, i) => L.push({ ...l, jel: `${c.n}-${String(i + 1).padStart(2, '0')}` }));
  }
  const kozos = (jel, nev, h, s, elH, elS, db) => L.push({ jel, nev, h, s, v: V, elH, elS, anyag: `${nagy(szinNev(be, 'korpusz'))} bútorlap 18`, db, hol: 'Közös lapok', cab: 0 });
  for (const l of M.HATFAL) kozos('H-' + l.jel, l.nev, l.w, l.m, +(l.el === 'lent'), +/bal|jobb/.test(l.el), l.hely.length);
  kozos('T-01', 'Élére állított takarólap', M.BUTOR_Y, 100, 1, 0, 1);
  return L;
}
// A gyártási nézet elemei: a két korpusz és a fiókok (az egyforma fiókok egyszer). al: a darabok helyükkel, él- és anyagadattal
export function elemek(be, n, L = lapok(be)) {
  const c = SZEKRENYEK[n - 1], FI = fiokok(c, be), ki = [], fg = fogoja(be), sajat = L.filter(l => l.cab === n), dar = r => sajat.flatMap(l => l.mind.filter(d => d.r === r).map(d => ({ ...d, l, nev: l.nev, jel: l.jel, anyag: l.v < V ? 'hdf' : d.szin || 'korpusz' })));
  for (const r of ['also', 'felso']) ki.push({ kod: r, n, c, db: 1, nev: `${r === 'also' ? 'Alsó' : 'Felső'} korpusz`, al: [...dar(r), ...T.filter(t => t.cab === n && t.tipus === 'lab' && t.tamasz === (r === 'felso')).map(t => ({ ...helyi(c, t), nev: t.nev, anyag: 'fem', el: [] }))] });
  const m = new Map(); FI.forEach((f, i) => { const k = f.elo.w + '|' + f.elo.h; if (m.has(k)) m.get(k).L.push(i); else m.set(k, { f, L: [i] }); });
  [...m.values()].forEach(({ f, L: I }, j) => {
    const { elo: E, doboz: Q } = f, al = dar(I[0]), b = (nev, u, w, y0, y1, m0, m1, anyag) => { const x = tukX(c, u, w); al.push({ nev, anyag, el: [], a: [x, y0, m0], b: [x + w, y1, m1] }); }, sy = f.polc + FIOK.sinY;
    for (const u of [Q.u0 - 12, Q.u0 + Q.w]) b('Sín', u, 12, sy - 22.5, sy + 22.5, Q.m0, Q.m0 + Q.hossz, 'fem');
    if (fg) b('Fogantyú', E.u0 + E.w / 2 - fg.h / 2, fg.h, E.y1 - FOGO_Y - fg.sz / 2, E.y1 - FOGO_Y + fg.sz / 2, c.d, c.d + fg.ki, 'fogo');
    ki.push({ kod: 'fiok' + j, n, c, db: I.length, f, nev: m.size > 1 ? `Fiók, ${sz(E.h)} mm magas előlap` : 'Fiók', al });
  });
  return ki;
}
export function osszeg(L) {
  const be = { lap: 0, hdf: 0, el: 0, db: 0, anyag: {} };
  for (const l of L) { const m2 = l.h * l.s * l.db / 1e6; be.anyag[l.anyag] = (be.anyag[l.anyag] || 0) + m2; if (l.v >= V) be.lap += m2; else be.hdf += m2; be.el += (l.elH * l.h + l.elS * l.s) * l.db / 1000; be.db += l.db; }
  return { ...be, tabla: Math.ceil(be.lap * 1.2 / (TABLA[0] * TABLA[1] / 1e6)) };
}
// anyagonként: név, m², a bútorlapnál a becsült táblaszám
export const anyagok = o => Object.entries(o.anyag).flatMap(([a, m2]) => [[a + ' mm', `${sz(m2)} m²`], ...(/18$/.test(a) ? [[`Becsült tábla, ${TABLA.join(' × ')}, 20% hulladékkal`, `${Math.ceil(m2 * 1.2 / (TABLA[0] * TABLA[1] / 1e6))} db`]] : [])]);
const csavarDb = d => d > 500 ? 3 : 2;
// Strong StrongBall S5, csillapítás nélkül. Furatok a sín elejétől a gyártói katalógus (03.36. oldal) szerint: szekrény, illetve fiók felőli elem
export const SIN = {
  350: { kod: '92002', kg: 25, szekreny: [35, 99, 259], fiok: [35, 163, 291] },
  550: { kod: '92006', kg: 45, szekreny: [35, 99, 259, 387, 451], fiok: [35, 259, 483] },
};
// a fiók aljának csavarjai oldalanként, a doboz elejétől mérve
const aljCsavar = c => sinHossz(c) === 550 ? [80, 265, 450] : [80, 250];
export function fiokVasalat(c, be) {
  const db = fiokok(c, be).length; if (!db) return [];
  const kf = tip(be, 'kotes') || 'Konfirmát csavar 7 × 50'; return [[tip(be, 'sin') ? `Fióksín, ${sinHossz(c)} mm: ${tip(be, 'sin')}` : `StrongBall S5 golyós fióksín, ${sinHossz(c)} mm (${SIN[sinHossz(c)].kod})`, db, 'pár'], ['Csavar a sínekhez 3,5 × 13', db * 12, 'db'], [kf + ', fiókhoz', db * (12 + 2 * aljCsavar(c).length), 'db'], ['Takarósapka a fiók elejére', db * 6, 'db'], ...(fogoja(be) ? [[`Fogantyú: ${fogoNev(be)}`, db, 'db']] : [])];
}
// resz: 'also' vagy 'felso' korpusz; nélküle az egész szekrény
export function vasalat(be, n = 0, resz = '') {
  const kf = tip(be, 'kotes') || 'Konfirmát csavar 7 × 50', o = {}, ad = (k, db, e = 'db') => { if (db) o[k] = [(o[k]?.[0] || 0) + db, e]; };
  for (const c of SZEKRENYEK) {
    if (n && c.n !== n) continue;
    const o2 = csavarDb(c.d);
    for (const r of resz ? [resz] : ['also', 'felso']) {
      const al = r === 'also';
      // fenék és tető 4 kötés, osztólap 2 kötés, polcok végenként 2 csavar; az osztólap egyik oldalán tipli
      ad(kf + ', korpuszhoz', 4 * o2 + (c.lift ? al ? 2 * o2 + 3 * 6 : 0 : 3 * 4));
      ad('Fatipli Ø8 × 30, az osztólaphoz', c.lift && al ? 6 : 0);
      if (hatlap(c)) ad('Csavar 3 × 16, hátlaphoz', Math.ceil(2 * (c.w + 1320) / 150)); else ad(kf + ', hátfalhoz', 6);
      if (al) { ad('Láb, 100 mm magas' + (tip(be, 'lab') ? `: ${tip(be, 'lab')}` : ''), 4); continue; }
      ad('Felső támasz, 100 mm (a rajz szerint)', 4);
      ad('Összekötő csavar, alsó–felső korpusz', 4); ad('Falrögzítő, billenés ellen', hatlap(c) ? 2 : 0); ad('Süllyesztett LED-spot' + (tip(be, 'spot') ? `: ${tip(be, 'spot')}` : ''), M.spotok(c).length); ad('Akasztólift' + (tip(be, 'lift') ? `: ${tip(be, 'lift')}` : ''), c.lift ? 1 : 0);
    }
    if (!resz) for (const [k, db, e] of fiokVasalat(c, be)) ad(k, db, e);
  }
  if (!n) ad('Összekötő csavar, szomszéd szekrények', 6 * 4);
  return Object.entries(o).map(([k, [db, e]]) => [k, `${db} ${e}`]);
}

/* ---------- rajzlapok: A4 fekvő, 0,1 mm egységben, SVG-szövegként ---------- */
const PW = 2970, PH = 2100, KEK = '#1f49d6', esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const tx = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.m || 34}" font-weight="${o.f || 400}" fill="${o.c || '#26231f'}" text-anchor="${o.a || 'start'}"${o.r ? ` transform="rotate(${o.r} ${x} ${y})"` : ''}>${esc(s)}</text>`;
const rc = (x, y, w, h, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${o.k || 'none'}" stroke="${o.c || '#26231f'}" stroke-width="${o.v || 3}"${o.s ? ` stroke-dasharray="${o.s}"` : ''}/>`;
const vo = (x0, y0, x1, y1, o = {}) => `<path d="M${x0} ${y0}L${x1} ${y1}" stroke="${o.c || '#26231f'}" stroke-width="${o.v || 3}"${o.s ? ` stroke-dasharray="${o.s}"` : ''}/>`;
const kor = (x, y, r, k = '#fff', c = '#26231f') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${k}" stroke="${c}" stroke-width="3"/>`;
// méretlánc: vízszintes (y állandó) vagy függőleges (x állandó); a szűk szakasz felirata kifelé kerül
const mv = (P, y, f, m = 28) => P.slice(1).map((b, i) => { const a = P[i], c = (a[0] + b[0]) / 2; return vo(a[0], y, b[0], y, { c: KEK, v: 2 }) + [a, b].map(q => vo(q[0] - 8, y + 8, q[0] + 8, y - 8, { c: KEK })).join('') + tx(c, f ? y + 36 : y - 12, sz(Math.abs(b[1] - a[1])), { a: 'middle', c: KEK, m }); }).join('');
const mf = (P, x, m = 28) => P.slice(1).map((b, i) => { const a = P[i], c = (a[0] + b[0]) / 2, szuk = Math.abs(b[0] - a[0]) < 58; return vo(x, a[0], x, b[0], { c: KEK, v: 2 }) + [a, b].map(q => vo(x - 8, q[0] + 8, x + 8, q[0] - 8, { c: KEK })).join('') + (szuk ? tx(x + 14, c + 10, sz(Math.abs(b[1] - a[1])), { c: KEK, m }) : tx(x - 12, c, sz(Math.abs(b[1] - a[1])), { a: 'middle', c: KEK, m, r: -90 })); }).join('');
const lap = (cim, al, be) => ({ cim, svg: tx(90, 130, cim, { m: 62, f: 700 }) + tx(90, 185, al, { c: '#6b655c' }) + be });
const tablazat = (x, y, W, fej, S, o = {}) => {
  const m = o.m || 28, H = o.h || 46, cel = (r, yy, f) => r.map((v, i) => { const a = o.jobb?.includes(i), kell = String(v).length * m * .54; return tx(x + W.slice(0, i).reduce((p, q) => p + q, 0) + (a ? W[i] - 42 : 0), yy, v, { m: kell > W[i] - 10 ? Math.max(18, m * (W[i] - 10) / kell) : m, f, a: a ? 'end' : 'start' }); }).join(''), w = W.reduce((p, q) => p + q, 0);
  return cel(fej, y, 700) + vo(x, y + 14, x + w, y + 14) + S.map((r, i) => cel(r, y + (i + 1) * H, 400) + vo(x, y + (i + 1) * H + 13, x + w, y + (i + 1) * H + 13, { c: '#d8d2c8', v: 1.5 })).join('');
};
export const elSz = l => [l.elH && `${l.elH} hosszú`, l.elS && `${l.elS} rövid`].filter(Boolean).join(', ') || 'nincs';
const polcY = (y0, F2) => { let y = y0; return F2.slice(0, -1).map(f => { y += f; const p = y; y += V; return p; }); };   // polcok alja

const NAR = '#b3541e', csavar = (x0, y0, x1, y1) => vo(x0, y0, x1, y1, { c: NAR, v: 6 });
const csHely = c => { const a = hatlap(c); return csavarDb(c.d) === 3 ? [a + 50, (a + c.d) / 2, c.d - 50] : [a + 50, c.d - 50]; };

// Alkatrészrajz: arányos téglalap, minden oldalán 1 (élzárt) vagy 0; a kék vonal az élzárt él
function darab(l, X, Y, W, H, e) {
  e ||= { fent: l.elH > 1, lent: l.elH > 0, bal: l.elS > 0, jobb: l.elS > 1 };
  const k = Math.min((W - 110) / l.h, (H - 175) / l.s), w = l.h * k, h = Math.max(l.s * k, 26), x = X + (W - w) / 2, y = Y + 80 + (H - 175 - h) / 2, a = b => e[b] ? { c: KEK, v: 9 } : {}, j = b => e[b] ? '1' : '0', o = b => ({ a: 'middle', m: 27, ...(e[b] ? { c: KEK, f: 700 } : {}) });
  let s = tx(X + 10, Y + 24, `${l.jel}  ${l.nev}`, { m: 27, f: 700 });
  s += vo(x, y, x + w, y, a('fent')) + vo(x, y + h, x + w, y + h, a('lent')) + vo(x, y, x, y + h, a('bal')) + vo(x + w, y, x + w, y + h, a('jobb'));
  s += tx(X + W / 2, y - 14, j('fent'), o('fent')) + tx(X + W / 2, y + h + 34, j('lent'), o('lent')) + tx(x - 24, y + h / 2 + 10, j('bal'), o('bal')) + tx(x + w + 24, y + h / 2 + 10, j('jobb'), o('jobb'));
  s += (h < 40 ? '' : tx(x + w / 2, y + h / 2 + 11, `${l.db} db`, { a: 'middle', m: 32, f: 700 })) + tx(X + W / 2, Y + H - 28, `${h < 40 ? l.db + ' db, ' : ''}${sz(l.h)} × ${sz(l.s)} mm${l.v < V ? ', HDF' : ''}`, { a: 'middle', m: 30, f: 700 });
  if (l.fogo) s += rc(x + (l.h / 2 - l.fogo.h / 2) * k, y + (FOGO_Y - l.fogo.sz / 2) * k, l.fogo.h * k, Math.max(4, l.fogo.sz * k), { k: '#26231f', v: 1 });
  if (l.megj) s += vo(x, y + 18 * k, x + 150 * k, y + 18 * k, { c: NAR }) + vo(x + 150 * k, y, x + 150 * k, y + 18 * k, { c: NAR }) + tx(x + 14, y + 18 * k + 28, 'kivágás 150 × 18', { m: 22, c: NAR });
  return s;
}
const racs = (L, X, Y, W, H, n) => L.map((l, i) => darab(l, X + i % n * W, Y + Math.floor(i / n) * H, W, H, l.e)).join('');
const JEL = '1 = élzárt, 0 = élzárás nélkül. Kék vonal: élzárt él.';

// Egy korpusz (alsó vagy felső) minden adata egyetlen lapon
function korpuszLap(c, L, be, resz) {
  const alsoK = resz === 'also', [K0, K1] = alsoK ? [100, 1404] : [1404, 2740], P0 = alsoK ? 0 : 1404, P1 = alsoK ? 1404 : 2840, tm = alsoK ? c.d : c.teto;
  const w = c.w, k = Math.min(.72, 960 / (w + tm)), X = 230, B = 345 + (P1 - P0) * k, h = hatlap(c), y = v => B - (v - P0) * k, x = v => X + v * k;
  const pol = alsoK ? polcY(100 + V, ALSO_FAKK) : polcY(1404 + V, c.lift ? [1300] : FELSO_FAKK), FI = alsoK ? fiokok(c, be) : [], osz = c.lift && alsoK;
  const teg = (u0, u1, y0, y1, o) => rc(x(u0), y(y1), (u1 - u0) * k, (y1 - y0) * k, o), e = { k: '#f3f0eb', v: 2.5 };
  let s = tx(x(0), 265, 'Elölnézet', { f: 700, m: 30 });
  for (const u of [45, w - 85]) s += alsoK ? teg(u, u + 40, 0, 100) : teg(u, u + 40, 2740, 2840, { s: '10 8', c: '#8d867b' });
  s += teg(0, w, K0, K0 + V, e) + teg(0, w, K1 - V, K1, e) + teg(0, V, K0 + V, K1 - V, e) + teg(w - V, w, K0 + V, K1 - V, e);
  if (osz) s += teg(w / 2 - 9, w / 2 + 9, K0 + V, K1 - V, e);
  for (const p of pol) s += (osz ? teg(V, w / 2 - 9, p, p + V, e) + teg(w / 2 + 9, w - V, p, p + V, e) : teg(V, w - V, p, p + V, e)) + [0, w].map(u => csavar(x(u), y(p + 9), x(u) + (u ? -30 : 30), y(p + 9))).join('');
  const fg = fogoja(be); for (const f of FI) { const u = tukX(c, f.elo.u0, f.elo.w), kz = u + f.elo.w / 2; s += teg(u, u + f.elo.w, f.elo.y0, f.elo.y1, { k: '#fff', v: 4 }) + (fg ? teg(kz - fg.h / 2, kz + fg.h / 2, f.elo.y1 - FOGO_Y - fg.sz / 2, f.elo.y1 - FOGO_Y + fg.sz / 2, { k: '#26231f', v: 1 }) : '') + tx(x(kz), y((f.elo.y0 + f.elo.y1) / 2) + 10, 'fiók', { a: 'middle', m: 25 }); }
  if (c.lift && !alsoK) { const r = LIFT.forgasY + LIFT.zartHossz; s += vo(x(56), y(r), x(w - 56), y(r), { v: 7, c: '#8d867b' }) + tx(x(w / 2), y(r) + 40, `liftrúd zárva ${sz(Math.round(r) - 1404)} mm-en`, { a: 'middle', m: 25, c: '#6b655c' }); }
  s += osz ? mv([0, V, w / 2 - 9, w / 2 + 9, w - V, w].map(v => [x(v), v]), B + 50, 1, 22) + mv([[x(0), 0], [x(w), w]], B + 115, 1) : mv([[x(0), 0], [x(w), w]], B + 50, 1);
  s += mf((alsoK ? [0, 100, 1404] : [1404, 2740, 2840]).map(v => [y(v), v]), X - 60, 25);
  const bel = [K0 + V, ...pol.flatMap(p => [p, p + V]), K1 - V];
  for (let i = 0; i < bel.length; i += 2) s += mf([[y(bel[i]), bel[i]], [y(bel[i + 1]), bel[i + 1]]], x(w) + 50, 25);
  const Z = x(w) + 170, z = m => Z + m * k, ol = (m0, m1, y0, y1, o) => rc(z(m0), y(y1), (m1 - m0) * k, (y1 - y0) * k, o);   // hátul balra, elöl jobbra
  s += tx(z(0), 265, 'Oldalmetszet, hátul balra', { f: 700, m: 30 });
  if (alsoK) for (const m of [45, c.d - 85]) s += ol(m, m + 40, 0, 100);
  s += h ? ol(0, h, K0, K1, { k: '#26231f', v: 2 }) : ol(-V, 0, alsoK ? 0 : K0, K1, { k: '#e2dccf' });
  s += ol(h, c.d, K0, K0 + V, e) + ol(h, tm, K1 - V, K1, e) + vo(z(c.d), y(K0), z(c.d), y(K1)) + csHely(c).map(m => csavar(z(m), y(K0), z(m), y(K0) - 32) + csavar(z(m), y(K1), z(m), y(K1) + 32)).join('');
  for (const p of pol) s += ol(h, c.d - V, p, p + V, e) + [50 + h, c.d - V - 50].map(m => kor(z(m), y(p + 9), 5, NAR, NAR)).join('');
  for (const f of FI) if (!f.o || !FI.some(q => q.sor === f.sor && !q.o)) s += ol(c.d - V, c.d, f.elo.y0, f.elo.y1, { k: '#fff', v: 4 }) + ol(f.doboz.m0, c.d - V, f.doboz.y0, f.doboz.y0 + f.doboz.h, { s: '10 7' }) + ol(f.doboz.m0, c.d - V, f.polc + FIOK.sinY - 22.5, f.polc + FIOK.sinY + 22.5, { c: KEK, v: 2 });
  if (c.lift && !alsoK) s += kor(z(LIFT.forgas), y(LIFT.forgasY), 9) + tx(z(LIFT.forgas) + 20, y(LIFT.forgasY) + 6, 'liftforgáspont', { m: 23 }) + tx(z(LIFT.forgas) + 20, y(LIFT.forgasY) + 34, `hátulról ${LIFT.forgas}, a korpusz aljától ${LIFT.forgasY - 1404}`, { m: 21, c: KEK });
  s += mv([0, ...csHely(c), c.d].map(m => [z(m), m]), B + 50, 1, 22) + mv([[z(0), 0], [z(c.d), c.d]], B + 115, 1) + (tm > c.d ? mv([[z(0), 0], [z(tm), tm]], y(2840) + 6, 0, 25) : '');
  const D = L.filter(l => l.cab === c.n && l.korp === resz).map(l => ({ ...l, nev: l.nev.replace(/, (alsó|felső) korpusz/, '').replace('Legfelső tetőlap (túlnyúló)', 'Tetőlap, túlnyúló') })), RX = 1500, NY = Math.max(B + 215, 1480);
  s += tx(RX + 10, 235, 'Alkatrészrajzok', { f: 700, m: 34 }) + racs(D, RX, 285, 460, D.length > 6 ? 385 : 540, 3);
  s += tablazat(90, NY, [960, 220], ['Vasalat', 'Mennyiség'], vasalat(be, c.n, resz), { m: 27, h: 42 });
  s += [JEL, `Szélesség × magasság a rajz állása szerint. A ${sz(be.el)} mm-es élzáró a méretre rákerül.`, 'Narancs: csavarhely. Ø5 előfúrás a lapvégbe, Ø7 átmenő furat a másik lapon.', `Csavarok az elejétől 50${csavarDb(c.d) === 3 ? ', középen' : ''} és hátulról 50 mm-re. Polconként végenként kettő.`,
    ...(osz ? ['Az osztólapnál a bal polc csavarral, a szembe eső jobb polc tiplivel megy.'] : []), ...(D.some(l => l.megj) ? ['A tetőlap kivágása az átjáró felőli elülső sarkon van, a rajz felülnézet.'] : []),
    h ? `Hátlap 3 mm HDF, a korpusznál ${HATLAP_KI} mm-rel kisebb, hátulról rácsavarozva.` : 'Hátlapja a 18 mm-es hátfal (külön lapon).', ...(FI.length ? ['Kék a metszeten: a fióksín helye. A fiókok külön lapon vannak.'] : [])].map((v, i) => tx(RX + 10, NY + i * 46, v, { m: 28 })).join('');
  return lap(`${c.n}. szekrény, ${alsoK ? 'alsó' : 'felső'} korpusz`, `${w} × ${c.d} × ${K1 - K0} mm, ${lapNev(be)}, 18 mm${tm > c.d ? `, a tetőlap ${tm} mm mély` : ''}${c.lift ? '. Az 1. és a 2. korpusz mérete egyforma' : ''}`, s);
}

// A szekrény fiókjai egyetlen lapon: metszetek, sínhely, alkatrészrajzok, vasalat
function fiokLap(c, be, L) {
  const FI = fiokok(c, be), f = FI.find(q => q.sor) || FI[0], D = f.doboz, d0 = D.m0, sin = sinHossz(c), h = hatlap(c), AC = aljCsavar(c); let s = '';
  const k = 1.3, X = 150, B = 790, x = m => X + m * k, y = v => B - (v - f.polc) * k, e = { k: '#f3f0eb', v: 3 };
  const t = (m0, m1, y0, y1, o) => rc(x(m0), y(y1), (m1 - m0) * k, (y1 - y0) * k, o);
  s += t(h ? 0 : -V, h, f.polc - V, f.polc + f.fakk + V, h ? { k: '#26231f', v: 1 } : e) + t(h, c.d - V, f.polc - V, f.polc, e) + t(h, c.d - V, f.polc + f.fakk, f.polc + f.fakk + V, e);
  s += t(d0, c.d - V, D.y0, D.y0 + D.h) + t(d0, d0 + V, D.y0, D.y0 + D.h, e) + t(d0 + V, c.d - V, D.y0, D.y0 + V, e);
  s += t(d0, d0 + sin, f.polc + FIOK.sinY - 22.5, f.polc + FIOK.sinY + 22.5, { c: KEK, s: '14 9' }) + tx(x(d0 + sin / 2), y(f.polc + FIOK.sinY + 22.5) - 14, `sín, ${sin} mm`, { c: KEK, m: 28, a: 'middle' });
  s += t(c.d - V, c.d, f.elo.y0, f.elo.y1, { k: '#fff', v: 5 }) + vo(x(c.d), y(f.polc - V - 14), x(c.d), y(f.polc + f.fakk + V + 14), { s: '20 8 4 8', c: NAR }) + tx(x(c.d) + 8, y(f.polc + f.fakk + V) - 20, 'korpusz síkja', { a: 'end', m: 26, c: NAR });
  s += mv([0, d0, c.d - V, c.d].map(v => [x(v), v]), B + 70, 1, 26) + mf([f.polc, f.elo.y0, f.elo.y1, f.polc + f.fakk].map(v => [y(v), v]), x(c.d) + 60) + mf([[y(D.y0), 0], [y(D.y0 + D.h), D.h]], x(d0) + 90) + mf([[y(f.polc), 0], [y(f.polc + FIOK.sinY), FIOK.sinY]], x(c.d - V) - 60);
  // konfirmátok: elölről az oldalakba és a fenékbe (vonal), oldalról a hátuljába és a fenékbe (karika)
  for (const v of [9, 90, 165]) s += csavar(x(c.d), y(D.y0 + v), x(c.d - 50), y(D.y0 + v));
  s += csavar(x(d0), y(D.y0 + 9), x(d0 + 50), y(D.y0 + 9)) + [90, 165].map(v => kor(x(d0 + 9), y(D.y0 + v), 7, '#fff', NAR)).join('') + AC.map(m => kor(x(c.d - V - m), y(D.y0 + 9), 7, '#fff', NAR)).join('');
  s += tx(X, 265, 'Oldalmetszet', { f: 700 });
  const X2 = 1290, xx = u => X2 + u + V, h0 = 350, n = f.nyil, g = FIOK.sinHely, q = (u, m, a, b, o) => rc(xx(u), h0 + m, a, b, o);
  s += q(-V, f.o ? V : 0, V, sin + 40 - (f.o ? V : 0), e) + q(n, c.lift && !f.o ? V : 0, V, sin + 40 - (c.lift && !f.o ? V : 0), e) + q(FIOK.hezag, 0, f.elo.w, V, { k: '#fff', v: 5 }) + q(g, V, V, sin, e) + q(n - g - V, V, V, sin, e) + q(g + V, sin, D.w - 2 * V, V, e);
  s += q(0, V, g, sin, { c: KEK, v: 2 }) + q(n - g, V, g, sin, { c: KEK, v: 2 }) + mv([[xx(g + V), 0], [xx(n - g - V), n - 2 * g - 2 * V]], h0 + 130, 0, 26) + mv([[xx(g), 0], [xx(n - g), n - 2 * g]], h0 + 200, 0, 26) + mv([[xx(0), 0], [xx(n), n]], h0 + sin + 80, 1) + mf([[h0 + V, 0], [h0 + V + sin, sin]], xx(n) + 76) + tx(X2, 265, 'Felülnézet, elöl fent', { f: 700 });
  // a sínek helye az oldallapon
  const P = [], sorok = [...new Set(FI.map(q => q.sor))]; for (const i of sorok) { const a = FI.find(q => q.sor === i); P.push([`${i + 1}. sor alulról`, `${sz(a.polc + FIOK.sinY - 118)} mm`, `${sz(a.polc + FIOK.sinY)} mm`, FI.filter(q => q.sor === i).length]); }
  s += tx(1960, 265, 'A sín helye a szekrényben', { f: 700 }) + tablazat(1960, 320, [280, 270, 250, 110], ['Fiók', 'Oldallap aljától', 'Padlótól', 'Db'], P, { m: 28, h: 48, jobb: [3] });
  const N = SIN[sin], fr = N.szekreny.map(v => v + V), egy = fr.length > 3 ? [fr[0], fr[2], fr[4]] : fr;
  for (const v of N.fiok) s += kor(x(c.d - V - v), y(f.polc + FIOK.sinY), 6, NAR, NAR);
  s += ['Furatok a szekrény oldalán, a lap elejétől:', `${egy.join(', ')} mm`, 'Furatok a fiók oldalán, a lap elejétől:', `${N.fiok.join(', ')} mm (narancs pontok)`,
    ...(c.lift ? ['Az osztólap jobb oldalán, hogy a csavarok ne', `érjenek össze: ${fr[1] - V}, ${fr[3] - V} mm, és a ${fr[2] - V} melletti furat.`] : []),
    `A táblázat a sín középvonalát adja: ${FIOK.sinY} mm a`, `polctól, ${FIOK.sinY - FIOK.alj} mm a fiók oldalának aljától.`, `A sín eleje ${V} mm-re van az oldallap elejétől,`, c.lift ? 'az osztólapon pont a lap elejénél.' : 'pont a fiók eleje mögött.',
    `Oldalanként ${FIOK.sinHely} mm hely (a sín 12,7), a doboz ${sz(D.w)} mm.`].map((v, i) => tx(1960, 375 + P.length * 48 + i * 42, v, { m: 28, f: i === 1 || i === 3 ? 700 : 400, c: i === 1 || i === 3 ? NAR : '#26231f' })).join('');
  const A = L.filter(l => l.cab === c.n && l.fiok);
  s += tx(100, 1085, 'Alkatrészrajzok', { f: 700, m: 34 }) + racs(A, 90, 1130, 480, 430, 3);
  s += tablazat(1600, 1085, [1010, 260], ['Vasalat', 'Mennyiség'], fiokVasalat(c, be).map(([a, b, u]) => [a, `${b} ${u}`]), { m: 28, h: 46 });
  s += ['Így áll össze', JEL, `A fiók eleje készen ${[...new Set(FI.map(q => `${sz(q.elo.w)} × ${sz(q.elo.h)}`))].join(' és ')} mm. Itt az élzáró le van vonva.`, `Becsúszik a korpuszba: oldalt és alul ${FIOK.hezag} mm hézag, fölül ${FIOK.res} mm nyúlórés.`, 'Minden bútorlap 18 mm. A hátulja és az alja a két oldal közé kerül.', 'Konfirmát: Ø7 átmenő furat, a lapvégben Ø5. A fejet süllyeszd síkba.',
    `Az első lapon: oldalt a szélétől ${FIOK.sinHely - FIOK.hezag + V / 2} mm, alulról ${FIOK.alj - FIOK.hezag + 90} és ${FIOK.alj - FIOK.hezag + 165} mm.`, `Az aljához az első lapon: a szélétől ${FIOK.sinHely - FIOK.hezag + V + 60} mm, alulról ${FIOK.alj - FIOK.hezag + V / 2} mm.`, 'A hátuljához az oldalon: a végétől 9 mm, alulról 90 és 165 mm.', `Az aljához az oldalon: alulról 9 mm, elölről ${AC.join(', ')} mm.`, 'Az aljához a hátulján: a két szélétől 60 mm, alulról 9 mm.', `Egy fiók belül: ${sz(D.w - 2 * V)} × ${sin - V} × ${D.h - V} mm.`, '', tip(be, 'sin') ? `Sín: ${tip(be, 'sin')}. A fenti furatok a StrongBall S5-höz valók, ellenőrizd!` : `Sín: Strong StrongBall S5, ${sin} mm, cikkszám ${N.kod}, ${N.kg} kg.`, ...(fogoja(be) ? [`Fogantyú: ${fogoNev(be)}, középen, a közepe az előlap tetejétől ${FOGO_Y} mm.`] : []), 'A szekrényt a falhoz kell rögzíteni, mert a kihúzott fiók előrebillentheti.'].map((v, i) => tx(1600, 1375 + i * 43, v, { m: 28, f: i ? 400 : 700 })).join('');
  return lap(`Fiókok, ${c.n}. szekrény`, `${FI.length} db a korpuszba becsúszó fiók, ${lapNev(be)}, 18 mm${lapNev(be, 'fiok') === lapNev(be) ? '' : `, az eleje ${lapNev(be, 'fiok')}`}`, s);
}

const EGYEZTET = ['Az akasztólift helyigénye és furatai a megvett lift adatlapja szerint. A modellben a rúd 40 mm-rel lejjebb került, így fölötte kb. 64 mm marad.', 'A fióksín Strong StrongBall S5. Más típusnál a furatok és a doboz szélessége változhat. A spotok furata a megvett típus szerint.', 'A 6–9. sor és az átjáró ráhagyás nélkül jön ki: a falméretnek pontosnak kell lennie.', 'A 6–8. szekrény 417, 417 és 416 mm széles, a sor összhossza változatlan.', 'A lapszabász a listában szabásméretet kap. Az élzárót ne vonja le még egyszer.', 'A 2. szekrény jobb oldalán a 3-as előtt 250 mm látszik. Oda igény szerint helyben kerül élfólia.'];
// A hátfal öt laptípusa az ágy felől nézve, a megrendelő terve szerint
function hatfalLap(be, L) {
  const k = .52, X = 170, B = 1800, x = z => X + (3000 - z) * k, y = v => B - v * k, A = M.ATJARO; let s = tx(X, 260, 'Összeállítás, az ágy felől nézve', { f: 700 });
  s += rc(x(3000), y(2740), 400 * k, 2640 * k, { k: '#ececec', v: 2 }) + tx(x(2800), y(1400), '5. oldala', { a: 'middle', m: 28 }) + tx(x((A.z0 + A.z1) / 2), y(1050), 'Átjáró', { a: 'middle' });
  for (const l of M.HATFAL) for (const [z, v] of l.hely) s += rc(x(z + l.w), y(v + l.m), l.w * k, l.m * k, { k: '#e8effa' }) + tx(x(z + l.w / 2), y(v + l.m / 2) + 12, l.jel, { a: 'middle', f: 700 });
  s += vo(x(3000), y(0), x(0), y(0), { v: 2 }) + mv([3000, 2600, 1820, 5, 0].map(z => [x(z), z]), B + 60, 1, 24) + mv([[x(3000), 3000], [x(0), 0]], B + 130, 1) + mv([3000, 2600, 1195, 5].map(z => [x(z), z]), y(2840) - 4, 0, 24);
  s += mf([[y(0), 0], [y(1150), 1150]], x(0) + 60) + mf([[y(1155), 1155], [y(2100), 2100], [y(2835), 2835]], x(0) + 60) + mf([[y(0), 0], [y(2840), 2840]], x(0) + 130) + mf([[y(5), 5], [y(100), 100]], x(3000) - 68, 24) + mf([[y(2740), 2740], [y(2835), 2835]], x(3000) - 68, 24);
  const HL = L.filter(l => !l.cab).map(l => { const q = M.HATFAL.find(a => 'H-' + a.jel === l.jel); return { ...l, nev: l.nev.replace(/^Hátfal, /, ''), e: q && { [q.el]: 1 } }; });
  s += racs(HL, 1920, 250, 480, 370, 2);
  s += [JEL, 'Hézag felül, a jobb falnál, a 03 és 04 között és az alsó 05 alatt 5 mm.', 'A 03 és 04 együtt az 5 mm hézaggal 2100 mm, a méretek kijönnek.', `Az élzáró (${sz(be.el)} mm) a méretre rákerül, a hézagok ezt felveszik.`, 'Az 5. szekrény legfelső tetőlapjának sarkán 150 × 18 mm kivágás kell,', 'mert a 01-es lap ott fut.', 'Rögzítés a 6–9. korpusz hátsó éleibe, szekrényenként 12 konfirmát', 'csavarral, a lamellás falpanel felrakása előtt.'].map((v, i) => tx(1930, 1440 + i * 46, v, { m: 27 })).join('');
  return lap('Hátfal bútorlapból', `18 mm-es ${lapNev(be)}, a Hátfal bútorlapból v02 gyártmányterv szerint`, s);
}

/* ---------- 3D-képes lapok; a képeket az app.js adja: kep.elem(E, w, h), kep.szekreny(n, w, h), kep.szoba(w, h) ---------- */
const kp = (url, x, y, w, h) => `<image href="${url}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
const parKep = (K, x, y, w, h, koz, m = 30) => K.map(([url, nev], i) => kp(url, x + i * (w + koz), y, w, h) + tx(x + i * (w + koz) + w / 2, y + h + m + 8, nev, { a: 'middle', f: 600, m })).join('');
const pilula = (x, y, s) => rc(x - 50, y - 23, 100, 46, { k: '#fff' }) + tx(x, y + 10, s, { a: 'middle', f: 700, m: 28 });
const jelmagy = (x, y) => vo(x, y - 10, x + 70, y - 10, { c: KEK, v: 10 }) + tx(x + 88, y, 'Élzárt él', { m: 28 }) + vo(x + 270, y - 10, x + 340, y - 10, { c: '#d95f02', v: 10 }) + tx(x + 358, y, 'Nem élzárt él', { m: 28 });
const tord = (s, n) => String(s).split(' ').reduce((L, q) => { if ((L.at(-1) + ' ' + q).length > n && L.at(-1)) L.push(q); else L[L.length - 1] = (L.at(-1) + ' ' + q).trim(); return L; }, ['']);
const jegyzet = be => [`Élzáró: ${sz(be.el)} mm${tip(be, 'elzaro') ? `, ${tip(be, 'elzaro')}` : ', a lap színében'}. A szabásméretre rákerül.`, ...(tip(be, 'megj') ? tord('Megjegyzés: ' + tip(be, 'megj'), 80) : [])];

// Egy elem szétszedve: kép jelekkel, lapok, vasalat, alul a szekrény zárva és nyitva
function elemLap(E, be, L, kep) {
  const { n, c } = E, fi = E.f, q = [0, 1, 2].map(i => Math.max(...E.al.map(p => p.b[i])) - Math.min(...E.al.map(p => p.a[i]))), K = kep.elem(E, 1400, 1120), volt = [], takart = [], sor = new Map();
  for (const p of E.al) if (p.l && !p.folyt) sor.set(p.l, (sor.get(p.l) || 0) + 1);
  let s = kp(K.url, 90, 225, 1400, 1120);
  for (const l of sor.keys()) { const P = (K.pont.get(l.jel) || []).map(([x, y]) => [90 + x * 1400, 225 + y * 1120]), j = P.find(a => !volt.some(b => Math.abs(a[0] - b[0]) < 112 && Math.abs(a[1] - b[1]) < 58)); if (j) { volt.push(j); s += pilula(...j, l.jel); } else takart.push(l.jel); }
  s += jelmagy(100, 1395) + (takart.length ? tx(1490, 1395, `A képen takarva: ${takart.join(', ')}`, { a: 'end', m: 28, c: '#6b655c' }) : '') + parKep(kep.szekreny(n, 680, 520), 90, 1430, 680, 520, 40);
  const S = [...sor], X = 1560; let y = 265; s += tablazat(X, y, [130, 430, 70, 290, 400], ['Jel', 'Lap', 'Db', 'Szabásméret', 'Élzárás'], S.map(([l, db]) => [l.jel, l.nev.replace(/, (alsó|felső) korpusz/, ''), db, `${sz(l.h)} × ${sz(l.s)} × ${l.v}`, elSz(l)]), { m: 29, h: 50, jobb: [2] }); y += S.length * 50 + 90;
  for (const a of new Set(S.map(([l]) => l.anyag))) { s += tx(X, y, `${a} mm: ${S.filter(([l]) => l.anyag === a).map(([l]) => l.jel).join(', ')}`, { m: 28 }); y += 44; } y += 50;
  const Vs = fi ? fiokVasalat(c, be).map(([a, b, u]) => [a, `${b / fiokok(c, be).length} ${u}`]) : vasalat(be, n, E.kod); s += tablazat(X, y, [1090, 230], [fi ? 'Vasalat egy fiókhoz' : 'Vasalat', 'Mennyiség'], Vs, { m: 28, h: 46 }); y += Vs.length * 46 + 80;
  s += jegyzet(be).map((v, i) => tx(X, y + i * 42, v, { m: 28 })).join('');
  return lap(`${n}. szekrény, ${E.nev.toLowerCase()}, szétszedve`, `${E.db} db készül belőle${E.db > 1 ? ', a darabszámok egy fiókra szólnak' : ''}. ${sz(q[0])} × ${sz(q[2])} × ${sz(q[1])} mm, szélesség × mélység × magasság${fi ? `, sínnel${fogoja(be) ? ' és fogantyúval' : ''} együtt` : `, ${E.kod === 'also' ? 'lábbal' : 'a felső támasszal'} együtt`}`, s);
}
// Csak a frontok: fiókelőlapok és a tolóajtó
function frontLapok(be, L, kep) {
  const F = L.filter(l => l.nev === 'Fiók eleje'), C = SZEKRENYEK.filter(c => vanFiok(be, c)), fg = fogoja(be), A = M.AJTO, db = F.reduce((q, l) => q + l.db, 0), kesz = l => { const d = l.mind[0]; return `${sz(d.b[0] - d.a[0])} × ${sz(d.b[1] - d.a[1])}`; }, hely = fg ? `középen, felülről ${FOGO_Y} mm a közepéig` : 'nincs fogantyú';
  const O = [() => {
    const S = [...F.map(l => [l.jel, 'Fiókelőlap', l.db, kesz(l), `${sz(l.h)} × ${sz(l.s)}`, '18', `${nagy(szinNev(be, 'fiok'))} bútorlap`, l.hol]), ['', 'Tolóajtó szárny', 2, `${A.lap} × ${A.y1 - A.y0}`, 'gyári', sz(A.vastag), 'Fehér Gladstone tölgy', 'Átjáró']]; let y = 270, s = tablazat(90, y, [150, 330, 90, 330, 330, 180, 640, 400], ['Jel', 'Front', 'Db', 'Kész méret', 'Szabásméret', 'Vastag', 'Anyag és szín', 'Hova'], S, { jobb: [2], m: 31, h: 54 }); y += S.length * 54 + 90;
    const v = [...(fg ? [['Fogantyú', `${db} db`, fogoNev(be), hely]] : db ? [['Fogantyú', '', 'nincs', `a fiók fölötti ${FIOK.res} mm-es résen át nyílik`]] : [])]; if (v.length) { s += tablazat(90, y, [330, 150, 900, 900], ['Vasalat', 'Db', 'Típus', 'Hely'], v, { m: 30, h: 52 }); y += 160; }
    s += [...jegyzet(be), 'A fiókelőlap mind a négy éle élzárt. A szabásméretből az élzáró már le van vonva.', 'A tolóajtó gyári termék: a méretét a rendelés előtt a helyszínen kell ellenőrizni.'].map((q, i) => tx(90, y + i * 46, q, { m: 29 })).join(''); y += 46 * (jegyzet(be).length + 2) + 40;
    const h = Math.min(760, 1960 - y), P = C.length ? kep.szekreny(C[0].n, 900, Math.round(h)) : kep.szoba(1300, Math.round(h)); if (h > 300) s += parKep(P, 90, y, C.length ? 900 : 1300, h, 60);
    return lap('Frontok gyártmányterve', `${db} fiókelőlap és a tolóajtó két szárnya. Méretek: szélesség × magasság.`, s);
  }];
  if (F.length) O.push(() => {
    const k = Math.min(.5, 2700 / C.reduce((q, c) => q + c.w + 90, 0)); let x = 90, s = tx(90, 260, 'Melyik előlap hova kerül, az alsó korpuszok szemből', { f: 700 });
    for (const c of C) { const y = v => 330 + (1404 - v) * k; s += rc(x, y(1404), c.w * k, 1304 * k, { k: '#f3f0eb' }) + tx(x + c.w * k / 2, 312, `${c.n}. szekrény`, { a: 'middle', m: 27, f: 600 }); for (const l of F.filter(q => q.cab === c.n)) for (const d of l.mind) { s += rc(x + d.a[0] * k, y(d.b[1]), (d.b[0] - d.a[0]) * k, (d.b[1] - d.a[1]) * k, { k: '#fff', v: 4 }) + tx(x + (d.a[0] + d.b[0]) / 2 * k, y((d.a[1] + d.b[1]) / 2) + 12, l.jel, { a: 'middle', m: 28, f: 700 }); if (fg) s += rc(x + ((d.a[0] + d.b[0]) / 2 - fg.h / 2) * k, y(d.b[1] - FOGO_Y + fg.sz / 2), fg.h * k, Math.max(4, fg.sz * k), { k: '#26231f', v: 1 }); } x += (c.w + 90) * k; }
    return lap('Frontok helye és rajza', JEL, s + tx(90, 1070, 'Előlapok, szabásmérettel', { f: 700 }) + racs(F.map(l => ({ ...l, fogo: fg })), 90, 1100, F.length > 5 ? 460 : 560, F.length > 5 ? 300 : 440, F.length > 5 ? 6 : 5));
  });
  return O;
}
// n = 0: teljes terv; 'hatfal', 'front': csak azok; n = szekrényszám: a szekrény, resz ('also', 'felso', 'fiok', 'fiok0'…): egyetlen elem. A lapok csak sorra kerülve készülnek el.
export function rajzlapok(be, n = 0, resz = '', kep) {
  const L = lapok(be), o = osszeg(L), O = [], uj = f => O.push(f);
  if (n === 'hatfal') uj(() => hatfalLap(be, L));
  if (n === 'front') O.push(...frontLapok(be, L, kep));
  if (!n) {
    uj(() => lap('Gardróbszoba, látványkép', `${nagy(szinNev(be, 'korpusz'))} korpuszok${L.some(l => l.fiok) ? `, ${szinNev(be, 'fiok')} fiókelőlapok` : ''}`, parKep(kep.szoba(1370, 1600), 90, 240, 1370, 1600, 50, 36)));
    uj(() => lap('Gardróbszoba, gyártmányterv', 'Kilenc szekrény, hátfal és takarólap', tablazat(90, 330, [1000, 340], ['Összesítő', ''], [...anyagok(o), [`Élzáró, ${sz(be.el)} mm, 10% ráhagyással`, `${Math.ceil(o.el * 1.1)} m`], ['Levágandó darab', `${o.db} db`]], { m: 32, h: 58 })
      + tablazat(1560, 330, [1000, 320], ['Vasalat összesen', 'Mennyiség'], vasalat(be), { m: 29, h: 48 }) + tx(90, 1370, 'Szabás előtt tisztázni kell', { m: 34, f: 700 }) + [...EGYEZTET.map((v, i) => `${i + 1}. ${v}`), ...jegyzet(be)].map((v, i) => tx(90, 1435 + i * 52, v, { m: 30 })).join('')));
    for (let i = 0; i < L.length; i += 34) uj(() => lap('Szabásjegyzék', `A méretek szabásméretek, a ${sz(be.el)} mm-es élzáró rájuk kerül. ${fas(be, 'korpusz') || fas(be, 'fiok') ? 'A famintás lapok szálirányát lapkiosztás előtt meg kell adni.' : 'Szálirány nincs, a lap egyszínű.'}`, tablazat(90, 270, [140, 330, 900, 110, 420, 420, 470], ['Jel', 'Hely', 'Alkatrész', 'Db', 'Szabásméret', 'Élzárás', 'Anyag'], L.slice(i, i + 34).map(l => [l.jel, l.hol, l.nev, l.db, `${sz(l.h)} × ${sz(l.s)}`, elSz(l), l.anyag + ' mm']), { jobb: [3], m: 29, h: 49 })
      + L.slice(i, i + 34).filter(l => l.megj).map((l, q) => tx(90, 1995 + q * 34, `${l.jel}: ${l.megj}.`, { m: 28 })).join('')));
  }
  if (typeof n === 'number') for (const c of SZEKRENYEK) if (!n || c.n === n) {
    if (n && !resz) uj(() => lap(`${n}. szekrény, látványkép`, `${c.w} × ${c.d} × ${M.BUTOR_Y} mm, szélesség × mélység × magasság, ${lapNev(be)}`, parKep(kep.szekreny(n, 1370, 1600), 90, 240, 1370, 1600, 50, 36)));
    for (const E of elemek(be, c.n, L)) {
      const f = !!E.f; if (resz && resz !== E.kod && !(f && resz === 'fiok')) continue;
      uj(() => elemLap(E, be, L, kep)); if (!f) uj(() => korpuszLap(c, L, be, E.kod));
    }
    if (vanFiok(be, c) && (!resz || /^fiok/.test(resz))) uj(() => fiokLap(c, be, L));
  }
  if (!n) uj(() => hatfalLap(be, L));
  return O.map((f, i) => () => { const l = f(); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PW} ${PH}" font-family="Avenir Next,Segoe UI,Helvetica,Arial,sans-serif" fill="none"><rect width="${PW}" height="${PH}" fill="#fff"/>${l.svg}${tx(90, 2050, 'Méretek mm-ben.', { m: 26, c: '#6b655c' })}${O.length > 1 ? tx(2880, 2050, `${i + 1} / ${O.length}`, { m: 26, a: 'end', c: '#6b655c' }) : ''}</svg>`; });
}

// kézzel összerakott PDF, oldalanként egy JPEG képpel
export async function pdf(S, halad) {
  const W = 2970, H = 2100, kepek = [];
  for (const fn of S) {
    halad?.(kepek.length + 1, S.length); await new Promise(r => setTimeout(r, 0)); const s = fn();
    const c = document.createElement('canvas'), g = c.getContext('2d'), i = new Image(); c.width = W; c.height = H;
    i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.replace('<svg ', `<svg width="${W}" height="${H}" `)); await i.decode(); g.drawImage(i, 0, 0, W, H);
    kepek.push(new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', .88))).arrayBuffer())); c.width = 0;
  }
  const E = new TextEncoder(), B = [], hol = []; let n = 0; const N = kepek.length, w = 841.89, m = 595.28;
  const ki = x => { const b = typeof x === 'string' ? E.encode(x) : x; B.push(b); n += b.length; }, obj = (i, ...t) => { hol[i] = n; ki(`${i} 0 obj\n`); t.forEach(ki); ki('\nendobj\n'); };
  ki('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${N}/Kids[${kepek.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
  kepek.forEach((j, i) => { const a = 3 + i * 3, s = `q ${w} 0 0 ${m} 0 0 cm /I Do Q`; obj(a, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${m}]/Resources<</XObject<</I ${a + 2} 0 R>>>>/Contents ${a + 1} 0 R>>`); obj(a + 1, `<</Length ${s.length}>>stream\n${s}\nendstream`); obj(a + 2, `<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>stream\n`, j, '\nendstream'); });
  const x = n, db = 3 + N * 3; ki(`xref\n0 ${db}\n0000000000 65535 f \n${hol.slice(1).map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${db}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(B, { type: 'application/pdf' });
}
