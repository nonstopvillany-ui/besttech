// Egyvonalas rajz az elosztótáblából: a betáplálástól a vezetékeken és fésűssíneken végigmenve derül ki, mi miről kap áramot és melyik fázist.
import { vezetekek, fazisok, sine, sinL, beOld, sinFazis, sorszamok, betap } from './tabla.js';
const ID = r => r.split(':')[0], tul = o => /túlfesz/i.test(o.f || '');
const hany = o => fazisok(o).filter(f => f !== 'N').length;
export const aramFa = t => {
  const { V } = vezetekek(t), E = new Map(), el = (a, b) => { for (const [x, y] of [[a, b], [b, a]]) E.has(x) ? E.get(x).push(y) : E.set(x, [y]); }, O = t.sor.flat().filter(o => o.k !== 'rele'), D = new Map(O.map(o => [o.id, o]));
  for (const v of V) if (v.a && v.f !== 'N' && v.f !== 'PE') el(v.a, v.b);
  for (const s of t.sin || []) { const o = s.fel ? 'f' : 'a'; for (let i = 0; i < s.w; i++) el(`${s.id}:${o}${i}`, `${s.id}|${sinL(t, s, i)}`); }
  for (const o of O) { const s = sine(t, o); if (s) fazisok(o).forEach((f, p, F) => { const m = Math.floor(o.x + o.w * (p + .5) / F.length - s.x); if (f !== 'N' && m >= 0 && m < s.w) el(`${o.id}:${s.fel ? 'f' : 'a'}${p}`, `${s.id}|${sinL(t, s, m)}`); }); }
  const info = new Map(), volt = new Set();
  // a bemenet a készülék elé, a kimenet mögé tartozik: a bemeneti kapocsról továbbfűzött vezeték még ugyanarról a forrásról él
  const elore = Q => { while (Q.length) { const q = Q.shift(); if (volt.has(q.n)) continue; volt.add(q.n); const id = ID(q.n), o = q.n.includes('|') ? null : D.get(id); if (o) { const c = q.n.split(':')[1]; if (fazisok(o)[+c.slice(1)] === 'N') continue; if (q.sz !== o.id) { let i = info.get(o.id); if (!i) info.set(o.id, i = { o, sz: q.sz, ph: new Set() }); i.ph.add(q.ph); const ki = `${o.id}:${c[0] === 'f' ? 'a' : 'f'}${c.slice(1)}`; if (!tul(o) && !volt.has(ki)) Q.push({ n: ki, ph: q.ph, sz: o.id }); } } for (const n of E.get(q.n) || []) Q.push({ n, ph: q.ph, sz: q.sz }); } };
  elore(['L1', 'L2', 'L3'].map(ph => ({ n: `be:${ph}`, ph, sz: 'be' })));
  const gy = { o: null, id: 'be', gy: [] }, cs = new Map([['be', gy]]), nincs = [];
  for (const o of O.filter(o => o.k === 'fi' && !info.has(o.id))) { if (info.has(o.id)) continue; info.set(o.id, { o, sz: 'be', szabad: true, ph: new Set(fazisok(o).filter(f => f !== 'N')) }); const k = beOld(o) === 'f' ? 'a' : 'f'; elore(fazisok(o).flatMap((ph, p) => ph === 'N' ? [] : [{ n: `${o.id}:${k}${p}`, ph, sz: o.id }])); }
  for (const o of O) { const i = info.get(o.id); cs.set(o.id, { o, id: o.id, gy: [], ph: i ? [...i.ph].sort() : (sinFazis(t, o) || '').split(', ').filter(Boolean), szabad: i?.szabad }); if (!i) nincs.push(cs.get(o.id)); }
  for (const o of O) { const i = info.get(o.id); if (i) (cs.get(i.sz) || gy).gy.push(cs.get(o.id)); }
  if (nincs.length) gy.gy.push({ o: null, id: '', nincs: true, szabad: true, gy: nincs }); return gy;
};
const LW = 150, FEJ = 300, SZ = 420, LEV = 1130;
const level = n => n.gy.length ? n.gy.flatMap(level) : [n], szel = n => Math.max(n.gy.reduce((a, k) => a + szel(k), 0), n.o?.k === 'fi' ? 300 : n.nincs ? 640 : LW), mely = n => n.gy.length ? 1 + Math.max(...n.gy.map(mely)) : 0;
// laponként legfeljebb max áramkör; a hosszú táblát több részre bontja, a forrást mindegyiken megismétli
export const reszek = (t, max = 18) => { const fa = aramFa(t), L = level(fa); if (!fa.gy.length) return [fa]; const R = []; for (let i = 0; i < L.length; i += max) { const S = new Set(L.slice(i, i + max)), vag = n => n.gy.length ? (g => g.length ? { ...n, gy: g } : null)(n.gy.map(vag).filter(Boolean)) : S.has(n) ? n : null; R.push(vag(fa)); } return R; };
export const egyMeret = n => ({ w: Math.max(9 * LW, szel(n)) + 260, h: FEJ + Math.max(1, mely(n)) * SZ - SZ + LEV });
export const rajzEgyvonal = (t, fa, ki, sv, tx, tordel, nevE, resz = '') => {
  const { w, h } = egyMeret(fa), g = sv('g', { class: 'egyv' }), N = sorszamok(t), ut = (d, c = '') => sv('path', { class: `ev ${c}`, d }), ir = (c, x, y, s) => tx({ class: `et ${c}`, x, y }, s);
  const vonas = (e, x, y, n) => e.append(ut(`M${x - 22} ${y + 16}L${x + 22} ${y - 16}`, 'vek'), ir('kis', x + 28, y + 12, String(n))), kapcs = (e, x, y) => e.append(ut(`M${x} ${y + 100}L${x - 38} ${y + 8}`));
  const hely = (n, x) => { const W = szel(n); if (!n.gy.length) { n.X = x + (n.o?.k === 'fi' ? 120 : W / 2); return; } let q = x + (W - n.gy.reduce((a, k) => a + szel(k), 0)) / 2; for (const k of n.gy) { hely(k, q); q += szel(k); } n.X = (n.gy[0].X + n.gy.at(-1).X) / 2; }; hely(fa, (w - szel(fa)) / 2); if (!fa.gy.length) fa.X = w / 2;
  const f3 = (t.be?.f || 3) === 3, rajz = (n, y) => {               // y: a gyűjtősín magassága, amelyről lelóg
    const o = n.o, x = n.X, e = sv('g', { class: 'evk' + (o && ki === o.id ? ' ki' : ''), ...(o ? { 'data-id': o.id } : {}) }), sz = n.szabad ? 'szagg' : ''; g.append(e);
    if (n.nincs) { e.append(ut(`M${x} ${y}V${y + SZ}`, sz), ir('piros', x + 26, y + 200, 'Nincs megadva, honnan kap áramot')); sin(n, y + SZ); return; }
    e.append(sv('rect', { class: 'evh', x: x - 60, y: y + 4, width: LW - 10, height: n.gy.length ? SZ - 10 : LEV - 330 })); const F = n.ph.join(' '), p = hany(o);
    if (tul(o)) { e.append(ut(`M${x} ${y}V${y + 110}M${x - 34} ${y + 110}h68v130h-68zM${x} ${y + 130}v80m-14 -22l14 22l14 -22M${x} ${y + 240}V${y + 300}M${x - 40} ${y + 300}h80M${x - 26} ${y + 316}h52M${x - 12} ${y + 332}h24`)); e.append(ir('fo', x + 42, y + 160, N.get(o)), ir('', x + 42, y + 200, 'T2')); nev(e, n, y + 380); return; }
    e.append(ut(`M${x} ${y}V${y + 130}`, sz)); vonas(e, x, y + 58, p + (o.p === 2 || o.p === 4 || o.k === 'fi' ? 1 : 0)); if (F) e.append(ir('kis faz', x + 28, y + 104, F.replace(/ /g, '')));
    if (o.k === 'egyeb') e.append(sv('rect', { class: 'evd', x: x - 34, y: y + 130, width: 68, height: 110 }), ir('kozep', x, y + 196, N.get(o))); else { kapcs(e, x, y + 130); if (o.k === 'kism') e.append(ut(`M${x - 13} ${y + 117}l26 26m0 -26l-26 26`)); }
    const T = o.k === 'fi' ? [N.get(o), o.f, `${o.mA} mA`, `${o.p}P`] : o.k === 'egyeb' ? ['', o.f] : [N.get(o), o.f, o.p > 1 ? `${o.p}P` : '']; T.forEach((s, i) => s && e.append(ir(i ? '' : 'fo', o.k === 'fi' ? x + 74 : x + 24, y + 178 + i * 42 - (o.k === 'fi' ? 20 : 0), n.gy.length ? s : s.slice(0, 7))));
    if (o.k === 'fi') e.append(sv('ellipse', { class: 'ev', cx: x, cy: y + 275, rx: 52, ry: 20 }), ut(`M${x - 52} ${y + 275}H${x - 78}V${y + 176}H${x - 6}`, 'szagg vek'));
    e.append(ut(`M${x} ${y + (o.k === 'egyeb' ? 240 : 230)}V${y + SZ}`)); if (n.gy.length) { if (n.szabad) e.append(ir('piros', x + 74, y + 58, 'nincs rákötve a betáplálásra')); return sin(n, y + SZ); }
    if (o.k !== 'fi') vonas(e, x, y + 340, p + 2); e.append(ut(`M${x - 13} ${y + SZ - 22}L${x} ${y + SZ}L${x + 13} ${y + SZ - 22}`)); nev(e, n, y + SZ + 26);
  };
  const nev = (e, n, y) => { const s = nevE(n.o), L = tordel(s || (n.o.k === 'fi' ? 'nincs rajta áramkör' : tul(n.o) ? 'Túlfeszültség-levezető' : 'nincs megadva'), 560, 40, 500), K = n.o.kab ? [n.o.kab] : [], A = [...L.slice(0, K.length ? 2 : 3).map(z => [s ? '' : 'halk3', z]), ...K.map(z => ['kis', z])]; A.forEach(([c, z], i) => { const a = n.X + (i - (A.length - 1) / 2) * 46 + 14; e.append(tx({ class: `et veg ${c}`, x: a, y, transform: `rotate(-90 ${a} ${y})` }, z)); }); };
  const sin = (n, y) => { const a = n.gy[0].X, b = n.gy.at(-1).X; g.append(ut(`M${a - 45} ${y}H${b + 45}`, 'gyujto')); n.gy.forEach(k => rajz(k, y)); };
  const x = fa.X, b = betap(t); g.append(ir('fo', x + 40, 60, `Betáplálás${resz}`), ir('', x + 40, 106, b || `${f3 ? 3 : 1} fázis`), ut(`M${x} 30V${FEJ}M${x - 16} 40L${x} 66L${x + 16} 40`)); vonas(g, x, 190, f3 ? 5 : 3); if (fa.gy.length) sin(fa, FEJ); return g;
};
