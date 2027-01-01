# Családi ház

- A tulajdonos kérésére van a nyilvános tárolóban. Cím, név, helyrajzi szám, eredeti tervlap és fotó nem kerülhet bele.
- Méretet az `src/adatok.js`-ben módosíts. Ami nem a tervből vagy mérésből való, azt írd az `EGYEZTETES` listába.
- A bejáratnál nincs virágláda és növény, ne tedd vissza (a tulajdonos kérése, 2027-01-01).
- A hőszigetelés széle sehol ne maradjon vakolatlan: a vakolat vagy a kő minden sarkon fusson túl a szigetelés végén.
- A tető 30 fokos, helyszíni mérés alapján (a terven 25).
- Eresz: a bejárati betonoszloptól a deszka széléig 113 cm (mért, 2027-01-01). Ebből jön a 87 cm a kész faltól (`ALAP.eresz`).
- A külső a 2027-01-01-i fotók szerint készült: fehér vakolat kő nélkül, szürke lábazat, antracit nyílászárók és csatorna, burkolatlan beton járda, térköves parkoló, négyféle kerítés. A járda 14 cm-rel van a szegélykő fölött és 99 cm-re nyúlik túl a háló oldalfalán (mért). A többi kerti méret becsült.
- Két nézet van (`beall.nezet`): `terv` = a tervlapok szerint (25 fok, 64 cm eresz, kőburkolat, vázkerámia), `valos` = a megvalósult ház (alapértelmezett). Falak: `FALAK_TERV` és `FALAK_VALOS`, helyiségek: `SZOBAK_TERV` és `SZOBAK_VALOS`.
- A megvalósult belső rész az `src/belso.js`-ben van: nyitott nappali és étkező, galéria, falépcső, tetőtér, redőnyök, autók, olajfa, bútorok.
- Az előszoba, a beugró és a fürdő falai az `eloszoba/` bútorterv méretezett alaprajzából jönnek: ház x = 1935 − z/10, ház y = 355 + x/10 (ott mm, itt cm).
- Falazat a valóságban: VIABLOKK pórusbeton (a tulajdonos „visblokk” szava), nem égetett kerámia.
- Az első kerítésoszlop 80 cm-re áll a háztól, a vápában jobbra-balra 10 cm lemez látszik (a tulajdonos közlése).
- Autók rendszám nélkül: Ford Ranger, Hyundai Kona, Tesla Model 3. A fóliasátor alatt olajfa van.
- Redőny: a `REDALAP` a fotókon látszó négy árnyékoló. A többi `'r'` jelű feltételezett.
- A galéria és a tetőtér mérete becsült. Ha megjön a három mérés (galéria padlója, korlát, legmagasabb pont), írd át: `SZ.fodem`, `KARFA`, `LEP`, `FENT`.
- A ház fotói csak a tulajdonos gépén vannak, a tárolóba nem kerülhetnek.
