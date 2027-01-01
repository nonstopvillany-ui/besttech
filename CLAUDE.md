# Látványtervek

Bútor-, villany- és 3D látványtervek egy statikus weboldalon.

## Hogyan dolgozz

- Magyarul, röviden, laikusnak érthetően válaszolj. A méretek milliméterben vannak a kódban, a felhasználó gyakran centiben beszél.
- Az üzenetek sokszor hangbevitellel készülnek. Ha egy szó értelmetlen, a szövegkörnyezetből értsd, és csak akkor kérdezz, ha a méret vagy a szerkezet múlik rajta.
- Csak azt módosítsd, amit a felhasználó kért vagy a képen megjelölt.
- Hiányzó méretet ne találj ki: írd be a terv „Egyeztetés” pontjai közé, vagy kérdezz rá.
- Egy beszélgetés egy tervvel foglalkozzon. Más terv mappájába csak akkor nyúlj, ha közös fájl miatt muszáj, és ezt mondd is el.

## A tervek

| Mappa | Terv |
|---|---|
| `gardrob/` | Gardróbszoba és hálószoba |
| `eloszoba/` | Előszoba és közlekedő bútorai |
| `kozlekedo/` | Közlekedő szekrény |
| `nappali/` | Nappali sarokpolc |
| `haz/` | Családi ház, a teljes épület 3D-ben |
| `villanyterv/` | Villanyterv-tervező |
| `butortervezo/` | Bútortervező |
| `raktar/` | Raktár, készletlista |
| `kozos/` | Több terv által használt kód: PDF, szabásjegyzék, szerelési útmutató |

Munka előtt olvasd el a `README.md`-t, és az adott terv mappájában a `CLAUDE.md`-t és a `README.md`-t, ha van.

## Amit minden 3D terv tudjon

A felhasználó kérése (2027-01-01), új tervnél és egy meglévő terv módosításakor is:

- Minden látható elemre rá lehessen kattintani, az üvegre és a nyílászárókra is. A kattintás ne menjen át rajtuk.
- A kattintott elem kártyáján az elem saját adatai mellett legyen „Összesítés” gomb, amely az egész csoport együttes mennyiségét írja ki (pl. összes cserép m², összes főfal, válaszfal, nyílászáró méretenként). Minta: `haz/src/app.js`, `osszeg()`.

## Módosítás és közzététel

1. Kezdéskor `git pull`, mert máshonnan is érkezhet módosítás.
2. A `gardrob`, `eloszoba`, `kozlekedo`, `nappali`, `butortervezo` forrása a `src/`. Az `index.html` generált, kézzel ne szerkeszd: a terv mappájában `npm install` (első alkalommal), majd `npm run epites`.
3. A `gardrob` méreteinek módosítása után az építés előtt `npm run sutes` is kell. Az `eloszoba` tervnél `npm run ellenorzes` is.
4. Ha a `kozos/` vagy egy másik terv által is használt fájl változott, minden érintett tervet építs újra. A `kozlekedo` és a `nappali` az `eloszoba` és a `butortervezo`, a `butortervezo` az `eloszoba`, a `nappali` a `kozlekedo` néhány fájlját is használja.
5. Nézd meg böngészőben a 3D képet, és nyisd meg az érintett PDF-et is.
6. A weboldal a `main` ágból frissül. Akkor tedd ki, ha a felhasználó a weboldal frissítését kérte. Force push tilos.

## Ami nem kerülhet a tárolóba

A tároló nyilvános. Ne kerüljön bele ügyfél neve, címe, terve, fotója, feltöltött PDF, Drive-azonosító, kulcs vagy jelszó. Az ilyen fájlokat a tárolón kívül tartsd.

## Új terv

Ugyanaz a felépítés, mint a többi tervnél: 3D nézet, gyártmányterv PDF, szerelési útmutató PDF, kártya a kezdőoldalon, saját `README.md` és `CLAUDE.md`. Az eldöntött dolgokat a terv `CLAUDE.md`-jébe írd.
