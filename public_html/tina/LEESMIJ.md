# Tina Ballarina

Een avonturenspel voor een kind van vier. Tina, een konijntje in een balletpakje, woont op een
grote heuvel in het diepe bos. Na "Spelen" kies je uit een prentenboek een avontuur.

| Avontuur | Wat je doet |
|---|---|
| Het dansfeest | muziekdoosje (toverbloem), balletschoentjes (bij Mol) en kroontje (op Meneer Maan) zoeken |
| De taart voor Mol | aardbeien plukken, honing bij de bijtjes, slagroom van een wolk, roeren en de taart brengen |
| De regenboog | zes kleuren terugzoeken (met hun namen) en van de regenboog glijden |
| De kikkervisjes | in de vijver duiken, vijf kikkervisjes verzamelen, kikkerkoor |
| Het sneeuwkonijn | sneeuwballen rollen, neus, sjaal en muts zoeken, en het konijn tot leven dansen |
| Welterusten, bos | vuurvliegjes vangen, de vriendjes instoppen en zelf naar bed |

Elk avontuur duurt een paar minuten. Een gelukt avontuur krijgt een ster in het boek.

## Bediening

| Toets | Doet |
|---|---|
| ← → | lopen |
| ↑ | springen (vasthouden = zweven), in de lucht en onder water omhoog |
| ↓ | het konijnenhol of de vijver in, in de lucht en onder water omlaag |
| spatie | pirouette: hiermee gebeurt de magie |

In het boek kies je met de pijltjes en start je met de spatiebalk. Op een tablet of telefoon staan
er knoppen op het scherm.

## Zelf de stemmen inspreken

Klik op het startscherm op **Stemmen inspreken**. Je ziet alle zinnen, per avontuur, met wie het
zegt. Opnemen en stoppen met de knop of de spatiebalk, Enter gaat naar de volgende zin. Je hoeft
niet alles in te spreken: zinnen zonder opname leest de Nederlandse computerstem voor (als de
browser die heeft), en de tekst staat altijd in het wolkje.

- Opnames worden bewaard in de browser waarin je ze maakt. Op de Claude-pagina ook in je eigen
  account.
- Met **Bewaar in bestand** krijg je `stemmen.json`. Met **Open bestand** zet je die op een ander
  apparaat terug.
- Zet je `stemmen.json` in deze map (naast `index.html`), dan hoort iedereen die het spel op de
  website speelt jouw stem. De website is openbaar, dus dan kan iedereen de opnames horen.
- Opnemen werkt in een gewone browser. In de Claude-app op een telefoon niet.

## Voor de ouder

- Niets kan misgaan: er zijn geen vijanden, levens of tijdsdruk.
- Rechtsboven: terug naar het boek (ook met Esc), liedje uit (de muzieknoot, stemmen en geluidjes
  blijven; het spel onthoudt dit), al het geluid uit en volledig scherm.

## Techniek

Gewone HTML en JavaScript, zonder bouwstap. Alle tekeningen en geluiden worden door de code zelf
gemaakt. Het spel werkt ook door `index.html` dubbel te klikken.

- `spel.js`: besturing, reizen, vertellen, het boek
- `avonturen.js`: de zes avonturen
- `wereld.js`: de heuvel, onder de grond, de lucht en onder water
- `figuren.js`: Tina, haar vriendjes en de voorwerpen
- `stijl.js`: de handgetekende stijl (trillende inktlijnen, papierkorrel)
- `teksten.js`: alles wat er gezegd wordt
- `geluid.js`: muziek, effecten en stemmen
- `opname.js`: inspreken en bewaren van opnames
