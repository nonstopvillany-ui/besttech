// Méretezett vonalas rajzok SVG-ben: kiterített szembenézet a műszaki rajz számaival, felülnézet, oldalnézet. Milliméter.
import { lap } from '../../kozlekedo/src/rajz.js';
import { OLDAL } from './model.js';
const FA = '#6b4427', FEM = '#17181a', cm = v => String(Math.round(v) / 10).replace('.', ',');
const egyedi = L => [...new Set(L.map(v => Math.round(v)))].sort((a, b) => a - b);
export function szembe(e, csak, szamok = true) {
  const R = lap(), { M } = e, m = 52, y = v => -v; let ox = 0;
  for (const k of ['B', 'J']) {
    if (csak && csak !== k) continue; const w = k === 'B' ? M.bw : M.jw, X = v => ox + v;
    for (const p of e.panel) if (p.k === k) { R.rect(X(p.x0), y(p.y0), X(p.x1), y(p.y1), { f: '#3a3432', v: 1 }); const d = (p.x1 - p.x0 + 12) / p.db; for (let i = 0; i < p.db; i++) R.rect(X(p.x0 + i * d), y(p.y0), X(p.x0 + i * d + 28), y(p.y1), { f: '#c49a6c', v: .1 }); }
    for (const q of e.keret) if (q.k === k) R.rect(X(q.x), y(q.y0), X(q.x + M.sz), y(q.y1), { f: FEM, v: 1 }); for (const p of e.polc) if (p.k === k) R.rect(X(p.x0), y(p.y0), X(p.x1), y(p.y1), { f: FA, v: 1 }); for (const r of e.racs) if (r.k === k) { for (const t of r.talp) R.rect(X(t.a[0]), y(t.a[1]), X(t.b[0]), y(t.b[1]), { f: FEM, v: .1 }); for (const s of r.sav) R.ut(`M${s.P.map(p => `${X(p[0])} ${y(p[1])}`).join('L')}Z`, { f: FEM, v: 1 }); if (szamok) { const c = X((r.a + r.b) / 2), v = y((r.ys + r.y1) / 2); R.rect(c - 46, v - 34, c + 46, v + 34, { f: '#fff', v: 3 }); R.tx(c, v, `R${r.n}`, 44, { w: 600 }); } } for (const l of e.led) if (l.k === k) R.rect(X(l.x0), y(l.y - 12), X(l.x1), y(l.y), { f: '#ffd27a', v: .1 });
    if (szamok) { for (const p of e.polc) if (p.k === k) { const c = X((p.x0 + p.x1) / 2), v = y((p.y0 + p.y1) / 2); R.kor(c, v, 34, { f: '#111', s: '#fff', v: 4 }); R.tx(c, v, p.n, 38, { c: '#fff', w: 600 }); }
      for (const q of e.keret) if (q.k === k) { const jobb = q.x > w - 60, bx = X(jobb ? q.x - 60 : q.x + M.sz + 60), v = y((q.y0 + q.y1) / 2); if (q.lab) { R.kor(X(q.x + 15), 64, 34, { f: '#fff' }); R.tx(X(q.x + 15), 64, q.n, 38, { w: 600 }); continue; } R.vonal(X(q.x + (jobb ? 0 : M.sz)), v, bx, v, { v: 2 }); R.rect(bx - 34, v - 74, bx + 34, v + 80, { f: '#fff', v: .1, s: '#fff' }); R.kor(bx, v - 34, 34, { f: '#fff' }); R.tx(bx, v - 34, q.n, 38, { w: 600 }); R.tx(bx, v + 42, cm(q.h), 42, { w: 600, c: '#1f49d6' }); } }
    R.lanc([X(0), X(w)], y(e.teto) - 90, false, m, -1); R.lanc(egyedi(e.keret.filter(q => q.k === k && q.y0 >= e.teto - M.pv - (k === 'B' ? M.b1 : M.j4) - 1 && !q.lab).flatMap(q => [q.x + M.sz / 2]).concat(0, w)).map(X), y(e.teto) - 200, false, 40, -1);
    const el = e.keret.filter(q => q.k === k && (k === 'B' ? q.x < 1 : q.x > w - M.sz - 1)).flatMap(q => [q.y0, q.y1]).concat(0, e.teto); if (k === 'B' || csak) R.lanc(egyedi(el).map(y), X(k === 'B' ? -110 : w + 110), true, 40, k === 'B' ? -1 : 1); else R.lanc(egyedi(el).map(y), X(w + 110), true, 40); R.lanc([0, y(e.teto)], X(k === 'B' ? -230 : w + 230), true, m, k === 'B' ? -1 : 1);
    R.tx(X(w / 2), 170, OLDAL[k], 60, { w: 600 }); ox += w + 120;
  }
  return R.kesz('Kiterített szembenézet méretekkel', 60);
}
export function felulrol(e) {
  const R = lap(), { M } = e, m = 62, F = 120, FAL = '#d9d6cf', b0 = -M.bw - e.hely.B, b1 = -e.hely.B, j0 = e.hely.J, j1 = j0 + M.jw, bal = Math.min(-M.ablak - 1500, b0 - 300), le = j1 + 500;
  R.rect(bal, -F, F, 0, { f: FAL, v: 4 }); R.rect(0, 0, F, le, { f: FAL, v: 4 }); R.rect(-M.ablak - 1500, -F * .75, -M.ablak - 100, -F * .25, { f: '#cfe0ea' }); let d = `M${-M.ablak} 60`; for (let i = 1; i <= 30; i++) d += `L${-M.ablak - i * 50} ${i % 2 ? 100 : 60}`; R.ut(d, { s: '#8d8678', v: 5 }); R.tx(-M.ablak - 700, 190, 'függöny', m);
  R.rect(b0, 0, b1, M.mely, { f: '#d9bd9b', v: 4 }); R.rect(-M.mely, j0, 0, j1, { f: '#d9bd9b', v: 4 }); for (const q of e.keret) if (!q.lab) { if (q.k === 'B') R.rect(b0 + q.x, 0, b0 + q.x + M.sz, M.km, { d: '10 8', v: 2 }); else R.rect(-M.km, j0 + q.x, 0, j0 + q.x + M.sz, { d: '10 8', v: 2 }); }
  R.tx((b0 + b1) / 2 - 40, M.mely + 80, `Bal oldal`, m, { w: 600 }); R.tx(-M.mely - 80, (j0 + j1) / 2 + 60, 'Jobb oldal', m, { w: 600, fel: 1 });
  R.lanc(egyedi([-M.ablak, b0, b1, 0]), -F - 90, false, m, -1); R.lanc([-M.ablak, 0], -F - 230, false, m, -1); R.lanc(egyedi([0, j0, j1]), F + 90, true, m); R.lanc([0, M.mely], b0 - 80, true, m, -1); R.lanc([-M.mely, 0], j1 + 90, false, m); return R.kesz('Felülnézet a sarokkal', 60);
}
export function oldalrol(e) {
  const R = lap(), { M } = e, y = v => -v, m = 52; R.rect(-60, 60, 0, y(M.h + 260), { f: '#d9d6cf', v: 3 }); R.vonal(-60, 0, 700, 0, { v: 6 }); R.rect(0, y(M.h), 60, y(M.h + 220), { f: '#efeae2', v: 3 }); R.tx(110, y(M.h + 110), 'kiugró faszegély', 44, { a: 'start' });
  for (const p of e.polc) if (p.k === 'B' && p.x0 < 1) R.rect(0, y(p.y0), M.mely, y(p.y1), { f: FA, v: 1 }); for (const q of e.keret) if (q.k === 'B' && q.x < 1) { R.rect(0, y(q.y0), M.sz, y(q.y1), { f: FEM, v: 1 }); R.rect(M.km - M.sz, y(q.y0), M.km, y(q.y1), { f: FEM, v: 1 }); if (!q.lab) R.rect(0, y(q.y0), M.km, y(q.y0 + M.sz), { f: FEM, v: 1 }); R.rect(0, y(q.y1 - M.sz), M.km, y(q.y1), { f: FEM, v: 1 }); if (q.fal) { R.vonal(-50, y((q.y0 + q.y1) / 2), 40, y((q.y0 + q.y1) / 2), { s: '#b0126e', v: 9 }); } }
  R.lanc([0, y(e.teto), y(M.h)], M.mely + 130, true, m); R.lanc([0, y(M.h)], M.mely + 280, true, m); R.lanc([0, M.km], 90, false, m); R.lanc([0, M.mely], 210, false, m); return R.kesz('Oldalnézet a falnál', 60);
}
