// A ház méretei. Minden szám centiméter. x: balról jobbra, y: a kert felől (0) az utca felé, magasság: a kész padló a 0.
// Forrás: 2023.10.13-i építész és 2023.10.07-i statikai terv. A felmérés után itt kell átírni a számokat.
const ALAP = { fok: 30, eresz: 87 };          // fok: a tulajdonos mérése (a terven 25). eresz: a mért 113 cm (betonoszloptól a deszka széléig) a kész faltól számolva
const SZ = { alapAlja: -145, savTeteje: -65, lemezAlja: -40, lemez: -25, teglaTeteje: 275, fodemAlja: 285, fodem: 300, kulso: -18, jarda: -4, lamb: 268 }; // kulso: talaj (járda teteje mínusz a mért 14 cm), lamb: lambéria alja a falnál, fotóról becsülve
// falak: ir H = x irányú, V = y irányú; a0-a1 hossz, b0-b1 vastagság, kul: melyik oldala van kívül (-1: b0, 1: b1, 0: belső fal)
// nyílás: [kezdet, vége, parapet, felső él, típus, név, (belső ajtónál) pánt oldala a/b, nyílás iránya -1/1]
const FALAK_TERV = [
 { n:'Kerti fal, jobb tömb', ir:'H', a0:775,a1:2280,b0:0,b1:30,kul:-1, ny:[[818,1118,0,240,'ablak','Étkező üvegfal','zs'],[1236,1336,0,240,'kulsoajto','Mosókonyha kültéri ajtó'],[1480,1630,90,240,'ablak','Gyerekszoba (T-04) ablak','r'],[2030,2180,90,240,'ablak','Gyerekszoba (T-06) ablak','r']] },
 { n:'Jobb oldali végfal', ir:'V', a0:30,a1:765,b0:2250,b1:2280,kul:1, ny:[[555,705,90,240,'ablak','Gyerekszoba (T-05) ablak','r']] },
 { n:'Utcai fal, jobb tömb', ir:'H', a0:805,a1:2280,b0:765,b1:795,kul:1, ny:[[975,1175,0,240,'ablak','Konyha teraszajtó'],[1298,1378,180,240,'ablak','WC ablak'],[1425,1575,0,240,'bejarat','Bejárati ajtó'],[1705,1765,90,240,'ablak','Gyerek fürdő ablak 1'],[1815,1875,90,240,'ablak','Gyerek fürdő ablak 2']] },
 { n:'Konyhaterasz oldalfala', ir:'V', a0:765,a1:945,b0:775,b1:805,kul:1, veg:'a', ny:[[845,905,0,240,'ablak','Nappali oldalablak']] },
 { n:'Utcai fal, bal tömb', ir:'H', a0:0,a1:805,b0:945,b1:975,kul:1, ny:[[250,330,180,240,'ablak','Szülői fürdő ablak'],[535,655,0,240,'ablak','Nappali utcai ablak']] },
 { n:'Bal oldali végfal', ir:'V', a0:275,a1:945,b0:0,b1:30,kul:-1, ny:[[630,730,0,240,'ablak','Szülői háló ablak','r']] },
 { n:'Teraszfal, bal tömb', ir:'H', a0:0,a1:775,b0:245,b1:275,kul:-1, ny:[[102,282,0,240,'ablak','Szülői háló teraszajtó','r'],[350,650,0,240,'ablak','Nappali teraszajtó']] },
 { n:'Terasz oldalfala', ir:'V', a0:30,a1:275,b0:775,b1:805,kul:-1, veg:'b', ny:[[30,210,0,240,'ablak','Étkező teraszajtó','zs']] },
 { n:'Főfal: háló és nappali között', ir:'V', a0:275,a1:945,b0:330,b1:350,kul:0, ny:[[315,405,0,210,'ajto','Szülői háló ajtó','a',-1]] },
 { n:'Főfal: nappali és konyha között', ir:'V', a0:455,a1:765,b0:775,b1:795,kul:0, ny:[] },
 { n:'Főfal: étkező és mosókonyha között', ir:'V', a0:30,a1:335,b0:1155,b1:1175,kul:0, ny:[] },
 { n:'Főfal: közlekedő mellett', ir:'H', a0:1155,a1:2250,b0:335,b1:355,kul:0, ny:[[1260,1335,0,210,'ajto','Mosókonyha ajtó','a',-1],[1660,1750,0,210,'ajto','Gyerekszoba (T-04) ajtó','b',-1],[1837,1927,0,210,'ajto','Gyerekszoba (T-06) ajtó','a',-1]] },
 { n:'Főfal: konyha és kamra között', ir:'V', a0:465,a1:765,b0:1235,b1:1255,kul:0, ny:[] },
 { n:'Főfal: fürdő és gyerekszoba között', ir:'V', a0:355,a1:765,b0:1935,b1:1955,kul:0, ny:[[365,455,0,210,'ajto','Gyerekszoba (T-05) ajtó','a',1]] },
 { v:1,n:'Szülői fürdő fala', ir:'H', a0:30,a1:330,b0:785,b1:795,kul:0, ny:[[190,265,0,210,'ajto','Szülői fürdő ajtó','b',-1]] },
 { v:1,n:'Szülői zuhany fala', ir:'V', a0:865,a1:945,b0:125,b1:135,kul:0, ny:[] },
 { v:1,n:'Mosókonyha és T-04 között', ir:'V', a0:30,a1:335,b0:1405,b1:1415,kul:0, ny:[] },
 { v:1,n:'T-04 és T-06 között', ir:'V', a0:30,a1:335,b0:1820,b1:1830,kul:0, ny:[] },
 { v:1,n:'Kamra fala a közlekedőnél', ir:'H', a0:1255,a1:1425,b0:465,b1:475,kul:0, ny:[[1297.5,1372.5,0,210,'ajto','Kamra ajtó','a',-1]] },
 { v:1,n:'Kamra és WC között', ir:'H', a0:1255,a1:1415,b0:627.5,b1:637.5,kul:0, ny:[] },
 { v:1,n:'Előszoba bal fala', ir:'V', a0:475,a1:765,b0:1415,b1:1425,kul:0, ny:[[646,721,0,210,'ajto','WC ajtó','a',-1]] },
 { v:1,n:'Beépített szekrény oldala', ir:'V', a0:465,a1:525,b0:1575,b1:1585,kul:0, ny:[] },
 { v:1,n:'Beépített szekrény hátfala', ir:'H', a0:1575,a1:1745,b0:525,b1:535,kul:0, ny:[] },
 { v:1,n:'Zuhany és szekrény közötti fal', ir:'V', a0:465,a1:590,b0:1745,b1:1755,kul:0, ny:[] },
 { v:1,n:'Gyerek fürdő fala a közlekedőnél', ir:'H', a0:1755,a1:1935,b0:465,b1:475,kul:0, ny:[[1780,1870,0,210,'ajto','Gyerek fürdő ajtó','b',1]] },
 { v:1,n:'Előszoba és fürdő között', ir:'V', a0:535,a1:765,b0:1635,b1:1645,kul:0, ny:[] },
 { v:1,n:'Gyerek zuhany fala', ir:'H', a0:1645,a1:1755,b0:665,b1:675,kul:0, ny:[] },
];
// helyiségek: téglalapok [x0,y0,x1,y1], m2 = a terven szereplő terület
const SZOBAK_TERV = [
 ['T-01','Előszoba',6.17,'k',[[1425,465,1575,765],[1575,535,1635,765]]],['T-02','WC',1.98,'k',[[1255,637.5,1415,765]]],
 ['T-03','Közlekedő',8.51,'k',[[1235,355,1935,465],[1585,465,1745,525]]],['T-04','Gyerekszoba',12.21,'l',[[1415,30,1820,335]]],
 ['T-05','Gyerekszoba',11.95,'l',[[1955,355,2250,765]]],['T-06','Gyerekszoba',12.67,'l',[[1830,30,2250,335]]],
 ['T-07','Gyerek fürdő',7.44,'k',[[1755,475,1935,765],[1645,535,1755,765]]],['T-08','Kamra',2.38,'k',[[1255,475,1415,627.5]]],
 ['T-09','Mosókonyha',7.16,'k',[[1175,30,1405,335]]],['T-10','Konyha',18.43,'k',[[795,355,1235,765]]],
 ['T-11','Étkező',12.56,'k',[[805,30,1155,355]]],['T-12','Nappali',29.83,'k',[[350,275,775,945],[775,275,805,355],[775,355,795,455]]],
 ['T-13','Szülői háló',15.59,'l',[[30,275,330,785]]],['T-14','Szülői fürdő',4.32,'k',[[30,795,330,945]]],
];
// a megvalósult állapot eltérései. Az előszoba, a beugró és a fürdő falai az előszoba-bútorterv méretezett alaprajzából (V13) valók.
const KIMARAD=['Előszoba bal fala','Beépített szekrény oldala','Beépített szekrény hátfala','Zuhany és szekrény közötti fal','Gyerek fürdő fala a közlekedőnél','Előszoba és fürdő között','Kamra fala a közlekedőnél','Kamra és WC között'];
const FALAK_VALOS = [...FALAK_TERV.filter(w=>!KIMARAD.includes(w.n)).map(w=>w.n==='Utcai fal, jobb tömb'?{...w,ny:w.ny.map(o=>o[4]==='bejarat'?[1431,1581,...o.slice(2)]:o)}:w.n==='Gyerek zuhany fala'?{...w,a0:1643}:w),
 { v:1,n:'Kamra fala a közlekedőnél', ir:'H', a0:1255,a1:1419,b0:469,b1:479,kul:0, ny:[[1297.5,1372.5,0,210,'ajto','Kamra ajtó','a',-1]] },
 { v:1,n:'Kamra és WC között', ir:'H', a0:1255,a1:1419,b0:627.5,b1:637.5,kul:0, ny:[] },
 { v:1,n:'Előszoba és WC közötti fal', ir:'V', a0:469,a1:765,b0:1419,b1:1429,kul:0, ny:[[647,727,0,210,'ajto','WC ajtó','a',-1]] },
 { v:1,n:'Beugró hátfala (a fürdő felé tolva)', ir:'H', a0:1633,a1:1842,b0:538,b1:548,kul:0, ny:[] },
 { v:1,n:'Beugró vége', ir:'V', a0:469,a1:538,b0:1832,b1:1842,kul:0, ny:[] },
 { v:1,n:'Előszoba és fürdő közötti fal (az ülőke fala)', ir:'V', a0:548,a1:765,b0:1633,b1:1643,kul:0, ny:[] },
 { v:1,n:'Gyerek fürdő fala a közlekedőnél', ir:'H', a0:1842,a1:1935,b0:469,b1:479,kul:0, ny:[[1849,1929,0,210,'ajto','Gyerek fürdő ajtó','b',1]] },
];
// az 5. mező: sz = a megvalósult falakból számolt terület
const SZOBAK_VALOS = SZOBAK_TERV.map(z=>{const uj={'T-01':[[1429,469,1633,765],[1633,469,1832,538]],'T-02':[[1255,637.5,1419,765]],'T-03':[[1235,355,1935,469]],'T-07':[[1643,548,1935,765],[1842,479,1935,548]],'T-08':[[1255,479,1419,627.5]]}[z[0]];return uj?[z[0],z[1],uj.reduce((s,q)=>s+(q[2]-q[0])*(q[3]-q[1])/1e4,0),z[3],uj,1]:z});
// ahol a tetőig nyitott a tér, ott nincs födém: nappali, étkező, lépcső
const NYITOTT = [[350,275,775,945],[775,275,805,355],[805,30,1155,355],[1175,30,1262,335]];
// árnyékolók, amelyek a fotókon látszanak, és a fotózáskori állásuk (1 = lent)
const REDALAP = {'Étkező üvegfal':1,'Étkező teraszajtó':1,'Gyerekszoba (T-04) ablak':1,'Szülői háló ablak':1};
let FALAK=FALAK_VALOS, SZOBAK=SZOBAK_VALOS;
// sávalapok [x0,y0,x1,y1,név]
const SAVOK = [[775,0,2280,50,'Kerti sávalap, jobb tömb'],[2230,50,2280,745,'Jobb oldali sávalap'],[805,745,2280,795,'Utcai sávalap, jobb tömb'],[775,50,825,745,'Sávalap a két tömb között'],[755,745,805,925,'Sávalap a konyhaterasznál'],[0,925,805,975,'Utcai sávalap, bal tömb'],[0,295,50,925,'Bal oldali sávalap'],[0,245,775,295,'Terasz felőli sávalap'],[315,295,365,925,'Belső sávalap: háló és nappali'],[825,320,2230,370,'Belső sávalap: közlekedő'],[1180,50,1230,320,'Belső sávalap: mosókonyha'],[1180,370,1230,745,'Belső sávalap: konyha'],[1920,370,1970,745,'Belső sávalap: fürdő']];
const LABAK = [[775,0,2280,30],[2250,30,2280,765],[805,765,2280,795],[785,30,815,765],[775,765,805,945],[0,945,805,975],[0,275,30,945],[0,245,785,275],[325,275,355,945],[815,330,2250,360],[1190,30,1220,330],[1190,360,1220,765],[1930,360,1960,765]];
const HAZ = [[0,245,775,975],[775,0,805,975],[805,0,2280,795]];
const PILLEREK = [[5,5,30,30,'Terasz pillér'],[1232.5,945,1257.5,970,'Bejárati pillér, bal'],[1655,945,1680,970,'Bejárati pillér, jobb']];
const TELEK = [-1263,-590,2830,1496];
const EGYEZTETES = [
 ['Tető hajlásszöge','A terven 25 fok, a helyszínen mért érték 30 fok. A modell 30 fokkal készült. Több szarufán is mérd meg, telefonnal 1-2 fok eltérés könnyen előfordul.'],
 ['Ereszkinyúlás','A bejárati betonoszloptól a deszka széléig 113 cm a mérés szerint. Ebből a kész faltól 87 cm jön ki, és a modell körben ugyanennyivel számol.'],
 ['Ház magassága','A terasz betonja 14 cm-rel van a szegélykő fölött, ferdén tartott szalaggal mérve. A járda a modellben 4 cm-rel van a kész padló alatt, ez becsült.'],
 ['Lambéria magassága','A falnál a fotók alapján becsült 2,68 m. Egy mérés kellene a járdától a lambériáig.'],
 ['Tető magassága','30 foknál a gerinc a talpszelemen változatlan helyével számolva jön ki. A valódi gerincmagasságot meg kell mérni.'],
 ['Terasz oszlopai','Az építész alaprajzon egy oszlop van, a statikai terven kettő. A modellben egy szerepel.'],
 ['Szülői fürdő ablaka','A statikai terv a bal oldali végfalon is jelöl egy 80 cm-es nyílást, az építész terv nem. A modell az építész tervet követi.'],
 ['Hőszigetelés vastagsága','A rétegrend ugyanabban a sorban 20 és 15 cm-t is ír. A modellben 20 cm van.'],
 ['Alapozás szintje','Az építész metszeten a sávalap alja -1,45 m, a statikai terven -1,40 m. A modell az építész metszet szintjeit használja.'],
 ['Pillérek alapja','A pillérek alatti alaptest méretét a terv nem írja ki. A modellben 50 × 50 cm-es, becsült.'],
 ['Szelemenek és szarufák','A méretük (15/15 és 7,5/15) és a 90 cm-es kiosztás a tervből való, az egyes szarufák pontos helye közelítés.'],
 ['Szülői háló bal oldali ablaka','A terven 90 cm-es parapettel szerepel, a fotókon padlóig ér. A 100 cm-es szélesség a tervből való.'],
 ['Parkoló, kerítés, kavicssáv','A helyük és a formájuk a fotókról, a telekhatár a kitűzési tervről való. A hosszuk és a magasságuk becsült, ezeket meg kell mérni.'],
 ['Lefolyócsövek','A fotókon öt cső azonosítható biztosan, ezek szerepelnek. A két tető találkozásánál egyik képen sem látszik cső.'],
 ['Falazat','A megvalósult nézetben a falak a te közlésed szerint VIABLOKK pórusbeton elemből vannak. A falvastagság a tervből való, a blokkok rajzolt mérete jelképes.'],
 ['Előszoba és fürdő','A falak az előszoba-bútorterv méretezett alaprajzából valók. A bejárati ajtó szélessége a terv szerinti 150 cm. A zuhany fala a fürdőben a tervből maradt, ezt ellenőrizni kell.'],
 ['Galéria','A födém a terv szerinti 3,00 m-en van, a korlát 98 cm-es magassága és a galéria széle a fotókról becsült. Három mérés kell: padlótól a galéria padlójáig, a korlát magassága, a galéria padlójától a legmagasabb pontig.'],
 ['Tetőtér','A szoba és a tároló közti fal, valamint a tároló oldalfalainak helye a fotókról becsült.'],
 ['Falépcső','A helye a fotókról biztos, a fokok száma, a szélessége és a dőlése becsült.'],
 ['Redőnyök','Négy ablaknál látszik árnyékoló a fotókon. A T-05 és T-06 gyerekszobánál és a háló teraszajtajánál feltételeztem redőnyt. Írd meg, hol van még, vagy hol nincs.'],
 ['Autók, olajfa, berendezés','Az autók a gyári méretükkel készültek, a helyük a fotókról van. A fóliasátor, az olajfa és a bútorok mérete becsült.'],
];
