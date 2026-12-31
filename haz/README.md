# Családi ház

A teljes épület 3D modellje, építési szakaszonként kapcsolható elemekkel. Az `index.html` önálló, generált fájl.

| Fájl | Tartalom |
|---|---|
| `src/adatok.js` | minden méret centiméterben: falak, nyílások, helyiségek, sávalapok, egyeztetendő pontok |
| `src/epit.js` | geometria: falak nyílásokkal, gerendák, tetősíkok számítása |
| `src/mintak.js` | rajzolt felületminták |
| `src/app.js` | elemek összeállítása, rétegek, méretek, séta, kijelölés |
| `src/konyvtar/` | Three.js, a `villanyterv/harom.min.js` másolata. Ha lecseréled, az `epites.py` névlistáját is igazítsd |

Módosítás után a `src` mappában: `python3 epites.py`. Node nem kell hozzá. Az `../eloszoba/src/style.css`-t is használja.
