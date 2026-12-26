// A gardróbszoba teljes geometriája, milliméterben. Ez az egyetlen hely, ahol méret szerepel.
// Tengelyek: x = alaprajzi vízszintes (balról jobbra), z = alaprajzi függőleges (fentről lefelé), y = magasság.
export const V = 18;                       // bútorlap vastagság
export const TULNYULAS = 150;              // a legfelső tetőlap előrenyúlása
export const SZOBA = { x: 5150, z: 3000, y: 2840, gardrob: 2068 };
export const BUTOR_Y = 2740;               // bútormagasság (alaprajz)
export const ATJARO = { z0: 1820, z1: 2600, y: 2100, x0: 2050, x1: 2068 };
export const FURDO = { z0: 1070, z1: 2030, y: 2100 };     // magasság feltételezett
// A fürdőajtó kilincse: magassága és kiállása a helyszínen mért, a kar vastagsága, hossza és távolsága az ajtótok szélétől feltételezett. Az u a fürdőajtó alsó fal felőli szélétől számít.
export const KILINCS = { y: 1070, ki: 90, v: 20, u0: 80, u1: 205 };
export const BEJARAT = { x0: 4120, x1: 5080, y: 2100 };   // magasság feltételezett
export const ABLAK = { x0: 710, x1: 1590, y: 2400 };         // 880 × 2400 mm, padlóig ér; a két szekrény közti 1000 mm közepén (helye feltételezett)
export const ERKELY = { z0: 320, z1: 2120, y: 2400 };        // 1800 × 2400 mm kétszárnyú erkélyajtó; helye a fotóból mérve
// a rajzhoz képest 40 mm-rel lejjebb, hogy a vállfa kampója a tetőlap alatt elférjen
export const LIFT = { forgas: 225, forgasY: 2055, zartHossz: 602.7, nyitottKi: 410, nyitottY: 1838.7, ruha: 1000 };
export const HDF = 3;                      // az 1–5. szekrény hátlapja; a 6–9. hátlapja a mögöttük futó közös 18 mm-es lap
export const hatlap = c => c.n <= 5 ? HDF : 0;
const FAL = 100;                           // csak a megjelenítéshez

// A magasságok: 100 láb + 1304 alsó korpusz + 1336 felső korpusz + 100 szabad hely = 2840
export const MAG = { lab: 100, also: 1304, felso: 1336, hezag: 100 };
const ALSO0 = 100, ALSO1 = 1404, FELSO1 = 2740;
export const ALSO_FAKK = [314, 300, 300, 300];            // alulról felfelé
export const FELSO_FAKK = [312, 311, 312, 311];           // 4 × 311,5 egész milliméterre kerekítve

// Az ágy felőli nézet bal széle z = 3000, jobb széle z = 0. hely: [z, y] a lap jobb alsó sarka; el: élzárt oldal ebben a nézetben
export const HATFAL = [
  { jel: '01', nev: 'Hátfal, bal felső takaró', w: 1405, m: 735, hely: [[1195, 2100]], el: 'lent', elem: 'athidalo' },
  { jel: '02', nev: 'Hátfal, jobb felső takaró', w: 1190, m: 735, hely: [[5, 2100]], el: '', elem: 'hatfal' },
  { jel: '03', nev: 'Hátfal, középső', w: 1815, m: 945, hely: [[5, 1155]], el: 'bal', elem: 'hatfal' },
  { jel: '04', nev: 'Hátfal, alsó', w: 1815, m: 1150, hely: [[5, 0]], el: 'bal', elem: 'hatfal' },
  { jel: '05', nev: 'Hátfal, lábtakaró', w: 400, m: 95, hely: [[2600, 5], [2600, 2740]], el: 'jobb', elem: 'athidalo' },
];

// back: a szekrény háta az alaprajzon, dir: merre néz az eleje
// 6–8.: 3 × 416,67 helyett egész méretek, az összeg marad 1250
export const SZEKRENYEK = [
  { n: 1, w: 1000, d: 650, dir: '+x', hat: 0, kezd: 70, lift: true },
  { n: 2, w: 1000, d: 650, dir: '-z', hat: 3000, kezd: 18, lift: true },
  { n: 3, w: 350, d: 400, dir: '-z', hat: 3000, kezd: 1018 },
  { n: 4, w: 350, d: 400, dir: '-z', hat: 3000, kezd: 1368 },
  { n: 5, w: 350, d: 400, dir: '-z', hat: 3000, kezd: 1718 },
  { n: 6, w: 417, d: 400, dir: '-x', hat: 2050, kezd: 1403 },
  { n: 7, w: 417, d: 400, dir: '-x', hat: 2050, kezd: 986 },
  { n: 8, w: 416, d: 400, dir: '-x', hat: 2050, kezd: 570 },
  { n: 9, w: 500, d: 400, dir: '-x', hat: 2050, kezd: 70 },
].map(c => ({ ...c, teto: c.d + TULNYULAS }));

// helyi (u = szélesség a kisebb alaprajzi koordinátától, m = mélység hátulról, y) -> szoba
export function hely(c, u, m, y) {
  if (c.dir === '+x') return [c.hat + m, y, c.kezd + u];
  if (c.dir === '-x') return [c.hat - m, y, c.kezd + u];
  return [c.kezd + u, y, c.hat - m];
}
export const elore = c => ({ '+x': [1, 0, 0], '-x': [-1, 0, 0], '-z': [0, 0, -1] })[c.dir];
export const spotok = c => (c.lift ? [1 / 6, 1 / 2, 5 / 6] : [1 / 2]).map(t => hely(c, c.w * t, c.d + TULNYULAS / 2, FELSO1 - V));

function lapok(c) {
  const L = [], { w, d } = c, h = hatlap(c);
  const lap = (nev, u0, u1, m0, m1, y0, y1, extra) => L.push({ nev, u0, u1, m0, m1, y0, y1, ...extra });
  for (const u of [45, w - 85]) for (const m of [45, d - 85]) {
    lap('Láb 40 × 100', u, u + 40, m, m + 40, 0, ALSO0, { lab: true });
    lap('Felső támasz 40 × 100', u, u + 40, m, m + 40, FELSO1, SZOBA.y, { lab: true, tamasz: true });
  }
  const korpusz = (nev, y0, y1, fakk, tetoM, oszto) => {
    lap(`${nev} korpusz fenéklap`, 0, w, h, d, y0, y0 + V);
    // az 5. tetőlapjának sarkából 150 × 18 mm hiányzik: ott fut a hátfal 01-es lapja
    const kiv = tetoM > d && c.n === 5;
    lap(tetoM > d ? 'Legfelső tetőlap (túlnyúló)' : `${nev} korpusz tetőlap`, 0, w, h, kiv ? d : tetoM, y1 - V, y1, { teto: tetoM > d });
    if (kiv) lap('Tetőlap túlnyúlása', 0, w - V, d, tetoM, y1 - V, y1, { teto: true, resz: true });
    lap(`${nev} korpusz oldallap`, 0, V, h, d, y0 + V, y1 - V);
    lap(`${nev} korpusz oldallap`, w - V, w, h, d, y0 + V, y1 - V);
    if (h) lap(`${nev} korpusz hátlap`, 0, w, 0, h, y0, y1);
    if (oszto) lap('Középső osztólap', w / 2 - V / 2, w / 2 + V / 2, h, d - V, y0 + V, y1 - V);
    let y = y0 + V;
    for (const f of fakk.slice(0, -1)) {
      y += f;
      if (oszto) {
        lap('Polc (alsó korpusz)', V, w / 2 - V / 2, h, d - V, y, y + V);
        lap('Polc (alsó korpusz)', w / 2 + V / 2, w - V, h, d - V, y, y + V);
      } else lap(`Polc (${nev === 'Alsó' ? 'alsó' : 'felső'} korpusz)`, V, w - V, h, d - V, y, y + V);
      y += V;
    }
  };
  korpusz('Alsó', ALSO0, ALSO1, ALSO_FAKK, d, c.lift);
  korpusz('Felső', ALSO1, FELSO1, c.lift ? [1300] : FELSO_FAKK, c.teto, false);
  return L;
}

// Minden test: { a:[x,y,z], b:[x,y,z], tipus, cab?, oldal? } – oldal: a kirajzolt lapok (+x -x +y -y +z -z)
export function testek() {
  const T = [];
  const doboz = (tipus, x0, x1, y0, y1, z0, z1, extra) => T.push({ tipus, a: [x0, y0, z0], b: [x1, y1, z1], ...extra });
  const { x: X, z: Z, y: Y } = SZOBA;
  doboz('padlo', -FAL, X + FAL, -FAL, 0, -FAL, Z + FAL, { oldal: ['+y'] });
  doboz('mennyezet', -FAL, X + FAL, Y, Y + FAL, -FAL, Z + FAL, { oldal: ['-y'] });
  doboz('fal', -FAL, 0, 0, Y, -FAL, FURDO.z0, { oldal: ['+x', '+z'] });
  doboz('fal', -FAL, 0, FURDO.y, Y, FURDO.z0, FURDO.z1, { oldal: ['+x', '-y'] });
  doboz('fal', -FAL, 0, 0, Y, FURDO.z1, Z + FAL, { oldal: ['+x', '-z'] });
  doboz('fal', 0, ABLAK.x0, 0, Y, -FAL, 0, { oldal: ['+z', '+x'], elem: 'ablakfal' });
  doboz('fal', ABLAK.x0, ABLAK.x1, ABLAK.y, Y, -FAL, 0, { oldal: ['+z', '-y'], elem: 'ablakfal' });
  doboz('fal', ABLAK.x1, X, 0, Y, -FAL, 0, { oldal: ['+z', '-x'], elem: 'ablakfal' });
  doboz('fal', X, X + FAL, 0, Y, -FAL, ERKELY.z0, { oldal: ['-x', '+z'], elem: 'erkelyfal' });
  doboz('fal', X, X + FAL, ERKELY.y, Y, ERKELY.z0, ERKELY.z1, { oldal: ['-x', '-y'], elem: 'erkelyfal' });
  doboz('fal', X, X + FAL, 0, Y, ERKELY.z1, Z + FAL, { oldal: ['-x', '-z'], elem: 'erkelyfal' });
  doboz('fal', 0, BEJARAT.x0, 0, Y, Z, Z + FAL, { oldal: ['-z', '+x'] });
  doboz('fal', BEJARAT.x0, BEJARAT.x1, BEJARAT.y, Y, Z, Z + FAL, { oldal: ['-z', '-y'] });
  doboz('fal', BEJARAT.x1, X, 0, Y, Z, Z + FAL, { oldal: ['-z', '-x'] });

  for (const c of SZEKRENYEK) for (const l of lapok(c)) {
    const p = hely(c, l.u0, l.m0, l.y0), q = hely(c, l.u1, l.m1, l.y1);
    const a = p.map((v, i) => Math.min(v, q[i])), b = p.map((v, i) => Math.max(v, q[i]));
    const mer = [l.u1 - l.u0, l.m1 - l.m0, l.y1 - l.y0];
    T.push({ tipus: l.lab ? 'lab' : 'lap', a, b, cab: c.n, nev: l.nev, mer, teto: !!l.teto, resz: !!l.resz, tamasz: !!l.tamasz });
  }
  // hátfal 18 mm-es bútorlapból, a megrendelő gyártmányterve szerint (Hátfal bútorlapból, v02)
  const { x0, x1 } = ATJARO;
  for (const l of HATFAL) for (const [z0, y0] of l.hely) doboz('lap', x0, x1, y0, y0 + l.m, z0, z0 + l.w, { nev: l.nev, elem: l.elem });
  const e2 = Z - SZEKRENYEK[1].d;                              // a 2. korpusz elejének síkja: a takarólap ezzel egy síkban áll
  doboz('lap', 0, V, 0, BUTOR_Y, e2, e2 + 100, { nev: 'Élére állított takarólap', elem: 'takaro' });
  return T;
}

// A látható lapfelületek téglalapjai: a más testtel érintkező részek kiesnek.
const E = 0.01;
export function feluletek(T) {
  const F = [], tomb = T.filter(t => !t.tamasz);
  T.forEach((t, id) => {
    for (const ax of [0, 1, 2]) for (const s of [1, -1]) {
      const kod = (s > 0 ? '+' : '-') + 'xyz'[ax];
      if (t.oldal && !t.oldal.includes(kod)) continue;
      if (t.tamasz && ax === 1) continue;
      const sik = s > 0 ? t.b[ax] : t.a[ax], p = (ax + 1) % 3, q = (ax + 2) % 3;
      const er = tomb.filter(o => o !== t &&
        (s > 0 ? o.a[ax] < sik + 1 && o.b[ax] > sik + E : o.b[ax] > sik - 1 && o.a[ax] < sik - E) &&
        o.a[p] < t.b[p] - E && o.b[p] > t.a[p] + E && o.a[q] < t.b[q] - E && o.b[q] > t.a[q] + E);
      const vag = i => [...new Set([t.a[i], t.b[i], ...er.flatMap(o => [o.a[i], o.b[i]])]
        .filter(v => v >= t.a[i] - E && v <= t.b[i] + E).map(v => +v.toFixed(3)))].sort((x, y) => x - y)
        .filter((v, k, l) => !k || v - l[k - 1] > 0.05);
      const P = vag(p), Q = vag(q), np = P.length - 1, nq = Q.length - 1, fed = [];
      for (let j = 0; j < nq; j++) for (let i = 0; i < np; i++) {
        const cp = (P[i] + P[i + 1]) / 2, cq = (Q[j] + Q[j + 1]) / 2;
        const t0 = er.filter(o => cp > o.a[p] && cp < o.b[p] && cq > o.a[q] && cq < o.b[q]);
        // 0: látható, 1: csak fal/szomszéd takarja (egyedi nézetben látszik), 2: saját csatlakozás
        fed.push(!t0.length ? 0 : t.tipus !== 'lap' || t0.some(o => o.cab === t.cab && o.tipus !== 'fal') ? 2 : 1);
      }
      for (const kulso of [0, 1]) { const szabad = fed.map(v => v === kulso);
      for (let j = 0; j < nq; j++) for (let i = 0; i < np; i++) {   // mohó összevonás
        if (!szabad[j * np + i]) continue;
        let w = 1, h = 1;
        while (i + w < np && szabad[j * np + i + w]) w++;
        ki: while (j + h < nq) { for (let k = 0; k < w; k++) if (!szabad[(j + h) * np + i + k]) break ki; h++; }
        for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) szabad[(j + b) * np + i + a] = false;
        // a falhoz 18–70 mm-re eső oldalak csak levágott falnál látszanak: azok is semleges fényt kapnak
        const res = t.cab && t.tipus === 'lap' && s < 0 && (ax === 2 && sik === 70 || ax === 0 && sik === 18);
        F.push({ id, ax, s, p, q, sik, p0: P[i], p1: P[i + w], q0: Q[j], q1: Q[j + h], kulso: kulso || res ? 1 : 0 });
      } }
    }
  });
  return F;
}

// Fénytérkép-atlasz kiosztása (determinisztikus: a sütő és a böngésző ugyanazt kapja)
export const ATLASZ = 2048, SZEL = 2;
export function atlasz(T, F) {
  const oszt = f => {
    const t = T[f.id];
    if (t.tipus === 'lap' || t.tipus === 'lab') return 6.5;
    return f.p0 >= SZOBA.gardrob - 1 && f.ax === 1 ? 20 : t.tipus === 'mennyezet' ? 26 : 12;
  };
  for (const f of F) {
    const r = f.kulso ? 1e6 : oszt(f);
    f.nu = Math.max(2, Math.ceil((f.p1 - f.p0) / r) + 1);
    f.nv = Math.max(2, Math.ceil((f.q1 - f.q0) / r) + 1);
    f.fordit = f.nv > f.nu;                 // fekvő darabok jobban pakolhatók
    f.tw = Math.max(f.nu, f.nv); f.th = Math.min(f.nu, f.nv);
  }
  const sor = [...F].sort((a, b) => b.th - a.th || b.tw - a.tw || a.id - b.id || a.p0 - b.p0 || a.q0 - b.q0 || a.sik - b.sik);
  const polc = []; let y = 0;
  for (const f of sor) {
    const w = f.tw + 2 * SZEL, h = f.th + 2 * SZEL;
    let p = polc.find(p => p.h >= h && p.x + w <= ATLASZ);
    if (!p) { p = { x: 0, y, h }; y += h; polc.push(p); }
    f.x = p.x + SZEL; f.y = p.y + SZEL; p.x += w;
  }
  if (y > ATLASZ) throw new Error('Nem fér be az atlaszba: ' + y);
  return y;
}

// Akusztikus lamellás falpanel: külön burkolati réteg a 6–9. mögötti lap, az átjáró fölötti lap
// és az 5. szekrény oldalának ágy felőli síkján.
// Nem bútorlap, ezért nincs a testek() között, és a fénytérképet sem érinti. A lamella/köz arány a referenciakép szerinti,
// az osztás és a vastagság feltételezett.
export const PANEL = { vastag: 21, filc: 9, lamella: 28, koz: 11 };
export const PANEL_HAT = { vastag: [8, 60], filc: [2, 30], lamella: [8, 120], koz: [3, 60] };   // beállítható tartomány, mm
export function panel(m) {
  const X = ATJARO.x1, Z = SZOBA.z, A = ATJARO.z0, B = ATJARO.z1, Y = SZOBA.y, L = [];   // padlótól mennyezetig
  // Az osztás az átjáró két széléhez igazodik: a nyílást mindkét oldalon egész lamella zárja, vágás csak a falaknál kell.
  // A lamella szélessége marad, a köz igazodik.
  const n = Math.max(1, Math.round((B - A - m.koz) / (m.lamella + m.koz))), koz = (B - A - n * m.lamella) / (n + 1), o = m.lamella + koz;
  const savok = [[0, A, 0], [A, B, ATJARO.y], [B, Z, 0]];      // 6–9. mögött, átjáró fölött, 5. szekrény oldala
  const add = (tipus, x0, x1, z0, z1) => savok.forEach(([s0, s1, y0]) => {
    const p = Math.max(z0, s0), q = Math.min(z1, s1); if (q - p > .01) L.push({ tipus, a: [x0, y0, p], b: [x1, Y, q] });
  });
  add('filc', X, X + m.filc, 0, Z);
  let db = 0; const vagott = [];
  for (let k = -Math.ceil(A / o) - 1; k * o < Z; k++) {
    const s = A + koz + k * o, z0 = Math.max(0, s), z1 = Math.min(Z, s + m.lamella), w = z1 - z0;
    if (w < 5) continue;                                       // ennél keskenyebb csík nem gyártható, marad a fekete háttér
    if (w < m.lamella - .5) vagott.push(w);
    db++; add('lamella', X + m.filc, X + m.vastag, z0, z1);
  }
  return { elemek: L, db, koz, vagott };
}

// Kétszárnyú, falon kívül futó tolóajtó a falpanel előtt. Külön réteg, a testek() között nincs.
// Az x a panel elülső síkjától számít (a panel vastagsága állítható), a z és az y a szoba koordinátája.
export const AJTO = { lap: 400, vastag: 40, y0: 10, y1: 2120, keret: 60, keretV: 12, res: 8, doboz: { y0: 2105, y1: 2245, v: 18, melyseg: 88 }, fogo: { y: 1100, szel: 70, w: 46, h: 136 } };
export function ajto() {
  const A = AJTO, { z0, z1 } = ATJARO, k = (z0 + z1) / 2, x0 = A.keretV + A.res, x1 = x0 + A.vastag, D = A.doboz;
  const b0 = Math.max(0, k - 2 * A.lap), b1 = Math.min(SZOBA.z, k + 2 * A.lap), ut = A.lap - (A.lap - (z1 - z0) / 2);   // nyitva a teljes nyílás szabad
  return {
    kozep: k, ut, x0, x1,
    szarnyak: [{ ir: -1, a: [x0, A.y0, k - A.lap], b: [x1, A.y1, k] }, { ir: 1, a: [x0, A.y0, k], b: [x1, A.y1, k + A.lap] }],
    fix: [
      { a: [0, 0, z0 - A.keret], b: [A.keretV, D.y0 + 10, z0] }, { a: [0, 0, z1], b: [A.keretV, D.y0 + 10, z1 + A.keret] },          // takaróléc a nyílás két oldalán
      { a: [D.melyseg - D.v, D.y0, b0], b: [D.melyseg, D.y1, b1] }, { a: [0, D.y1 - D.v, b0], b: [D.melyseg - D.v, D.y1, b1] },      // síntakaró doboz: előlap, tető, vég
      { a: [0, D.y0, b0], b: [D.melyseg - D.v, D.y1 - D.v, b0 + D.v] },
    ],
    sin: { a: [x0 + 5, D.y0 + 40, b0 + D.v], b: [x1 - 5, D.y1 - D.v - 20, b1] },
    doboz: [b0, b1],
  };
}

// Hálószobabútorok (nem gyártandók, csak a látványhoz). Az ágy tengelye az alaprajzon x = 3418, kérésre kb. 100 mm-rel az erkélyajtó felé tolva.
const AGYX = 3418 + 100;
export const HALO = {
  agy: { x0: AGYX - 880, x1: AGYX + 880, z1: 2090, fej: 1000, lab: 380, alj: 210 },                 // IKEA MALM magas, 160 × 200
  szekrenyek: [[AGYX - 1290, AGYX - 890], [AGYX + 890, AGYX + 1290]], sz: { m: 480, y: 550 },   // IKEA MALM 2 fiókos, 400 × 480 × 550
  kep: { w: 1180, h: 780, y: 1900 },                                                      // vászonkép az ágy fölött
  tv: { x: 3200, y: 1415, w: 965, h: 560, v: 60, res: 30 },                               // helye és mérete a fotóból mérve, kb. ±10 cm
};
