// Kivetőpántok helye és az ajtólapok furatrajza, a bútoros tervek közös része.
// A csésze közepe a felső és az alsó éltől 100 mm (a szokásos 75–100 mm-ből), köztük egyenletes osztás.
export const CSESZE = { d: 35, mely: 13, el: 22.5 };                           // átmérő, mélység, a közepe a pánt felőli éltől (5 mm perem)
export const pantDb = h => h <= 900 ? 2 : h <= 1600 ? 3 : h <= 2100 ? 4 : 5;      // javaslat az ajtó magassága szerint
export const pantHely = h => { const n = pantDb(h), v = h < 270 ? h / 4 : 100; return Array.from({ length: n }, (_, i) => v + (h - 2 * v) * i / (n - 1)); };
const INK = '#26231f', HALK = '#6b655c', KEK = '#1f49d6', BETU = '"Avenir Next","Segoe UI",system-ui,Arial,sans-serif', sz = v => String(Math.round(v * 10) / 10).replace('.', ',');
// L: [{ jel, sz, mag, pant: 'bal' | 'jobb' | 'fel', db }], a pánt oldala elölről nézve; ujLap(alcím) új oldalt kezd és visszaadja a vásznát (2480 × 1754)
export function furatLapok(L, ujLap) {
  const m = new Map(); for (const l of L) { const k = [l.sz, l.mag, l.pant].join('|'), q = m.get(k); if (q) { q.db += l.db || 1; if (l.jel && !q.jel.includes(l.jel)) q.jel.push(l.jel); } else m.set(k, { ...l, db: l.db || 1, jel: l.jel ? [l.jel] : [] }); }
  [...m.values()].forEach((l, i, T) => {
    if (i % 8 === 0) { furatLapok.g = ujLap('Ajtólapok pántfuratai, hátulról nézve'); } const g = furatLapok.g, magas = T.length - (i - i % 8) > 4 ? 640 : 1300;
    const t = (s, x, y, n = 27, o = {}) => { g.font = `${o.v || 400} ${n}px ${BETU}`; g.fillStyle = o.c || INK; g.textAlign = o.h || 'left'; g.textBaseline = 'middle'; g.fillText(s, x, y); }, von = (a, b, c, d, cc = KEK, v = 2) => { g.setLineDash([]); g.strokeStyle = cc; g.lineWidth = v; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
    if (i % 8 === 0) { t(`Csésze: Ø${CSESZE.d} mm, ${CSESZE.mely} mm mély, a közepe a pánt felőli éltől ${sz(CSESZE.el)} mm. A csavarok furata és az éltávolság a választott pánt adatlapja szerint véglegesítendő.`, 90, 1650, 28, { c: HALK }); }
    const x = 90 + i % 4 * 580, y = 250 + Math.floor(i % 8 / 4) * 690, sk = Math.min(300 / l.sz, (magas - 190) / l.mag), u = l.sz * sk, v = l.mag * sk, X = x + 60 + (300 - u) / 2, Y = y + 130;
    t(`${l.jel.length ? l.jel.join(', ') + ' · ' : ''}${sz(l.sz)} × ${sz(l.mag)} mm, ${l.db} db`, x, y + 10, 30, { v: 650 }); t(l.pant === 'fel' ? 'felnyíló, pánt felül' : `elölről nézve a pánt ${l.pant === 'bal' ? 'balra' : 'jobbra'} van`, x, y + 48, 26, { c: HALK });
    g.fillStyle = '#efe6d8'; g.fillRect(X, Y, u, v); g.strokeStyle = INK; g.lineWidth = 4; g.setLineDash([]); g.strokeRect(X, Y, u, v);
    const fel = l.pant === 'fel', jobbra = l.pant === 'bal', P = pantHely(fel ? l.sz : l.mag), r = Math.max(7, CSESZE.d / 2 * sk), e = CSESZE.el * sk;     // hátulról nézve az oldal megfordul
    for (const p of P) { const cx = fel ? X + p * sk : jobbra ? X + u - e : X + e, cy = fel ? Y + e : Y + p * sk; g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.stroke(); von(cx - r - 5, cy, cx + r + 5, cy, INK, 1.5); von(cx, cy - r - 5, cx, cy + r + 5, INK, 1.5); }
    const H = [0, ...P, fel ? l.sz : l.mag]; H.forEach((h, n) => {                // méretlánc a pánt felőli oldalon
      if (fel) { const q = X + h * sk; von(q, Y - 34, q, Y - 14); if (n) { von(X + H[n - 1] * sk, Y - 24, q, Y - 24); t(sz(h - H[n - 1]), (X + H[n - 1] * sk + q) / 2, Y - 50, 25, { c: KEK, h: 'center', v: 600 }); } }
      else { const a = jobbra ? X + u + 26 : X - 26, q = Y + h * sk; von(a - 10, q, a + 10, q); if (n) { von(a, Y + H[n - 1] * sk, a, q); t(sz(h - H[n - 1]), jobbra ? a + 16 : a - 16, (Y + H[n - 1] * sk + q) / 2, 25, { c: KEK, h: jobbra ? 'left' : 'right', v: 600 }); } } });
    if (!fel) { const a = jobbra ? X + u : X, b = jobbra ? a - e : a + e; von(a, Y - 26, a, Y - 8); von(b, Y - 26, b, Y - 8); von(a, Y - 17, b, Y - 17); t(sz(CSESZE.el), jobbra ? Math.min(a, b) - 10 : Math.max(a, b) + 10, Y - 20, 25, { c: KEK, h: jobbra ? 'right' : 'left', v: 600 }); } else t(`éltől ${sz(CSESZE.el)}`, X + u + 14, Y + e, 25, { c: KEK, v: 600 });
  });
}
