// Központi méretadatok, minden érték mm. Forrás: V13 méretezett alaprajz és a megrendelői leírás.
// Alaprajzi koordináták: x jobbra, z lefelé (ahogy a V13 lapon látszik), a nullpont a közlekedő bal felső belső sarka. A magasság y.
export const A = {
  belmagassag: 2840,
  lap: 18, front: 18, hatlap: 4, dupla: 36,
  lab: 100, felsoSav: 100, also: 1304, felso: 1336,
  frontHezag: 2,                                   // minden front névleges osztásából oldalanként
  falVastag: 100,                                  // EGYEZTETENDŐ, csak a látványhoz
  ajtoMagas: 2110, bejaratMagas: 2400,             // a fotókról becsülve, tokkal együtt; EGYEZTETENDŐ
};

export const HELYISEG = {
  kozlekedo: { x0: 0, x1: 1140, z0: 0, z1: 5300, folytat: 1000 },
  eloter: { x0: 1140, x1: 4310, z0: 3020, z1: 5060 },
  beugro: { x0: 1140, x1: 1830, z0: 1030, z1: 3020 },
  // tengely: amelyik koordináta állandó; ki: a helyiségből kifelé mutató irány; nyilas: [kezdet, vég, típus, felirat, kilincs a nagyobb koordinátájú oldalon]. A bejárat osztása a V13-on jelképes, itt a fotó arányai szerint áll.
  falak: [
    { nev: 'Közlekedő vége', tengely: 'z', c: 0, k: [0, 1140], ki: -1, nyilas: [[80, 1030, 'ajto', 'Ajtó 95', 1]] },
    { nev: 'Közlekedő bal fala', tengely: 'x', c: 0, k: [0, 6300], ki: -1, nyilas: [[70, 1020, 'ajto', 'Ajtó 95', 0], [1880, 2830, 'ajto', 'Ajtó 95', 1]] },
    { nev: 'Közlekedő jobb fala', tengely: 'x', c: 1140, k: [0, 1030], ki: 1, nyilas: [[60, 860, 'ajto', 'Ajtó 80', 1]] },
    { nev: 'Beugró vége', tengely: 'z', c: 1030, k: [1140, 1830], ki: -1, nyilas: [] },
    { nev: 'Beugró hátfala', tengely: 'x', c: 1830, k: [1030, 3020], ki: 1, nyilas: [] },
    { nev: 'Az ülőke fala', tengely: 'z', c: 3020, k: [1830, 4310], ki: -1, nyilas: [] },
    { nev: 'Bejárat', tengely: 'x', c: 4310, k: [3020, 5060], ki: 1, nyilas: [[3020, 3950, 'uveg', 'Matt üveg'], [3950, 5060, 'bejarat', 'Bejárati ajtó', 0]] },
    { nev: 'WC felőli fal', tengely: 'z', c: 5060, k: [1140, 4310], ki: 1, nyilas: [[2920, 3720, 'ajto', 'WC 80', 1]] },
    { nev: 'Közlekedő folytatása', tengely: 'x', c: 1140, k: [5060, 6300], ki: 1, takar: true, nyilas: [] },
  ],
  lampak: [[570, 980], [570, 2700], [570, 4350], [570, 5850], [2000, 4350], [3280, 4350]], fustjelzo: [3500, 4350],   // a fotókról becsülve, EGYEZTETENDŐ
  burkolat: { x: 1200, z: 600, x0: 1140, z0: 0 }, szegely: 70,       // a fotókról becsülve
};

// A szekrénysor a beugróban: hátul x = 1830, a homloksík a közlekedő felé néz. z0: kezdet, w: szélesség, d: teljes mélység a fronttal együtt.
// fakk: polcközök alulról fölfelé; talca: cipőtálca minden polcközben, szám esetén csak a felső ennyiben; pant: a zsanér oldala a közlekedőből nézve
export const SOR = { hat: 1830, nez: 'közlekedő' };
const ALSO = [314, 300, 300, 300], FELSO = [346, 300, 300, 300];
export const MODULOK = [
  { jel: '1A', nev: 'Ruhaliftes szekrény', z0: 1030, w: 800, d: 690,
    also: { oszto: true, fakk: ALSO, talca: 2, ajto: 'ket' }, felso: { lift: true, ajto: 'ket' } },
  { jel: '1B', nev: 'Akasztós szekrény', z0: 1830, w: 400, d: 690, latszoJobb: true,
    also: { rud: 1292, ajto: 'bal' }, felso: { fakk: FELSO, ajto: 'bal' } },
  { jel: '2A', nev: 'Cipős szekrény', z0: 2230, w: 400, d: 400,
    also: { fakk: ALSO, talca: true, ajto: 'bal' }, felso: { fakk: FELSO, ajto: 'bal' } },
  { jel: '2B', nev: 'Cipős szekrény', z0: 2630, w: 400, d: 400,
    also: { fakk: ALSO, talca: true, ajto: 'jobb' }, felso: { fakk: FELSO, ajto: 'jobb' } },
  { jel: 'S', nev: 'Sarokszekrény', z0: 3030, w: 400, d: 400, sarok: true, latszoJobb: true,
    polc: { alja: 1004, teteje: 1404 }, kulcs: 1804, kulcsFiok: 3, iratFiok: 3, alsoPolc: [432, 750], talca: true, felsoPolc: [2186, 2577], ajto: 'bal' },
];

export const LIFT = { rud: 2624, forgas: 2250, hatul: 250, nyitHossz: 850, nyitSzog: 120 };   // EGYEZTETENDŐ, jelképes
export const TALCA = { sin: 13, mag: 55, alul: 25, hatul: 10, marad: 30 };                       // EGYEZTETENDŐ, jelképes; a fiók eleje a korpusz elejével egy síkban, mögötte 10 mm hely marad a hátlapig, kihúzva 30 mm marad bent

export const ULOKE = {
  jel: 'Ü', nev: 'Fiókos ülőke', x0: 1830, z0: 3020, w: 2000, d: 410, h: 450, db: 5, osztas: 400,
  fiok: { sin: 13, mag: 160, alul: 20, hatul: 10, marad: 30 },                                  // EGYEZTETENDŐ, jelképes
};

// Felső szekrénysor: a sarokszekrényből fordul be a fogasok fölé, teteje és homloksíkja egy vonalban a szekrényével
export const POLCSOR = { jel: 'P', nev: 'Felső szekrénysor', x0: 1830, z0: 3020, w: 2000, d: 410, h: 400, y0: 2340, osztas: 400, pant: ['bal', 'jobb', 'bal', 'jobb', 'bal'] };   // d: a 18 mm-es fronttal együtt; a magassága és a pántok oldala EGYEZTETENDŐ; az utolsó pántja az osztólapon van, mert a dupla jobb oldalról a pánt nem érné át a takarólapot

export const PANEL = {
  hatter: 9, vastag: 21, lamella: 27, koz: 13,     // EGYEZTETENDŐ
  fogas: { db: 6, x: [2080, 3580], y: [1620, 1780] },
};

// Lakberendezési tárgyak: hely (a talp közepe), méret: hossz vagy szélesség × magasság × mélység. A forgatás a függőleges tengely körül, radiánban.
export const DEKOR = {
  bika: { nev: 'Bronz bika', hely: [1622, 1004, 3246], meret: [258, 144], forgat: -Math.PI * .75 },
  ernyo: { nev: 'Esernyőtartó', hely: [4070, 0, 3325], meret: [155, 490, 155], forgat: .25 },
};

// Fogantyútípusok: h: hossz, sz: szélesség, ki: kiállás a frontból; h nélkül nincs fogantyú. A szélétől mért hely EGYEZTETENDŐ
export const FOGOK = {
  rud160: { n: 'Vékony rúd, 160 mm', h: 160, sz: 8, ki: 22 }, rud320: { n: 'Hosszú rúd, 320 mm', h: 320, sz: 8, ki: 28 },
  szeles: { n: 'Széles, lapos, 160 mm', h: 160, sz: 24, ki: 20 }, gomb: { n: 'Kerek gomb, 30 mm', h: 30, sz: 30, ki: 25 }, nyomos: { n: 'Fogantyú nélkül, nyomásra nyílik' },
};

export const SZIN = {
  front: { antracit: '#3d4145', grafit: '#25272a', 'világosszürke': '#b9bbba', 'fehér': '#efeeea', homok: '#cbbba3', 'zsályazöld': '#7d8b78', 'sötétkék': '#2c3a4d' },
  korpusz: { 'tölgy': '#c8a67b', antracit: '#4a4e52', 'világosszürke': '#c4c5c3', 'fehér': '#efeeea' },
  fogo: { fekete: '#121213', 'szálcsiszolt acél': '#a9acae', 'sárgaréz': '#b08a4a', bronz: '#5f4a38', 'fehér': '#efeeea' },
  fa: { 'natúr tölgy': '#c6a275', 'világos tölgy': '#d9b88b', 'füstölt tölgy': '#8a6544', 'dió': '#6f4a30' },
};
SZIN.polc = SZIN.alj = { ...SZIN.fa, 'sonoma tölgy': '#d1c2b3' };   // a nyitott sarokpolc lapjai és a felső szekrénysor alja, a korpusztól függetlenül
