// Elosztótábla: soronként egymás mellé rakott készülékek. Egy modul 18 mm széles, a rajz 0,1 mm egységben készül.
export const ARAM = ['C10', 'C13', 'C16', 'C20', 'C25'];
export const KESZ = [
  { cs: 'Biztosíték', n: 'Biztosíték 1 pólusú', o: { k: 'kism', f: 'C16', p: 1, w: 1 } },
  { cs: 'Biztosíték', n: 'Biztosíték 2 pólusú', o: { k: 'kism', f: 'C16', p: 2, w: 2 } },
  { cs: 'Biztosíték', n: 'Biztosíték 3 pólusú', o: { k: 'kism', f: 'C16', p: 3, w: 3 } },
  { cs: 'Fi-relé', n: 'Fi-relé 2 pólusú', o: { k: 'fi', f: '40 A', mA: 30, p: 2, w: 2 } },
  { cs: 'Fi-relé', n: 'Fi-relé 4 pólusú', o: { k: 'fi', f: '40 A', mA: 30, p: 4, w: 4 } },
  { cs: 'Relé', n: 'Fűtési relé', o: { k: 'rele', f: '230 V', p: 1, w: 1 } },
  { cs: 'Egyéb', n: 'Más készülék', o: { k: 'egyeb', f: 'Készülék', p: 1, w: 1 } },
  { cs: 'Egyéb', n: 'Üres hely', o: { k: 'ures', f: '', p: 1, w: 1 } },
];
export const FAJTA = { kism: 'biztosíték', fi: 'Fi-relé', egyeb: 'készülék', rele: 'fűtési relé', ures: 'Üres hely' };
export const ujTabla = () => ({ modul: 12, sor: [[], [], []] });
export const foglalt = s => s.reduce((a, o) => a + o.w, 0);
export const jeloles = o => o.k === 'fi' ? `${o.p}P ${o.f} / ${o.mA} mA` : o.k === 'kism' && o.p > 1 ? `${o.f} ${o.p}P` : o.f;
// Fűtési relé: két váltóérintkező, a tekercsét termosztát kapcsolja. o.t: a termosztát azonosítója, o.ki: a két NO kimenet, o.bizt: a COM-ok közös biztosítéka, o.tk: a termosztát a szoba dugalj- (d) vagy világításkörén van
export const RELEW = [1, 1.5, 2], modulSz = n => String(n).replace('.', ',');
// sorszámok: a biztosítékok és készülékek F1, F2…, a Fi-relék FI1, FI2…, a fűtési relék R1, R2…
export const sorszamok = t => { let f = 0, i = 0, r = 0; const m = new Map(); for (const o of t.sor.flat()) m.set(o, o.k === 'ures' ? '' : o.k === 'fi' ? `FI${++i}` : o.k === 'rele' ? `R${++r}` : `F${++f}`); return m; };
export const MW = 180, MH = 850, SH = 1650, KX = 220, KY = 260;
// a sorok alatt: betáplálás és a modult nem foglaló Wi-Fi-s kapcsolók
const ALSO = 190;
export const betap = t => t.be?.a || t.be?.kabel ? [t.be.a ? `${t.be.f || 3}×${t.be.a} A` : '', t.be.kabel].filter(Boolean).join(', ') : '';
export const vanTabla = t => !!(t.sor.flat().length || t.wifi?.length || betap(t));
export const meret = t => ({ w: t.modul * MW + 2 * KX, h: t.sor.length * SH + 60 + ((betap(t) ? 1 : 0) + (t.wifi?.length || 0)) * ALSO + (betap(t) || t.wifi?.length ? 60 : 0) });
export const helye = (t, x, y) => { const s = Math.max(0, Math.min(t.sor.length - 1, Math.floor((y - 60) / SH))); return { s, m: (x - KX) / MW }; };
export const ervenyesTabla = t => t == null || ((t.wifi == null || (Array.isArray(t.wifi) && t.wifi.every(w => w && Array.isArray(w.kor) && w.kor.every(x => typeof x === 'string')))) && (t.be == null || typeof t.be === 'object') && Number.isInteger(t.modul) && t.modul > 0 && t.modul < 61 && Array.isArray(t.sor) && t.sor.length > 0 && t.sor.length < 13 && t.sor.every(s => Array.isArray(s) && s.every(o => FAJTA[o.k] && Number.isInteger(o.w * 2) && (o.k === 'rele' || Number.isInteger(o.w)) && (o.t == null || typeof o.t === 'string') && (o.tk == null || o.tk === 'd' || o.tk === 'v') && (o.bizt == null || typeof o.bizt === 'string') && (o.ki == null || (Array.isArray(o.ki) && o.ki.length === 2 && o.ki.every(x => typeof x === 'string'))) && o.w > 0 && o.w < 61 && Number.isInteger(o.p) && o.p > 0 && o.p < 5 && (o.kor == null || (Array.isArray(o.kor) && o.kor.every(x => typeof x === 'string'))))));
export const rajzTabla = (t, ki, sv, tx, tordel, nevE, wifiSz) => {
  const { w, h } = meret(t), g = sv('g', {}, sv('rect', { class: 'doboz', x: 0, y: 0, width: w, height: h, rx: 40 })), N = sorszamok(t);
  t.sor.forEach((S, i) => {
    const y = 60 + i * SH + KY - 60; g.append(tx({ class: 'tsor', x: KX, y: y - 50 }, `${i + 1}. sor`), tx({ class: 'tsor jobb', x: w - KX, y: y - 50 }, `${modulSz(foglalt(S))} / ${t.modul} modul`), sv('rect', { class: 'hely', x: KX, y, width: t.modul * MW, height: MH }));
    for (let m = 1; m < t.modul; m++) g.append(sv('path', { class: 'osztas', d: `M${KX + m * MW} ${y}v${MH}` })); g.append(sv('rect', { class: 'sin', x: KX - 60, y: y + MH / 2 - 60, width: t.modul * MW + 120, height: 120 }));
    let x = KX; for (const o of S) {
      const W = o.w * MW, c = x + W / 2, e = sv('g', { class: `kesz ${o.k}` + (ki === o.id ? ' ki' : ''), 'data-id': o.id }, sv('rect', { x: x + 5, y, width: W - 10, height: MH, rx: 14 }));
      if (o.k !== 'ures') {
        for (let p = 0; p < o.p; p++) { const a = x + W * (p + .5) / o.p; e.append(sv('circle', { cx: a, cy: y + 70, r: 26 }), sv('circle', { cx: a, cy: y + MH - 70, r: 26 })); }
        e.append(sv('rect', { class: 'kar', x: c - Math.min(W * .32, 150), y: y + 420, width: 2 * Math.min(W * .32, 150), height: 150, rx: 12 }), tx({ class: 'tn', x: c, y: y + 200 }, N.get(o)));
        const f = String(o.f), fs = Math.min(74, W * 1.5 / Math.max(3, f.length)); e.append(tx({ class: 'tf', x: c, y: y + 330, 'font-size': fs }, f)); if (o.k === 'fi') e.append(tx({ class: 'tk', x: c, y: y + 690 }, `${o.mA} mA`)); else if (o.p > 1) e.append(tx({ class: 'tk', x: c, y: y + 690 }, `${o.p}P`));
        const L = tordel(nevE(o), 440, 56, 500).slice(0, Math.max(2, Math.floor(W / 66))); L.forEach((s, n) => { const a = c + (n - (L.length - 1) / 2) * 64 + 18, b = y + MH + 40; e.append(tx({ class: 'tnev', x: a, y: b, transform: `rotate(-90 ${a} ${b})` }, s)); });
      }
      g.append(e); x += W;
    }
  });
  let y = t.sor.length * SH + 60; const sor = (cl, id, a, b) => { const e = sv('g', { class: `also ${cl}` + (id && ki === id ? ' ki' : ''), ...(id ? { 'data-id': id } : {}) }, sv('rect', { x: KX, y, width: t.modul * MW, height: ALSO - 40, rx: 24 }), tx({ class: 'tsor', x: KX + 50, y: y + 96 }, a), tx({ class: 'tsor halv', x: KX + 620, y: y + 96 }, tordel(b, t.modul * MW - 700, 60, 500)[0])); g.append(e); y += ALSO; };
  if (betap(t)) sor('betap', '', 'Betáplálás', betap(t)); (t.wifi || []).forEach((w, i) => sor('wifi', w.id, `Wi-Fi ${i + 1}`, wifiSz(w)));
  return g;
};
// A fűtési relék kapcsolási rajza: relénként két váltóérintkező, alattuk a tekercs, közös nullával. A: [{ id, n, w: szélesség, L: honnan jön a fázis, ki: [2 kimenet], t: a termosztát neve sorokban }]
export const RW = 1300, RH = 1230, releMeret = n => ({ w: Math.min(2, n) * RW + 160, h: 200 + Math.ceil(n / 2) * RH });
export const rajzRele = (A, ki, sv, tx, cim = 1) => {
  const g = sv('g', { class: 'relerajz' }), ir = (c, x, y, s, o = {}) => tx({ class: c, x, y, ...o }, s); if (cim) g.append(ir('rcim', 40, 90, 'Fűtési relék kapcsolási rajza'));
  A.forEach((r, i) => {
    const x = 40 + i % 2 * RW, y = 200 + Math.floor(i / 2) * RH, e = sv('g', { class: 'rk' + (ki === r.id ? ' ki' : ''), 'data-id': `rk:${r.id}`, transform: `translate(${x} ${y})` }, sv('rect', { class: 'rlap', x: 0, y: 0, width: RW - 60, height: RH - 220, rx: 24 }), ir('rn', 40, 84, `${r.n} · fűtési relé`));
    r.ki.forEach((k, j) => { const a = 210 + j * 200; e.append(sv('path', { d: `M250 ${a}H400L520 ${a - 45}M520 ${a - 55}H640M520 ${a + 45}H640` }), ...[[250, a], [400, a], [520, a - 55], [640, a - 55], [520, a + 45], [640, a + 45]].map(([cx, cy]) => sv('circle', { cx, cy, r: 13 })), ir('rt', 40, a + 14, r.L), ir('rh', 250, a - 32, 'COM'), ir('rh', 668, a - 40, 'NC'), ir('rh', 668, a + 60, 'NO'));
      if (k) e.append(sv('path', { d: `M750 ${a + 45}H850M822 ${a + 25}L850 ${a + 45}L822 ${a + 65}` }), ir('rt', 875, a + 60, k)); });
    e.append(sv('path', { d: `M330 760V570h30${'a28 28 0 0 1 56 0'.repeat(4)}h30V760` }), sv('circle', { cx: 330, cy: 760, r: 16 }), sv('circle', { cx: 644, cy: 760, r: 16 }), ir('rh', 285, 772, 'L', { 'data-v': 1 }), ir('rh', 672, 740, 'N'), sv('path', { d: 'M330 960V776M310 882L330 850L350 882' }), ...r.t.map((s, n) => ir(n ? 'rt halk2' : 'rt', 370, 874 + n * 52, s)));
    e.append(sv('path', { class: 'nulla', d: `M644 776V810H${RW - 130}` }), sv('circle', { cx: RW - 114, cy: 810, r: 13 }), ir('rh', RW - 130, 780, 'N')); g.append(e);
    if (i % 2) g.append(sv('path', { class: 'nulla', d: `M${x - RW + RW - 100} ${y + 810}H${x + 644}` }));
  });
  return g;
};
