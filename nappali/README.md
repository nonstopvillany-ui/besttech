# Nappali polc

Sarokban álló polc: két oldal, 5 cm vastag fa polclapok, 30 × 30 mm-es zártszelvény keretek, alul U alakú lábak. Az `index.html` önálló fájl.

| Fájl | Tartalom |
|---|---|
| `src/model.js` | méretek (`ALAP`, `MEZO`), polclapok és keretek a műszaki rajz számaival, vágólista, szálkiosztás, vasalat, összerakási sorrend |
| `src/rajz.js` | kiterített szembenézet, felülnézet, oldalnézet SVG-ben |
| `src/lapok.js` | a két PDF közös oldalai: keretek furatrajza, vágólista, polclapok, panelek |
| `src/gyartas.js`, `src/szereles.js` | gyártmányterv és szerelési útmutató PDF |
| `src/egyeztetes.js` | gyártás előtt tisztázandó pontok |
| `src/terheles.js` | becsült terhelhetőség és borulás: polclapok, karok, összekötő csavarok, falhoz rögzítés nélkül |
| `src/szoba.js` | a nappali sarka: falak, tető, függöny, növények, kanapék (csak látvány) |
| `src/app.js` | 3D megjelenítés és kezelés (Three.js) |

Módosítás után `npm install`, majd `npm run epites`. Az építéshez a `../kozos`, a `../kozlekedo/src` (`feny.js`, `rajz.js`), a `../eloszoba/src` és a `../butortervezo/src` néhány fájlja is kell.

Az 5. és a 6. polclap alatti két rekeszbe laposvas rács kerül (`racsot()`): ferde, függőleges vagy nincs. A vasak a polclapok hátsó élére vannak csavarozva, ezért a polc `hat` mm-rel előrébb áll a faltól.

Mindkét oldal a saját tengelyein van leírva: `x` a fal mentén szemből nézve balról jobbra, `y` fölfelé, `z` a faltól kifelé. A `vilag()` teszi át a szoba tengelyeire, ahol a sarok az origó. A `sarok` beállítás dönti el, melyik oldal ér a sarokig.

A `NYITHATO` keretek elülső szára a belső sarokban elvágható (`ny10`, `ny4`, `ny26` kapcsoló), a megmaradó szár a másik oldal polclapjához rögzül.

A magasságokból a többi keret (9., 10., 11., 12., 14., 16., 18.) és a rövid polclapok hossza számolódik. Helyszíni méret: a függöny a saroktól 2200 mm, a kiugró faszegély alja 2930 mm.
