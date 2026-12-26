# Közlekedő szekrény

Beugróba, a gépészet elé épített szekrény 3D terve. Az `index.html` önálló fájl.

| Fájl | Tartalom |
|---|---|
| `src/model.js` | méretek (`ALAP`, `SZOBA`) és az összes lap, vasalat, mozgó rész |
| `src/rajz.js` | alaprajz, elölnézet, metszetek SVG-ben |
| `src/gyartas.js` | gyártmányterv PDF |
| `src/egyeztetes.js` | gyártás előtt tisztázandó pontok |
| `src/feny.js` | élethű állókép: sok, eltérő megvilágítású képkocka átlaga, amíg a kép áll |
| `src/app.js` | 3D megjelenítés és kezelés (Three.js) |

Módosítás után `npm install`, majd `npm run epites`. Az oldal a `../kozos`, a `../butortervezo/src` és a `../eloszoba/src` (Nett Front színek és marásminták) néhány közös fájlját használja, az építéshez azok is kellenek.

A tolóajtó közvetlenül a fürdőajtó mellett fut (`tolo`), a polcos szekrény onnan kifelé épül (`mely`). Az egységek: felső szekrény, fogadó rész, tolóajtó, és az egyben kihúzható polcos szekrény. A gépészet kiállása (`gep`) becslés. A beállítások a böngészőben maradnak meg, csak az eredetitől eltérő méretek mentődnek, így a `model.js` új alapméretei a régi beállítás mellett is érvényesek.

## Szerelési útmutató és lapszabászati frissítés

A `src/szereles.js` a tervből egységeket ad (lapok, furatpontok, lépések), a rajzot és a PDF-et a `../kozos/szereles.js` készíti. A furatok helyét és a csavarok számát a `../kozos/kotes.js` számolja a lapok érintkezéséből, és jelzi, ha két furat egymásra esne. Új terv ugyanezt az egységformát adja át.

A „Lapszabászati PDF frissítése” gomb (`../kozos/valtozas.js`) a böngészőben jegyzi meg az utolsó frissítés idejét és laplistáját, és a következő PDF elejére kiírja a különbséget. Az idő ezért eszközönként külön él.
