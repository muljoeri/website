# Smulmul

Onze receptenapp. Smulmul onthoudt welke recepten we willen, leert wat we lekker vinden en stelt daar
gerechten bij voor. Boodschappen doen en bestellen zit er niet meer in.

Adres: https://muljoeri.github.io/website/public_html/smulmul/

De oude app (`../boodschappen/`) blijft zoals hij is, met zijn eigen gegevens.

## Huisregel

Elk gerecht is vooral **groente en een eiwitbron**, met een **beetje koolhydraten** (aardappel, pasta,
rijst). Een tussendoortje is groente of fruit met een eiwitbron, zonder koek, snoep of chips. De
standaardrecepten in `recipes.js` volgen deze regel, en Claude houdt zich eraan bij alles wat het bedenkt
of aanpast. Een recept dat je via een link of foto toevoegt en dat er niet bij past, krijgt een kort advies
met de knop *Laat Claude het zo aanpassen*.

## Drie tabbladen

**Kiezen.** Drie waaiers: diner, lunch en tussendoortjes. Veeg erdoor en tik op *Op het menu*. Wat in de
waaier komt, hangt af van wat jullie lekker vinden (de keuze bij het begin), wat jullie eerder kozen, en
vooral van de sterren die jullie gekookte gerechten gaven. Gerechten die niet bij de voedingswensen
passen, of met een ingrediënt dat jullie liever niet eten, komen er niet in. Aan het eind van elke waaier:
*Andere gerechten*, *Nieuwe ideeën* (Claude bedenkt er een paar bij) en *Echte recepten zoeken* (Claude
zoekt op de gekozen receptensites).

**Menu.** Twee lijstjes:

- *Voorlopig*: ideeën uit de waaier, via een link, van een paar ingrediënten (bijvoorbeeld een goede
  aanbieding) of zelf geschreven. Per gerecht stel je het aantal personen in; het recept rekent mee.
- *Gaan we koken*: wat vaststaat. Tik op het rondje als het gekookt is. Dan vraagt de app hoe het was:
  1 tot 5 sterren en, als je wilt, een korte opmerking. *Later* kan ook: dan staat het gerecht bovenaan
  bij *Hoe was het?* en geef je met één tik sterren.

**Recepten.** De receptenbank: zoeken, filteren op diner, lunch of tussendoortje, en op *Favorieten*
(het hartje bij een recept). Bij elk recept:

- ingrediënten voor het aantal personen dat je kiest;
- **Aanpassen met Claude**: tik op de microfoon en zeg wat je anders wilt ("geen champignons, doe er
  paprika in"), of typ het. Als je klaar bent met praten, past Claude het recept meteen blijvend aan.
  De knop *Laatste aanpassing terugdraaien* zet het terug;
- **Wijzigen**: zelf de naam, ingrediënten (vervangen of weghalen) en bereiding aanpassen;
- beoordelingen met datum en opmerking;
- standaardrecepten: *Verbergen* en, na een aanpassing, *Terug naar het origineel*. Eigen recepten:
  *Verwijderen*.

**Delen vanuit een andere app.** Op je telefoon (als Smulmul op het beginscherm staat) kun je een recept
in de AH-app of de browser delen met Smulmul. Smulmul haalt het recept dan meteen op en zet het, na
nakijken, op het voorlopige menu.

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
- `photos.js`, `icons.js`: foto's bij recepten en de icoontjes.
- `catalog.js`: alleen nog nodig om eigen recepten uit de vorige Smulmul over te nemen.

## Gegevens

Op het apparaat staat alles onder `smulmul-recepten-v1`. Bij de eerste keer openen neemt Smulmul uit de
vorige versie (opslag `boodschappen-v1`) eenmalig over: eigen recepten, opmerkingen (als beoordeling
zonder sterren), wat de app over jullie smaak had geleerd (een duimpje omhoog wordt een favoriet),
verborgen recepten, huishouden, voedingswensen, thema en API-sleutel. De oude opslag zelf blijft
ongewijzigd.

In het gedeelde huishouden (Firebase) heten de velden `sm_household`, `sm_diets`, `sm_avoid`,
`sm_taste`, `sm_ratings`, `sm_favorites`, `sm_recipes`, `sm_edits`, `sm_hidden`, `sm_plan` en `sm_sites`.
Zo blijven de velden van de oude app ongemoeid. Een huishouden zonder `sm_`-velden wordt bij de eerste
keer op dezelfde manier overgenomen.

`APP_VERSION` in `app.js` en `CACHE` in `sw.js` gelijk houden. De service worker ruimt alleen zijn eigen
caches op (`smulmul-...`).
