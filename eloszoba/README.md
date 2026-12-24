# Előszoba 3D

Az előszoba és a közlekedő méretpontos, forgatható és bejárható bútormodellje. Alapja a V13 méretezett alaprajz, minden méret milliméterben értendő.

## Indítás

Az `index.html` önálló fájl, hálózat és telepítés nélkül megnyitható böngészőben.

Módosítás után (Node.js 20 vagy újabb kell):

```
npm install
npm run ellenorzes
npm run epites
```

Az `epites` készíti újra az `index.html` fájlt a `src` mappából. Az `ellenorzes` a méretláncokat, a befoglaló méreteket, a frontok 4 mm-es hézagát, az alkatrészek átfedését, valamint az ajtók, fiókok és tálcák mozgásterét vizsgálja.

## Fájlok

| Fájl | Tartalom |
|---|---|
| `src/adatok.js` | Központi méretek és színek. A bútor mérete itt módosítható |
| `src/model.js` | Az adatokból minden lapot külön alkatrészként előállító szerkezeti modell és a listák |
| `src/egyeztetes.js` | Eldöntendő és helyszínen ellenőrizendő pontok |
| `src/nettfront.js` | Nett Front színek és marásminták a 2026-os katalógusból |
| `src/anyagok.js` | Tölgy és márványmintás felületek |
| `src/app.js` | 3D megjelenítés és kezelés (Three.js) |
| `eszkozok/` | Építés és méretellenőrzés |

## Gyártás előtt

A listák előzetesek. Az `EGYEZTETENDŐ` jelű adatok (falvastagság, ajtómagasság, lámpák, ruhalift, sínek, tálcák, lamellaméret) feltételezések, az alkalmazás Egyeztetés füle sorolja fel őket.
