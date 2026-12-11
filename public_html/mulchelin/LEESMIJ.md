# Mulchelin

Onze eigen sterrengids voor recepten. Mulchelin onthoudt welke recepten we willen, leert wat we lekker
vinden en stelt daar gerechten bij voor. Wat we gekookt hebben, krijgt 1 tot 5 Mulchelin-sterren, van
"Liever niet meer" tot "Een reis waard".

Adres: https://muljoeri.github.io/website/public_html/mulchelin/

Mulchelin is een losse app met een eigen adres, icoontje en opslag. De oude apps (`../boodschappen/`
en `../smulmul/`) blijven ongewijzigd en kunnen weg zodra ze niet meer nodig zijn.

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

**Delen vanuit een andere app.** Op je telefoon (als Mulchelin op het beginscherm staat) kun je een recept
in de AH-app of de browser delen met Mulchelin. Mulchelin haalt het recept dan meteen op en zet het, na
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
- `icon.svg` en de PNG's: het app-icoon (koksmuts met gouden ster). Gemaakt van `icon.svg`; de
  `icon-maskable-512.png` heeft extra ruimte rondom voor Android.
- `oude-namen.js`: productnamen van de oude apps, alleen nodig om oude eigen recepten over te nemen.

## Gegevens

Op het apparaat staat alles onder `mulchelin-v1`. Bij de eerste keer openen neemt Mulchelin uit
Mulschappen en Smulmul (opslag `boodschappen-v1`, op hetzelfde webadres) eenmalig over: eigen recepten,
opmerkingen (als beoordeling zonder sterren), wat de app over jullie smaak had geleerd (een duimpje
omhoog wordt een favoriet), verborgen recepten, huishouden, voedingswensen, thema en API-sleutel. De
oude opslag zelf blijft ongewijzigd.

In het gedeelde huishouden (Firebase, hetzelfde project als de oude apps) heten de velden `mc_household`,
`mc_diets`, `mc_avoid`, `mc_taste`, `mc_ratings`, `mc_favorites`, `mc_recipes`, `mc_edits`, `mc_hidden`,
`mc_plan` en `mc_sites`. Zo blijven de velden van de oude apps ongemoeid. Een huishouden zonder
`mc_`-velden wordt bij de eerste keer op dezelfde manier overgenomen. Wie al samen een lijst deelde in
de oude app, hoeft dus alleen in Mulchelin opnieuw in te loggen met Google.

`APP_VERSION` in `app.js` en `CACHE` in `sw.js` gelijk houden. De service worker ruimt alleen zijn eigen
caches op (`mulchelin-...`).
