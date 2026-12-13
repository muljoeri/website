# Notities

Een persoonlijke website voor notities, artikelen, LinkedIn-posts en aantekeningen uit een
digitaal notitieboek. Alle tekst staat als gewone tekstbestanden (Markdown) in de map
`inhoud/`. Daaruit wordt een snelle, statische website gebouwd met
[Eleventy](https://www.11ty.dev/): geen database, geen account bij een schrijfdienst, geen
volgsoftware. De tekstbestanden zijn je databank; ze zijn met elk programma te openen, en
git bewaart elke versie.

**Wat de site doet**

- Elke notitie krijgt een eigen pagina met datum, soort, leestijd en onderwerpen (tags).
- `[[Wikilinks]]` tussen notities, zoals in Obsidian. Onder elke notitie staat wat ernaar
  verwijst (*Hiernaar verwijzen*) en wat erop lijkt (*Verwant*, op gedeelde tags).
- **Tijdlijn**: alles chronologisch, per jaar en maand, met een filter per soort en een knop
  om de volgorde om te draaien.
- **Register**: alle onderwerpen, en alle titels van A tot Z, zoals achterin een boek.
- Een pagina per onderwerp, een feed (`/feed.xml`) voor wie wil volgen, en concepten die
  alleen op je eigen computer zichtbaar zijn.

## Snel beginnen

Je hebt [Node.js](https://nodejs.org/) nodig (versie 20 of nieuwer).

```sh
cd notities
npm install        # eenmalig
npm start          # bekijk de site op http://localhost:8080; ververst vanzelf bij elke wijziging
npm run build      # bouwt de complete site in de map _site
```

## Waar staat wat

| Map | Wat erin staat |
| --- | --- |
| `inhoud/notities/` | Alle notities, artikelen en posts. Eén bestand per tekst. |
| `inhoud/bijlagen/` | Afbeeldingen en scans uit je notitieboek. |
| `inhoud/index.md` | De inleiding op de beginpagina. |
| `inhoud/over.md` | De pagina *Over*. |
| `inhoud/sjablonen/` | Het sjabloon voor een nieuwe notitie (voor Obsidian). |
| `thema/` | Het ontwerp: sjablonen, `css/stijl.css`, lettertypes en de vaste pagina's. |
| `thema/data/site.js` | Je naam, het webadres en de soorten tekst. |
| `lib/` | De logica achter wikilinks, terugverwijzingen en leestijd. |
| `gereedschap/` | Hulpscripts: nieuwe notitie, LinkedIn-import. |

De map `inhoud/` is ook een complete Obsidian-kluis: open hem in Obsidian
(*Open folder as vault*) en je kunt meteen schrijven.

## Een notitie schrijven

Maak een bestand in `inhoud/notities/`, bijvoorbeeld `Over steendruk.md`, of laat het
aanmaken:

```sh
npm run nieuw -- "Over steendruk" --soort artikel --tags "drukkunst, geschiedenis"
```

Bovenin staan de gegevens, daaronder de tekst:

```markdown
---
title: Over steendruk
date: 2026-12-13
soort: artikel
tags: [drukkunst, geschiedenis]
bron: https://www.voorbeeld.nl/artikel
---

Steendruk berust op een eenvoudige eigenschap: vet en water mengen niet.
```

| Veld | Betekenis |
| --- | --- |
| `title` | De titel. Laat je hem weg, dan is de bestandsnaam de titel. |
| `date` | Datum van schrijven of publicatie (`JJJJ-MM-DD`). Bepaalt de plek op de tijdlijn. |
| `soort` | `notitie` (standaard), `artikel`, `linkedin` of `notebook`. |
| `tags` | Onderwerpen. Elk onderwerp krijgt een eigen pagina. |
| `bron` | Optioneel: link naar de plek waar de tekst eerder verscheen. |
| `bron_naam` | Optioneel: naam van die plek, bijvoorbeeld `NRC`. |
| `samenvatting` | Optioneel: één zin voor de tijdlijn en voor wie de link deelt. Anders wordt de eerste alinea gebruikt. |
| `aliases` | Optioneel: andere namen waaronder `[[...]]` deze notitie vindt. |
| `scan` | Optioneel: afbeelding van het handgeschreven origineel, bijvoorbeeld `schets.png`. |
| `concept` | `true` = nog niet publiceren. Alleen zichtbaar met `npm start`. |

Het adres van een notitie volgt uit de bestandsnaam: `Over steendruk.md` wordt
`/notities/over-steendruk/`. Verander je de bestandsnaam, dan verandert het adres.

## Verwijzen

- `[[Over steendruk]]`: link naar die notitie (op titel, bestandsnaam of alias; hoofdletters
  en accenten maken niet uit).
- `[[Over steendruk|dit stuk]]`: zelfde link, andere tekst.
- `[[Over steendruk#Geschiedenis]]`: link naar een kopje.
- Bestaat de notitie nog niet, dan wordt het een gestippeld woord in plaats van een kapotte
  link. Handig als geheugensteun voor wat je nog wilt schrijven.
- Gewone Markdown-links (`[tekst](https://...)`) werken ook.

## Afbeeldingen en het digitale notitieboek

Zet afbeeldingen in `inhoud/bijlagen/` en gebruik `![[schets.png]]` in de tekst (zo doet
Obsidian het ook). Voor een pagina uit een digitaal notitieboek (reMarkable, Supernote, Boox,
iPad): exporteer de pagina als PNG of JPG, zet de getypte tekst in een notitie met
`soort: notebook` en zet `scan: naam.png` bovenin. Het origineel komt dan onder de tekst.

## LinkedIn-posts importeren

1. Vraag op LinkedIn een kopie van je gegevens op (*Instellingen › Gegevensprivacy › Een
   kopie van je gegevens downloaden*). Je krijgt een zip-bestand.
2. Pak het uit en zoek `Shares.csv`.
3. `npm run linkedin -- pad/naar/Shares.csv`

Elke post met tekst wordt een notitie met `soort: linkedin`, de datum van de post en een link
naar het origineel; hashtags worden onderwerpen. Draai je het later opnieuw met een nieuwere
export, dan komen alleen de nieuwe posts erbij. Met `--concept` komen ze binnen als concept,
met `--proef` zie je eerst wat er zou gebeuren.

## Schrijven vanaf verschillende apparaten

De tekstbestanden staan in git. Elk apparaat heeft een eigen kopie; GitHub is de plek waar ze
samenkomen.

- **Laptop**: [Obsidian](https://obsidian.md/) met de map `inhoud/` als kluis, of een
  willekeurige teksteditor. Daarna `git add`, `git commit`, `git push` (of de plug-in
  *Obsidian Git*, die dat vanzelf doet).
- **Telefoon**: Obsidian voor iOS of Android met *Obsidian Git*, of direct op github.com
  (*Add file › Create new file* in `inhoud/notities/`).
- **Digitaal notitieboek**: exporteren naar afbeelding en verwerken zoals hierboven.

Na elke push bouwt de hosting de site opnieuw; een minuut later staat het online.

## Online zetten

De site is een map met gewone HTML-bestanden (`_site/`), dus elke webhost werkt.

**Netlify** (gratis, ook met een privé-repository):

1. Maak een account op netlify.com en kies *Add new site › Import an existing project*.
2. Kies de GitHub-repository. Staat deze map in een grotere repository, vul dan bij *Base
   directory* `notities` in. De rest staat in `netlify.toml`.
3. Koppel je eigen domein onder *Domain management*; Netlify regelt het https-certificaat.

Zet daarna het definitieve adres in `thema/data/site.js` (`url`), zodat de feed klopt.

## Ontwerp aanpassen

- Kleuren, papier en korrel: bovenaan `thema/css/stijl.css` (blok `:root`). Er is ook een
  donkere variant voor wie zijn apparaat 's avonds donker heeft staan.
- Lettertypes: koppen en navigatie in Century Gothic. Die letter mag niet vrij verspreid
  worden, dus wie hem heeft (Windows, macOS met Office) ziet hem echt en de rest krijgt het
  vrije Didact Gothic. De lopende tekst staat in Libre Caslon Text. Beide vrije letters staan
  in `thema/fonts/` (SIL Open Font License) en komen niet van een externe dienst.
- Naam, adres en de namen van de soorten: `thema/data/site.js`.
- De titelpagina: bovenin `inhoud/index.md`.
