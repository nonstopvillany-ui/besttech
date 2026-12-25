// Gyártás előtt tisztázandó pontok: [cím, miért fontos, mi van most a tervben]
export const PONTOK = e => [
  ['A gépészet kiállása', 'A tartály, a bojler, a tágulási tartályok és a csövek legjobban kiálló pontja a hátsó faltól. Ez dönti el, milyen mély lehet a polc és az alsó szekrény.', `${e.M.gep} mm, becslés. Így a polcos rész ${e.adat.mely} mm mély.`],
  ['A 82,5 cm-es falszakasz vége', 'Kérdéses, hogy az ajtótok széléig vagy a falnyílásig értendő.', `A szekrény eleje ${e.M.elo} mm-re van a hátsó faltól, a fürdőajtóig ${825 - e.M.elo} mm marad.`],
  ['A bojler magassága', 'A felső szekrény a bojler előtt van, nem alatta.', `A felső szekrény a hátsó faltól ${e.adat.kz} mm-re kezdődik.`],
  ['Hozzáférés a gépészethez', 'A szivattyú, a csapok, a biztonsági szelep és a bojler szervizeléséhez hely kell. Nagyobb javításnál, bojlercserénél a bútort meg kell bontani.', `A nyitott tolóajtónál ${e.adat.szabad} mm széles a szabad nyílás. Az alsó és a felső szekrény csavarral oldhatóan áll a keretben, a polcos rész hátfala is legyen csavarozott.`],
  ['Szellőzés és pára', 'A zárt fülke mögött meleg és pára gyűlhet össze, a csepegő szelep vize a bútorlapot tönkreteszi.', 'A tolóajtó alatt 10 mm, fölötte a sínnél rés marad. Szellőzőrács vagy lábazati rács egyeztetendő.'],
  ['A gépészeti szakemberrel egyeztetendő', 'Az eltakart berendezések gyártója előírhat szabad távolságot.', 'A tervben nincs külön védőtávolság.'],
  ['A tolóajtó vasalata', 'A sín magassága és mélysége, a görgő állítása és a csillapító helye típusonként más.', 'A sín a vízszintes tartólap aljára kerül, 40 mm magas hellyel. A tartólap a két keretoldalhoz és a felső szekrény bútorlap hátlapjához van fogatva.'],
  ['A tolóajtó síkban maradása', `Egy ${e.al.find(p => p.nev === 'Tolóajtó').b[1] - 10} mm magas, 18 mm-es lap meghajolhat.`, 'Két kiegyenesítő vasalat szerepel a listában.'],
  ['A falak síkja és derékszöge', 'A keret a falak közé szorul, ezért a szélességet lent, középen és fent is le kell mérni. A legkisebb méret számít.', `Oldalanként ${e.M.fal} mm hézag.`],
  ['A fürdőajtó pántoldala', 'Tudjuk, hogy a fürdő felé nyílik, azt nem, hogy melyik oldalán van a pánt.', 'A szekrénytől távolabbi oldalon.'],
  ['A bal fal és a jobb oldali falszakaszok', 'A vázlaton a bal fal alja a második jobb oldali ajtóval van egy vonalban, a számok szerint az elsővel.', 'A beírt számok szerint: bal 1595 mm, jobb 825 + 850 + 790 + 850 + 400 mm.'],
  ['A tölgy pontos színe', 'A bútorlap és a Borovi ajtó fóliája két gyártó terméke.', 'A képernyőn közelítő szín. Valódi mintát kell az ajtó mellé tenni.'],
  ['A LED bekötése', 'A tápegységhez áram és szerelhető hely kell, a kapcsolás módja nyitott.', 'Öt, meleg fehér LED-csík: a polcok és a felső rész alatt.'],
];
