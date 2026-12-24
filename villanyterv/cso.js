// Csövezés a fali nézetben: két doboz között, vagy dobozból pipával az álmennyezet fölé, a sarokba, a padlóba.
// Méretek mm-ben, y lefelé nő. A vízszintes méret a helyiség kiterített falain végig nő, így a cső a sarkon túl a következő falon folytatódhat.
// doboz: { fal, bal, jobb: a fala széle, mod: [{ u, y }], x0, x1, y0, y1 }; cso: { id, a, b, n: darab, d: átmérő, ir: másik útvonal, masf: a másik irányba körbe, am, bm: a közös keret hányadik dobozából megy, nélküle a legközelebbiből, pad: 1, ha a padlóban megy, f: felirat a padlóba menő pipánál }
export const VEG = { pipa: 'Pipa az álmennyezet fölé', bal: 'Tovább a bal sarokba', jobb: 'Tovább a jobb sarokba', pad: 'Pipa le a padlóba' };
export const MERET = [13, 16, 40];
// a padló a fal alatt ferdén látszik: a faltól z mm-re lévő pont z-vel lejjebb és z · DOL-lel jobbra kerül
export const DOL = .5, padZ = H => H / 4;
const HEZAG = 10, FEL = 30, r1 = v => Math.round(v * 10) / 10;
const tav = (p, q) => Math.hypot(p.u - q.u, p.y - q.y);

const csonk = (A, H, z) => ({ t: 'cs', x: A.mod.at(-1).u, y1: A.y1, H, z });
const padban = (A, B, H) => { let P = A.mod[0], Q = B.mod[0]; for (const p of A.mod) for (const q of B.mod) if (Math.abs(p.u - q.u) < Math.abs(P.u - Q.u)) { P = p; Q = q; } return { t: 'p', x: P.u, x2: Q.u, y1: A.y1, y2: B.y1, H, z: Math.min(300, padZ(H) / 2), s: Q.u < P.u ? -1 : 1 }; };
// lekerekített sarkú vonal
const ivelt = (P, r) => { let d = `M${r1(P[0][0])} ${r1(P[0][1])}`; for (let i = 1; i < P.length - 1; i++) { const p = P[i], [a, b] = [P[i - 1], P[i + 1]].map(q => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, k = Math.min(r, l / 2) / l; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }); d += `L${r1(a[0])} ${r1(a[1])}Q${r1(p[0])} ${r1(p[1])} ${r1(b[0])} ${r1(b[1])}`; } return `${d}L${r1(P.at(-1)[0])} ${r1(P.at(-1)[1])}`; };
// a cső alaprajza eltolás nélkül: melyik doboztól melyikig, milyen fordulóval
const terv = (c, A, B, H) => {
  if (c.b === 'pipa') { const p = A.mod[0]; return { t: 'pipa', x: p.u, y: A.y0, s: p.u > A.jobb - 220 ? -1 : 1 }; }
  if (c.b === 'pad') return csonk(A, H, padZ(H) * .7);
  if (c.b === 'bal') return { t: 'h', y: A.mod[0].y, y2: A.mod[0].y, x1: A.bal, x2: A.x0 };
  if (c.b === 'jobb') { const p = A.mod.at(-1); return { t: 'h', y: p.y, y2: p.y, x1: A.x1, x2: A.jobb }; }
  let P = A.mod[0], Q = B.mod[0]; for (const p of A.mod) for (const q of B.mod) if (tav(p, q) < tav(P, Q)) { P = p; Q = q; }
  let V = { ...A, p: P }, W = { ...B, p: Q }; if ((V.p.y < W.p.y) !== !!c.ir) [V, W] = [W, V];   // V-ből függőlegesen indul, W-be oldalról ér
  const sv = Math.sign(V.p.y - W.p.y), sh = Math.sign(W.p.u - V.p.u), ye = sv > 0 ? V.y0 : V.y1, xe = sh > 0 ? W.x0 : W.x1, fx = (xe - V.p.u) * sh, fy = (ye - W.p.y) * sv;
  if (fx > 60 && fy > 60) return { t: 'L', x: V.p.u, y: W.p.y, ye, xe, sv, sh, r: Math.min(A.fal === B.fal ? 220 : Math.max(40, Math.min(220, sh > 0 ? V.jobb - V.p.u : V.p.u - V.bal)), fx - 15, fy - 15), hx: fx, hy: fy };
  const [F, G] = A.mod[0].y < B.mod[0].y ? [{ ...A, p: P }, { ...B, p: Q }] : [{ ...B, p: Q }, { ...A, p: P }], [M, N] = P.u < Q.u ? [{ ...A, p: P }, { ...B, p: Q }] : [{ ...B, p: Q }, { ...A, p: P }];
  return Math.abs(P.y - Q.y) >= Math.abs(P.u - Q.u) ? { t: 'v', x: F.p.u, x2: G.p.u, y1: F.y1, y2: G.y0 } : { t: 'h', y: M.p.y, y2: N.p.y, x1: M.x1, x2: N.x0 };
};
const szakasz = (t, ox, oy) => t.t === 'cs' ? [{ v: 1, k: t.x + ox, a: t.y1, b: t.H }]
  : t.t === 'p' ? [{ v: 1, k: t.x - t.s * ox, a: t.y1, b: t.H }, { v: 1, k: t.x2 + t.s * ox, a: t.y2, b: t.H }, { v: 0, k: t.H + t.z + oy, a: Math.min(t.x, t.x2), b: Math.max(t.x, t.x2) }]
  : t.t === 'v' ? [{ v: 1, k: t.x + ox, a: t.y1, b: t.y2 }, { v: 1, k: t.x2 + ox, a: t.y1, b: t.y2 }] : t.t === 'h' ? [{ v: 0, k: t.y + oy, a: t.x1, b: t.x2 }, { v: 0, k: t.y2 + oy, a: t.x1, b: t.x2 }]
  : t.t === 'pipa' ? [{ v: 1, k: t.x + ox, a: -60, b: t.y }] : [{ v: 1, k: t.x + ox, a: Math.min(t.y, t.ye), b: Math.max(t.y, t.ye) }, { v: 0, k: t.y + oy, a: Math.min(t.x, t.xe), b: Math.max(t.x, t.xe) }];
const utkozik = (S, d, volt) => S.some(s => volt.some(w => w.v === s.v && Math.abs(w.k - s.k) < (w.d + d) / 2 + HEZAG - .5 && Math.min(w.b, s.b) - Math.max(w.a, s.a) > 20));
const be = v => Math.max(-FEL, Math.min(FEL, v));            // a széles köteg szélső csövei a doboznál íven összehúznak
const le = (u, x, y, H) => Math.abs(be(x - u) - (x - u)) > .5 && H - y > 200 ? [[u + be(x - u), y], [u + be(x - u), y + 50], [x, y + 120]] : [[x, y]];   // a doboz aljától a padlóig
const rajz = (t, ox, oy) => {
  if (t.t === 'cs') { const x = t.x + ox; return { d: ivelt([...le(t.x, x, t.y1, t.H), [x, t.H], [x + t.z * DOL, t.H + t.z]], 50), h: t.H - t.y1 + 60, c: [x, (t.y1 + t.H) / 2], veg: [x + t.z * DOL, t.H + t.z] }; }
  if (t.t === 'p') { const a = t.x - t.s * ox, b = t.x2 + t.s * ox, z = t.z + oy, y = t.H + z; return { d: ivelt([...le(t.x, a, t.y1, t.H), [a, t.H], [a + z * DOL, y], [b + z * DOL, y], [b, t.H], ...le(t.x2, b, t.y2, t.H).reverse()], 60), h: 2 * t.H - t.y1 - t.y2 + 2 * z + Math.abs(b - a), c: [(a + b) / 2 + z * DOL, y] }; }
  if (t.t === 'v' || t.t === 'h') {
    const v = t.t === 'v', o = v ? ox : oy, a = v ? t.y1 : t.x1, b = v ? t.y2 : t.x2, k = v ? t.x : t.y, k2 = v ? t.x2 : t.y2, P = (h, s) => v ? `${r1(s)} ${r1(h)}` : `${r1(h)} ${r1(s)}`, m = (a + b) / 2;
    if (Math.abs(be(o) - o) > .5 && b - a > 260) return { d: `M${P(a, k + be(o))}C${P(a + 60, k + be(o))} ${P(a + 60, k + o)} ${P(a + 120, k + o)}C${P(m, k + o)} ${P(m, k2 + o)} ${P(b - 120, k2 + o)}C${P(b - 60, k2 + o)} ${P(b - 60, k2 + be(o))} ${P(b, k2 + be(o))}`, h: Math.hypot(b - a, k2 - k), c: v ? [k + o, m] : [m, k + o] };
    return { d: `M${P(a, k + o)}C${P(m, k + o)} ${P(m, k2 + o)} ${P(b, k2 + o)}`, h: Math.hypot(b - a, k2 - k), c: v ? [(k + k2) / 2 + o, m] : [m, (k + k2) / 2 + o] };
  }
  if (t.t === 'pipa') { const x = t.x + ox, e = ox * t.s, y = -50 + e, u = t.y - y > 160 && Math.abs(be(ox) - ox) > .5; return { d: `M${r1(u ? t.x + be(ox) : x)} ${r1(t.y)}${u ? `C${r1(t.x + be(ox))} ${r1(t.y - 60)} ${r1(x)} ${r1(t.y - 60)} ${r1(x)} ${r1(t.y - 120)}` : ''}V${r1(y)}a80 80 0 0 ${t.s > 0 ? 1 : 0} ${80 * t.s} -80h${r1((70 - e) * t.s)}`, h: t.y - y + 196, c: [x, Math.max(40, (t.y + y) / 2)] }; }
  const x = t.x + ox, y = t.y + oy, r = Math.max(25, Math.min(t.r - (ox * t.sh + oy * t.sv) / 2, t.hx - 10 - Math.max(0, ox * t.sh), t.hy - 10 - Math.max(0, oy * t.sv)));
  const ux = Math.abs(be(ox) - ox) > .5 && t.hy - r > 130, uy = Math.abs(be(oy) - oy) > .5 && t.hx - r > 130, ys = t.ye - t.sv * 120, xs = t.xe - t.sh * 120;
  return { d: `M${r1(ux ? t.x + be(ox) : x)} ${r1(t.ye)}${ux ? `C${r1(t.x + be(ox))} ${r1((t.ye + ys) / 2)} ${r1(x)} ${r1((t.ye + ys) / 2)} ${r1(x)} ${r1(ys)}` : ''}V${r1(y + t.sv * r)}A${r1(r)} ${r1(r)} 0 0 ${t.sv * t.sh > 0 ? 1 : 0} ${r1(x + t.sh * r)} ${r1(y)}${uy ? `H${r1(xs)}C${r1((t.xe + xs) / 2)} ${r1(y)} ${r1((t.xe + xs) / 2)} ${r1(t.y + be(oy))} ${r1(t.xe)} ${r1(t.y + be(oy))}` : `H${r1(t.xe)}`}`, h: t.hx + t.hy - .43 * r, c: t.hy > t.hx ? [x, (y + t.sv * r + t.ye) / 2] : [(x + t.sh * r + t.xe) / 2, y] };
};
// minden cső a legközelebbi szabad sávba kerül, hogy ne fedjék egymást
// Z: { W: a falak hossza körben, nyitott: [[u0, u1], …] }; másik falra a rövidebb irányba megy, nyitott oldalon nem vág át, ha nem muszáj
const tol = (B, k) => ({ ...B, bal: B.bal + k, jobb: B.jobb + k, x0: B.x0 + k, x1: B.x1 + k, mod: B.mod.map(p => ({ ...p, u: p.u + k })) }), kozep = A => (A.x0 + A.x1) / 2;
const korbe = (A, B, Z, masf) => {
  const a = kozep(A), J = tol(B, kozep(B) > a ? 0 : Z.W), I = [J, tol(J, -Z.W)].map(q => { const p = Math.min(a, kozep(q)), r = Math.max(a, kozep(q)); return { q, s: r - p + 1e6 * Z.nyitott.reduce((n, [x, y]) => n + [-Z.W, 0, Z.W].filter(k => x + k < r && y + k > p).length, 0) }; }).sort((x, y) => x.s - y.s);
  return I[masf ? 1 : 0].q;
};
const egyik = (A, i) => A?.mod[i] ? { ...A, mod: [A.mod[i]] } : A;
export const utak = (csovek, doboz, H, Z) => {
  const volt = [], KI = [];
  for (const c of csovek) {
    const A = egyik(doboz(c.a), c.am); let B = VEG[c.b] ? null : egyik(doboz(c.b), c.bm); if (!A || (!B && !VEG[c.b])) continue;
    const pad = !!B && !!c.pad, at = !!B && !pad && A.fal !== B.fal; if (at) B = korbe(A, B, Z, c.masf);
    // a padlóban másik falhoz egyenesen megy át, ezért mindkét falon csak a lemenő vége látszik (pk: melyik vége)
    for (const [t, tobb] of pad ? A.fal === B.fal ? [[padban(A, B, H), { fal: A.fal }]] : [[csonk(A, H, padZ(H)), { fal: A.fal, pk: 'a' }], [csonk(B, H, padZ(H)), { fal: B.fal, pk: 'b' }]] : [[terv(c, A, B, H), { fal: A.fal }]]) {
    const S = [];
    for (let i = 0; i < c.n; i++) {
      const e = Array.from({ length: 41 }, (_, k) => (k - 20) * 6.5), X = t.t === 'h' ? [0] : e, Y = t.t === 'v' || t.t === 'pipa' || t.t === 'cs' ? [0] : t.t === 'p' ? e.filter(y => t.z + y > 90 && t.z + y < padZ(H) - 60) : e, J = X.flatMap(x => Y.map(y => [x, y, Math.abs(x) + Math.abs(y) + (t.t === 'L' && x * t.sh * y * t.sv < 0 || t.t === 'p' && x * y < 0 ? 60 : 0) + (x < 0 || y < 0 ? .1 : 0)])).sort((p, q) => p[2] - q[2]);
      const [ox, oy] = J.find(([x, y]) => !utkozik(szakasz(t, x, y), c.d, volt)) || J[0]; const G = szakasz(t, ox, oy); for (const k of [-Z.W, 0, Z.W]) volt.push(...G.map(s => ({ ...s, d: c.d, ...(s.v ? { k: s.k + k } : { a: s.a + k, b: s.b + k }) }))); S.push({ ...rajz(t, ox, oy), G });
    }
    KI.push({ c, S, L: t.t === 'L', at, pad: t.t === 'p' || t.t === 'cs', ...tobb });
    }
  }
  return KI;
};
// egy sarkon átmenő út egyik falra (u0..u1) eső darabjának közepe a felirathoz; null, ha arra a falra nem jut belőle
export const reszKozep = (G, u0, u1) => {
  const J = G.map(s => s.v ? (s.k > u0 && s.k < u1 ? { h: s.b - s.a, c: [s.k, (s.a + s.b) / 2] } : null) : Math.min(s.b, u1) - Math.max(s.a, u0) > 1 ? { h: Math.min(s.b, u1) - Math.max(s.a, u0), c: [(Math.max(s.a, u0) + Math.min(s.b, u1)) / 2, s.k] } : null).filter(Boolean);
  return J.sort((a, b) => b.h - a.h)[0]?.c || null;
};
