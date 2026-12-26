# Gardróbszoba 3D

Méretarányos, böngészőben futó 3D látványterv a kilenc szekrényes gardróbszobáról (Three.js).

**Megnyitás:** az `index.html` dupla kattintással, telepítés és internet nélkül működik.

| Fájl | Tartalom |
|---|---|
| `index.html` | a kész alkalmazás egyetlen fájlban (generált, ne szerkeszd kézzel) |
| `src/model.js` | minden méret és elhelyezés, milliméterben |
| `src/app.js`, `style.css`, `sablon.html` | megjelenítés és kezelőfelület |
| `src/gyartas.js` | gyártmányterv: színek, fogantyúk, fiókok, szabásjegyzék, élzárás, vasalat, szétszedett elemek, frontok, műhelyrajzok, PDF |
| `src/egyeztetes.js` | rajzi ellentmondások és hiányzó adatok listája |
| `src/feny.json` | előre számolt fénytérkép (generált) |
| `eszkozok/` | fényszámítás és építés |

## Módosítás

```
npm install
npm run sutes     # csak ha a geometria változott; több perc, g++ és Python (numpy, Pillow) kell hozzá
npm run epites    # index.html újragenerálása
```

A fénytérkép a geometriához tartozik: a `model.js` bármely méretének módosítása után a `sutes` lépés kötelező.

A színek, a fogantyú, a fiókok és a kapcsolók `gardrob-beallitas` néven a böngészőben maradnak meg (vendégnél `gardrob-beallitas-vendeg`), a főoldal vendéglinkje ezt viszi tovább. A kézzel írt vasalattípusok külön, `gardrob-vasalat` néven, a linkbe nem kerülnek bele.

## Szabásjegyzék a lapszabászatnak

A közös kód a `../kozos/szabas.js`. Excel (.xlsx, két lap: Szabásjegyzék és Összesítő) és CSV (UTF-8, pontosvessző, tizedespont, ékezet nélküli fejléc). Soronként egy lap, élenként az élzáró vastagságával; a szabásméret és a kész méret külön oszlopban is benne van. Választható, hogy a Hossz és a Szélesség élzáró nélkül vagy élzáróval együtt értendő, mert a szabászatok nem egyformán kérik.

## Szerelési útmutató és lapszabászati frissítés

A `src/szereles.js` a tervből egységeket ad (lapok, furatpontok, lépések), a rajzot és a PDF-et a `../kozos/szereles.js` készíti. A furatok helyét és a csavarok számát a `../kozos/kotes.js` számolja a lapok érintkezéséből, és jelzi, ha két furat egymásra esne. Új terv ugyanezt az egységformát adja át.

A „Lapszabászati PDF frissítése” gomb (`../kozos/valtozas.js`) a böngészőben jegyzi meg az utolsó frissítés idejét és laplistáját, és a következő PDF elejére kiírja a különbséget. Az idő ezért eszközönként külön él.
