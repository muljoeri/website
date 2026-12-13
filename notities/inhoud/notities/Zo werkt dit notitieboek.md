---
title: Zo werkt dit notitieboek
date: 2026-12-13
soort: notitie
tags: [handleiding, voorbeeld]
samenvatting: Elke notitie is een gewoon tekstbestand met een paar gegevens bovenin. De rest regelt de site zelf.
---

Elke notitie is een gewoon tekstbestand in de map `inhoud/notities`. Bovenin staan een paar gegevens tussen twee streepjeslijnen: de titel, de datum, de soort tekst en de onderwerpen. Daaronder schrijf je, in [Markdown](https://commonmark.org/help/): een lege regel voor een nieuwe alinea, sterretjes voor *cursief* en **vet**, een hekje voor een kopje.

## Wat de site zelf doet

De site telt de woorden en zet de leestijd boven elke notitie. Hij zet alles op volgorde in de tijdlijn, maakt voor elk onderwerp een eigen pagina en houdt bij welke notities naar elkaar verwijzen. Onder elke notitie staat daardoor wat ernaar verwijst, en wat erop lijkt.

Verwijzen gaat met dubbele vierkante haken: [[Kruisverwijzingen]] wordt een link naar die notitie. Bestaat de notitie nog niet, zoals [[Zettelkasten]], dan wordt het geen kapotte link maar een gestippeld woord: een herinnering dat daar nog iets te schrijven valt.

## Soorten tekst

Er zijn vier soorten: *notitie*, *artikel*, *linkedin* en *notebook*. Een eerder gepubliceerd artikel krijgt bovenin ook een `bron:` met de link naar de oorspronkelijke plek; die verschijnt dan onder de titel. Zie [[Steendruk]] voor een artikel en [[Van notebook naar notitie]] voor tekst uit een digitaal notitieboek.

Wil je iets nog niet laten zien, zet dan `concept: true` bovenin. Het staat dan alleen op je eigen computer, niet online.

---

Deze notitie is een voorbeeld. Verwijder haar gerust zodra je je eigen notities hebt.
