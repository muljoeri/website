# Recepten uit Mulchelin overnemen

Mulchelin kan recepten delen als één bestand: in de bibliotheek (tabblad *Recepten*) de knop
**... recepten delen als bestand**. Met de filters (favorieten, soort, keuken, herkomst) kies je welke.
Het bestand heet `mulchelin-recepten-JJJJ-MM-DD.json`.

## Het formaat

```json
{
  "format": "mulchelin-export",
  "version": 1,
  "exported": "2026-12-14T19:30:00.000Z",
  "count": 1,
  "recipes": [
    {
      "@context": "https://schema.org",
      "@type": "Recipe",
      "identifier": "mulchelin:eigen:abc123",
      "name": "Zalm met spinazie en krieltjes",
      "recipeCategory": "Diner",
      "recipeCuisine": "Italiaans",
      "keywords": "Vis, Snel",
      "recipeYield": "2 personen",
      "totalTime": "PT25M",
      "recipeIngredient": ["300 g zalmfilet", "400 g spinazie", "150 g krieltjes"],
      "recipeInstructions": [{ "@type": "HowToStep", "text": "Kook de krieltjes." }],
      "image": "data:image/webp;base64,UklGR...",
      "url": "https://www.ah.nl/allerhande/recept/...",
      "publisher": { "@type": "Organization", "name": "Allerhande" },
      "aggregateRating": { "@type": "AggregateRating", "ratingValue": 4, "ratingCount": 1, "bestRating": 5, "worstRating": 1 },
      "mulchelin": {
        "meal": "avond",
        "servings": 2,
        "minutes": 25,
        "tags": ["vis", "snel"],
        "ingredients": [{ "amount": "300 g", "name": "zalmfilet" }],
        "favorite": true,
        "ratings": [{ "stars": 4, "note": "Lekker met rijst", "at": "2026-12-10T18:00:00.000Z" }],
        "origin": "Foto uit kookboek",
        "advice": "Neem de helft van de pasta en voeg een salade toe",
        "added": "2026-12-01T12:00:00.000Z"
      }
    }
  ]
}
```

- Elk recept volgt [schema.org/Recipe](https://schema.org/Recipe), de standaard die receptensites gebruiken.
- `identifier` is vast per recept. Een tweede export van hetzelfde recept heeft dezelfde code.
- `image` is een ingebakken plaatje (`data:image/webp` of `data:image/jpeg`, base64) voor eigen foto's
  (bijvoorbeeld uit een kookboek), of een `https://`-adres van de receptensite. Veel recepten hebben geen foto.
- Velden zonder waarde ontbreken (bijvoorbeeld geen `totalTime` als de tijd onbekend is).
- `mulchelin` bevat de extra's: soort maaltijd (`avond`, `lunch`, `tussendoor`), aantal personen en minuten
  als getal, de ingrediënten met hoeveelheid en naam apart, favoriet, alle beoordelingen met opmerking,
  waar het recept vandaan komt en eventueel een advies. Wie die niet nodig heeft, kan ze negeren.
- Hoeveelheden zijn in het Nederlands en gelden voor `recipeYield` / `mulchelin.servings` personen.

## Prompt om een import te bouwen

Kopieer dit naar Claude (of een andere AI-assistent) in het project van de app die de recepten moet
inlezen. Pas het eerste zinnetje eventueel aan.

```text
Ik wil recepten importeren uit een JSON-bestand dat de app Mulchelin exporteert. Bouw in mijn app een
functie "Recepten importeren" waarmee ik zo'n bestand kies, zie wat erin staat en het daarna inlees.

Het bestand ziet er zo uit: een object met "format": "mulchelin-export", "version": 1 en "recipes": een
lijst met recepten volgens schema.org/Recipe. Per recept: identifier (vaste code, bijv.
"mulchelin:eigen:abc123"), name, recipeCategory ("Diner", "Lunch" of "Tussendoortje"), recipeCuisine
(optioneel), keywords (komma-gescheiden), recipeYield ("2 personen"), totalTime (ISO 8601, bijv. "PT25M",
optioneel), recipeIngredient (lijst met tekst, bijv. "300 g zalmfilet"), recipeInstructions (lijst met
{"@type": "HowToStep", "text": ...}), image (optioneel: een data:image/webp- of data:image/jpeg-base64-
plaatje, of een https-adres), url (optioneel, bronpagina), publisher.name (optioneel, naam van de site),
aggregateRating (optioneel: ratingValue 1-5 en ratingCount). Daarnaast een object "mulchelin" met:
meal ("avond", "lunch", "tussendoor"), servings (getal), minutes (getal, 0 = onbekend), tags (lijst),
ingredients (lijst met {amount, name}: hoeveelheid en naam apart), favorite (true/false), ratings (lijst
met {stars, note, at}), origin (tekst), advice (optioneel) en added (datum).

Wat de import moet doen:
1. Lees het bestand in de browser. Controleer dat format "mulchelin-export" is en version 1; anders een
   duidelijke melding. Behandel de inhoud als onbetrouwbare invoer: valideer types en lengtes, en zet
   tekst nooit als HTML op de pagina.
2. Laat eerst een overzicht zien: hoeveel recepten, welke al bestaan (zie punt 4), en laat me kiezen
   welke ik importeer (standaard alles wat nieuw is).
3. Zet elk recept om naar het receptenmodel van mijn app. Gebruik bij voorkeur mulchelin.ingredients
   (hoeveelheid en naam apart) en mulchelin.servings / mulchelin.minutes; val anders terug op de
   schema.org-velden. Bewaar de identifier, zodat een recept bij een volgende import herkend wordt.
   Neem favoriet en beoordelingen alleen over als mijn app daar iets voor heeft; vraag het me anders.
4. Bestaat een recept met dezelfde identifier al, sla het dan standaard over (niet overschrijven:
   misschien heb ik het al aangepast). Geef een optie om het toch bij te werken.
5. Foto's: een data:-plaatje zet je om naar een bestand en sla je op in de bestandsopslag van mijn app
   (bijvoorbeeld een Storage-bucket), en koppel het aan het recept. Een https-adres mag je als link
   bewaren. Sta alleen image/webp en image/jpeg toe, tot ongeveer 1 MB.
6. Importeer in kleine porties en laat de voortgang zien. Gaat er bij één recept iets mis, ga dan door
   met de rest en toon aan het eind wat niet lukte en waarom.
7. Verander niets aan mijn bestaande database-opzet zonder dat eerst aan me voor te leggen. Als er een
   kolom of tabel bij moet (bijvoorbeeld voor de identifier), laat me dan de wijziging zien voordat je
   hem uitvoert.

Kijk eerst hoe mijn app recepten en foto's nu opslaat, vertel me in een paar zinnen hoe je het gaat
aanpakken, en bouw het daarna. Test het met een klein voorbeeldbestand in dit formaat.
```
