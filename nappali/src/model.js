// Nappali polc: sarokpolc fapallóból és zártszelvény keretekből, a műszaki rajz számozásával. Milliméter.
// Mindkét oldal a saját tengelyein: x a fal mentén, szemből nézve balról jobbra, y a padlótól, z a faltól a szoba felé.
export const OLDAL = { B: 'Bal oldal', J: 'Jobb oldal' };
export const ALAP = { bw: 1600, jw: 1200, mely: 400, km: 380, pv: 50, sz: 30, fv: 2, h: 2930, ablak: 2200, lab: 70, also: 700, kozep: 400, b13: 500, b17: 150, b7: 400, b1: 300, j15: 200, j4: 400, x2: 720, x17: 720, x8: 910, x24: 940, j5: 650, j11: 500, j22: 700 };
export const MEZO = [                                                       // [kulcs, felirat, legkisebb, legnagyobb, csoport]
  ['bw', 'Bal oldal szélessége', 1200, 2600, 0], ['jw', 'Jobb oldal szélessége', 800, 2400, 0], ['h', 'Fal magassága a kiugró faszegély aljáig', 2300, 4000, 0], ['ablak', 'Függöny távolsága a saroktól', 1200, 4000, 0], ['mely', 'Polcok mélysége', 250, 500, 0], ['km', 'Keretek mélysége', 230, 500, 0], ['pv', 'Palló vastagsága', 30, 60, 0], ['fv', 'Zártszelvény falvastagsága', 1.5, 3, 0],
  ['lab', 'Láb magassága', 50, 200, 1], ['also', 'Alsó sor (23–27.)', 300, 1000, 1], ['kozep', 'Második sor (19–22.)', 200, 700, 1], ['b13', 'Bal, 13. keret', 250, 900, 1], ['b17', 'Bal, 17. keret', 90, 600, 1], ['b7', 'Bal, 7. és 8. keret', 200, 700, 1], ['b1', 'Bal, legfelső sor (1–3.)', 150, 600, 1], ['j15', 'Jobb, 15. keret', 90, 600, 1], ['j4', 'Jobb, legfelső sor (4–6.)', 150, 700, 1],
  ['x2', 'Bal, 2. keret', 100, 2400, 2], ['x17', 'Bal, 17. és 20. keret', 100, 2400, 2], ['x8', 'Bal, 8. és 14. keret', 100, 2400, 2], ['x24', 'Bal, 24. keret', 100, 2400, 2], ['j5', 'Jobb, 5. keret', 100, 2200, 2], ['j11', 'Jobb, 11. és 15. keret', 100, 2200, 2], ['j22', 'Jobb, 22. keret', 100, 2200, 2]];
export const CSOPORT = ['Fő méretek', 'Keretek magassága', 'Belső keretek helye az oldal bal szélétől (a rajzon becsült)'];
export const LAMELLA = { sz: 28, koz: 12, v: 21, filc: 9 }, SZAL = 6000, VAGAS = 3;
export const FUR = { fent: [60, 60], lent: [110, 110] };                   // csavarfuratok a keret felső és alsó szárában, a hátsó és az elülső végtől; eltolva, mert egy polcba két keret is fogódzhat
export const NYITHATO = [[10, 7], [4, 3], [26, 0]];                         // [keret, a másik oldal polclapja, amelyikhez az elülső szár rögzíthető]
// laposvas rács egy rekeszben: ferde (5 cm vas, 5 cm hézag, 30°) vagy függőleges (egyenlő hézagokkal a teljes szélességben), talpakkal egy darabba hegesztve
export const LAPOS = { sz: 50, koz: 50, v: 5, talp: 40, fok: 30 }, VASS = 7.85e-6;
// [szám, oldal, bal széle, jobb széle, felső, alsó, lépcsős polclap, a lépcső alatti keret, irány]; u a rekesz nyitott szélétől mér, a lépcső felé
function racsot([n, k, a, b, f, l, p, q, d], polc, keret, M, { mod, elol }, gond) {
  const [F, A, P] = [f, l, p].map(i => polc.find(x => x.n === i)), Q = keret.find(x => x.n === q), y1 = F.y0, y0 = A.y1, ys = P.y1, v = LAPOS.v, ferde = mod !== 'fugg', rad = ferde ? LAPOS.fok * Math.PI / 180 : 0, tg = Math.tan(rad), w = LAPOS.sz / Math.cos(rad), szel = b - a, us = d > 0 ? P.x0 - a : b - P.x1, al = (u, y) => u + (y1 - y) * tg;
  let T = [], koz = LAPOS.koz; const nem = () => { gond.push(`A(z) ${f}. polclap alá ezekkel a méretekkel nem fér be a laposvas rács.`); return null; }; if (us <= 0 || us >= szel || y1 - ys <= 60) return nem();
  if (ferde) {   // úgy tolja el a sort, hogy minden vas vége egyetlen felületre essen, és a legtöbb férjen be
    const hova = t => al(t + w, y0) <= us - 1 ? 'lent' : al(t, ys) >= us + 1 ? 'lepcso' : al(t, y0) >= us + 1 && al(t + w, ys - M.pv) <= us ? 'keret' : '', lep = w * 2; let jo = null;
    for (let t0 = 0; t0 < lep; t0 += .5) { const L = []; for (let t = t0; al(t + w, ys) <= szel; t += lep) L.push([t, hova(t)]); if (!L.length) continue; const rossz = L.filter(q => !q[1]).length, pont = L.length - rossz * 2 - Math.abs(t0 - (szel - al(L.at(-1)[0] + w, ys))) / 1e4; if (!jo || pont > jo.pont) jo = { pont, L, rossz }; }
    if (!jo || jo.L.length === jo.rossz) return nem(); if (jo.rossz) gond.push(`A(z) ${f}. polclap alatt ${jo.rossz} ferde laposvas a lépcső sarkára esne, ezért kimaradt. A keretek helyének kis módosítása segít.`); T = jo.L.filter(q => q[1]);
  } else {       // a két szélen is ugyanakkora hézag marad; ami a lépcső széle fölé ér, az a lépcsőn áll
    let jo = null; for (let db = 1; db * w < szel; db++) { const h = (szel - db * w) / (db + 1), L = Array.from({ length: db }, (_, i) => { const t = h + i * (w + h); return [t, t + w > us ? 'lepcso' : 'lent']; }), rossz = L.some(([t]) => t < us && t + w > us && t + w - us < 20), pont = -Math.abs(h - LAPOS.koz) - (rossz ? 25 : 0); if (!jo || pont > jo.pont) jo = { pont, L, h }; } T = jo.L; koz = jo.h;
  }
  const X = u => d > 0 ? a + u : b - u, zt = elol ? [M.km - LAPOS.talp, M.km] : [0, LAPOS.talp], zv = elol ? [M.km - 12.5, M.km - 7.5] : [7.5, 12.5], R = { n, k, a, b, y0, y1, ys, d, f, l, p, q, zt, zv, ferde, koz, sav: [], talp: [] }, U = { fent: [], lent: [], lepcso: [], keret: [] };
  for (const [t, h] of T) {
    const yt = y1 - v, J = t + w; let G; if (h === 'keret') { const m = e => y1 - (us - v - e) / tg; G = [[us - v, m(J)], [us - v, m(t)]]; U.keret.push(m(J), m(t)); } else { const yb = (h === 'lent' ? y0 : ys) + v; G = [[al(J, yb), yb], [al(t, yb), yb]]; U[h].push(G[0][0], G[1][0]); }
    U.fent.push(al(t, yt), al(J, yt)); const pts = [[al(t, yt), yt], [al(J, yt), yt], ...G], m = pts.map(([u, y]) => u * Math.sin(rad) - y * Math.cos(rad)); R.sav.push({ hova: h, hossz: Math.round(Math.max(...m) - Math.min(...m)), P: pts.map(([u, y]) => [X(u), y]) });
  }
  R.sav.sort((p, q) => p.P[0][0] - q.P[0][0]);
  for (const [h, y, le, fo] of [['fent', y1 - v, 0, szel], ['lent', y0, 0, us], ['lepcso', ys, us, szel]]) if (U[h].length) { const u0 = Math.max(le, Math.min(...U[h]) - 20), u1 = Math.min(fo, Math.max(...U[h]) + 20), x = [X(u0), X(u1)].sort((p, q) => p - q); R.talp.push({ h, hossz: Math.round(u1 - u0), csavar: Math.max(2, Math.round((u1 - u0) / 220) + 1), a: [x[0], y, zt[0]], b: [x[1], y + v, zt[1]] }); }
  if (U.keret.length) { const g0 = Math.max(Q.y0, Math.min(...U.keret) - 20), g1 = Math.min(Q.y1, Math.max(...U.keret) + 20), x = [X(us - v), X(us)].sort((p, q) => p - q), z = elol ? [M.km - M.sz, M.km] : [0, M.sz]; R.talp.push({ h: 'keret', hossz: Math.round(g1 - g0), csavar: 2, a: [x[0], g0, z[0]], b: [x[1], g1, z[1]] }); }
  return R;
}
export function epit(m = ALAP, sarok = 'bal', vanPanel = true, vanLed = true, ledMind = false, nyitott = [10], racsok = { mod: 'ferde' }) {   // sarok: melyik oldal megy be a sarokba, a másik annak az elejéhez ér
  const M = { ...ALAP, ...m }, polc = [], keret = [], panel = [], led = [], gond = [], T = M.pv, S = M.sz;
  const P = (n, k, x0, x1, y0) => { polc.push({ n, k, x0, x1, y0, y1: y0 + T }); return y0 + T; }, K = (n, k, x, y0, h, lab) => keret.push({ n, k, x, y0, y1: y0 + h, h, lab: !!lab });
  const b = M.bw, j = M.jw, bv = b - S, jv = j - S; let y;
  // közös alsó rész
  const y12 = M.lab, y23 = P(12, 'B', 0, b, y12); P(13, 'J', 0, j, y12); const y10 = y23 + M.also, y19 = P(10, 'B', 0, b, y10); P(11, 'J', 0, j, y10); const y9 = y19 + M.kozep;
  for (const [n, x] of [[28, 0], [29, M.x24], [30, bv]]) K(n, 'B', x, 0, M.lab, 1); K(31, 'J', 0, 0, M.lab, 1); K(32, 'J', jv, 0, M.lab, 1);
  for (const [n, x] of [[23, 0], [24, M.x24], [25, bv]]) K(n, 'B', x, y23, M.also); K(26, 'J', 0, y23, M.also); K(27, 'J', jv, y23, M.also);
  // bal oldal
  const y13 = P(9, 'B', 0, M.x17 + S, y9), y5 = y13 + M.b13, y7 = y13 + M.b17, y14 = P(7, 'B', M.x17, b, y7), y3 = P(5, 'B', 0, M.x8 + S, y5) + M.b7, y1 = P(3, 'B', 0, b, y3), yt = y1 + M.b1, teto = P(1, 'B', 0, b, yt);
  K(19, 'B', 0, y19, M.kozep); K(20, 'B', M.x17, y19, M.kozep); K(18, 'B', bv, y19, y7 - y19); K(13, 'B', 0, y13, M.b13); K(17, 'B', M.x17, y13, M.b17); K(14, 'B', M.x8, y14, y5 - y14); K(9, 'B', bv, y14, y3 - y14); K(7, 'B', 0, y5 + T, M.b7); K(8, 'B', M.x8, y5 + T, M.b7); K(1, 'B', 0, y1, M.b1); K(2, 'B', M.x2, y1, M.b1); K(3, 'B', bv, y1, M.b1);
  // jobb oldal, a teteje a bal oldalhoz igazodik
  const j8 = P(8, 'J', 0, M.j22 + S, y9), j6 = j8 + M.j15, j11 = P(6, 'J', M.j11, j, j6), jt = teto - T, j4 = jt - M.j4 - T, jk = P(4, 'J', 0, j, j4); P(2, 'J', 0, j, jt);
  K(21, 'J', 0, y19, M.kozep); K(22, 'J', M.j22, y19, M.kozep); K(16, 'J', jv, y19, j6 - y19); K(10, 'J', 0, j8, j4 - j8); K(15, 'J', M.j11, j8, M.j15); K(11, 'J', M.j11, j11, j4 - j11); K(12, 'J', jv, j11, j4 - j11); K(4, 'J', 0, jk, M.j4); K(5, 'J', M.j5, jk, M.j4); K(6, 'J', jv, jk, M.j4);
  polc.sort((p, q) => p.n - q.n); keret.sort((p, q) => p.n - q.n);
  // melyik keret melyik polcon áll és melyiket tartja
  const er = (k, y) => p => p.k === k.k && Math.abs(y(p)) < .5 && p.x0 < k.x + S - .5 && p.x1 > k.x + .5;
  for (const k of keret) { k.alatt = polc.find(er(k, p => p.y1 - k.y0))?.n || 0; k.felett = polc.find(er(k, p => p.y0 - k.y1))?.n || 0; }
  // nyitható szakaszok a belső sarokban: a keret elülső szára kimarad, vagy csak a szemben lévő polclap tetejéig ér, és oldalról annak az élébe csavarozva a két oldal egymást tartja
  if (sarok === 'bal') for (const [n, l] of NYITHATO) { const q = keret.find(k => k.n === n), p = polc.find(p => p.n === l), r = p ? p.y1 - q.y0 : 0, jo = p && r >= T + S && r <= q.h; if (jo && (nyitott.includes(n) || n === 4 && nyitott.includes(10))) { q.oldal = r - T / 2; q.oldalP = l; } if (nyitott.includes(n) && (!p || jo && r <= q.h - 60)) q.nyit = r; }
  // lamellás hátlap a látványterv négy rekeszében
  const R = [[1, 'B', M.x8 + S, bv, y14, y3, 3], [2, 'B', S, M.x17, y19, y9, 9], [3, 'J', M.j11 + S, jv, j11, j4, 4], [4, 'J', S, M.j22, y19, y9, 8]];
  for (const [n, k, x0, x1, y0, y1, p] of R) if (x1 - x0 > 120 && y1 - y0 > 120) { if (vanPanel) panel.push({ n, k, x0, x1, y0, y1 }); if (vanLed && !ledMind) led.push({ n, k, x0: x0 + 20, x1: x1 - 20, y: y1, z: 90, polc: p }); }
  // vagy minden polclap alatt végig, az alsók kivételével; a horony a csavarok (60 és 110 mm) között fut
  if (vanLed && ledMind) for (const p of polc) if (p.y0 > M.lab) led.push({ n: p.n, k: p.k, x0: p.x0 + S + 20, x1: p.x1 - S - 20, y: p.y0, z: 90, polc: p.n });
  const racs = racsok ? [[1, 'B', S, M.x8, 5, 9, 7, 17, 1], [2, 'J', M.j11 + S, jv, 6, 11, 8, 22, -1]].map(r => racsot(r, polc, keret, M, racsok, gond)).filter(Boolean) : [];
  // alkatrészek a 3D-hez és a rajzokhoz
  const al = [], uj = (k, nev, a, b, anyag, r, o) => al.push({ k, nev, a, b, anyag, r, ...o });
  for (const p of polc) for (const [i, c] of [[0, 0], [1, M.mely / 2]]) uj(p.k, `${p.n}. polclap`, [p.x0, p.y0, c], [p.x1, p.y1, c + M.mely / 2], 'fa', 0, { polc: p.n, i });
  for (const q of keret) { const o = { keret: q.n }, nev = `${q.n}. ${q.lab ? 'láb' : 'keret'}`, x = [q.x, q.x + S]; for (const z of q.nyit === 0 ? [0] : [0, M.km - S]) uj(q.k, nev, [x[0], q.y0, z], [x[1], z && q.nyit ? q.y0 + q.nyit : q.y1, z + S], 'fem', 1, o); for (const y of q.lab ? [q.y1 - S] : [q.y0, q.y1 - S]) uj(q.k, nev, [x[0], y, S], [x[1], y + S, q.nyit === 0 || q.nyit && y > q.y0 ? M.km : M.km - S], 'fem', 2, o); }
  for (const p of panel) { const w = p.x1 - p.x0, n = Math.max(2, Math.floor((w + LAMELLA.koz) / (LAMELLA.sz + LAMELLA.koz))), koz = (w - n * LAMELLA.sz) / (n - 1), nev = `${p.n}. lamellás panel`; p.db = n; uj(p.k, nev, [p.x0, p.y0, 0], [p.x1, p.y1, LAMELLA.filc], 'filc', 1, { panel: p.n }); for (let i = 0; i < n; i++) { const x = p.x0 + i * (LAMELLA.sz + koz); uj(p.k, nev, [x, p.y0, LAMELLA.filc], [x + LAMELLA.sz, p.y1, LAMELLA.v], 'lamella', 1, { panel: p.n }); } }
  for (const r of racs) { const o = { racs: r.n }, nev = `R${r.n} rács`; for (const t of r.talp) uj(r.k, nev, t.a, t.b, 'fem', 0, { ...o, kg: [0, 1, 2].reduce((m, i) => m * (t.b[i] - t.a[i]), VASS) }); for (const s of r.sav) { const x = s.P.map(p => p[0]), y = s.P.map(p => p[1]); uj(r.k, nev, [Math.min(...x), Math.min(...y), r.zv[0]], [Math.max(...x), Math.max(...y), r.zv[1]], 'fem', 1, { ...o, P: s.P, kg: s.hossz * LAPOS.sz * LAPOS.v * VASS }); } }
  for (const l of led) uj(l.k, `${l.n}. LED`, [l.x0, l.y - .8, l.z - 9], [l.x1, l.y, l.z + 9], 'led', 0, { led: l.n });
  // hely a sarokban: B jobb széle, J bal széle ennyire van a saroktól
  const hely = { B: sarok === 'bal' ? 0 : M.mely, J: sarok === 'bal' ? M.mely : 0 }, veg = { B: hely.B + b, J: hely.J + j };
  if (teto > M.h) gond.push(`A polc ${teto} mm magas, a kiugró faszegély alja viszont ${M.h} mm-en van: nem fér be alá.`); else if (teto > M.h - 15) gond.push('A polc teteje és a kiugró faszegély között 15 mm-nél kevesebb a hely, a legfelső polclapot nehéz lesz feltenni.');
  if (veg.B > M.ablak) gond.push(`A bal oldal ${veg.B - M.ablak} mm-rel belelóg a függönybe.`);
  if (M.km > M.mely) gond.push('A keretek kilógnak a polclapok alól.');
  for (const [a, x, w, s] of [[2, M.x2, b, 'bal'], [17, M.x17, b, 'bal'], [8, M.x8, b, 'bal'], [24, M.x24, b, 'bal'], [5, M.j5, j, 'jobb'], [11, M.j11, j, 'jobb'], [22, M.j22, j, 'jobb']]) if (x > w - 2 * S - 50) gond.push(`A(z) ${a}. keret kilóg a ${s} oldal széléről.`);
  for (const k of keret) { if (k.h < 2 * S + 15 && !k.lab) gond.push(`A(z) ${k.n}. keret csak ${k.h} mm magas, ez túl alacsony.`); if (!k.felett || !k.lab && !k.alatt) gond.push(`A(z) ${k.n}. keret nem ér polclaphoz.`); }
  const suly = { fem: vag({ keret, M }).fm * 4 * M.fv * (S - M.fv) * .00785 + al.reduce((s, p) => s + (p.kg || 0), 0), fa: polc.reduce((s, p) => s + (p.x1 - p.x0) * M.mely * T / 1e9, 0) * 700 };
  return { M, sarok, al, polc, keret, panel, led, racs, gond: [...new Set(gond)], hely, veg, teto, suly };
}
/* ---------- listák ---------- */
const lista = L => L.join(', ');
// a keretek méret szerint összevonva
export function tipusok(e) { const m = new Map(); for (const k of e.keret) { const i = `${k.h}|${k.lab}|${k.nyit ?? ''}|${k.oldal ?? ''}`; if (!m.has(i)) m.set(i, { h: k.h, lab: k.lab, nyit: k.nyit, oldal: k.oldal, n: [] }); const t = m.get(i); t.n.push(k.n); } return [...m.values()].sort((a, b) => a.h - b.h); }
// zártszelvény darabok: külső, teljes hossz, gérvágással
export function vag(e) { let D = [], v = 0; for (const t of tipusok({ keret: e.keret })) { if (t.nyit !== undefined) { D.push({ hossz: t.h, db: 1, mi: 'Hátsó szár, elöl nyitott keret', veg: 'mindkét vége 45°', n: t.n }, ...(t.nyit ? [{ hossz: t.nyit, db: 1, mi: 'Rövid elülső szár', veg: 'lent 45°, fent egyenes', n: t.n }] : []), { hossz: e.M.km, db: t.nyit ? 1 : 2, mi: t.nyit ? 'Felső kar, elöl nyitott keret' : 'Kar, elöl nyitott keret', veg: 'hátul 45°, elöl egyenes', n: t.n }); v += t.nyit ? 1 : 0; continue; } D.push({ hossz: t.h, db: 2 * t.n.length, mi: t.lab ? 'Láb szára' : 'Függőleges szár', veg: t.lab ? 'fent 45°, lent egyenes' : 'mindkét vége 45°', n: t.n }); v += (t.lab ? 1 : 2) * t.n.length; } D.push({ hossz: e.M.km, db: v, mi: 'Vízszintes szár', veg: 'mindkét vége 45°', n: [], ossz: true }); { const m = new Map(); for (const d of D) { const k = `${d.hossz}|${d.mi}|${d.veg}`, q = m.get(k); if (q) { q.db += d.db; q.n = [...q.n, ...d.n].sort((a, b) => a - b); } else m.set(k, { ...d }); } D = [...m.values()]; } D.sort((a, b) => b.hossz - a.hossz); return { D, fm: D.reduce((s, d) => s + d.hossz * d.db, 0) / 1000 }; }
// 6 m-es szálak kiosztása: a leghosszabbtól kezdve, mindig a legszűkebb szálba, ahová befér, vágásonként 3 mm-rel
const oszt = (D, szal) => { const B = []; for (const d of D) for (let i = 0; i < d.db; i++) { const w = d.hossz + VAGAS, h = B.filter(b => b.m >= w).sort((a, b) => a.m - b.m)[0] || (B.push({ m: szal, L: [] }), B.at(-1)); h.m -= w; h.L.push(d.hossz); } return B; };
export const szalak = e => oszt(vag(e).D, SZAL), PALLO = 4000;
export const pallok = e => oszt(e.polc.map(p => ({ hossz: p.x1 - p.x0, db: 2 })).sort((a, b) => b.hossz - a.hossz), PALLO);
// pallók: minden polclap két egymás mellé ragasztott darab
export function fa(e) { const s = e.M.mely / 2; return e.polc.map(p => ({ jel: String(p.n), nev: 'Polclap palló', anyag: `Fapalló, ${e.M.pv} × ${s} mm`, v: e.M.pv, h: p.x1 - p.x0, s, db: 2, elH: 0, elS: 0, hol: OLDAL[p.k], megj: `${s} mm széles darabok, párban ragasztva`, fas: true })); }
// laposvas darabok a rácsokhoz, az egyformák összevonva
export function lapos(e) { const m = new Map(), be = (nev, s, h, megj, n) => { const i = `${nev}|${s}|${h}|${megj}`; if (!m.has(i)) m.set(i, { nev, s, h, megj, db: 0, R: new Set() }); const d = m.get(i); d.db++; d.R.add(`R${n}`); }; for (const r of e.racs) { for (const s of r.sav) be('Rács vasa', LAPOS.sz, s.hossz, !r.ferde ? 'egyenes vágás' : s.hova === 'keret' ? `egyik vége ${LAPOS.fok}°, a másik ${90 - LAPOS.fok}°` : `mindkét vége ${LAPOS.fok}°, párhuzamos`, r.n); for (const t of r.talp) be('Rács talpa', t.h === 'keret' ? e.M.sz : LAPOS.talp, t.hossz, `egyenes vágás, ${t.csavar} db Ø6 furat`, r.n); } return [...m.values()].sort((a, b) => b.s - a.s || b.h - a.h).map((d, i) => ({ jel: `V${i + 1}`, nev: d.nev, anyag: `Laposvas, ${d.s} × ${LAPOS.v} mm`, v: LAPOS.v, h: d.h, s: d.s, db: d.db, elH: 0, elS: 0, hol: `${[...d.R].join(', ')} rács`, megj: d.megj })); }
export function fem(e) { return [...vag(e).D.map((d, i) => ({ jel: `Z${i + 1}`, nev: d.mi, anyag: `Zártszelvény, ${e.M.sz} × ${e.M.sz} × ${String(e.M.fv).replace('.', ',')} mm`, v: e.M.sz, h: d.hossz, s: e.M.sz, db: d.db, elH: 0, elS: 0, hol: !d.ossz ? `${lista(d.n)}. ${d.mi === 'Láb szára' ? 'láb' : 'keret'}` : 'minden keret és láb', megj: d.veg })), ...lapos(e)]; }
const racsCsavar = e => { const T = e.racs.flatMap(r => r.talp), db = L => L.reduce((s, t) => s + t.csavar, 0), f = db(T.filter(t => t.h !== 'keret')), k = db(T.filter(t => t.h === 'keret')); return [...(f ? [['Facsavar, 5 × 40 mm, süllyesztett', f, 'a rácsok talpain át a polclapokba']] : []), ...(k ? [['Szegecsanya és csavar, M5 × 16 mm', k, 'a rácsok oldalsó talpához, a keret szárába']] : [])]; };
export function vasalat(e) {
  const ny = e.keret.filter(k => k.nyit !== undefined), ol = e.keret.filter(k => k.oldal).length, teli = e.keret.filter(k => !k.lab).length, lab = e.keret.length - teli, ledH = e.led.reduce((s, l) => s + l.x1 - l.x0, 0), kapcs = osszekotes(e);
  return [['Facsavar, 6 × 70 mm, laposfejű', teli * 4 + lab * 2 + ol, 'a keretek alsó és felső szárán át a polclapokba'], ['Alátét, M6', teli * 4 + lab * 2 + ol, 'a facsavarok feje alá'], ...(kapcs.vas ? [['Lapos összekötő vas, kb. 100 × 40 mm', kapcs.vas * 2, `a sarokban az egy magasságban lévő polclapok alá, helyenként 2 db`], ['Facsavar, 5 × 40 mm', kapcs.vas * 8, 'az összekötő vasakhoz']] : []),
    ...[...new Set(lapos(e).map(l => l.anyag))].map(a => { const L = lapos(e).filter(l => l.anyag === a); return [a, L.reduce((s, l) => s + l.db, 0), `darab a rácsokhoz, összesen ${(L.reduce((s, l) => s + l.h * l.db, 0) / 1000).toFixed(2).replace('.', ',')} m`]; }), ...racsCsavar(e),
    ['Műanyag záródugó, 30 × 30 mm', lab * 2 + ny.length * 2, `a lábak alsó, nyitott végébe, filccel a padlóhoz${ny.length ? `; az elöl nyitott keretek (${ny.map(k => k.n).join(', ')}.) szabad végeibe 2-2 db` : ''}`], ...e.panel.map(p => [`Lamellás akusztikus falpanel, ${p.n}.`, 1, `${p.x1 - p.x0} × ${p.y1 - p.y0} mm, ${OLDAL[p.k].toLowerCase()}, ${LAMELLA.v} mm vastag`]), ...(e.led.length ? [...e.led.map((l, i) => [`LED-szalag süllyesztett profilban, ${i + 1}.`, 1, `${l.x1 - l.x0} mm, meleg fehér (3000 K), a(z) ${l.polc}. polclap aljába marva, 18 × 8 mm`]), ['LED-tápegység, 24 V', 1, `legalább ${Math.ceil(ledH / 1000 * 10 * 1.3 / 10) * 10} W, 10 W/m-es szalaghoz, összesen ${(ledH / 1000).toFixed(2).replace('.', ',')} m`]] : [])];
}
// egy magasságban végződő polclapok a két oldalon, ezeket a sarokban össze kell fogni
export function osszekotes(e) { const B = e.polc.filter(p => p.k === 'B' && p.x1 > e.M.bw - 1), J = e.polc.filter(p => p.k === 'J' && p.x0 < 1), par = B.flatMap(b => J.filter(j => Math.abs(j.y0 - b.y0) < .5).map(j => [b.n, j.n])); return { par, vas: par.length }; }
// összerakási sorrend egy oldalon: ami már áll, arra jön a következő keret, amelyik polcnak minden kerete megvan, az felkerül
export function sorrend(e, k) {
  const K = e.keret.filter(q => q.k === k), P = e.polc.filter(q => q.k === k), kesz = new Set(), van = new Set(), ki = [], also = P.find(p => K.some(q => q.lab && q.felett === p.n)); ki.push({ polc: [also.n], keret: K.filter(q => q.lab).map(q => q.n) }); kesz.add(also.n); for (const q of K) if (q.lab) van.add(q.n);
  for (let i = 0; i < 30; i++) { const U = K.filter(q => !van.has(q.n) && kesz.has(q.alatt)); if (U.length) { ki.push({ polc: [], keret: U.map(q => q.n) }); for (const q of U) van.add(q.n); } const N = P.filter(p => !kesz.has(p.n) && K.filter(q => q.felett === p.n).every(q => van.has(q.n))); for (const p of N) { for (const r of e.racs) if (r.k === k && r.f === p.n) ki.push({ polc: [], keret: [], racs: [r.n] }); ki.push({ polc: [p.n], keret: [] }); kesz.add(p.n); } if (!U.length && !N.length) break; }
  return ki;
}
// egy oldal saját tengelyeiből a szobáéba: a sarok az origó, a bal fal a z = 0 sík (x negatív), a jobb fal az x = 0 sík
export const vilag = (e, k, a, b) => k === 'B' ? [[a[0] - e.M.bw - e.hely.B, a[1], a[2]], [b[0] - e.M.bw - e.hely.B, b[1], b[2]]] : [[-b[2], a[1], a[0] + e.hely.J], [-a[2], b[1], b[0] + e.hely.J]];
// egyszerű dobozok a vonalas rajzokhoz: polclap egyben, keret szárai, panel egyben
export function dobozok(e, k) { const L = []; for (const p of e.polc) if (!k || p.k === k) L.push({ k: p.k, polc: p.n, jel: String(p.n), a: [p.x0, p.y0, 0], b: [p.x1, p.y1, e.M.mely], szin: '#c9a27c' }); for (const p of e.al) if (p.keret && (!k || p.k === k)) L.push({ k: p.k, keret: p.keret, jel: `${p.keret}.`, a: p.a, b: p.b, szin: '#6d6f72' }); for (const p of e.al) if (p.racs && (!k || p.k === k)) L.push({ k: p.k, racs: p.racs, jel: `R${p.racs}`, a: p.a, b: p.b, szin: '#6d6f72', ...(p.P ? { P: p.P.map(q => [...q, p.b[2]]) } : {}) }); for (const p of e.panel) if (!k || p.k === k) L.push({ k: p.k, panel: p.n, jel: `L${p.n}`, a: [p.x0, p.y0, 0], b: [p.x1, p.y1, LAMELLA.v], szin: '#e0b98d' }); return L; }
