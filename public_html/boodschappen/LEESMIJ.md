# Mulschappen (boodschappen-app)

Er is ook een tweede versie, ingericht voor Albert Heijn: **Mulschappen AH** in `../mulschappen-ah/`
(zie de LEESMIJ daar). Beide apps delen dezelfde gegevens. Deze app ruimt bij een update alleen zijn
eigen caches op (`boodschappen-...`), zodat de twee apps elkaar niet storen.

Een web-app (werkt op telefoon en computer, ook "toevoegen aan beginscherm") voor:

1. **Gerechten**: eerst vraagt de app hoe de gerechten van vorige keer waren (duim omhoog of omlaag).
   Dan kies je hoeveel avondeten, lunches en tussendoortjes je wilt (standaard 4, 2 en 1) en kies je
   uit een waaier van gerechten. De waaier is altijd een mix: ongeveer een op de drie kaarten is
   **Bekend** (al eens gekozen, lekker gevonden of een eigen recept), de rest is **Nieuw** (vooral nieuw
   gevonden recepten van jullie receptensites); dat staat als label op elke kaart. Gevonden recepten
   nemen de plaats in van nieuwe kaarten zonder foto. Bij een bekend gerecht zonder foto (een ingebouwd
   recept of een dat Claude bedacht) zoekt Claude eenmalig een echt recept dat erop lijkt; dat neemt
   dan de plaats in, met foto, ingrediënten en link, en houdt hoe vaak jullie het kozen. Eigen recepten
   blijven zoals ze zijn. Die waaier past bij je smaak: bij de eerste keer kies je wat je
   lekker vindt, en daarna leert de app van wat je kiest, wat je overslaat en hoe het smaakte. Er zitten
   ruim 60 recepten in de app (zonder foto). Met een API-sleutel zoekt Claude er echte recepten bij van jullie
   receptensites (standaard Allerhande, Picnic, Green Kitchen Stories, Ottolenghi en The Guardian; aan
   te passen bij Instellingen > Receptensites). Claude opent elk recept echt op die site; de app bewaart
   de naam, de foto die de site bij het recept zet, de ingrediënten, de stappen kort in eigen woorden
   en een knop *Volledig recept op ...*. Deze echte recepten met foto staan altijd vooraan in de waaier;
   de ingebouwde recepten komen daarna. Recepten die Claude niet zelf geopend heeft, of van een andere
   site, worden weggegooid. Het zoeken gebeurt met Claude Haiku 5.5 (veel goedkoper dan Opus) en het vaste deel van de
   opdracht wordt tijdelijk onthouden (prompt caching). Elke zoekronde kost wat API-gebruik (elke geopende receptpagina telt mee); je kunt automatisch zoeken
   uitzetten en dan zelf op *Zoek online recepten* tikken (achteraan in de waaier). De ingebouwde
   recepten kun je daar ook uitzetten. Daarna kies je: eerst **Voorraad** fotograferen (optioneel; Claude herkent
   wat er nog is) of meteen door naar Aanvullen.
2. **Aanvullen**: de ingrediënten van je gerechten (wat niet in huis is) en de gebruikelijke boodschappen
   worden voorgesteld. Voorraad zoals olie en sauzen staat op 0, met de vraag of je het nog hebt.
   Daarna vraagt de app: "Mis je nog bijvulproducten?" met de producten die je *af en toe* koopt.
3. **Lijst** controleren en aanvullen met plus/min en een zoekbalk met generieke namen
   ("volkoren pasta", "jonge kaas 35+"), met het aantal producten, een prijsschatting en de gezondheidscheck.
4. **Bestellen met Claude**: "Open in Claude" opent de Claude-app of claude.ai met een kant-en-klare
   opdracht. Claude vult het mandje in Chrome op je computer (Claude in Chrome), ook als je de opdracht
   vanaf je telefoon geeft. De opdracht staat ook op je klembord. Als laatste stap opent Claude een
   Mulschappen-link in Chrome; je telefoon krijgt dan de melding "Claude is klaar" en Mulschappen vraagt
   "Is je bestelling compleet?". Zo heb je bedenktijd om je mandje na te kijken; pas als je *Ja* zegt,
   wordt bij Albert Heijn je mandje ingelezen. Afrekenen doe je zelf. Bestellen kan bij AH, Jumbo, PLUS, Hoogvliet en eigen winkels
   met een website (kies bij Instellingen > Bestellen bij).

**Tempo van Claude.** De hele lijst gaat in één opdracht naar Claude. Claude bepaalt zelf een rustig
tempo: één product tegelijk, niets vooruit klaarzetten en bij een lange lijst af en toe een pauze, zodat
de winkel niet te veel verzoeken vlak achter elkaar krijgt (Albert Heijn blokkeerde dat eerder). Krijgt
Claude toch een blokkade, dan stopt hij en zegt wat er al in het mandje ligt. Producten met een vaste
AH-link opent Claude direct, zonder eerst te zoeken. Die links leert de app vanzelf als je je mandje inleest.

**Vaste lijst: vaak en af en toe.** Bij Instellingen staat je vaste lijst in twee delen: wat je bijna
elke keer koopt, en wat je af en toe bijvult (standaard: voorraad zoals olie, kruiden en sauzen,
huishouden en verzorging). Verplaats een product met de knop erbij. Af-en-toe-producten worden niet
automatisch voorgesteld, maar gevraagd na Aanvullen; wat volgens je bestelritme bijna op is, staat
alvast aangevinkt.

**Mandje inlezen (Chrome-extensie):** met de extensie *Mulschappen koppeling* (`tools/mulkuik-extensie`,
download `mulkuik-extensie.zip`) leest Mulschappen bij het afronden je AH-winkelmandje in, ook vanaf je
telefoon: een computer met Chrome en Mulschappen open doet het lezen. Je ziet wat je bij AH hebt vervangen
of toegevoegd; dat wordt je nieuwe vaste product en telt mee als gekocht. Wat niet in je mandje lag,
blijft op je lijst. De extensie bestelt en betaalt niets.

**Meldingen:** zet bij Instellingen > Meldingen de meldingen aan op je telefoon (op een iPhone alleen als
Mulschappen op je beginscherm staat). Je krijgt dan "Claude is klaar", ook als Mulschappen dicht is. De
melding wordt verstuurd door de computer waarop Claude klaar is, via de Chrome-extensie (versie 0.2.0 of
nieuwer); er is geen eigen server voor nodig. Het bericht is versleuteld met de sleutels van je gedeelde
lijst (Web Push).

**Voedingswensen bij zoeken:** typ je "pasta" of "brood", dan staat het product dat bij je wensen
past bovenaan (bijv. volkoren pasta, eiwitrijk brood); het gewone product staat er klein onder.
"Eiwitrijk" is een vaste wens (brood -> eiwitrijk brood, yoghurt -> skyr).

**Voedingswaarden van eigen producten:** met een API-sleutel schat Claude ze automatisch zodra je
een eigen product toevoegt; zonder sleutel vul je ze zelf in. Een eigen product dat inmiddels in de
catalogus staat, wordt automatisch dat catalogusproduct.

**Eigen voedingswensen en winkels:** in Instellingen kun je zelf wensen (bijv. eiwitrijk) en
winkels (naam en eventueel website) toevoegen. Eigen wensen gebruikt Claude bij het uitlezen
van recepten. Van eigen winkels kent de app geen prijzen; met een website zoek je producten
via Google binnen die site en kun je je eigen producten koppelen.

Bij de eerste keer opstarten vraagt de app naar huishoudgrootte, voedingswensen
(volkoren, vega, vegan, glutenvrij, lactosevrij, bio), de vaste boodschappen en de winkels.
Er is een pastel-modus en een zwart-wit modus.

**Vaste lijst als tekst:** bij de eerste keer (en later bij Instellingen) kun je je vaste
boodschappenlijstje gewoon plakken of typen, bijvoorbeeld "2x melk, brood, jonge kaas 35+".
De app zoekt bij elke regel het passende product (rekening houdend met je voedingswensen).
Daarna past de lijst zich aan op wat jullie echt bestellen: hoeveelheden schuiven mee,
producten die je bijna altijd koopt worden voorgesteld, en producten die je de laatste
4 keer niet bestelde kun je met één tik weghalen.

**Opnieuw beginnen** (Instellingen): "Nieuwe ronde" wist alleen de huidige lijst.
"Opnieuw instellen" loopt de vragen opnieuw door en stelt als vaste lijst voor wat jullie in de
laatste bestellingen meestal kochten; geschiedenis, recepten en voorraad blijven bewaard.

**Gezondheidscheck:** producten boven je grenzen worden gemarkeerd (standaard per 100 g:
suikers > 20 g, zout > 1 g, verzadigd vet > 5 g; aan te passen bij Instellingen).
Op de lijst staat een overzicht. De voedingswaarden zijn gemiddelden; het etiket kan afwijken.

**Recepten:** kies een recept en de app laat per ingrediënt zien of het in huis is, al op de
lijst staat of nog nodig is. Met één tik gaan de ontbrekende producten op de boodschappenlijst.
Er zitten een paar standaardrecepten in (aangepast aan je voedingswensen); je kunt eigen
recepten toevoegen, of met de API-sleutel een recept laten uitlezen: plak een link naar een
receptenwebsite (Claude haalt de pagina zelf op), maak een foto van een kookboekpagina of plak
de tekst. Op Android kun je een recept ook vanuit de browser delen naar de geïnstalleerde app. "In huis" komt van de foto's van je voorraad, van wat je laatst bestelde, en van wat
je zelf aanvinkt. Na "Gekookt" worden de gebruikte producten uit de voorraad gehaald
(olie, kruiden en sauzen blijven staan).

**Samen gebruiken:** log in met Google, zet de lijst online en stuur je partner de
uitnodigingslink. Jullie zien dan op beide telefoons direct dezelfde lijst, vaste boodschappen
en geschiedenis. Het "geheugen" (aankoopritme) leert van jullie gezamenlijke bestellingen.

---

## Firebase instellen (eenmalig, ca. 15 minuten)

Firebase bewaart de gedeelde lijst en regelt het inloggen met Google. Het gratis
abonnement (Spark) is ruim genoeg; je hoeft geen betaalgegevens in te vullen.

### 1. Project maken
1. Ga naar <https://console.firebase.google.com> en log in met je Google-account.
2. Klik **Project maken** (of "Add project"). Naam: bijvoorbeeld `boodschappen`.
3. Google Analytics mag **uit**. Klik **Project maken** en wacht tot het klaar is.

### 2. Web-app toevoegen (hier haal je de "config" vandaan)
1. Klik op de projectpagina op het rondje met **`</>`** ("Web").
2. Bijnaam: `boodschappen`. Vink Firebase Hosting **niet** aan. Klik **App registreren**.
3. Je ziet nu een blok code met `const firebaseConfig = { apiKey: "...", ... }`.
   Kopieer die zes waarden naar `firebase-config.js` in deze map
   (of plak ze in de chat met Claude, dan doet die het). Ze zijn niet geheim.
4. Klik **Doorgaan naar console**.
   Kwijt? Tandwieltje linksboven > **Projectinstellingen** > onderaan bij "Jouw apps".

### 3. Inloggen met Google aanzetten
1. Links in het menu: **Build > Authentication** > **Aan de slag**.
2. Tab **Sign-in method** > kies **Google** > zet de schakelaar op **Inschakelen**.
3. Kies je e-mailadres als ondersteuningsadres en klik **Opslaan**.
4. Tab **Settings** > **Geautoriseerde domeinen** > **Domein toevoegen**:
   vul het adres in waar de app komt te staan, bijvoorbeeld `muljoeri.github.io`
   (zie "Online zetten" hieronder). `localhost` staat er al in voor testen.

### 4. Database maken en beveiligen
1. Links: **Build > Firestore Database** > **Database maken**.
2. Kies (als gevraagd) de **Standard**-editie, locatie **eur3 (Europe)**,
   en **Starten in productiemodus**. Klik **Maken**.
3. Open de tab **Regels**, wis wat er staat, plak de volledige inhoud van
   `firestore.rules` uit deze map en klik **Publiceren**.

Klaar. De regels zorgen ervoor dat alleen leden van jullie huishouden de lijst kunnen
lezen of wijzigen; de uitnodigingslink bevat een lang, geheim id.

---

## Online zetten

### Makkelijkst: GitHub Pages (gratis, geen software nodig)
1. Zorg dat deze code op de `master`-branch van de repository staat
   (via een pull request op GitHub: **Pull requests > New** > deze branch > **Merge**).
2. Ga op GitHub naar de repository > **Settings** > **Pages**.
3. Bij "Source" kies **Deploy from a branch**, branch **master**, map **/ (root)**, **Save**.
4. Na een minuut staat de app op:
   `https://muljoeri.github.io/website/public_html/boodschappen/`
5. Voeg `muljoeri.github.io` toe bij de geautoriseerde domeinen (stap 3.4 hierboven).

Let op: de hele repository is openbaar, dus ook je andere pagina's in `public_html` zijn dan
via GitHub Pages te zien. De boodschappengegevens zelf staan niet in de code maar in Firebase,
achter het inloggen.

### Alternatief: Firebase Hosting (vereist Node.js op je computer)
```bash
npx firebase-tools login
npx firebase-tools use --add          # kies je project
npx firebase-tools deploy --only hosting,firestore:rules
```
De app staat dan op `https://<project-id>.web.app` (dat domein is automatisch toegestaan).

### Op de telefoon installeren
- **Android (Chrome):** open het adres, tik op de drie puntjes en kies **App installeren**.
  De app komt dan met het voorraadkast-pictogram tussen je andere apps.
- **iPhone (Safari):** tik op **Delen > Zet op beginscherm**. Log bij voorkeur eerst in via
  Safari zelf; inloggen vanuit de beginscherm-app kan daar soms haperen.

De app werkt daarna ook zonder internet (bijvoorbeeld in de winkel). Wijzigingen worden
gesynchroniseerd zodra er weer verbinding is. Updates komen automatisch binnen.

---

## Lokaal draaien en testen

```bash
cd public_html
python3 -m http.server 8000
# open http://localhost:8000/boodschappen/
```

Testen met de Firebase-emulators (zonder echt project): vul in `firebase-config.js` tijdelijk
`apiKey: "x", projectId: "demo-boodschappen"` in, start vanuit de hoofdmap
`npx firebase-tools emulators:start --project demo-boodschappen --only auth,firestore`
en open `http://localhost:8000/boodschappen/?emulator=1`.

---

## Wat de app wél en (nog) niet doet

| Onderdeel | Status |
|---|---|
| Onboarding, voedingswensen, vaste boodschappen | Werkt |
| Fotoherkenning | Werkt met een eigen Anthropic API-sleutel (Instellingen, per apparaat). Zonder sleutel vink je zelf aan wat je ziet. |
| Lijst met plus/min en zoekbalk | Werkt (ca. 180 generieke producten + eigen producten) |
| Samen gebruiken met Google-account | Werkt na het instellen van Firebase |
| Gerechten kiezen en smaak leren | Werkt; ruim 60 recepten, echte recepten zoeken op receptensites met API-sleutel |
| Recepten met "hebben we dit al?" | Werkt; recept uitlezen van link, foto of tekst met API-sleutel |
| Leren van bestellingen ("geheugen") | Werkt: aankoopritme, gebruikelijke hoeveelheden, "vaak gekocht" |
| Prijsschatting op de lijst | **Schattingen**, geen live prijzen (zie hieronder) |
| Winkelmandje vullen | Met Claude in Chrome op je computer; melding als Claude klaar is, en bij AH je mandje inlezen met de extensie |

### Waarom geen live prijzen en automatisch winkelmandje?

Picnic en Albert Heijn hebben **geen openbare API** voor prijzen of winkelmandjes.
Er bestaan onofficiële, nagebouwde koppelingen (zoals `python-picnic-api`) waarmee een eigen
server met jouw winkelaccount kan inloggen en producten in je mandje kan zetten. Dat valt
buiten de voorwaarden van de winkels, vraagt om het opslaan van je winkelwachtwoord op een
server, en kan zonder waarschuwing stoppen met werken. Daarom zit dit er niet in.

## Bestanden

- `index.html`, `style.css` - pagina en vormgeving (ronde vormen, pastel / zwart-wit)
- `app.js` - schermen en logica
- `catalog.js` - generieke productcatalogus, voedingslabels, voedingswaarden, winkels en prijsschattingen
- `learn.js` - het lerende deel (aankoopritme, voorstellen)
- `recipes.js` - standaardrecepten, smaak leren en gerechten voorstellen, en de controle of ingrediënten in huis zijn
- `photos.js` - foto's bij recepten: alleen de echte foto van het recept, van de receptensite waar het vandaan
  komt (geen Wikipedia, geen gegenereerde plaatjes). Zonder foto, of als de site hem weigert, toont de app
  een gekleurde kaart.
- `push.js` - meldingen als Claude klaar is (Web Push via de Chrome-extensie)
- `textlist.js` - een getypt of geplakt lijstje omzetten naar producten
- `vision.js` - fotoherkenning, recepten uitlezen en recepten zoeken op receptensites met Claude
- `sync.js` - inloggen met Google en synchroniseren via Firebase
- `firebase-config.js` - de gegevens van jouw Firebase-project (zelf invullen)
- `firestore.rules` - beveiligingsregels voor de database
- `sw.js` - zorgt dat de app ook zonder internet opent
- `icon.svg` en `icon-*.png` - het pictogram: een mandje met MULKUIK
- `../../firebase.json` - instellingen voor Firebase Hosting en de emulators

## Vormgeving

Rustige, ronde vormen in pastelkleuren van een fruitschaal. Elke stap heeft zijn eigen kleur: Gerechten
druif, Aanvullen (en Voorraad) abrikoos, Lijst peer, Bestellen framboos; Recepten citroen en Instellingen bosbes.
De icoontjes komen uit [Lucide](https://lucide.dev) (ISC-licentie, zie `icons.js`).
