# Bútortervező

Lépések: helyiség, nyílások, felületek, lámpák, bútor, dekoráció, kész. Építés: `npm ci && npm run epites`, az eredmény az `index.html`.

| Fájl | Mi van benne |
|---|---|
| `src/terv.js` | a terv adatai, falak, tapadás, ütközések, a beolvasott terv ellenőrzése |
| `src/korpusz.js` | lapok, vasalat és gyártási gondok egy bútor méreteiből és belső felosztásából; sablonok |
| `src/rajz.js` | alaprajz és elölnézet SVG-ben |
| `src/harom.js` | 3D kép |
| `src/gyartas.js` | gyártmányterv PDF |
| `src/app.js` | kezelőfelület, mentés, megosztás |

Szerkezet: 18 mm-es lapok, a fenék- és a tetőlap az oldalak között, 4 mm-es rászögelt hátlap, ráütődő frontok. A bútor mérete a teljes külső méret lábazattal és fronttal, a munkalap 20 mm-rel túlnyúlik előre.

A tervek a böngészőben maradnak (`butor-tervek`), a főoldalra kirakott terv kártyája is csak ott látszik. A megosztott link (`#t=…`) magát a tervet viszi tömörítve, jelszó nélkül nyílik, és csak nézhető. Ügyfél terve ne kerüljön ebbe a nyilvános tárolóba.
