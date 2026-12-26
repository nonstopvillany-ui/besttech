// Kötések és furatok a lapok elhelyezkedéséből: hol ér össze két lap, oda milyen csavar kerül, és az melyik lapon hová esik.
// Tiszta számítás, rajz nélkül. Egység: { lapok, pontok, kotes(P, Q, j) }. Helyi tengelyek szemből nézve: x balról jobbra, y fel, z hátulról előre, mm.
// lap: { id, jel, nev, a, b, fajta: 'lap' | 'hat' | 'lab' | 'sin' | 'egyeb', ra: takaró vagy burkoló, amelyet belülről rövid csavar fog; lapos: másik lapra fektetett lap, azt is rövid csavar fogja; polc; kesobb: nem a korpusszal együtt kerül fel }
// pont: { p, n: a felület kifelé mutató normálisa ([tengely, irány]), tip, szoveg }, például sínfurat, pánttalp, láb helye
export const CSAVAR = {
  konfirmat: { nev: 'Konfirmát 7 × 50', d: 7, veg: 5, mely: 35, szin: '#d95f02', leir: 'Ø7 átmenő furat a lapon, Ø5 × 35 mm a másik lap élébe' },
  tipli: { nev: 'Fatipli Ø8 × 30', d: 8, veg: 8, mely: 22, szin: '#1f49d6', leir: 'Ø8 × 11 mm a lap felületébe, Ø8 × 22 mm a másik lap élébe' },
  facsavar: { nev: 'Facsavar 5 × 60', d: 5, veg: 3, mely: 40, szin: '#d95f02', leir: 'Ø5 átmenő furat a lapon, Ø3 × 40 mm a másik lap élébe' },
  rovid: { nev: 'Facsavar 4 × 30', d: 4.5, veg: 2, mely: 10, szin: '#17803d', leir: 'Ø4,5 átmenő furat a belső lapon, a külsőbe csak jelölés, nem fúrható át' },
  polctarto: { nev: 'Polctartó Ø5', d: 5, veg: 0, mely: 10, szin: '#8a3ffc', leir: 'Ø5 × 10 mm a lap felületébe' },
  hat: { nev: 'Csavar 3 × 16', d: 3, veg: 0, mely: 12, szin: '#8a857b', leir: 'előfúrás nélkül, kb. 150 mm-enként körben' },
};
const E = .06, ker = v => Math.round(v * 10) / 10;
export const vastag = p => { const m = p.a.map((v, i) => p.b[i] - v); return m.indexOf(Math.min(...m)); };
const mm = (p, i) => p.b[i] - p.a[i];
// csavarok távolsága az érintkezés elejétől: a polc végén mindig kettő, 500 mm fölött három, 1000 fölött kb. 400 mm-enként
export function osztas(L, polc) {
  if (L < 45) return [L / 2]; if (L < 70) return [L * .65]; if (L < 130) return [20, L - 20]; const v = L < 220 ? 35 : 50, n = polc || L <= 500 ? 2 : L <= 1000 ? 3 : Math.ceil((L - 2 * v) / 400) + 1;
  return Array.from({ length: n }, (_, i) => v + (L - 2 * v) * i / (n - 1));
}
/* kötés: { P: az átfúrt lap, Q: amelyikbe a csavar belemegy, ax, s: P-ről Q felé mutató irány, tip, pontok: a két lap közös síkján } */
export function kotesek(u) {
  const T = u.lapok.filter(p => p.fajta === 'lap'), ki = [];
  const kozos = (P, Q, ax) => [0, 1, 2].filter(i => i !== ax).map(i => [i, Math.max(P.a[i], Q.a[i]), Math.min(P.b[i], Q.b[i])]);
  for (const P of T) for (const Q of T) {
    if (P === Q) continue; const t = vastag(P), q = vastag(Q);
    for (const s of [1, -1]) {
      const sik = s > 0 ? P.b[t] : P.a[t], res = s > 0 ? Q.a[t] - sik : sik - Q.b[t]; if (res < -E || res > 1.6) continue;
      const K = kozos(P, Q, t); if (K.some(([, a, b]) => b - a < 5)) continue;
      if (q === t) {                                          // lap lapon: a belső lapon át rövid csavar a külsőbe
        if (res > E || !(Q.ra || Q.lapos) || P.ra && Q.ra) continue; const j = { P, Q, ax: t, s, tip: 'rovid' }, r = u.kotes?.(P, Q, j); if (r === false) continue; Object.assign(j, r);
        if (!j.pontok) { const [h, k] = mm(Q, K[0][0]) >= mm(Q, K[1][0]) ? K : [K[1], K[0]], H = h[2] - h[1], n = Math.ceil((mm(Q, h[0]) - 100) / 400) + 1, B = k[2] - k[1], sor = j.egysor || B < 120 ? [(k[1] + k[2]) / 2] : [k[2] - 50, k[1] + 50], bent = T.concat(u.lapok.filter(l => l.fajta === 'sin')).filter(l => l !== P && l !== Q && Math.abs((s > 0 ? l.b[t] : l.a[t]) - (s > 0 ? P.a[t] : P.b[t])) < 1.6); j.pontok = [];
          for (const c of sor) for (let i = 0; i < n; i++) { const v0 = n < 2 ? (h[1] + h[2]) / 2 : h[1] + 50 + (H - 100) * i / (n - 1), rossz = v => bent.some(l => l.a[h[0]] - 22 < v && l.b[h[0]] + 22 > v && l.a[k[0]] - 5 < c && l.b[k[0]] + 5 > c); let v = v0; for (let d = 5; d < 200 && rossz(v); d += 5) v = !rossz(v0 + d) && v0 + d < h[2] - 25 ? v0 + d : v0 - d > h[1] + 25 ? v0 - d : v; const p = [0, 0, 0]; p[t] = sik; p[h[0]] = ker(v); p[k[0]] = c; j.pontok.push(p); } }
        ki.push(j); continue;
      }
      if (P.ra || Q.ra) continue; const j = { P, Q, ax: t, s, tip: res > E ? 'polctarto' : 'konfirmat' }, r = u.kotes?.(P, Q, j); if (r === false) continue; Object.assign(j, r);
      const [e] = K.filter(k => k[0] !== q), c = K.find(k => k[0] === q), kozep = (c[1] + c[2]) / 2, L = e[2] - e[1], elol = e[0] === 2;
      const pol = j.tip === 'polctarto', S = j.hely || (pol ? [50, L - 50] : j.db ? Array.from({ length: j.db }, (_, i) => j.db < 2 ? L / 2 : 50 + (L - 100) * i / (j.db - 1)) : osztas(L, Q.polc));   // elölről, alulról vagy balról mérve
      j.pontok = S.map(v => { const p = [0, 0, 0]; p[t] = sik; p[q] = pol ? c[1] - 2.5 : kozep; p[e[0]] = ker(elol ? e[2] - v : e[1] + v); return p; }); j.irany = e[0]; ki.push(j);
    }
  }
  // ha egy lap két oldalára ugyanoda esne csavar, a második oldal tiplit kap, 32 mm-rel eltolva
  for (const j of ki) if (j.tip === 'konfirmat') for (const k of ki) if (k !== j && k.P === j.P && k.s === -j.s && k.tip === 'konfirmat' && j.s > 0 && j.pontok.some(p => k.pontok.some(r => [0, 1, 2].every(i => i === j.ax || Math.abs(p[i] - r[i]) < 16)))) { j.tip = 'tipli'; const a = j.irany, L = j.pontok.map(p => p[a]), k0 = Math.min(...L), k1 = Math.max(...L); j.pontok = j.pontok.filter(p => p[a] === k0 || p[a] === k1).map(p => { const r = [...p]; r[a] += p[a] === k0 ? 32 : -32; return r; }); }
  return ki;
}
/* Egy lap furatai felületenként: Map(irány -> { furat, helyek, elfurat }). A koordináták a lap szélétől mérve jelennek meg. */
export function furatok(u, J = kotesek(u)) {
  const m = new Map(), ad = (l, s) => { const k = m.get(l) || m.set(l, { fel: { 1: { furat: [], hely: [] }, '-1': { furat: [], hely: [] } }, el: [] }).get(l); return s ? k.fel[s] : k; };
  for (const j of J) {
    const { P, Q, s, tip } = j, C = CSAVAR[tip], lapra = tip === 'rovid', f = ad(P, lapra ? -s : s);     // a takaró csavarját belülről kell fúrni
    for (const p of j.pontok) f.furat.push({ p, d: C.d, tip }); if (!lapra) f.hely.push({ Q, a: Q.a, b: Q.b, tip });
    if (!lapra && C.veg) for (const p of j.pontok) ad(Q).el.push({ p, ax: j.ax, s: -s, tip });
  }
  for (const q of u.pontok || []) { const l = u.lapok.find(l => (l.fajta === 'lap') && (!q.lap || q.lap === l.id) && vastag(l) === q.n[0] && Math.abs((q.n[1] > 0 ? l.b : l.a)[q.n[0]] - q.p[q.n[0]]) < .6 && [0, 1, 2].every(i => i === q.n[0] || q.p[i] > l.a[i] - .1 && q.p[i] < l.b[i] + .1)); if (l) ad(l, q.n[1]).furat.push({ ...q }); else (u.hiba ||= []).push(q); }
  return m;
}
// darabszámok: { konfirmat: 24, ... }; a hátlap csavarjai kb. 150 mm-enként
export function csavarok(u, J = kotesek(u)) {
  const o = {}; for (const j of J) o[j.tip] = (o[j.tip] || 0) + j.pontok.length;
  for (const l of u.lapok) if (l.fajta === 'hat') { const t = vastag(l), [a, b] = [0, 1, 2].filter(i => i !== t).map(i => mm(l, i)); o.hat = (o.hat || 0) + Math.ceil(2 * (a + b) / 150); }
  return o;
}
// Furatok, amelyek összeérnének: ugyanazon a lapon 12 mm-nél közelebb, vagy a lap szélétől 8 mm-en belül
export function ellenoriz(u, J = kotesek(u)) {
  const ki = []; for (const [l, f] of furatok(u, J)) {
    const t = vastag(l), O = [0, 1, 2].filter(i => i !== t), L = [...f.fel[1].furat, ...f.fel[-1].furat].filter(q => q.d);
    for (const s of [1, -1]) for (const q of f.fel[s].furat) if (q.tip === 'pant') for (const h of f.fel[s].hely) if (O.every(o => q.p[o] + (o === 1 ? 26 : 12) > h.a[o] && q.p[o] - (o === 1 ? 26 : 12) < h.b[o])) ki.push(`${l.jel || ''} ${l.nev}: a pánttalp a(z) ${h.Q.nev} helyén van, ${q.p.map(ker)}`);
    L.forEach((q, i) => { for (const r of L.slice(i + 1)) if (Math.hypot(...O.map(o => q.p[o] - r.p[o])) < 12) ki.push(`${l.jel || ''} ${l.nev}: két furat egymáson (${q.tip}, ${r.tip}) ${q.p.map(ker)}`); if (O.some(o => q.p[o] < l.a[o] + 7 || q.p[o] > l.b[o] - 7)) ki.push(`${l.jel || ''} ${l.nev}: furat a szélén (${q.tip}) ${q.p.map(ker)}`); });
  } return ki.concat((u.hiba || []).map(q => 'nincs hozzá lap: ' + q.tip + ' ' + q.p));
}
// Korpusz összerakási sorrendje: balról jobbra a függőleges lapok a hozzájuk érő polcokkal, majd a fenék, a tető, a hátlap és a takarók
export function korpuszLepesek(u) {
  const T = u.lapok.filter(p => p.fajta === 'lap' && !p.kesobb), ra = T.filter(p => p.ra), F = T.filter(p => !p.ra && vastag(p) === 0).sort((p, q) => p.a[0] - q.a[0]), V = T.filter(p => !p.ra && vastag(p) === 1), bal = F[0], jobb = F.at(-1), at = V.filter(p => p.a[0] < bal.b[0] - 1), bent = V.filter(p => !at.includes(p)), ki = [], ny = p => p.nev.toLowerCase().replace(/,.*/, '');
  const fenek = at.filter(p => p.a[1] < bal.a[1] + 1), teto = at.filter(p => !fenek.includes(p));
  if (bent.length) {
    const er = f => bent.filter(p => Math.abs(p.a[0] - f.b[0]) < 1.6); let P = er(bal); ki.push({ cim: 'Bal oldal és a hozzá érő lapok', uj: [bal, ...P], szoveg: ['Fektesd a munkaasztalra. Előbb csak kézzel húzd meg a csavarokat, a végén állítsd síkba az elülső éleket.'] });
    for (const f of F.slice(1)) { ki.push({ cim: f === jobb ? 'Jobb oldal' : 'Középső osztólap', uj: [f] }); P = f === jobb ? [] : er(f); if (P.length) ki.push({ cim: 'Az osztólap másik oldalán lévő lapok', uj: P }); }
    if (fenek.length) ki.push({ cim: 'Fenéklap', uj: fenek, szoveg: ['Alulról csavarozd az oldalak élébe.'] });
  } else ki.push({ cim: 'Fenéklap és a függőleges lapok', uj: [...fenek, ...F], szoveg: ['Állítsd a függőleges lapokat a fenékre, és alulról csavarozd össze.'] });
  if (teto.length) ki.push({ cim: teto.some(p => /túlnyúló/.test(p.nev)) ? 'Túlnyúló tetőlap' : 'Tetőlap', uj: teto, szoveg: ['Felülről csavarozd az oldalak élébe.'] });
  const h = u.lapok.filter(p => p.fajta === 'hat'); if (h.length) ki.push({ cim: 'Hátlap', uj: h, hatul: 1, szoveg: ['Előtte mérd meg a két átlót: ha egyforma, derékszögben áll. Csak ezután rögzítsd a hátlapot, kb. 150 mm-enként körben.'] });
  if (ra.length) ki.push({ cim: 'Külső takarólap', uj: ra, szoveg: ['Szorítsd fel két szorítóval, és belülről csavarozd. A csavar legfeljebb 30 mm hosszú lehet, különben kívül átjön.'] });
  return ki;
}
