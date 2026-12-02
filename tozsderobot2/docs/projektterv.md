# TŐZSDEROBOT 2.0
## Teljes műszaki, infrastruktúra- és AI-fejlesztési projektterv

**Dokumentum dátuma:** 2026. december 2.
**Állapot:** Tervezés → a 2. fázis (Admin és AI-fejlesztési központ) megvalósítása elindult
**Projekt:** TŐZSDEROBOT 2.0 – Önállóan tanuló AI-kereskedési rendszer

> Ez a fájl a tulajdonos által megadott kiinduló követelményspecifikáció. Ez az egyetlen közös forrás
> a ChatGPT/OpenAI és a Claude Code számára. Módosítani csak a tulajdonos jóváhagyásával szabad.

---

## 1. A projekt célja

Teljesen új, mesterséges intelligenciára épülő, automatizált tőzsdei elemző és virtuális kereskedési rendszer létrehozása.

A projekt nem a korábbi TŐZSDEROBOT továbbfejlesztése. Új kódbázissal, új adatbázissal, új fejlesztési környezettel és különálló infrastruktúrával indul.

A régi TŐZSDEROBOT-ot meg kell őrizni archiválva. Sem a kódját, sem az adatbázisait, sem a futó szolgáltatásait nem szabad automatikusan módosítani vagy törölni.

A rendszer alapvető célja, hogy:

- Egyszerre 10–20 pénzügyi piacot figyeljen.
- Folyamatosan elemezze a gyertyákat és az árfolyammozgásokat.
- Mesterséges intelligenciával készítsen előrejelzéseket.
- Rögzítse minden előrejelzésének és döntésének körülményeit.
- Ellenőrizze, hogy előrejelzései megvalósultak-e.
- Fokozatosan tanuljon az új piaci adatokból.
- Képes legyen modelleket újratanítani és összehasonlítani.
- Virtuális kereskedéssel tesztelje a döntéseit.
- Egy magyar nyelvű webes vezérlőközpontból működjön.

Az első kiadás kizárólag PAPER kereskedést engedélyez.

## 2. A fejlesztés alapelve

**Elsőként nem a kereskedési motort, hanem az adminisztrációs és AI-fejlesztési központot kell elkészíteni.**

A tulajdonos célja, hogy a fejlesztés során ne kelljen folyamatosan terminálparancsokat és programkódokat másolgatnia.

A webes adminfelületen megfogalmazott fejlesztési utasítások hitelesített jóváhagyás után automatikusan eljuthassanak a megfelelő AI-fejlesztőhöz.

A fejlesztői központ legyen a rendszer első ténylegesen működő modulja.

## 3. A négy AI-technológia

### 3.1. XGBoost – Piaci előrejelzés
- Gyertyák numerikus adatainak elemzése.
- Trendek, lendület és volatilitás értékelése.
- Rövid távú ármozgások valószínűségének becslése.
- Közös alapmodell alkalmazása.
- Piaconkénti modellek vagy finomítások támogatása.
- Időszakos újratanítás.

### 3.2. River – Folyamatos tanulás
- Új piaci megfigyelések feldolgozása.
- Korábbi előrejelzések kiértékelése.
- Fokozatos modellfrissítés.
- A modell romlásának és a piaci környezet változásának felismerése.
- Tanulási mutatók naplózása.

A rendszer csak olyan adatokból tanulhat, amelyeknek az előrejelzési időtávja már lezárult.

A River nem automatikus hibajavító varázseszköz: ellenőrzött, az adott feladatra alkalmas online tanuló algoritmusokat kell alkalmazni.

### 3.3. OpenAI – AI elemző és fejlesztéstervező
- Kereskedési eredmények összefoglalása.
- Modellhibák elemzése.
- Új stratégiai ötletek kidolgozása.
- Fejlesztési követelmények megfogalmazása.
- Claude Code feladatainak előkészítése.
- Tesztjelentések értelmezése.
- Magyar nyelvű vezetői összefoglalók készítése.

A webes ChatGPT-beszélgetés és a szerveroldali OpenAI API-kapcsolat két külön működési mód.

### 3.4. Claude Code – AI programfejlesztő
- Új programmodulok létrehozása.
- Programhibák javítása.
- Automatizált tesztek készítése.
- Adatbázis-migrációk előkészítése.
- Dokumentáció készítése.
- Kódfelülvizsgálat.
- Fejlesztési jelentések elkészítése.

A Claude Code csak elkülönített fejlesztési munkakörnyezetben hajthat végre automatikus kódmódosítást.

Az élesítés külön jogosultsági és jóváhagyási folyamatot igényel.

## 4. Saját szerver és Proxmox

A rendszer a tulajdonos saját fizikai szerverére kerül, amelyen Proxmox virtualizáció működik.

Ugyanezen a fizikai szerveren működik vagy kerül kialakításra a Mester ERP infrastruktúrája is.

A két projektet külön virtuális gépen, külön adatbázissal, hozzáférésekkel és erőforrás-korlátokkal kell működtetni.

### Tervezett TŐZSDEROBOT virtuális gép

| Paraméter | Induló célérték |
|---|---|
| Operációs rendszer | Ubuntu Server 24.04 LTS |
| vCPU | 4–6 |
| RAM | 12 GB |
| SSD | 100 GB |
| Konténerek | Docker Compose |
| Hálózat | Elkülönített és tűzfallal védett |
| GPU | Kezdetben nem szükséges |
| Mentés | Automatikus, külső célhelyre |

A konfiguráció előzetes becslés. A fizikai CPU, RAM, lemez, hálózat és más VM-ek erőforrásigényének ellenőrzése után pontosítandó.

Az AI-tanítás erőforrás-felhasználása nem veszélyeztetheti a Mester ERP működését.

### Kötelező infrastruktúra-feladatok
- Proxmox hardver- és kapacitásfelmérés.
- BIOS, virtualizációs és tárhelyállapot ellenőrzése.
- Új virtuális gép létrehozása.
- SSH-kulcsos hozzáférés.
- Tűzfal és hálózati szegmentáció.
- HTTPS és biztonságos távoli elérés.
- NTP-időszinkronizálás.
- Monitorozás és riasztás.
- Független biztonsági mentés.
- Visszaállítási próba.
- Szünetmentes áramellátás lehetőségének vizsgálata.

A régi VPS csak sikeres átállás után szüntethető meg.

## 5. Szoftverarchitektúra
- **Backend:** Python és FastAPI.
- **Frontend:** React, TypeScript és reszponzív webes felület.
- **Adatbázis:** PostgreSQL, szükség esetén TimescaleDB idősoros bővítéssel.
- **Aszinkron feldolgozás:** Feladatütemező és háttérmunkások, például Redis-alapú sorral és megfelelő munkafolyamat-kezeléssel.
- **Konténerizáció:** Docker Compose, elkülönített fejlesztési és működési környezet.
- **API-integráció:** LiteLLM Gateway a támogatott nyelvi modell API-k egységes kezeléséhez. Az XGBoost és River Python-könyvtárként működik, ezért nem kell őket a LiteLLM-en keresztül hívni.
- **Git:** Új, önálló GitHub-repository, ellenőrzött változtatásokkal és verziózott kiadásokkal.
- **Dokumentáció:** Architektúra, API-szerződések, adatmodell, telepítési és helyreállítási leírások.

## 6. AI Gateway és fejlesztői átjáró

**AI API Gateway:** OpenAI API-hívások; Anthropic API-hívások, amennyiben szükségesek; kulcskezelés; költségmérés; hívási limitek; hibakezelés; naplózás.

**Fejlesztési feladatközvetítő:** fejlesztési kérések fogadása; hitelesített tulajdonosi jóváhagyás ellenőrzése; feladatok sorba állítása; Claude Code biztonságos elindítása; Git-ágak kezelése; automatikus tesztelés; eredmények és státuszok visszaküldése.

A két átjáró nem ugyanaz. A LiteLLM önmagában nem oldja meg a Claude Code biztonságos, automatikus fejlesztési munkafolyamatát.

## 7. Adminisztrációs és fejlesztési központ

Ez az első megvalósítandó modul.

### Funkciók
1. Tulajdonosi bejelentkezés többtényezős hitelesítéssel.
2. Fejlesztési utasítások létrehozása.
3. OpenAI-elemzések és javaslatok megjelenítése.
4. Claude Code-feladatok létrehozása.
5. Feladatok jóváhagyási jogosultságainak kezelése.
6. Végrehajtási sor.
7. Feladatállapotok.
8. Automatikus teszteredmények.
9. Fejlesztési jelentések.
10. Verzió- és kiadáskezelés.
11. Hibajegyek és naplók.
12. API-használat és AI-költségek követése.

### Fejlesztési feladat státuszai
Piszkozat · Elemzés alatt · Jóváhagyásra vár · Jóváhagyva · Várakozik · Folyamatban · Tesztelés alatt · Elkészült · Sikertelen · Élesítésre vár · Lezárva

### Működési elv
A tulajdonos fejlesztési feladatot ad. A rendszer előkészíti a feladatleírást, és a hitelesített jogosultságok alapján eldönti, indítható-e automatikusan. Claude Code elkülönített munkaterületen végrehajtja a fejlesztést és a teszteket. Az eredmény visszakerül a webes Fejlesztési központba. A tulajdonos megnézheti az eredményt, a módosított fájlokat, a teszteket és a jelentést.

### Fontos biztonsági feltétel
A ChatGPT-beszélgetés szövege, egy Drive-ba feltöltött fájl vagy egy egyszerű API-üzenet önmagában nem jelenthet hiteles tulajdonosi jóváhagyást. A rendszerben külön, ellenőrizhető felhatalmazást kell kialakítani.

## 8. Piaci adatgyűjtés
Kezdetben 10–20 kereskedési eszköz támogatása; a végleges piaclista később kerül meghatározásra.
Idősíkok: 1, 5, 15, 30 perc.
Tárolandó adatok: időbélyeg, nyitó-, maximum-, minimum- és záróár, forgalom, piaci azonosító, adatforrás, adatminőségi státusz, származtatott indikátorok.
Ahol lehetséges, történelmi és valós idejű adatok is rendelkezésre álljanak. Az adatforrások kiválasztásánál ellenőrizni kell a licencfeltételeket, az API-limitet és az adatminőséget.

## 9. AI-előrejelzések és tanulási folyamat
Minden előrejelzéshez tárolni kell: piac, idősík, elemzés időpontja, felhasznált adatok és jellemzők, modellazonosító és verzió, becsült kimenetel, bizonytalanság vagy kalibrált valószínűség, később megfigyelt tényleges eredmény, előrejelzési hiba, kereskedési költségekkel korrigált eredmény.

Tanulási ciklus: adatgyűjtés → adattisztítás és jellemzők → előrejelzés → rögzítés → időtáv kivárása → kiértékelés → online frissítés vagy tanítóadat-bővítés → újraértékelés → jóváhagyott modellverzió alkalmazása.

A tanulómodell és a kereskedésben használt aktív modell elkülönítendő. Az új modell nem válthatja le automatikusan a régit pusztán azért, mert néhány friss ügyletben jobban teljesített.

Minőségellenőrzés: időrendi tanító-, validációs és tesztadatok, walk-forward elemzés, adatszivárgás-ellenőrzés, bizonytalanságmérés, piaci környezetváltozás felismerése.

## 10. Virtuális kereskedési rendszer
Funkciók: virtuális számla, több piac, pozíciónyitás és -zárás, tőkeelosztás, stop-loss és célár, tranzakciós költségek, spread és csúszás modellezése, ügyletnaplózás, portfólióérték, profit- és veszteségkimutatás.

Kockázati feltételek: minden ügylet előtt külön kockázatkezelő vizsgálja meg a műveletet; korlátozni kell a pozícióméretet, a kitettséget, a napi veszteséget és a párhuzamos ügyletek számát; automatikus leállítási lehetőség; adatkimaradás vagy rendellenes modellviselkedés esetén a kereskedés tiltása. A valós pénzes kereskedés nincs engedélyezve az első kiadásban.

## 11. Magyar nyelvű webes felület – főmenü
Áttekintés · Piacfigyelő · AI Tanulási központ · Stratégiák · Virtuális kereskedés · Visszatesztelés · Fejlesztési központ · Rendszerfelügyelet

## 12. Fejlesztési ütemterv
- **0. fázis – Részletes felmérés:** hardver, Proxmox, Mester ERP erőforrásigény, régi rendszer archiválása, költség- és adatforrás-döntések. Eredmény: jóváhagyott infrastruktúraterv.
- **1. fázis – Fejlesztői alapinfrastruktúra:** VM, GitHub-repó, projektváz, adatbázis, Docker, biztonsági alapok, teszt- és telepítési automatizálás.
- **2. fázis – Admin és AI-fejlesztési központ:** tulajdonosi admin, AI API Gateway, feladatsor, Claude Code- és OpenAI-integráció, jóváhagyási és jogosultsági rendszer, tesztjelentések feldolgozása.
- **3. fázis – Adatgyűjtés.**
- **4. fázis – AI Tanulási motor:** XGBoost, River, modellverziózás, előrejelzésnapló, visszacsatolás, értékelés.
- **5. fázis – PAPER kereskedés:** virtuális számla, végrehajtás, kockázatkezelés, portfólió, backtest és walk-forward.
- **6. fázis – Integrált AI-elemzés.**
- **7. fázis – Stabilizálás:** tartós szimulált működés, terheléses és biztonsági vizsgálat, mentési próba, verziózott kiadás.

## 13. Biztonság és jogosultságok
Elkülönített jogosultságok: tulajdonos, fejlesztési feladatokat kezelő szolgáltatás, AI-elemző, kereskedési szimulátor, rendszerfelügyelet. A fejlesztői agent nem kaphat korlátlan hozzáférést a Proxmox-hoz, a Mester ERP-hez vagy a teljes hálózathoz. A fejlesztői munkák konténeres vagy egyéb biztonságosan elkülönített munkakörnyezetben fussanak. A kulcsok és jelszavak központilag, biztonságos titokkezeléssel legyenek tárolva. A rendszer összes fontos tevékenysége auditálható legyen.

## 14. Mentések és dokumentáció
Kötelező mentési elemek: PostgreSQL, konfigurációk, modellállományok, fejlesztési feladatok, auditnaplók, telepítési leírások, kritikus titkosítási és helyreállítási információk védett módon. A mentéseknek a fizikai szervertől elkülönített helyen is rendelkezésre kell állniuk. A mentés sikerességét visszaállítási teszttel kell igazolni.

## 15. Előfizetések és költségek
XGBoost és River: helyben futó Python-könyvtár. OpenAI: szerveroldali API, elkülönített költségkerettel. Claude Code: fejlesztői hozzáférés; automatizált feladatoknál a hitelesítés és díjazás ellenőrzendő. LiteLLM: saját üzemeltetésű átjáró, a külső modellhívások díjai ettől nem szűnnek meg. Fel kell mérni a piaci adat, internet, áram, háttértár, mentés és opcionális GPU költségeit. Havi költségkeretek, forgalmi korlátok és figyelmeztetések szükségesek.

## 16. Teljesítménykövetelmények
A piacfigyelés ne álljon le a modell tanítása miatt; az AI-elemzések és a fejlesztések külön feladatsorokban fussanak; a szolgáltatások hibái ne állítsák le a teljes rendszert; a modellfrissítések visszavonhatók legyenek; a Mester ERP erőforrásait védett korlátok biztosítsák; a terhelést valós mérés alapján optimalizáljuk.

## 17. Későbbi bővítési lehetőségek
GPU-gyorsítás, további modellek, hír- és makroadatok, több bróker és adatforrás, automatikus stratégiajavaslatok, mobil értesítések, szimulált stratégiaverseny, külön AI-tanító gép. A LIVE kereskedés kizárólag későbbi, külön műszaki, biztonsági és tulajdonosi jóváhagyási folyamat tárgya lehet.

## 18. Nyitott döntések
1. A fizikai Proxmox-szerver tényleges CPU- és RAM-kapacitása.
2. A TŐZSDEROBOT számára biztosítható erőforrások.
3. A 10–20 figyelt piac végleges listája.
4. A történelmi és valós idejű piaci adatforrások.
5. A PAPER kereskedéshez használt bróker vagy szimulátor típusa.
6. Az OpenAI és Anthropic API-k havi költségkerete.
7. Az új rendszer domainje.
8. Az automatizált fejlesztések jóváhagyási határai.

## 19–20. Első feladat és utasítás AI-fejlesztőknek
A projektet a 0. és 1. fázissal kell indítani (infrastruktúrafelmérés, architektúra, jogosultsági modell, admin műszaki terve, LiteLLM és Claude Code integrációs terve, adatbázis és API szerkezete, biztonsági és mentési terv, költségbecslés). A jelenlegi éles rendszereket tilos módosítani a terv külön jóváhagyása nélkül. Ne induljon kereskedési algoritmus fejlesztése az admin- és fejlesztési alapinfrastruktúra elkészítése előtt. Minden szakasz végén magyar állapotjelentés, tesztösszesítő és javaslat a következő lépésre. Az első verzió kizárólag virtuális kereskedésre alkalmas.

**A fejlesztés alapelve: előbb a biztonságos fejlesztési platform, utána az AI-kereskedési rendszer.**
