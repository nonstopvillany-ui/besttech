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
