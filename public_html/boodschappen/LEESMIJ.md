# Boodschappen-app (prototype)

Een web-app (werkt op telefoon en computer, ook "toevoegen aan beginscherm") voor:

1. **Foto's** van koelkast en voorraad maken; Claude herkent wat er nog is.
2. **Aanvullen**: gebruikelijke boodschappen die niet (genoeg) gezien zijn, worden voorgesteld.
3. **Lijst** controleren en aanvullen met plus/min en een zoekbalk met generieke namen
   ("volkoren pasta", "jonge kaas 35+").
4. **Prijzen vergelijken** tussen Picnic en Albert Heijn (Jumbo en PLUS optioneel).
5. **Bestellen**: per product een link naar de zoekpagina van de gekozen winkel, afvinken,
   lijst kopiëren of delen.

Bij de eerste keer opstarten vraagt de app naar huishoudgrootte, voedingswensen
(volkoren, vega, vegan, glutenvrij, lactosevrij, bio), de vaste boodschappen en de winkels.
Er is een pastel-modus en een zwart-wit modus.

## Lokaal draaien

```bash
cd public_html
python3 -m http.server 8000
# open http://localhost:8000/boodschappen/
```

## Wat het prototype wél en (nog) niet doet

| Onderdeel | Status |
|---|---|
| Onboarding, voedingswensen, vaste boodschappen | Werkt |
| Fotoherkenning | Werkt met een eigen Anthropic API-sleutel (Instellingen). Zonder sleutel vink je zelf aan wat je ziet. |
| Lijst met plus/min en zoekbalk | Werkt (ca. 180 generieke producten + eigen producten) |
| Leren van bestellingen ("geheugen") | Werkt lokaal: aankoopritme, gebruikelijke hoeveelheden, "vaak gekocht" |
| Prijsvergelijking | **Schattingen**, geen live prijzen (zie hieronder) |
| Winkelmandje vullen | Halfautomatisch: zoeklinks per product (AH, Jumbo, PLUS); Picnic via kopiëren naar de app |
| Delen met partner | Via exporteren/importeren; echte synchronisatie is de volgende stap |

### Waarom (nog) geen live prijzen en automatisch winkelmandje?

Picnic en Albert Heijn hebben **geen openbare API** voor prijzen of winkelmandjes.
Er bestaan onofficiële koppelingen (bijv. de open-source `python-picnic-api`, en
reverse-engineered AH-app-endpoints) waarmee je kunt inloggen met je eigen account,
producten zoeken en aan je mandje toevoegen. Dat kan technisch, maar:

- het vereist een eigen server (de browser mag deze sites niet rechtstreeks aanroepen);
- je slaat je winkel-inloggegevens op die server op;
- het valt buiten de officiële voorwaarden en kan zonder waarschuwing stoppen met werken.

Voor eigen gebruik in één huishouden is dat een acceptabel risico; het is de logische
"fase 3" hieronder.

## Volgende stappen

**Fase 2 - Samen gebruiken + Google-account**
- Hosten als statische site (GitHub Pages, Netlify, Cloudflare Pages of de eigen server).
- Firebase (of Supabase) toevoegen: inloggen met Google, één gedeeld "huishouden" voor
  beide accounts, lijst en geschiedenis live gesynchroniseerd tussen telefoons.
- De API-sleutel voor fotoherkenning naar een kleine serverfunctie verplaatsen
  (Firebase Function / Cloudflare Worker), zodat hij niet in de browser staat.

**Fase 3 - Echte prijzen en automatisch winkelmandje**
- Serverfunctie die via de onofficiële Picnic- en AH-koppelingen per generiek product
  het best passende echte product + actuele prijs zoekt (rekening houdend met de voedingswensen).
- "Plaats in winkelmandje"-knop die alles in één keer in het Picnic- of AH-mandje zet;
  afrekenen en bezorgmoment kiezen gebeurt daarna in de winkel-app zelf.

## Bestanden

- `index.html`, `style.css` - pagina en vormgeving (ronde vormen, pastel / zwart-wit)
- `app.js` - schermen en logica
- `catalog.js` - generieke productcatalogus, voedingslabels, winkels en prijsschattingen
- `learn.js` - het lerende deel (aankoopritme, voorstellen)
- `vision.js` - fotoherkenning met Claude
