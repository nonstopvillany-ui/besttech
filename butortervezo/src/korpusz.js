// Egy bútor lapjai a befoglaló méretből és a belső felosztásból. Helyi tengelyek: x balról jobbra, y fel, z a faltól előre. p.a, p.b: a lap két sarka (kész méret, mm); p.el: élzárt élek [tengely, irány]; p.r: a szálirány tengelye.
import { FOGOK, SZIN, vanFront } from './terv.js';
export const LAP = 18, HATLAP = 4, SINEK = [250, 300, 350, 400, 450, 500, 550, 600];
export const pantDb = h => h <= 900 ? 2 : h <= 1600 ? 3 : h <= 2100 ? 4 : 5;
export const szinKulcs = (t, b, p) => p.anyag === 'front' ? b.front || t.alap.front : b.korpusz || t.alap.korpusz;
export const NEVEK = { ures: 'üres', polc: 'polcok', fiok: 'fiókok', rud: 'ruharúd' };

// n rész kiosztása: a megadott méretek maradnak, a többi egyenlően osztozik
export function kioszt(teljes, a) { const fix = a.reduce((s, v) => s + (v || 0), 0), sz = a.filter(v => !v).length; return { m: a.map(v => v || (sz ? (teljes - fix) / sz : 0)), jo: sz ? teljes - fix >= 40 * sz : Math.abs(teljes - fix) < .5, tobb: teljes - fix }; }
const fmLista = c => { const L = String(c.fm || '').split(/[,;]+/).map(s => +s.trim() || null); return Array.from({ length: c.db || 1 }, (_, i) => L[i] || null); };

export function epit(b, A) {
  const al = [], mozgo = [], cella = [], gond = [], vas = [], fr = vanFront(b.b), H = b.mag - (b.munka || 0), y0 = b.lab || 0, zh = b.hat ? HATLAP : 0, ze = b.mely - (fr ? LAP + 2 : 0), e = A.el;
  const lap = (nev, a, z, anyag, el, r, o = {}) => { al.push({ nev, a, b: z, anyag, el, r, ...o }); return al.at(-1); };
  lap('Bal oldallap', [0, y0, zh], [LAP, H, ze], 'lap', [[2, 1]], 1, { cs: 'Oldallap' }); lap('Jobb oldallap', [b.sz - LAP, y0, zh], [b.sz, H, ze], 'lap', [[2, 1]], 1, { cs: 'Oldallap' });
  lap('Fenéklap', [LAP, y0, zh], [b.sz - LAP, y0 + LAP, ze], 'lap', [[2, 1]], 0); lap('Tetőlap', [LAP, H - LAP, zh], [b.sz - LAP, H, ze], 'lap', [[2, 1]], 0);
  if (b.hat) lap('Hátlap', [1, y0 + 1, 0], [b.sz - 1, H - 1, HATLAP], 'hat', [], 1);
  if (b.munka) lap('Munkalap', [0, H, 0], [b.sz, b.mag, b.mely + 20], 'munka', [[2, 1]], 0, { va: b.munka });
  if (y0 >= 30 && !b.y) { lap('Lábazat', [0, 0, ze - 50 - LAP], [b.sz, y0, ze - 50], 'lap', [], 0); const n = b.sz > 900 ? 6 : 4; vas.push(['Állítható bútorláb', n, `${y0} mm magas`]); }
  if (b.y > 0) vas.push(['Szekrényakasztó sínnel', 2, 'fali szekrényhez']);
  const fogo = (id, [x0, x1], [f0, f1], fajta) => { const L = FOGOK[A.fogo][1]; if (!L) { vas.push(['Nyomásra nyitó', 1, 'frontonként egy']); return; }
    vas.push(['Fogantyú', 1, FOGOK[A.fogo][0].toLowerCase()]); const gomb = A.fogo === 'gomb', z0 = b.mely, fekvo = fajta === 'fiok' || fajta === 'fel'; let a, z; const w = gomb ? 30 : 12, l = Math.min(L, (fekvo ? x1 - x0 : f1 - f0) - 20);
    if (fekvo) { const c = (x0 + x1) / 2, m = fajta === 'fel' ? f0 + 40 : f1 - f0 < 200 ? (f0 + f1) / 2 : f1 - 50; a = [c - l / 2, m - w / 2]; z = [c + l / 2, m + w / 2]; }
    else { const abs = (b.y || 0), c = fajta === 'bal' ? x1 - 40 : x0 + 40, fent = abs + (f0 + f1) / 2 > 1450, m = f1 - f0 > 1400 && !fent ? Math.min(f1 - l / 2 - 40, Math.max(f0 + l / 2 + 40, 1050 - abs)) : fent ? f0 + l / 2 + 40 : f1 - l / 2 - 40; a = [c - w / 2, m - l / 2]; z = [c + w / 2, m + l / 2]; }
    al.push({ nev: 'Fogantyú', a: [...a, z0], b: [...z, z0 + 30], anyag: 'fem', el: [], mozgo: id }); };
  const korbe = [[0, 1], [0, -1], [1, 1], [1, -1]], R = A.res;
  // egy ajtó a front területén
  const ajto = (u, F, belso) => { const L = belso === 'dupla' ? [['bal', F.x0, (F.x0 + F.x1) / 2], ['jobb', (F.x0 + F.x1) / 2, F.x1]] : [[belso, F.x0, F.x1]];
    for (const [t, x0, x1] of L) { const id = `${u}-${t}`, w = x1 - x0 - 2 * R, h = F.y1 - F.y0 - 2 * R; if (w < 100 || h < 100) { gond.push('túl kicsi hely egy ajtónak'); continue; } lap('Ajtó', [x0 + R, F.y0 + R, b.mely - LAP], [x1 - R, F.y1 - R, b.mely], 'front', korbe, 1, { mozgo: id, front: 1, pant: t });
      mozgo.push({ id, t: 'ajto', tol: t, x: t === 'bal' ? x0 + R : x1 - R, y: F.y1 - R, z: b.mely - LAP }); fogo(id, [x0 + R, x1 - R], [F.y0 + R, F.y1 - R], t);
      if (t === 'fel') vas.push(['Felnyíló vasalat', 1, `pár, ${Math.round(h)} mm magas ajtóhoz`], ['Kivetőpánt', pantDb(w), `${Math.round(w)} mm széles felnyíló ajtóhoz`]); else vas.push(['Kivetőpánt', pantDb(h), `${pantDb(h)} db ajtónként, ${Math.round(h)} mm magas ajtóhoz`]);
      if (w > 600 && t !== 'fel') gond.push(`${Math.round(w)} mm széles ajtó: 600 mm fölött két ajtó javasolt`); if (h > 2750) gond.push(`${Math.round(h)} mm magas ajtó: nem fér ki a 2800 mm-es táblából`); } };
  // r: a nyílás (belső méret); F: a front területe a lapok közepéig, a szélen a külső élig; m: ajtó mögött van-e
  const jar = (c, r, F, ut, m) => {
    const u = ut.join('.') || 'g'; if (c.ajto && !m) { ajto(u, F, c.ajto); m = true; }
    if (c.o) {
      const v = c.o === 'v', n = c.gy.length, T = (v ? r.x1 - r.x0 : r.y1 - r.y0) - (n - 1) * LAP, k = kioszt(T, c.a); if (!k.jo) gond.push(k.tobb < 0 ? `a beírt belső méretek ${Math.round(-k.tobb)} mm-rel többek, mint amennyi hely van` : 'a belső méretek összege nem adja ki a teljes méretet'); const M = k.jo ? k.m : c.a.map(() => T / n); let p = v ? r.x0 : r.y1;
      c.gy.forEach((g, i) => { const w = M[i], ve = i === n - 1; if (v) { const q = { ...r, x0: p, x1: p + w }; jar(g, q, { ...F, x0: i ? p - LAP / 2 : F.x0, x1: ve ? F.x1 : p + w + LAP / 2 }, [...ut, i], m); p += w; if (!ve) { lap('Osztólap', [p, r.y0, zh], [p + LAP, r.y1, ze], 'lap', [[2, 1]], 1); p += LAP; } } else { const q = { ...r, y1: p, y0: p - w }; jar(g, q, { ...F, y1: i ? p + LAP / 2 : F.y1, y0: ve ? F.y0 : p - w - LAP / 2 }, [...ut, i], m); p -= w; if (!ve) { lap('Fix polc', [r.x0, p - LAP, zh], [r.x1, p, ze], 'lap', [[2, 1]], 0); p -= LAP; } } }); return;
    }
    cella.push({ ut, r, m, c }); const w = r.x1 - r.x0, h = r.y1 - r.y0;
    if (c.t === 'polc') { const n = c.db || 1, k = (h - n * LAP) / (n + 1); if (k < 60) gond.push('túl sok polc van egy rekeszben'); else for (let i = 1; i <= n; i++) { const y = r.y0 + i * k + (i - 1) * LAP; lap('Polc', [r.x0 + 1, y, zh], [r.x1 - 1, y + LAP, ze - 10], 'lap', [[2, 1]], 0); } if (k >= 60) vas.push(['Polctartó', n * 4, 'polconként 4 db']); if (w > 900) gond.push(`${Math.round(w)} mm széles polc behajolhat: 900 mm fölött középső osztó vagy vastagabb lap javasolt`); }
    if (c.t === 'rud') { const y = r.y1 - 60, z = (zh + ze) / 2; al.push({ nev: 'Ruharúd', a: [r.x0, y - 15, z - 8], b: [r.x1, y + 15, z + 8], anyag: 'fem', el: [] }); vas.push(['Ruharúd', 1, `${Math.round(w)} mm, két tartóval`]); if (ze - zh < 500) gond.push('a ruharúdhoz kevés a mélység, vállfának legalább 500 mm belül kell'); if (h < 900) gond.push('a ruharúd alatt 900 mm-nél kevesebb a hely'); }
    if (c.t === 'fiok') {
      const n = c.db || 1, G = m ? { x0: r.x0, x1: r.x1, y0: r.y0, y1: r.y1 } : F, k = kioszt(G.y1 - G.y0, fmLista(c)); if (!k.jo) gond.push('a beírt fiókmagasságok nem férnek el'); const M = k.jo ? k.m : fmLista(c).map(() => (G.y1 - G.y0) / n); let p = G.y1; const fz = m ? ze - 8 : b.mely, hossz = SINEK.filter(s => s <= (m ? ze - 8 - LAP : ze) - zh - A.hatul).at(-1), s = A.sin;
      if (!hossz) { gond.push('túl sekély a bútor a fiókhoz: a legrövidebb sín 250 mm'); return; } if (w < 2 * s + 2 * LAP + 100) { gond.push('túl keskeny rekesz a fiókhoz'); return; } if (w > 1000) gond.push(`${Math.round(w)} mm széles fiók: 1000 mm fölött megerősített sín kell`); if (m) gond.push('fiók ajtó mögött: olyan pánt vagy betétlap kell, amellyel a nyitott ajtó nem lóg a fiók útjába');
      for (let i = 0; i < n; i++) {
        const f1 = p - R, f0 = p - M[i] + R; p -= M[i]; const a0 = Math.max(f0, r.y0) + 15, dh = Math.round(Math.min(250, Math.min(f1, r.y1) - a0 - 20)), id = `${u}-f${i}`; if (dh < 50 || f1 - f0 < 70) { gond.push('túl alacsony fiók'); continue; }
        const z1 = m ? ze - 8 - LAP : ze, z0 = z1 - hossz, x0 = r.x0 + s, x1 = r.x1 - s, o = { mozgo: id };
        lap(m ? 'Belső fiókelőlap' : 'Fiókelőlap', [G.x0 + R, f0, fz - LAP], [G.x1 - R, f1, fz], 'front', korbe, 1, { ...o, front: 1 }); lap('Fiók oldala', [x0, a0, z0], [x0 + LAP, a0 + dh, z1], 'lap', [[1, 1]], 2, o); lap('Fiók oldala', [x1 - LAP, a0, z0], [x1, a0 + dh, z1], 'lap', [[1, 1]], 2, o);
        lap('Fiók eleje és hátulja', [x0 + LAP, a0, z0], [x1 - LAP, a0 + dh, z0 + LAP], 'lap', [[1, 1]], 0, o); lap('Fiók eleje és hátulja', [x0 + LAP, a0, z1 - LAP], [x1 - LAP, a0 + dh, z1], 'lap', [[1, 1]], 0, o); lap('Fiók feneke', [x0, a0 - HATLAP, z0], [x1, a0, z1], 'hat', [], 0, o);
        mozgo.push({ id, t: 'fiok', ut: hossz * .8 }); vas.push(['Fióksín', 1, `pár, ${hossz} mm, teljes kihúzású, oldalanként ${s} mm hely`]); if (m) { vas.push(['Belső fiók: fogó vagy kivágás', 1, 'az előlapon']); } else fogo(id, [G.x0 + R, G.x1 - R], [f0, f1], 'fiok');
      }
    }
  };
  const belso = { x0: LAP, x1: b.sz - LAP, y0: y0 + LAP, y1: H - LAP }; if (belso.x1 - belso.x0 < 60 || belso.y1 - belso.y0 < 60 || ze - zh < 60) gond.push('a méretek túl kicsik'); else jar(b.b, belso, { x0: 0, x1: b.sz, y0, y1: H }, [], false);
  if (H - y0 > 2750) gond.push(`${Math.round(H - y0)} mm magas oldallap: nem fér ki a 2800 mm-es táblából, két korpusz kell egymásra`); if (b.sz > 2780) gond.push('2780 mm-nél szélesebb: a fenék- és a tetőlap nem fér ki egy táblából'); if (b.sz - 2 > 2050 && H - y0 - 2 > 2050 && b.hat) gond.push('a hátlap nem fér ki egy táblából, toldani kell');
  return { al, mozgo, cella, vas: osszevon(vas), gond: [...new Set(gond)], e };
}
export function osszevon(V) { const m = new Map(); for (const [n, d, r] of V) { const k = n + '|' + r; m.set(k, (m.get(k) || 0) + d); } return [...m].map(([k, d]) => { const i = k.indexOf('|'); return [k.slice(0, i), d, k.slice(i + 1)]; }); }

// kész méret, élzárás és szabásméret laponként; famintánál a hossz a szálirány
export function meret(p, fas) { const d = p.a.map((v, i) => p.b[i] - v), T = d.indexOf(Math.min(...d)), M = [0, 1, 2].filter(i => i !== T).sort((x, y) => d[y] - d[x]), [h, s] = fas && M.includes(p.r) ? [p.r, M.find(i => i !== p.r)] : M, el = i => p.el.filter(q => q[0] === i).length; return { h: d[h], s: d[s], v: p.va || d[T], elH: el(s), elS: el(h), T, H: h, S: s }; }
export function lapok(t, B = t.butor) {
  const m = new Map(), e = t.alap.el; for (const b of B) for (const p of epit(b, t.alap).al) {
    if (p.anyag === 'fem') continue; const k = szinKulcs(t, b, p), [n, , fas] = SZIN[k], q = meret(p, fas), anyag = p.anyag === 'hat' ? `HDF hátlap, ${n.toLowerCase()}` : p.anyag === 'munka' ? 'Munkalap, dekor egyeztetendő' : `Bútorlap, ${n.toLowerCase()}`, f = p.anyag !== 'hat' && p.anyag !== 'munka' && !!fas || p.anyag === 'munka', r = v => Math.round(v * 10) / 10;
    const l = { nev: p.cs || p.nev, anyag, v: q.v, kh: r(q.h), ks: r(q.s), elH: q.elH, elS: q.elS, fas: f }, i = JSON.stringify(l), g = m.get(i); if (g) { g.db++; g.hol.set(b.nev, (g.hol.get(b.nev) || 0) + 1); g.p.push(p); } else m.set(i, { ...l, h: r(q.h - q.elS * e), s: r(q.s - q.elH * e), db: 1, hol: new Map([[b.nev, 1]]), p: [p] });
  }
  return [...m.values()].sort((a, b) => a.anyag.localeCompare(b.anyag, 'hu') || b.h - a.h || b.s - a.s).map((l, i) => ({ ...l, jel: String(i + 1).padStart(2, '0'), hol: [...l.hol].map(([n, d]) => d > 1 ? `${n} (${d} db)` : n).join(', '), megj: l.anyag.startsWith('Munkalap') ? 'a munkalap éle külön egyeztetendő' : '' }));
}
export const vasalat = (t, B = t.butor) => osszevon(B.flatMap(b => epit(b, t.alap).vas)).sort((a, b) => a[0].localeCompare(b[0], 'hu'));

const F = (o, gy, a, x = {}) => ({ o, gy, a: a || gy.map(() => null), ...x }), P = db => ({ t: 'polc', db }), Fi = (db, fm) => ({ t: 'fiok', db, ...(fm ? { fm } : {}) }), Ru = () => ({ t: 'rud' }), U = () => ({ t: 'ures' });
export const SABLON = [
  { nev: 'Gardróbszekrény', sz: 1000, mag: 2400, mely: 620, lab: 80, b: F('h', [F('v', [Ru(), P(4)]), Fi(2)], [null, 400]), utana: b => { b.b.gy[0].ajto = 'dupla'; } },
  { nev: 'Akasztós szekrény', sz: 800, mag: 2400, mely: 620, lab: 80, b: F('h', [P(1), Ru()], [400, null], { ajto: 'dupla' }) },
  { nev: 'Polcos szekrény', sz: 600, mag: 2100, mely: 400, lab: 80, b: { ...P(5), ajto: 'bal' } },
  { nev: 'Komód', sz: 1000, mag: 850, mely: 450, lab: 60, b: Fi(4) },
  { nev: 'Alsó szekrény', sz: 600, mag: 860, mely: 580, lab: 100, munka: 38, b: { ...P(1), ajto: 'bal' } },
  { nev: 'Alsó fiókos', sz: 600, mag: 860, mely: 580, lab: 100, munka: 38, b: Fi(3, '140') },
  { nev: 'Felső szekrény', sz: 600, mag: 700, mely: 350, y: 1450, lab: 0, b: { ...P(2), ajto: 'bal' } },
  { nev: 'Kamraszekrény', sz: 600, mag: 2200, mely: 580, lab: 100, b: F('h', [{ ...P(3), ajto: 'bal' }, Fi(3)], [null, 800]) },
  { nev: 'TV-szekrény', sz: 1800, mag: 450, mely: 400, lab: 0, y: 200, b: F('v', [Fi(1), U(), Fi(1)], [null, 600, null]) },
  { nev: 'Könyvespolc', sz: 900, mag: 2000, mely: 300, lab: 0, b: P(5) },
  { nev: 'Üres korpusz', sz: 800, mag: 800, mely: 500, lab: 0, b: U() },
];
