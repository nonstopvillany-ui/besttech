# Látványtervek

A kezdőoldal (`index.html`) a tervek menüje, minden terv külön mappában van.

| Mappa | Mi van benne |
|---|---|
| `gardrob/` | Gardróbszoba és hálószoba 3D látványterve |
| `eloszoba/` | Előszoba és közlekedő méretpontos 3D bútorterve |
| `kozlekedo/` | Közlekedő szekrény: a beugró gépészete elé épített bútor 3D terve, gyártmányterv PDF, szabásjegyzék |
| `nappali/` | Nappali polc: sarokpolc fapallóból és zártszelvény keretekből, 3D terv, vágólista szálkiosztással, gyártmányterv és szerelési útmutató PDF |
| `haz/` | Családi ház: alapozás, falazás, födém, tető, homlokzat szakaszonként kapcsolható 3D-ben, térbeli méretekkel és belső sétával |
| `villanyterv/` | Villanyterv-tervező: alaprajz, fali nézetek, 3D, megosztható link |
| `butortervezo/` | Bútortervező: helyiség, nyílások, fények, bútor és belső felosztás lépésenként, gyártmányterv PDF, szabásjegyzék, megosztható link |
| `raktar/` | Otthoni raktár: készletlista képpel, kategóriával, kereséssel és beszéddel, Excel ki- és beolvasás. Az adatok csak a böngészőben vannak |
| `kozos/` | több tervben használt kód: szabásjegyzék Excelben és CSV-ben, PDF-készítés, pánthelyek, furatok és csavarok számítása (`kotes.js`), nyomtatható szerelési útmutató (`szereles.js`), a lapszabászati PDF frissítőgombja (`valtozas.js`) |
| `kepek/` | a menü képei és az ikon |

A kezdőoldal és a tervek egyszerű jelszót kérnek (`KULCS` az `index.html`-ben és a tervek `src/sablon.html` fájljában). Ez csak a véletlen látogatókat tartja távol, a tároló tartalma nyilvános.

Vendégek: a Beállítások oldalon készül nekik saját link és jelszó. A jogosultság a linkben utazik, ezért utólag nem vonható vissza, és a lista csak a készítő böngészőjében van meg.

Új terv felvétele: új mappa saját `index.html` fájllal, benne a `sablon.html` eleji belépés-ellenőrzés a mappa nevével, majd egy új `<li data-terv="mappanév">` kártya a kezdőoldalon.

## Villanyterv

A szerelvények listája, rajzjelei és alapmagasságai a `villanyterv/kat.js`-ben vannak. A 3D nézet forrása a `src/harom.js`, módosítás után a `villanyterv/` mappából:

```bash
NODE_PATH=../gardrob/node_modules ../gardrob/node_modules/.bin/esbuild src/harom.js --bundle --format=esm --minify --outfile=harom.min.js
```

Az elosztótábla készülékei a `villanyterv/tabla.js`-ben vannak, az egyvonalas rajz az `egyvonal.js`-ben készül belőle.

A főoldalon a Villanyterv kártyája alatti „Programkód letöltése” gomb a kint lévő fájlokból állítja össze az ERP-be való csomagot (`villanyterv/programcsomag.js`, a hozzávalók a `villanyterv/csomag/` mappában). Minden kiadott módosításnál emeld a „Verzió:” számot a `villanyterv/index.html`-ben, írj egy sort a `csomag/valtozasok.txt`-be, új fájlnál pedig egészítsd ki a `csomag/lista.json`-t. Ügyfél terve a csomagba sem kerülhet.

A tervek a böngészőben maradnak. A kollégának küldött link (`#k=…`) a tervet a megadott jelszóval titkosítva tartalmazza, az eredeti alaprajz képe nélkül, és csak megnézhető. Ügyfél terve ne kerüljön ebbe a nyilvános tárolóba.

A tervek a „21 Villanyterv” nevű Drive-mappákba is menthetők (`villanyterv/drive.js`). A Drive gomb egy Apps Script kódot ad, amelyet a felhasználó a saját Google-fiókjában tesz közzé webalkalmazásként. A cím és a véletlen kulcs csak a böngészőben van, ebbe a tárolóba nem kerülhet.

A `data-sajat` jelű kártya (villanyterv, bútortervező, raktár) vendégnek nem osztható meg a Beállításokban.
