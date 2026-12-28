// Gyártmányterv PDF: képek, méretezett nézetek, polclapok, keretek, vágólista, beszerzendő, tisztázandók.
import { pdf } from '../../kozos/pdf.js';
import { rajzolo, W, H, B } from '../../kozos/szereles.js';
import { OLDAL, vasalat, fa, fem, vag, szalak, pallok } from './model.js';
import { szembe, felulrol, oldalrol } from './rajz.js';
import { keretLapok, vagoLapok, polcLapok, panelLap, racsLap, laposLapok, sz } from './lapok.js';
import { PONTOK } from './egyeztetes.js';
const kepbe = s => new Promise((jo, nem) => { const i = new Image(); i.onload = () => jo(i); i.onerror = nem; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); });
export async function rajzra(o, r, x, y0, w, h) { const s = Math.min(w / r.v[2], h / r.v[3]), a = Math.round(r.v[2] * s), b = Math.round(r.v[3] * s), g = o.g, i = await kepbe(r.s(`width="${a}" height="${b}"`)); g.drawImage(i, x + (w - a) / 2, y0 + (h - b) / 2, a, b); }
export async function terPdf({ e, kep, szin, csak }) {
  const o = rajzolo(`Nappali polc · ${new Date().toLocaleDateString('hu-HU')}`), M = e.M;
  if (csak === 'R') { racsLap(o, e); laposLapok(o, e); o.lap('Beszerzendő a rácsokhoz', `Szín: ${szin('fem').nev.toLowerCase()}`); o.tabla(B, [['Megnevezés', 800], ['db', 120, 1], ['Méret, megjegyzés', 1300]], vasalat(e).filter(v => /rács/.test(v[2]))); return zar(o); }
  if (!csak) {
    o.lap('Nappali polc', `Sarokpolc, bal oldal ${sz(M.bw)}, jobb oldal ${sz(M.jw)}, magasság ${sz(e.teto)} mm`); o.kep(await kep(2300, 1400, 'persp'), B, 225, W - 2 * B, 1420);
    o.lap('Felülnézet', 'A sarok és a függöny távolsága a helyszíni méret, a függöny szélessége becslés'); await rajzra(o, felulrol(e), B, 225, 1500, 1420); await rajzra(o, oldalrol(e), B + 1560, 225, 740, 1420);
    o.lap('Kiterített szembenézet', 'Fekete körben a polclap, fehér körben a keret száma. A keretek mellett a magasságuk cm-ben, a méretvonalakon mm.'); await rajzra(o, szembe(e), B, 215, W - 2 * B, 1470);
  }
  for (const k of ['B', 'J']) if (!csak || csak === k) { o.lap(OLDAL[k], 'Szemből nézve, a műszaki rajz számaival'); await rajzra(o, szembe(e, k), B, 215, 1250, 1470); o.kep(await kep(1000, 1400, k), B + 1290, 215, 1010, 1430); }
  polcLapok(o, e, csak); keretLapok(o, e, csak); racsLap(o, e, csak); panelLap(o, e, csak); if (csak) return zar(o); vagoLapok(o, e); laposLapok(o, e);
  o.lap('Anyaglista', 'Minden méret kész, külső méret milliméterben'); o.tabla(B, [['Jel', 100], ['Darab', 420], ['Anyag', 560], ['Hossz', 180, 1], ['Szélesség', 200, 1], ['db', 100, 1], ['Hely', 700]], [...fa(e), ...fem(e)].map(l => [l.jel, l.nev, l.anyag, sz(l.h), sz(l.s), l.db, l.hol]), () => o.lap('Anyaglista, folytatás'), 26);
  o.lap('Beszerzendő', `Szín: fa ${szin('fa').nev.toLowerCase()}, fém ${szin('fem').nev.toLowerCase()}, lamella ${szin('lamella').nev.toLowerCase()}. A mennyiség javaslat, rendelés előtt ellenőrizendő.`); const ossz = L => L.reduce((s, b) => s + b.L.reduce((a, l) => a + l, 0), 0) / 1000;
  o.tabla(B, [['Megnevezés', 800], ['db', 120, 1], ['Méret, megjegyzés', 1300]], [[`Zártszelvény, ${M.sz} × ${M.sz} × ${sz(M.fv)} mm, 6 m-es szál`, szalak(e).length, `${vag(e).fm.toFixed(2).replace('.', ',')} m kell belőle`], [`Fapalló, ${sz(M.pv)} × ${sz(M.mely / 2)} mm, 4 m-es szál`, pallok(e).length, `${ossz(pallok(e)).toFixed(2).replace('.', ',')} m kell belőle`], ...vasalat(e)], () => o.lap('Beszerzendő, folytatás'));
  o.lap('Gyártás előtt tisztázandó'); o.tabla(B, [['Pont', 440], ['Miért fontos', 980], ['A tervben most', 880]], [...e.gond.map(s => ['Figyelem', s, '']), ...PONTOK(e)], () => o.lap('Gyártás előtt tisztázandó, folytatás')); return zar(o);
}
const zar = o => { o.L.forEach((_, i) => { o.ra(i); o.tx(`${i + 1} / ${o.L.length}`, W - B, H - 38, 26, { h: 'right', c: '#6b655c' }); }); return pdf(o.L); };
