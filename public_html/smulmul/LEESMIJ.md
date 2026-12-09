# Smulmul

Een tweede versie van Mulschappen, ingericht voor bestellen bij **Albert Heijn**. De gewone app
(`../boodschappen/`) blijft zoals hij is. Beide apps gebruiken dezelfde gegevens: dezelfde opslag op je
toestel en hetzelfde gedeelde huishouden. Wat je in de ene app kiest of beoordeelt, zie je in de andere.

Adres: https://muljoeri.github.io/website/public_html/smulmul/

## Wat is anders dan in de gewone app

**Vier stappen: Gerechten, Boodschappen, Bestellen, Koken.** Er is geen stap Aanvullen of voorraadfoto meer.

1. **Gerechten**: dezelfde waaier als in de gewone app, voor avondeten, lunch en tussendoor. Elke ronde
   een mix van bekende en nieuwe gerechten, met echte recepten van de gekozen sites. Je kiest geen
   aantallen vooraf: de waaiers staan meteen klaar en je kiest zoveel gerechten als je wilt. Onderaan
   staat **Je keuze**, met per soort hoeveel je hebt gekozen, voordat je naar de boodschappen gaat.
2. **Boodschappen**: per gekozen gerecht zie je welke producten erbij horen, met plus en min. Een product
   dat bij twee gerechten hoort, staat bij het eerste; bij het tweede staat "staat al bij...". Olie,
   kruiden en wat waarschijnlijk in huis is, staan grijs met **Erbij**. Daaronder **Zelf erbij**: zoeken
   en vaak gekochte producten met één tik. Wat bij de vorige bestelling niet in je mandje lag (niet
   gevonden of niet leverbaar), gaat niet mee naar de nieuwe lijst: die begint leeg.
   Bij producten met een bekend AH-product zie je de AH-naam, de **productfoto** en, als die deze week
   bij het inlezen van je mandje stond, de **bonus**.
3. **Bestellen**: Claude in Chrome vult je mandje bij AH. Nieuw in de opdracht:
   - kies de bonusvariant als die even goed past (nooit een ander soort product vanwege de bonus);
   - bij acties als 1+1 gratis of 2e halve prijs aanvullen tot de actie, alleen bij houdbare producten;
   - aan het eind het mandje nakijken op half benutte acties en die in het overzicht noemen;
   - **liefst biologisch** (voedingswens) is een voorkeur, geen eis: Claude kiest de biologische variant
     als die er is, ook als de gewone in de bonus is, en anders de gewone;
   - **bonus die je misschien mist**: zag Claude een vergelijkbare variant in de bonus die hij niet nam
     (bijvoorbeeld de gewone variant omdat jullie biologisch willen), of een half benutte actie, dan laat
     hij het mandje zoals het is en zet hij die in de klaar-link (`&bonus=product: bonus (wat je koos) | ...`).
     De app laat ze zien in de melding *Claude is klaar* en bij Bestellen, vóór je het mandje inleest.

4. **Koken**: de gerechten van deze week, per soort, met de knop **Recept**. Na het afronden van je
   bestelling ga je hier vanzelf heen. Vink een gerecht af met **Gekookt** (wat je gebruikte, gaat uit
   de voorraad) en geef een duimpje; daar leert de app van. Vóór de bestelling zie je hier de gerechten
   die je nu hebt gekozen. De lijst blijft staan tot je volgende bestelling (`lastMeals`, met `cooked`).

**Vega-versie in plaats van vlees of vis.** Gerechten met vlees of vis staan er meteen als vega-versie:
kip wordt vegetarische kipstukjes, gehakt vegetarisch gehakt, spek vegetarische spekreepjes, vis tofu.
Per gerecht zet je het origineel terug (onthouden voor de volgende keer). Uitzetten kan bij Instellingen.
Is jullie voedingswens vegetarisch, dan is het altijd de vega-versie. De vervanging staat in `toVega`
en `vegaFor` in `app.js`; voor producten uit online recepten kijkt de app naar de naam.
Omdat de app zelf vervangt, zoekt Claude bij avondeten en lunch ook recepten met vlees, kip of vis
(ongeveer een kwart); de voedingswens "vegetarisch" geeft de app dan niet mee aan de zoekopdracht. In de
waaier is ongeveer elke vierde kaart een gerecht met vlees of vis (als vega-versie), de rest vegetarisch
(`mixMeat`), ook als jullie smaak vooral vegetarisch is.

**Gezonder kiezen.** Bij Boodschappen staat een kaart met lichtere varianten voor wat op de lijst staat:
slagroom light of kookroom light in plaats van slagroom, cottage cheese of roomkaas light in plaats van
roomkaas, halvanaise in plaats van mayonaise, volkoren in plaats van witte pasta en rijst, enzovoort
(`HEALTH_SWAPS` in `catalog.js`). Tik op een variant om te wisselen; de app onthoudt het en gebruikt de
lichtere variant voortaan in alle gerechten ("lichter dan ..." met **terug**). **Zo laten** onthoudt dat
jullie het origineel houden. Bij Instellingen staan alle keuzes, en kun je de voorstellen uitzetten.

**AH-bot op je computer.** Bij Bestellen (Albert Heijn) staat onder de stappen **Of met de AH-bot op je
computer**: een Playwright-script (los te krijgen als zip, niet in deze repository) dat dezelfde opdracht
uitvoert als Claude in Chrome, met biologisch, bonus en gemiste bonussen.
- **Op de telefoon: Bestel via mijn computer.** Zet een verzoek in de gedeelde lijst (`botRun.request`,
  met de opdracht). Smulmul op een computer met de extensie (0.4.0+) en de gekoppelde bot pakt het op
  (`botTick`), laat de extensie het startprogramma van de bot aanroepen (native messaging,
  `nl.smulmul.ahbot`) en meldt terug in `botRun.status` (starten, gestart of fout). Die computer meldt
  zich in `botRun.bridge`. De telefoon toont de stand; na 90 seconden zonder antwoord zegt hij dat de
  computer niet reageert. Werkt alleen met Samen gebruiken. Een verzoek is 20 minuten geldig.
- **Op de computer: Start de AH-bot.** Met de gekoppelde extensie start hij de bot direct; anders via
  de link `smulmul-bot:start` (de opdracht gaat dan via het klembord).
- **Kopieer voor Claude**: tekst voor een Claude-sessie op de computer in de botmap (Remote Control), die
  de bot start volgens `CLAUDE.md` in de botmap.

De bot opent aan het eind de klaar-link, zodat je net als bij Claude een melding krijgt. Op de telefoon
zegt de tijdlijn welke weg je koos (`agentVia`, per apparaat).

**Productfoto's.** Na het bestellen lees je je mandje in (Chrome-extensie *Mulschappen koppeling*, vanaf
versie 0.3.0). De extensie neemt dan per product de foto en het bonuslabel mee; de app bewaart die bij
het gekoppelde AH-product (`storeLinks.ah[id].image` en `.bonus`). Een bonus telt alleen in de week
(vanaf maandag) waarin hij is gezien.

**Sneller nieuwe recepten.** Zodra je naar Boodschappen gaat, zoekt Claude op de achtergrond alvast
nieuwe recepten voor de volgende ronde (`refillOnline`), aangevuld tot dezelfde voorraad die de waaier
anders zelf zou zoeken: het kost dus niet meer. De volgende keer staat de waaier meteen vol nieuwe
recepten. Zoeken naar nieuwe recepten gaat altijd voor het koppelen van echte recepten aan bekende
gerechten (`linkJobs`), zodat de nieuwe recepten zo snel mogelijk binnen zijn. Houd de app open terwijl
je je boodschappen doet; gaat hij dicht, dan zoekt hij de volgende keer verder.

**Recept bekijken.** Tik in de waaier of in de boodschappenlijst op de foto, de naam of de knop *Recept*
van een gerecht; *Terug* brengt je weer op dezelfde plek. Een recept staat altijd in dezelfde vorm:
kop (foto, soort, personen, tijd), **Ingrediënten** beknopt als in een kookboek (één regel per product,
zoals "400 g kikkererwten" of "halve citroen", met alleen bij een vega-vervanging "in plaats van ..."),
**Bereiding** in genummerde stappen,
**Voedingswaarden per portie** (energie, eiwit, koolhydraten waarvan suikers, vet waarvan verzadigd,
vezels, zout) en jullie oordeel. De voedingswaarden schat Claude (snel model) de eerste keer dat je een
recept opent, op basis van de ingrediënten; dat wordt bewaard (`recipeNutrition`) en opnieuw geschat als
de ingrediënten veranderen (vega-versie, lichtere variant). Heeft een recept maar een korte bereiding (de
ingebouwde recepten), dan schrijft Claude die in dezelfde vraag uit in duidelijke stappen. Zonder
API-sleutel zie je de bereiding zoals die is en geen voedingswaarden.
Een recept noemt niet of iets al in huis is, en toont geen gezondheidslabels: die staan alleen in de
boodschappenlijst, waar je ze koopt. De lijst blijft wel overslaan wat jullie waarschijnlijk al hebben.

**Receptenboek** (tabblad Recepten):
- favorieten bovenaan, dan eerder gekozen, nog niet geprobeerd en onderaan minder lekker;
- filters op soort gerecht, **seizoen** en **keuken**. Het seizoen leidt de app af uit de ingrediënten
  (bijv. pompoen en boerenkool: herfst en winter) en kenmerken; zonder duidelijk seizoen: hele jaar;
- toevoegen **via link** of met een **foto van een kookboekpagina** (twee aparte knoppen), of zelf schrijven;
- bij elk recept: duimpje omhoog of omlaag, een opmerking voor de volgende keer en **Deze week maken**.

**Eerste keer openen**: alleen inloggen, personen, voedingswensen en smaak. De winkel is altijd AH.

## Gedeelde gegevens

Nieuwe gedeelde velden (de gewone app laat ze ongemoeid): `vegaSwap`, `originals` (recepten waarvan
jullie het origineel willen), `mealAdded` (wat de app voor de gerechten op de lijst zette, om het weer
weg te halen als je een gerecht niet meer kiest), `recipeNotes`, `healthSwaps` (gekozen lichtere
varianten), `healthTips` en `recipeNutrition` (geschatte voedingswaarden en uitgeschreven bereiding).

De service worker ruimt alleen zijn eigen caches op (`smulmul-...`); die van de gewone app doet
hetzelfde met `boodschappen-...`. `APP_VERSION` in `app.js` en `CACHE` in `sw.js` gelijk houden.
