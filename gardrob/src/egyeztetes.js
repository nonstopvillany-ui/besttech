// Rajzi ellentmondások és hiányzó adatok. [cím, mit találtunk, mi látszik a modellben]
export const ELLENTMONDAS = [
  ['Akasztólift karhossza', 'A lift zárt rajzán a kar 603 mm, a nyitotton 863 mm hosszú. Merev karral a két állás nem jöhet létre.', 'Mindkét végállás a rajz szerinti, közben a kar kihúzódik.'],
  ['Akasztórúd magassága zárva', 'Az elölnézeten kb. 2550 mm, a lift oldalnézetén kb. 2698 mm.', 'Az oldalnézet szerint, 2698 mm-en.'],
  ['Hely a zárt rúd fölött', 'A rúd tengelye és a tetőlap alja között csak kb. 24 mm marad, ennyibe a vállfa kampója alig fér be.', 'A rajz szerint, módosítás nélkül.'],
  ['Hely a vállfa mögött', 'A lift forgáspontja 225 mm-re van a korpusz hátuljától. 18 mm-es hátlappal 207 mm marad, egy 450 mm széles vállfának 225 mm kell.', '400 mm széles vállfákkal.'],
  ['Oldalnézetek eleje', 'Az oldalnézetek elöl és hátul is mutatnak egy 18 mm-es lapot, az elölnézet viszont nyitott, látható polcokkal.', 'Elöl nyitott, hátul 18 mm-es hátlap; a polcok 18 mm-rel beljebb kezdődnek az elülső élnél.'],
  ['Hátlap a 6–9. szekrénynél', 'Az alaprajz a korpuszok mögött külön 18 mm-es lapot jelöl, az oldalnézet a 400 mm-en belül is mutat hátlapot. A kettő együtt 36 mm.', 'Mindkettő szerepel.'],
  ['Az 5. szekrény tetőlapja és az átjáró lapja', 'A 150 mm-es túlnyúlás ugyanoda esik, ahol az átjáró fölötti lap vége van (150 × 18 × 18 mm).', 'Az átjáró lapja kapott kivágást, a tetőlap ép.'],
  ['40 cm-es felirat az alaprajzon', 'A 6–9. fölötti „40” méretvonal valójában 418 mm-t fog át, vagyis a 18 mm-es lapot is. A 2068 mm-es összeg így jön ki.', '400 mm korpusz + 18 mm lap.'],
  ['Levágott méretfelirat', 'A nyitott lift rajzán a „~188” felirat vége lemaradt a lapról.', 'A rajzból mérve 1879 mm, ami kerekítve 1880.'],
];
export const HIANY = [
  ['Akusztikus falpanel típusa', 'A panel vastagsága és lamellamérete nincs megadva. A sok gyári panel 2400–2600 mm magas, a felület viszont padlótól mennyezetig 2840 mm: vagy magasabb tábla kell, vagy vízszintes toldás.', '21 mm vastag, 28 mm-es lamella, 11 mm-es köz (a referenciakép aránya szerint), toldás nélkül, a mennyezetig. A Megjelenítés fülön átállítható.'],
  ['A tolóajtó helye az 5. szekrény felőli oldalon', 'A nyílás széle és a fal között pontosan 400 mm van, ennyi a nyitott szárny szélessége is. Ráhagyás nincs, a sínvégnek és a fal egyenetlenségének sem marad hely.', 'Két 400 mm-es szárny, nyitva a szárny a falig ér. A helyszínen le kell mérni.'],
  ['A tolóajtó sínjének rögzítése', 'A sín az 5. szekrény 18 mm-es oldalára, az átjáró fölötti 18 mm-es lapra és a 6. szekrény hátlapjára esik, a lamellák elé. A lamellák nem teherhordók.', 'Falon kívüli sín 88 mm mély takaródobozban. Teherhordó alátét és átmenő rögzítés kell, a kivitelezővel kell egyeztetni.'],
  ['A tolóajtó színének gyári neve', 'A kért szín Fehér Gladstone tölgy. Az Eggernél ez a H3335 ST28 dekor, de nincs ellenőrizve, hogy a Borovi is ezt használja-e.', 'Fehérre meszelt tölgy, halvány erezettel. Közelítés, rendelés előtt valódi mintát kell nézni.'],
  ['A tolóajtó gyári méretei', 'A képek alapján a típus ismert, a lapvastagság, a sín és a doboz mérete nem. A 400 mm-es szárny egyedi méret lehet.', '400 × 2110 × 40 mm-es szárnyak, 140 mm magas takaródoboz, 60 mm-es takaróléc.'],
  ['A falpanel rögzítése alul és felül', 'A panel a padlótól a mennyezetig ér, de a bútor 2740 mm magas, az 5. szekrény pedig lábakon áll. Felül 100 mm-en, az 5. szekrénynél alul is 100 mm-en nincs mögötte lap.', 'Folyamatos panel. A rögzítéshez léc vagy a felső támaszok használhatók, ezt a kivitelezővel kell egyeztetni.'],
  ['Szellőzés a szekrények fölött', 'Az alaprajz a felső 100 mm-t szellőzőrésnek jelöli. A mennyezetig érő panel ezt a háló felől lezárja.', 'A rés a gardrób felől nyitott marad.'],
  ['LED-spotok típusa és kiosztása', 'Nincs megadva. 18 mm-es lapba csak lapos, legfeljebb kb. 12 mm mély lámpatest süllyeszthető.', '3-3 spot az 1–2., 1-1 a 3–9. szekrényben (13 db), a túlnyúlás középvonalában.'],
  ['Az átjáró fölötti lap felső éle', 'Csak a 2100 mm-es átjárómagasság adott.', '2740 mm-ig, a bútor tetejéig ér.'],
  ['A 6–9. mögötti lap és a takarólap magassága', 'Nincs méretezve.', 'Padlótól 2740 mm-ig.'],
  ['Polcmélység az 1–2. szekrényben', 'Az oldalnézet nem mutat polcot.', '614 mm, a 3–9. szekrény logikája szerint.'],
  ['Lábazat takarása', 'A rajz 40 mm-es lábakat mutat, takarólécet nem.', 'Csak a 100 mm magas lábak.'],
  ['70 mm-es hézag az 1. és a 9. szekrény mellett', 'A fal felőli takarás módja nincs megadva.', 'Nyitott hézag.'],
  ['Fürdőnyílás és bejárat magassága', 'Csak a 960 mm-es szélesség adott, ajtónyitás nincs.', '2100 mm, ajtólap nélkül.'],
  ['Falvastagság, padló, falszín', 'Nincs megadva.', 'Szemléltető tölgypadló és meleg szürke fal.'],
];
