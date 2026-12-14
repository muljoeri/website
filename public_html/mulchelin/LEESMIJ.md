# Mulchelin

Onze eigen sterrengids voor recepten. Mulchelin onthoudt welke recepten we willen, leert wat we lekker
vinden en stelt daar gerechten bij voor. Wat we gekookt hebben, krijgt 1 tot 5 Mulchelin-sterren: Liever niet
meer, Gaat wel, Lekker, Heel lekker, Chef's kiss.

Adres: https://muljoeri.github.io/website/public_html/mulchelin/

**Status: afgerond.** Versie 11 is de laatste; aan Mulchelin wordt niet meer verder gebouwd. De app blijft
gewoon werken. Recepten (met foto's) gaan naar een andere app via de export: zie `EXPORT.md`.

Mulchelin is een losse app met een eigen adres, icoontje en opslag. De oude apps (`../boodschappen/`
en `../smulmul/`) blijven ongewijzigd en kunnen weg zodra ze niet meer nodig zijn.

## Huisregel

Elk gerecht is vooral **groente en een eiwitbron**, met een **beetje koolhydraten** (aardappel, pasta,
rijst). Een tussendoortje is groente of fruit met een eiwitbron, zonder koek, snoep of chips. De
standaardrecepten in `recipes.js` volgen deze regel, en Claude houdt zich eraan bij alles wat het bedenkt
of aanpast. Een recept dat je via een link of foto toevoegt en dat er niet bij past, krijgt een kort advies
met de knop *Laat Claude het zo aanpassen*.

## Vier tabbladen

**Kiezen.** Drie waaiers: diner, lunch en tussendoortjes. Veeg erdoor en tik op *Voorlopig*. Wat in de
waaier komt, hangt af van wat jullie lekker vinden (de keuze bij het begin), wat jullie eerder kozen, en
vooral van de sterren die jullie gekookte gerechten gaven. Gerechten die niet bij de voedingswensen
passen, of met een ingrediënt dat jullie liever niet eten, komen er niet in. Aan het eind van elke waaier:
*Andere gerechten* en *Recepten zoeken op internet*. Dat zoeken gaat in twee stappen: Claude (het snelle
model) doet een paar zoekopdrachten en kiest zes receptpagina's die bij de huisregel en jullie wensen lijken
te passen. Het begint op de gekozen receptensites; staat *Ook zoeken op vergelijkbare sites* aan (bij
Instellingen, standaard aan), dan zoekt het ook op de andere sites uit de lijst en op sites als Jumbo,
24Kitchen, Smulweb, Eef Kookt Zo, Miljuschka en Dagelijkse kost. Sommige sites weigeren Claude (zoals BBC Good
Food, The Guardian en Culy); die staan niet in de lijst. Weigert een site het later alsnog, dan slaat de app
die voortaan over en zoekt meteen verder zonder. De zes pagina's worden tegelijk
geopend en uitgelezen. Wat helemaal past, komt vooraan in de waaier; een recept dat met een kleine
aanpassing past, komt erachter met een advies (*Laat Claude het zo aanpassen*). Een pagina die te lang duurt,
wordt overgeslagen.

**Voorlopig.** Samen kiezen: ideeën uit de waaier, via een link, van een paar ingrediënten (bijvoorbeeld
een goede aanbieding) of zelf geschreven. Per gerecht stel je het aantal personen in; het recept rekent
mee. Onder elk gerecht klap je met *Ingrediënten* de boodschappen uit, al omgerekend naar dat aantal
personen (handig om te bestellen); met *Alle ingrediënten uitklappen* zie je ze van alle gerechten tegelijk.
Bij Koken kan dat ook. Wat jullie echt gaan maken, zet je met *Gaan we koken* (of *Alles naar Koken*) door naar Koken.
Onderaan staat altijd een open regeltje voor een nieuw gerecht van losse ingrediënten: typ een
ingrediënt per regel (er komt vanzelf steeds een lege regel bij), kies diner, lunch of tussendoortje en
tik op *Maak er een recept van* (Claude) of *Zo toevoegen* (met een naam, zonder bereiding). Het sterretje in
het naamveld laat Claude een naam bedenken bij de ingrediënten, zoals thuis: aardappel, spruitjes en een
vegaschnitzel worden "AVG met spruitjes". Wat je half
invult, blijft staan tot je verder gaat.

**Koken.** Wat vaststaat, blijft hier staan tot het gekookt is of tot je het weghaalt (het kruisje, met
een paar seconden *Herstel*). Terugzetten naar Voorlopig kan niet. Tik op een gerecht voor het recept en
op *Gekookt!* (het pannetje uit het logo; de ster springt eruit) als het op tafel heeft gestaan. Dan
vraagt de app hoe het was: 1 tot 5 sterren en, als je wilt, een korte opmerking. *Later* kan ook: dan
staat het gerecht bovenaan bij *Hoe was het?* en geef je met één tik sterren.

**Recepten.** De bibliotheek: alle recepten onder elkaar, per soort (diner, lunch, tussendoortje), met
favorieten en de best beoordeelde bovenaan. Zoeken kan op naam of ingrediënt. Filteren gaat met het hartje
(*Favorieten*) en drie uitklapmenu's: soort, keuken (Italiaans, Aziatisch, ...) en herkomst (eigen recept,
bedacht door Claude, foto uit een kookboek, of de website waar het vandaan komt). Een menu toont alleen wat
er echt in de bibliotheek staat. Elk recept heeft een hartje en een prullenbak. De prullenbak vraagt niets:
het recept is meteen weg, en een paar seconden lang staat onderin *Herstel*. Een basisrecept van Mulchelin
kun je ook later nog onderaan terugzetten.

**Foto uit een kookboek.** Maak een foto van de bladzijde (of van twee bladzijden: tekst en foto). Claude
leest het recept en zet het beknopt in het format van de app: korte ingrediënten in gram, milliliter of
stuks, en hoogstens zes korte stappen, zonder inleiding of tips. Staat er een foto van het gerecht op,
dan snijdt de app die uit en gebruikt hem als foto bij het recept. Je ziet alles eerst in het bewerkscherm;
daar kun je de foto ook weghalen. Zulke foto's staan op je telefoon en, als jullie Mulchelin delen, ook in
het gedeelde huishouden: je partner ziet ze dan ook. Daarvoor is één keer een nieuwe Firestore-regel
nodig (zie *Firebase-regels* hieronder); zonder die regel blijven de foto's op je eigen telefoon en
meldt *Instellingen* dat ze nog niet gedeeld worden. Zodra de regel er staat, worden ze alsnog gedeeld.
Een reservekopie (Instellingen) bevat de recepten, maar niet deze foto's.

**Recepten delen als bestand.** Onder de filters staat *Alle ... recepten delen als bestand* (met een
filter aan: *Deze ...*). Mulchelin maakt één bestand met die recepten, inclusief eigen foto's, sterren,
opmerkingen en favorieten, in het standaardformaat voor recepten (schema.org/Recipe). Op de telefoon
opent het deelmenu (WhatsApp, mail, Drive); op een computer wordt het bestand gedownload. Het formaat en
een kant-en-klare prompt om een import in een andere app te bouwen staan in `EXPORT.md`.

Bij elk recept:

- ingrediënten voor het aantal personen dat je kiest;
- **Aanpassen met Claude**: tik op de microfoon en zeg wat je anders wilt ("geen champignons, doe er
  paprika in"), of typ het. Als je klaar bent met praten, past Claude het recept meteen blijvend aan.
  De knop *Laatste aanpassing terugdraaien* zet het terug;
- **Wijzigen**: zelf de naam, ingrediënten (vervangen of weghalen) en bereiding aanpassen;
- beoordelingen met datum en opmerking;
- standaardrecepten: *Verwijderen* (onderaan de bibliotheek terug te zetten) en, na een aanpassing, *Terug naar het origineel*. Eigen recepten:
  *Verwijderen*.

**Delen vanuit een andere app.** Op je telefoon (als Mulchelin op het beginscherm staat) kun je een recept
in de AH-app of de browser delen met Mulchelin. Mulchelin haalt het recept dan meteen op en zet het, na
nakijken, bij Voorlopig.

## Terug

Terugvegen (iPhone) of de terugknop of het terug-gebaar (Android) gaat terug in de app: eerst een
open venster dicht, dan naar de vorige pagina of het vorige tabblad. Pas op de pagina waar je begon,
sluit de app.

## Wensen in je eigen woorden

Bij *Instellingen > Vertel het in je eigen woorden* typ of zeg je wat jullie wel of niet willen, zoals
"We eten geen vlees meer, vis mag nog wel, en liever geen koriander". Claude haalt eruit wat er moet
veranderen: voedingswensen, ingrediënten die jullie liever niet eten, en waar jullie meer of minder
van willen. Wat daar niet in past ("doordeweeks binnen een half uur klaar") wordt een *onthouden wens*
die bij elke vraag aan Claude meegaat. Onthouden wensen kun je weer weghalen.

## Claude

Voor alles met Claude (nieuwe ideeën, recepten via link of foto, gerecht van een paar ingrediënten,
aanpassen) is een API-sleutel nodig: *Instellingen > API-sleutel van Claude*. De sleutel blijft alleen op
dat apparaat en gaat rechtstreeks naar Anthropic. Alle vragen aan Claude staan in `claude.js`.

Inspreken gebruikt de spraakherkenning van de browser. Zie je geen microfoonknop, of werkt hij niet, tik
dan in het tekstvak en gebruik de microfoon van je toetsenbord.

## Bestanden

- `app.js`: de schermen en wat de knoppen doen.
- `recipes.js`: de standaardrecepten, omrekenen naar personen (`scaleAmount`) en het leren van smaak
  (`learnTaste`, `rankRecipes`).
- `claude.js`: de vragen aan Claude.
- `sync.js`, `firebase-config.js`: samen gebruiken via Firebase.
- `firestore.rules`: de beveiligingsregels voor Firebase (zie hieronder).
- `photos.js`, `icons.js`: foto's bij recepten (ook de eigen foto's uit een kookboek) en de icoontjes.
- `icon.svg` en de PNG's: het app-icoon (een schuine "mul" boven een koekenpan, met een okergele ster, op brique). Gemaakt van `icon.svg`; de
  `icon-maskable-512.png` heeft extra ruimte rondom voor Android.
- `oude-namen.js`: productnamen van de oude apps, alleen nodig om oude eigen recepten over te nemen.

## Gegevens

Op het apparaat staat alles onder `mulchelin-v1`. Bij de eerste keer openen neemt Mulchelin uit
Mulschappen en Smulmul (opslag `boodschappen-v1`, op hetzelfde webadres) eenmalig over: eigen recepten,
opmerkingen (als beoordeling zonder sterren), wat de app over jullie smaak had geleerd (een duimpje
omhoog wordt een favoriet), verborgen recepten, huishouden, voedingswensen, thema en API-sleutel. De
oude opslag zelf blijft ongewijzigd.

In het gedeelde huishouden (Firebase, hetzelfde project als de oude apps) heten de velden `mc_household`,
`mc_diets`, `mc_avoid`, `mc_notes`, `mc_taste`, `mc_ratings`, `mc_favorites`, `mc_recipes`, `mc_edits`, `mc_hidden`,
`mc_plan` en `mc_sites`. Zo blijven de velden van de oude apps ongemoeid. Een huishouden zonder
`mc_`-velden wordt bij de eerste keer op dezelfde manier overgenomen. Wie al samen een lijst deelde in
de oude app, hoeft dus alleen in Mulchelin opnieuw in te loggen met Google.

Eigen foto's van gerechten staan niet in die velden (dan zou het huishouden te groot worden; Firestore
staat 1 MB per document toe). Elke foto is een eigen document: `households/{id}/photos/{fotonummer}`, met
`src` (een webp- of jpeg-plaatje), `by` en `at`. Een recept bewaart alleen het nummer: `image: { photo }`.
Op het apparaat staan de foto's in IndexedDB (`mulchelin-fotos`). Een foto die in geen enkel recept meer
staat, ruimt de app na een dag op, maar alleen als zeker is welke recepten er zijn (het gedeelde
huishouden is binnen, of er wordt niet gedeeld).

## Firebase-regels

Voor gedeelde foto's moeten de Firestore-regels één keer worden bijgewerkt. Open de Firebase-console,
ga naar *Firestore Database > Regels*, vervang de tekst door die van `firestore.rules` uit deze map en
kies *Publiceren*. Het is dezelfde tekst als de regels van de boodschappen-app, met alleen het stukje
`photos` erbij: alleen leden van het huishouden mogen foto's lezen, opslaan of weghalen, en alleen
plaatjes tot 1 MB. De oude apps merken er niets van.

`APP_VERSION` in `app.js` en `CACHE` in `sw.js` gelijk houden. De service worker ruimt alleen zijn eigen
caches op (`mulchelin-...`).
