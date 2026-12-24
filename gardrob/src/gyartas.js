// Gyártmányterv: a modell lapjaiból szabásjegyzék, élzárás, vasalat és műhelyrajz. Minden méret mm.
import * as M from './model.js';

const { V, HDF, SZEKRENYEK, ALSO_FAKK, FELSO_FAKK, LIFT, hatlap } = M;
export const TABLA = [2800, 2070];                                  // bútorlaptábla
// el: a látható élek élzárója; fiok: szekrényenként, hogy az alsó korpusz melyik rekeszében van fiók (alulról, soronként balról)
export const rekesz = c => (c.lift ? 2 : 1) * ALSO_FAKK.length;
export const ALAP = { el: 1, fiok: { 2: Array(8).fill(1) } };
export const vanFiok = (be, c) => !!be.fiok[c.n]?.some(Boolean);
export const sz = v => (Math.round(v * 10) / 10).toLocaleString('hu-HU', { maximumFractionDigits: 1, useGrouping: false });

// Belecsúszó fiók: az előlap a korpusz síkjában, a 18 mm-rel beljebb ülő polcélek és osztólap előtt áll.
// Fölötte 50 mm nyúlórés. Kétoldali golyós teleszkópsín, oldalanként 12,7 mm hellyel.
export const FIOK = { res: 50, hezag: 3, kozep: 4, sinHely: 13, sinY: 60, alj: 20, mag: 200, hdf: 3 };
export const sinHossz = c => c.d >= 600 ? 550 : 350;
export function fiokok(c, be) {
  const L = [], w = c.w, sin = sinHossz(c), osz = c.lift ? 2 : 1, nyil = (w - (osz + 1) * V) / osz, elo = (w - 2 * V - 2 * FIOK.hezag - (osz - 1) * FIOK.kozep) / osz; let y = 100 + V;
  ALSO_FAKK.forEach((f, sor) => {
    for (let o = 0; o < osz; o++) if (be.fiok[c.n]?.[sor * osz + o]) {
      const u = V + o * (nyil + V), y0 = sor ? y - V : y + FIOK.hezag, y1 = y + f - FIOK.res;
      L.push({ sor, o, polc: y, nyil, fakk: f, elo: { u0: V + FIOK.hezag + o * (elo + FIOK.kozep), w: elo, y0, y1, h: y1 - y0 },
        doboz: { u0: u + FIOK.sinHely, w: nyil - 2 * FIOK.sinHely, h: FIOK.mag, m0: c.d - V - sin, hossz: sin, y0: y + FIOK.alj } });
    }
    y += f + V;
  });
  return L;
}

const T = M.testek(), F = M.feluletek(T);
// A lap látható élei. Ahol két lap vagy két szekrény összeér, ott nincs élzárás; oldalt csak az 1. és a 6. szekrény látszik.
function lapbol(id, nev, mer, tengely, elol, oldalt) {
  const v = mer.indexOf(Math.min(...mer)), [a, b] = [0, 1, 2].filter(i => i !== v), h = mer[a] >= mer[b] ? a : b, s = h === a ? b : a, hdf = mer[v] < V;
  const el = [0, 0], lat = hdf ? [] : new Set(F.filter(f => f.id === id && !f.kulso && Math.min(f.p1 - f.p0, f.q1 - f.q0) > 1 && Math.max(f.p1 - f.p0, f.q1 - f.q0) > 5).map(f => tengely[f.ax] + (f.s > 0 ? '+' : '-')).filter(k => k[0] === '0' ? oldalt : k[0] !== '1' || k[1] === elol));
  for (const k of lat) { if (+k[0] === s) el[0]++; if (+k[0] === h) el[1]++; }
  const ki = hdf ? 4 : 0;                                           // a hátlap körben 2 mm-rel kisebb a korpusznál
  return { nev, h: mer[h] - ki, s: mer[s] - ki, v: mer[v], elH: el[0], elS: el[1], anyag: hdf ? 'Fehér HDF 3' : 'Fehér bútorlap 18' };
}
// Minden méret szabásméret: az élzáró rákerül. Kivétel a fiók előlapja, ott a hézag miatt az élzáró le van vonva.
export function lapok(be) {
  const L = [];
  for (const c of SZEKRENYEK) {
    const tg = c.dir === '-z' ? [0, 2, 1] : [1, 2, 0], K = [];
    T.forEach((t, id) => {
      if (t.cab !== c.n || t.tipus !== 'lap' || t.resz) return;
      const l = lapbol(id, t.nev.replace(/^(Alsó|Felső) korpusz (\S+)$/, (_, a, b) => `${b[0].toUpperCase()}${b.slice(1)}, ${a.toLowerCase()} korpusz`).replace(/^Polc \((.*)\)/, 'Polc, $1'), t.mer, tg, c.dir[0], c.n === 1 || c.n === 6);
      if (c.n === 5 && t.teto) Object.assign(l, { h: c.teto - HDF, elS: 1, megj: 'az átjáró felőli elülső sarkán 150 × 18 mm kivágás a hátfal 01-es lapjának' });
      K.push(l);
    });
    for (const f of fiokok(c, be)) {
      const l = (nev, h, s, elH, elS, x) => K.push({ nev, h: Math.max(h, s), s: Math.min(h, s), v: V, elH: h >= s ? elH : elS, elS: h >= s ? elS : elH, anyag: 'Fehér bútorlap 18', fiok: 1, ...x });
      l('Fiók előlap', f.elo.w - 2 * be.el, f.elo.h - 2 * be.el, 2, 2); l('Fiók oldala', f.doboz.hossz, f.doboz.h, 1, 0); l('Fiók oldala', f.doboz.hossz, f.doboz.h, 1, 0);
      l('Fiók belső eleje, hátulja', f.doboz.w - 2 * V, f.doboz.h, 1, 0); l('Fiók belső eleje, hátulja', f.doboz.w - 2 * V, f.doboz.h, 1, 0);
      l('Fiók alja', f.doboz.hossz, f.doboz.w, 0, 0, { v: FIOK.hdf, anyag: 'Fehér HDF 3' });
    }
    const m = new Map();
    for (const l of K) { const k = [l.nev, l.h, l.s, l.elH, l.elS].join('|'); if (m.has(k)) m.get(k).db++; else m.set(k, { ...l, db: 1, hol: `${c.n}. szekrény`, cab: c.n }); }
    [...m.values()].forEach((l, i) => L.push({ ...l, jel: `${c.n}-${String(i + 1).padStart(2, '0')}` }));
  }
  const kozos = (jel, nev, h, s, elH, elS, db) => L.push({ jel, nev, h, s, v: V, elH, elS, anyag: 'Fehér bútorlap 18', db, hol: 'Közös lapok', cab: 0 });
  for (const l of M.HATFAL) kozos('H-' + l.jel, l.nev, l.w, l.m, +(l.el === 'lent'), +/bal|jobb/.test(l.el), l.hely.length);
  kozos('T-01', 'Élére állított takarólap', M.BUTOR_Y, 100, 1, 0, 1);
  return L;
}
export function osszeg(L) {
  const be = { lap: 0, hdf: 0, el: 0, db: 0 };
  for (const l of L) { const m2 = l.h * l.s * l.db / 1e6; if (l.v >= V) be.lap += m2; else be.hdf += m2; be.el += (l.elH * l.h + l.elS * l.s) * l.db / 1000; be.db += l.db; }
  return { ...be, tabla: Math.ceil(be.lap * 1.2 / (TABLA[0] * TABLA[1] / 1e6)) };
}
const csavarDb = d => d > 500 ? 3 : 2;
// Strong StrongBall S5, csillapítás nélkül. Furatok a sín elejétől a gyártói katalógus (03.36. oldal) szerint: szekrény, illetve fiók felőli elem
export const SIN = {
  350: { kod: '92002', kg: 25, szekreny: [35, 99, 259], fiok: [35, 163, 291] },
  550: { kod: '92006', kg: 45, szekreny: [35, 99, 259, 387, 451], fiok: [35, 259, 483] },
};
export function fiokVasalat(c, be) {
  const db = fiokok(c, be).length; if (!db) return [];
  return [[`StrongBall S5 golyós fióksín, ${sinHossz(c)} mm (${SIN[sinHossz(c)].kod})`, db, 'pár'], ['Csavar a sínekhez 3,5 × 13', db * 12, 'db'], ['Konfirmát csavar 7 × 50, fiókdobozhoz', db * 8, 'db'], ['Csavar 4 × 30, fiók előlaphoz', db * 4, 'db'], ['Csavar 3 × 16, fiók aljához', db * 14, 'db']];
}
export function vasalat(be, n = 0, fiokkal = true) {
  const o = {}, ad = (k, db, e = 'db') => { if (db) o[k] = [(o[k]?.[0] || 0) + db, e]; };
  for (const c of SZEKRENYEK) {
    if (n && c.n !== n) continue;
    const o2 = csavarDb(c.d);
    // vízszintes lap–oldallap 8 kötés, osztólap 2 kötés, polcok végenként 2 csavar; az osztólap egyik oldalán tipli
    ad('Konfirmát csavar 7 × 50, korpuszhoz', 8 * o2 + (c.lift ? 2 * o2 + 3 * 6 : 6 * 4));
    ad('Fatipli Ø8 × 30, az osztólaphoz', c.lift ? 6 : 0);
    if (hatlap(c)) ad('Csavar 3 × 16, hátlaphoz', 2 * Math.ceil(2 * (c.w + 1320) / 150)); else ad('Konfirmát csavar 7 × 50, hátfalhoz', 12);
    ad('Láb, 100 mm magas', 4); ad('Felső támasz, 100 mm (a rajz szerint)', 4);
    ad('Összekötő csavar, alsó–felső korpusz', 4); ad('Falrögzítő, billenés ellen', hatlap(c) ? 2 : 0); ad('Süllyesztett LED-spot', M.spotok(c).length); ad('Akasztólift', c.lift ? 1 : 0);
    if (fiokkal) for (const [k, db, e] of fiokVasalat(c, be)) ad(k, db, e);
  }
  if (!n) ad('Összekötő csavar, szomszéd szekrények', 6 * 4);
  return Object.entries(o).map(([k, [db, e]]) => [k, `${db} ${e}`]);
}
export function csv(L) {
  const S = [['Jel', 'Hely', 'Megnevezés', 'Anyag', 'Vastagság', 'Db', 'Szabás hossz', 'Szabás szélesség', 'Élzárt hosszú él', 'Élzárt rövid él', 'Szálirány', 'Megjegyzés'],
    ...L.map(l => [l.jel, l.hol, l.nev, l.anyag, l.v, l.db, sz(l.h), sz(l.s), l.elH, l.elS, 'nincs', l.megj || ''])];
  return '\ufeff' + S.map(r => r.map(x => /[;"\n]/.test(x) ? `"${String(x).replace(/"/g, '""')}"` : x).join(';')).join('\r\n');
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
  const m = o.m || 28, H = o.h || 46, cel = (r, yy, f) => r.map((v, i) => { const a = o.jobb?.includes(i); return tx(x + W.slice(0, i).reduce((p, q) => p + q, 0) + (a ? W[i] - 18 : 0), yy, v, { m, f, a: a ? 'end' : 'start' }); }).join(''), w = W.reduce((p, q) => p + q, 0);
  return cel(fej, y, 700) + vo(x, y + 14, x + w, y + 14) + S.map((r, i) => cel(r, y + (i + 1) * H, 400) + vo(x, y + (i + 1) * H + 13, x + w, y + (i + 1) * H + 13, { c: '#d8d2c8', v: 1.5 })).join('');
};
const elSz = l => [l.elH && `${l.elH} hosszú`, l.elS && `${l.elS} rövid`].filter(Boolean).join(', ') || 'nincs';
const polcY = (y0, F2) => { let y = y0; return F2.slice(0, -1).map(f => { y += f; const p = y; y += V; return p; }); };   // polcok alja

const NAR = '#b3541e', csavar = (x0, y0, x1, y1) => vo(x0, y0, x1, y1, { c: NAR, v: 6 });
const csHely = c => { const a = hatlap(c); return csavarDb(c.d) === 3 ? [a + 50, (a + c.d) / 2, c.d - 50] : [a + 50, c.d - 50]; };

// Egy szekrény minden adata egyetlen lapon
function szekrenyLap(c, L, be) {
  const w = c.w, k = .52, X = 255, B = 1800, h = hatlap(c), y = v => B - v * k, x = v => X + v * k, fel = polcY(1404 + V, c.lift ? [1300] : FELSO_FAKK), al = polcY(100 + V, ALSO_FAKK), FI = fiokok(c, be);
  const teg = (u0, u1, y0, y1, o) => rc(x(u0), y(y1), (u1 - u0) * k, (y1 - y0) * k, o), e = { k: '#f3f0eb', v: 2.5 };
  let s = '';
  for (const u of [45, w - 85]) s += teg(u, u + 40, 0, 100) + teg(u, u + 40, 2740, 2840, { s: '10 8', c: '#8d867b' });
  for (const [a, b] of [[100, 1404], [1404, 2740]]) s += teg(0, w, a, a + V, e) + teg(0, w, b - V, b, e) + teg(0, V, a + V, b - V, e) + teg(w - V, w, a + V, b - V, e);
  if (c.lift) s += teg(w / 2 - 9, w / 2 + 9, 118, 1386, e);
  for (const p of al) s += c.lift ? teg(V, w / 2 - 9, p, p + V, e) + teg(w / 2 + 9, w - V, p, p + V, e) : teg(V, w - V, p, p + V, e);
  for (const p of fel) s += teg(V, w - V, p, p + V, e);
  for (const f of FI) s += teg(f.elo.u0, f.elo.u0 + f.elo.w, f.elo.y0, f.elo.y1, { k: '#fff', v: 4 }) + tx(x(f.elo.u0 + f.elo.w / 2), y((f.elo.y0 + f.elo.y1) / 2) + 10, `${sz(f.elo.w)} × ${sz(f.elo.h)}`, { a: 'middle', m: 25 });
  if (c.lift) { const r = LIFT.forgasY + LIFT.zartHossz; s += vo(x(56), y(r), x(w - 56), y(r), { v: 7, c: '#8d867b' }) + tx(x(w / 2), y(r) + 40, `liftrúd zárva ${sz(Math.round(r))} mm-en`, { a: 'middle', m: 25, c: '#6b655c' }); }
  for (const p of [...al, ...fel]) for (const u of [0, w]) s += csavar(x(u), y(p + 9), x(u) + (u ? -26 : 26), y(p + 9));
  s += (c.lift ? mv([0, V, w / 2 - 9, w / 2 + 9, w - V, w].map(v => [x(v), v]), B + 50, 1, 22) + mv([[x(0), 0], [x(w), w]], B + 115, 1) : mv([[x(0), 0], [x(w), w]], B + 50, 1));
  s += mf([0, 100, 1404, 2740, 2840].map(v => [y(v), v]), 180, 25) + mf([[y(0), 0], [y(2740), 2740]], 115, 25);
  const bel = [118, ...al.flatMap(p => [p, p + V]), 1386, 1422, ...fel.flatMap(p => [p, p + V]), 2722];
  for (let i = 0; i < bel.length; i += 2) s += mf([[y(bel[i]), bel[i]], [y(bel[i + 1]), bel[i + 1]]], x(w) + 50, 25);
  s += tx(x(0), 265, 'Elölnézet', { f: 700, m: 30 });
  const Z = x(w) + 170, z = m => Z + m * k, ol = (m0, m1, y0, y1, o) => rc(z(m0), y(y1), (m1 - m0) * k, (y1 - y0) * k, o);   // hátul balra, elöl jobbra
  for (const m of [45, c.d - 85]) s += ol(m, m + 40, 0, 100);
  s += h ? ol(0, h, 100, 1404, { k: '#26231f', v: 2 }) + ol(0, h, 1404, 2740, { k: '#26231f', v: 2 }) : ol(-V, 0, 0, 2740, { k: '#e2dccf' });
  for (const [a, b, t] of [[100, 1404, c.d], [1404, 2740, c.teto]]) s += ol(h, c.d, a, a + V, e) + ol(h, t, b - V, b, e) + vo(z(c.d), y(a), z(c.d), y(b)) + csHely(c).map(m => csavar(z(m), y(a), z(m), y(a) - 28) + csavar(z(m), y(b), z(m), y(b) + 28)).join('');
  for (const p of [...al, ...fel]) s += ol(h, c.d - V, p, p + V, e) + [50 + h, c.d - V - 50].map(m => kor(z(m), y(p + 9), 5, NAR, NAR)).join('');
  for (const f of FI) if (!f.o || !FI.some(q => q.sor === f.sor && !q.o)) s += ol(c.d - V, c.d, f.elo.y0, f.elo.y1, { k: '#fff', v: 4 }) + ol(f.doboz.m0, c.d - V, f.doboz.y0, f.doboz.y0 + f.doboz.h, { s: '10 7' }) + ol(f.doboz.m0, c.d - V, f.polc + FIOK.sinY - 22.5, f.polc + FIOK.sinY + 22.5, { c: KEK, v: 2 });
  if (c.lift) s += kor(z(LIFT.forgas), y(LIFT.forgasY), 9) + tx(z(LIFT.forgas) + 20, y(LIFT.forgasY) + 6, 'liftforgáspont', { m: 23 }) + tx(z(LIFT.forgas) + 20, y(LIFT.forgasY) + 34, `hátulról ${LIFT.forgas}, padlótól ${LIFT.forgasY}`, { m: 21, c: KEK });
  s += mv([0, ...csHely(c), c.d].map(m => [z(m), m]), B + 50, 1, 22) + mv([[z(0), 0], [z(c.d), c.d]], B + 115, 1) + mv([[z(0), 0], [z(c.teto), c.teto]], y(2840) - 0, 0, 25) + tx(z(0), 265, `Oldalmetszet, hátul balra`, { f: 700, m: 30 });
  const TX = Math.max(z(c.teto) + 80, 1230), sk = (2880 - TX) / 1380, sajat = L.filter(l => l.cab === c.n), R = 39;
  s += tablazat(TX, 250, [95, 560, 70, 330, 325].map(v => v * sk), ['Jel', 'Alkatrész', 'Db', 'Szabásméret', 'Élzárás'], sajat.map(l => [l.jel, l.nev, l.db, `${sz(l.h)} × ${sz(l.s)}${l.v < V ? ' HDF' : ''}`, elSz(l)]), { jobb: [2], m: 25, h: R });
  let ny = 250 + (sajat.length + 2) * R; const Q = vasalat(be, c.n);
  s += tablazat(TX, ny, [1080 * sk, 300 * sk], ['Vasalat', 'Mennyiség'], Q, { m: 25, h: R }); ny += (Q.length + 2) * R;
  const meg = ['Narancs: csavarhely. Ø5 előfúrás a lapvégbe, Ø7 átmenő furat a másik lapon.', `Csavarok az elejétől 50${csavarDb(c.d) === 3 ? ', középen' : ''} és hátulról 50 mm-re. Polconként végenként kettő.`,
    ...(c.lift ? ['Az osztólapnál a bal polc csavarral, a szembe eső jobb polc tiplivel megy.'] : []),
    ...(sajat.some(l => l.megj) ? ['A legfelső tetőlap átjáró felőli elülső sarkán 150 × 18 mm kivágás.'] : []),
    h ? 'Hátlap 3 mm HDF, hátulról rácsavarozva, korpuszonként külön.' : 'Hátlapja a 18 mm-es hátfal (külön lapon), a szekrények helyre állítása után.', `Az élzáró (${sz(be.el)} mm) a szabásméretre rákerül${FI.length ? ', a fiók előlapjánál le van vonva' : ''}.`, ...(FI.length ? ['Kék: a fióksín helye. Részletek a fiók külön lapján.'] : [])];
  s += meg.map((v, i) => tx(TX, ny + i * 36, v, { m: 25 })).join('');
  return lap(`${c.n}. szekrény`, `${w} × ${c.d} × 2740 mm, a legfelső tetőlap ${c.teto} mm mély${c.lift ? '. Az 1. és a 2. szekrény korpusza egyforma' : ''}`, s);
}

// A szekrény fiókjai egyetlen lapon: metszetek, alkatrészek, sínek pontos helye
function fiokLap(c, be, L) {
  const FI = fiokok(c, be), f = FI.find(q => q.sor) || FI[0], D = f.doboz, d0 = D.m0, sin = sinHossz(c), h = hatlap(c); let s = '';
  const k = 1.3, X = 150, B = 790, x = m => X + m * k, y = v => B - (v - f.polc) * k, e = { k: '#f3f0eb', v: 3 };
  const t = (m0, m1, y0, y1, o) => rc(x(m0), y(y1), (m1 - m0) * k, (y1 - y0) * k, o);
  s += t(h ? 0 : -V, h, f.polc - V, f.polc + f.fakk + V, h ? { k: '#26231f', v: 1 } : e) + t(h, c.d - V, f.polc - V, f.polc, e) + t(h, c.d - V, f.polc + f.fakk, f.polc + f.fakk + V, e);
  s += t(d0, c.d - V, D.y0, D.y0 + D.h) + t(d0, d0 + V, D.y0, D.y0 + D.h, e) + t(c.d - 2 * V, c.d - V, D.y0, D.y0 + D.h, e) + t(d0, c.d - V, D.y0 - FIOK.hdf, D.y0, { k: '#b9a98f', v: 2 });
  s += t(d0, d0 + sin, f.polc + FIOK.sinY - 22.5, f.polc + FIOK.sinY + 22.5, { c: KEK, s: '14 9' }) + tx(x(d0 + sin / 2), y(f.polc + FIOK.sinY + 22.5) - 14, `sín, ${sin} mm`, { c: KEK, m: 28, a: 'middle' });
  s += t(c.d - V, c.d, f.elo.y0, f.elo.y1, { k: '#fff', v: 5 }) + vo(x(c.d), y(f.polc - V - 14), x(c.d), y(f.polc + f.fakk + V + 14), { s: '20 8 4 8', c: NAR }) + tx(x(c.d) + 8, y(f.polc + f.fakk + V) - 20, 'korpusz síkja', { a: 'end', m: 26, c: NAR });
  s += mv([0, d0, c.d - V, c.d].map(v => [x(v), v]), B + 90, 1, 26) + mf([f.elo.y0, f.elo.y1, f.polc + f.fakk].map(v => [y(v), v]), x(c.d) + 60) + mf([[y(D.y0), 0], [y(D.y0 + D.h), D.h]], x(d0) + 90) + mf([[y(f.polc), 0], [y(D.y0), FIOK.alj]], x(d0) + 150) + mf([[y(f.polc), 0], [y(f.polc + FIOK.sinY), FIOK.sinY]], x(c.d - V) - 60);
  s += tx(X, 285, 'Oldalmetszet', { f: 700 });
  const X2 = 1290, k2 = 1, xx = u => X2 + (u + V) * k2, h0 = 350, n = f.nyil, g = FIOK.sinHely, q = (u, m, a, b, o) => rc(xx(u), h0 + m * k2, a * k2, b * k2, o), bal = f.elo.u0 - (V + f.o * (n + V));
  s += q(-V, f.o ? V : 0, V, sin + 40 - (f.o ? V : 0), e) + q(n, c.lift && !f.o ? V : 0, V, sin + 40 - (c.lift && !f.o ? V : 0), e) + q(bal, 0, f.elo.w, V, { k: '#fff', v: 5 }) + q(g, V, V, sin, e) + q(n - g - V, V, V, sin, e) + q(g + V, V, D.w - 2 * V, V, e) + q(g + V, sin, D.w - 2 * V, V, e);
  s += q(0, V, g, sin, { c: KEK, v: 2 }) + q(n - g, V, g, sin, { c: KEK, v: 2 }) + mv([[xx(g + V), 0], [xx(n - g - V), n - 2 * g - 2 * V]], h0 + 130, 0, 26) + mv([[xx(g), 0], [xx(n - g), n - 2 * g]], h0 + 200, 0, 26) + mv([[xx(0), 0], [xx(n), n]], h0 + sin + 90, 1) + mf([[h0 + V, 0], [h0 + V + sin, sin]], xx(n) + 76);
  s += tx(X2, 285, 'Felülnézet, elöl fent', { f: 700 });
  // a sínek helye az oldallapon
  const P = [], sorok = [...new Set(FI.map(q => q.sor))]; for (const i of sorok) { const a = FI.find(q => q.sor === i); P.push([`${i + 1}. sor alulról`, `${sz(a.polc + FIOK.sinY - 118)} mm`, `${sz(a.polc + FIOK.sinY)} mm`, FI.filter(q => q.sor === i).length]); }
  s += tx(1960, 285, 'A sín helye a szekrényben', { f: 700 }) + tablazat(1960, 340, [280, 270, 250, 110], ['Fiók', 'Oldallap aljától', 'Padlótól', 'Db'], P, { m: 28, h: 48, jobb: [3] });
  const N = SIN[sin], fr = N.szekreny.map(v => v + V), egy = fr.length > 3 ? [fr[0], fr[2], fr[4]] : fr;
  for (const v of N.fiok) s += kor(x(c.d - V - v), y(f.polc + FIOK.sinY), 6, NAR, NAR);
  s += ['Furatok a szekrény oldalán, a lap elejétől:', `${egy.join(', ')} mm`, 'Furatok a fiókdobozon, a doboz elejétől:', `${N.fiok.join(', ')} mm (narancs pontok)`,
    ...(c.lift ? ['Az osztólap jobb oldalán, hogy a csavarok ne', `érjenek össze: ${fr[1] - V}, ${fr[3] - V} mm, és a ${fr[2] - V} melletti furat.`] : []),
    `A táblázat a sín középvonalát adja, ami ${FIOK.sinY} mm-re`, `van a polctól és ${FIOK.sinY - FIOK.alj} mm-re a fiókdoboz aljától.`, `A sín eleje ${V} mm-re van az oldallap elejétől,`, c.lift ? 'az osztólapon pont a lap elejénél.' : 'pont a fiók előlapja mögött.',
    `Oldalanként ${FIOK.sinHely} mm hely (a sín 12,7), a doboz ${sz(D.w)} mm.`].map((v, i) => tx(1960, 400 + P.length * 48 + i * 42, v, { m: 28, f: i === 1 || i === 3 ? 700 : 400, c: i === 1 || i === 3 ? NAR : '#26231f' })).join('');
  const S = L.filter(l => l.cab === c.n && l.fiok).map(l => [l.jel, l.nev, l.db, `${sz(l.h)} × ${sz(l.s)}${l.v < V ? ' × 3 HDF' : ' × 18'}`, l.elH === 2 ? 'mind a négy él' : l.elH ? 'felső él' : 'nincs']);
  s += tablazat(90, 1150, [130, 560, 90, 380, 260], ['Jel', 'Alkatrész', 'Db', 'Szabásméret', 'Élzárás'], S, { m: 30, h: 54, jobb: [2] });
  s += tablazat(90, 1190 + (S.length + 1) * 54 + 20, [1160, 260], ['Vasalat', 'Mennyiség'], fiokVasalat(c, be).map(([a, b, u]) => [a, `${b} ${u}`]), { m: 30, h: 54 });
  s += ['Így áll össze', `Az előlap kész mérete ${[...new Set(FI.map(q => `${sz(q.elo.w)} × ${sz(q.elo.h)}`))].join(' és ')} mm. A szabásméretből az élzáró le van vonva.`, `Fölötte ${FIOK.res} mm nyúlórés marad, ezért nem kell fogantyú.`, `Hézag oldalt ${FIOK.hezag} mm${c.lift ? `, a két oszlop között ${FIOK.kozep} mm` : ''}.`, `Az előlap eltakarja az alatta lévő polc élét${c.lift ? ' és az osztólapot' : ''}.`, 'A doboz oldalai közé kerül a belső eleje és hátulja, sarkonként 2 konfirmát csavarral.', 'Az alja alulról van felcsavarozva.', 'Az előlapot belülről 4 csavar fogja, ovális furattal igazítható.', `Egy fiók belül: ${sz(D.w - 2 * V)} × ${sin - 2 * V} × ${D.h} mm.`, '', 'Vásárlás előtt', `Strong StrongBall S5, ${sin} mm, cikkszám ${SIN[sin].kod}, teljes kihúzású, ${SIN[sin].kg} kg.`, 'Más sínnél a doboz szélességét és a furatokat ellenőrizni kell.', 'A szekrényt a falhoz kell rögzíteni, mert a kihúzott fiókok előrebillenthetik.'].map((v, i) => tx(1600, 1150 + i * 50, v, { m: 29, f: [0, 10].includes(i) ? 700 : 400 })).join('');
  return lap(`Fiókok, ${c.n}. szekrény`, `${FI.length} db belecsúszó fiók az alsó korpuszban`, s);
}

const EGYEZTET = ['Az akasztólift helyigénye és furatai a megvett lift adatlapja szerint. A modellben a rúd 40 mm-rel lejjebb került, így fölötte kb. 64 mm marad.', 'A fióksín Strong StrongBall S5. Más típusnál a furatok és a doboz szélessége változhat. A spotok furata a megvett típus szerint.', 'A 6–9. sor és az átjáró ráhagyás nélkül jön ki: a falméretnek pontosnak kell lennie.', 'A 6–8. szekrény 417, 417 és 416 mm széles, a sor összhossza változatlan.', 'A lapszabász a listában szabásméretet kap. Az élzárót ne vonja le még egyszer.', 'A 2. szekrény jobb oldalán a 3-as előtt 250 mm látszik. Oda igény szerint helyben kerül élfólia.'];
// A hátfal öt laptípusa az ágy felől nézve, a megrendelő terve szerint
function hatfalLap(be) {
  const k = .52, X = 170, B = 1800, x = z => X + (3000 - z) * k, y = v => B - v * k, A = M.ATJARO; let s = tx(X, 260, 'Összeállítás, az ágy felől nézve', { f: 700 });
  s += rc(x(3000), y(2740), 400 * k, 2640 * k, { k: '#ececec', v: 2 }) + tx(x(2800), y(1400), '5. oldala', { a: 'middle', m: 28 }) + tx(x((A.z0 + A.z1) / 2), y(1050), 'Átjáró', { a: 'middle' });
  for (const l of M.HATFAL) for (const [z, v] of l.hely) s += rc(x(z + l.w), y(v + l.m), l.w * k, l.m * k, { k: '#e8effa' }) + tx(x(z + l.w / 2), y(v + l.m / 2) + 12, l.jel, { a: 'middle', f: 700 });
  s += vo(x(3000), y(0), x(0), y(0), { v: 2 }) + mv([3000, 2600, 1820, 5, 0].map(z => [x(z), z]), B + 60, 1, 24) + mv([[x(3000), 3000], [x(0), 0]], B + 130, 1) + mv([3000, 2600, 1195, 5].map(z => [x(z), z]), y(2840) - 4, 0, 24);
  s += mf([[y(0), 0], [y(1150), 1150]], x(0) + 60) + mf([[y(1155), 1155], [y(2100), 2100], [y(2835), 2835]], x(0) + 60) + mf([[y(0), 0], [y(2840), 2840]], x(0) + 130) + mf([[y(5), 5], [y(100), 100]], x(3000) - 68, 24) + mf([[y(2740), 2740], [y(2835), 2835]], x(3000) - 68, 24);
  M.HATFAL.forEach((l, i) => {
    const q = .235, W = l.w * q, H = l.m * q, X0 = 1960 + i % 2 * 480, Y0 = 330 + Math.floor(i / 2) * 390, e = l.el, c = o => ({ c: e === o ? KEK : '#26231f', v: e === o ? 12 : 3 });
    s += tx(X0, Y0 - 35, `${l.jel}: ${l.hely.length} db`, { f: 700, m: 30 }) + vo(X0, Y0, X0 + W, Y0, c('fent')) + vo(X0, Y0 + H, X0 + W, Y0 + H, c('lent')) + vo(X0, Y0, X0, Y0 + H, c('bal')) + vo(X0 + W, Y0, X0 + W, Y0 + H, c('jobb')) + (H > 60 ? tx(X0 + W / 2, Y0 + H / 2 + 10, `${l.w} × ${l.m}`, { a: 'middle', m: 28 }) : tx(X0 + W + 30, Y0 + H / 2 + 10, `${l.w} × ${l.m}`, { m: 28 }));
  });
  s += ['Kék vonal: élzárt él. Hézag felül, a jobb falnál, a 03 és 04 között és', 'az alsó 05 alatt 5 mm.', 'A 03 és 04 együtt az 5 mm hézaggal 2100 mm, a méretek kijönnek.', `Az élzáró (${sz(be.el)} mm) a méretre rákerül, a hézagok ezt felveszik.`, 'Az 5. szekrény legfelső tetőlapjának sarkán 150 × 18 mm kivágás kell,', 'mert a 01-es lap ott fut.', 'Rögzítés a 6–9. korpusz hátsó éleibe, szekrényenként 12 konfirmát', 'csavarral, a lamellás falpanel felrakása előtt.'].map((v, i) => tx(1960, 1400 + i * 46, v, { m: 27 })).join('');
  return lap('Hátfal bútorlapból', '18 mm-es fehér bútorlap, a Hátfal bútorlapból v02 gyártmányterv szerint', s);
}

// n = 0: teljes terv; n = 'hatfal': csak a hátfal; n: egyetlen lap az adott szekrényről; fiok: egyetlen lap a szekrény fiókjairól
export function rajzlapok(be, n = 0, fiok = false) {
  const L = lapok(be), o = osszeg(L), O = [];
  if (n === 'hatfal') O.push(hatfalLap(be));
  if (!n) {
    O.push(lap('Gardróbszoba, gyártmányterv', 'Kilenc szekrény, hátfal és takarólap', tablazat(90, 330, [900, 420], ['Összesítő', ''], [['Fehér bútorlap, 18 mm', `${sz(o.lap)} m²`], ['Fehér HDF, 3 mm', `${sz(o.hdf)} m²`], [`Becsült tábla, ${TABLA.join(' × ')} mm, 20% hulladékkal`, `${o.tabla} db`], [`Élzáró, ${sz(be.el)} mm, 10% ráhagyással`, `${Math.ceil(o.el * 1.1)} m`], ['Levágandó darab', `${o.db} db`]], { m: 34, h: 62 })
      + tablazat(1560, 330, [960, 300], ['Vasalat összesen', 'Mennyiség'], vasalat(be), { m: 30, h: 50 }) + tx(90, 1370, 'Szabás előtt tisztázni kell', { m: 34, f: 700 }) + EGYEZTET.map((v, i) => tx(90, 1435 + i * 54, `${i + 1}. ${v}`, { m: 30 })).join('')));
    for (let i = 0; i < L.length; i += 34) O.push(lap('Szabásjegyzék', `A méretek szabásméretek, a ${sz(be.el)} mm-es élzáró rájuk kerül. Szálirány nincs, a lap fehér.`, tablazat(90, 270, [140, 330, 900, 110, 420, 420, 400], ['Jel', 'Hely', 'Alkatrész', 'Db', 'Szabásméret', 'Élzárás', 'Anyag'], L.slice(i, i + 34).map(l => [l.jel, l.hol, l.nev, l.db, `${sz(l.h)} × ${sz(l.s)}`, elSz(l), l.anyag + ' mm']), { jobb: [3], m: 29, h: 49 })
      + L.slice(i, i + 34).filter(l => l.megj).map((l, q) => tx(90, 1995 + q * 34, `${l.jel}: ${l.megj}.`, { m: 28 })).join('')));
  }
  for (const c of SZEKRENYEK) if (!n || c.n === n) { if (!fiok) O.push(szekrenyLap(c, L, be)); if (vanFiok(be, c) && (fiok || !n)) O.push(fiokLap(c, be, L)); }
  if (!n) O.push(hatfalLap(be));
  return O.map((l, i) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PW} ${PH}" font-family="Avenir Next,Segoe UI,Helvetica,Arial,sans-serif" fill="none"><rect width="${PW}" height="${PH}" fill="#fff"/>${l.svg}${tx(90, 2050, 'Méretek mm-ben.', { m: 26, c: '#6b655c' })}${O.length > 1 ? tx(2880, 2050, `${i + 1} / ${O.length}`, { m: 26, a: 'end', c: '#6b655c' }) : ''}</svg>`);
}

// kézzel összerakott PDF, oldalanként egy JPEG képpel
export async function pdf(S) {
  const W = 2970, H = 2100, kepek = [];
  for (const s of S) {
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
