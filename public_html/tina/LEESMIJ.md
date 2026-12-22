# Tina Balarina

Een avonturenspel voor een kind van vier. Tina, een konijntje in een balletpakje, woont op een
grote heuvel in het diepe bos en geeft vanavond een dansfeest. Ze is drie dingen kwijt:

| Wat | Waar | Hoe |
|---|---|---|
| Muziekdoosje | in de toverbloem, links van de heuvel | pirouette bij de bloem |
| Balletschoentjes | onder de grond, bij Mol | konijnenhol (rechts), ↓, en Mol wakker dansen |
| Kroontje | in de lucht, op Meneer Maan | luchtballon (links), ↑, en de maan wakker dansen |

Daarna begint het feest op de heuvel. Met elk gevonden ding wordt het een stukje later op de dag.

## Bediening

| Toets | Doet |
|---|---|
| ← → | lopen |
| ↑ | springen (vasthouden = zweven), in de lucht omhoog |
| ↓ | het konijnenhol in, in de lucht omlaag |
| spatie | pirouette: hiermee gebeurt de magie |

Op een tablet of telefoon staan er knoppen op het scherm.

## Voor de ouder

- Niets kan misgaan: er zijn geen vijanden, levens of tijdsdruk.
- Tina leest alles voor als de browser een Nederlandse stem heeft. Zonder die stem staat de tekst
  alleen in het wolkje, om zelf voor te lezen.
- Rechtsboven kun je het geluid uitzetten en het spel schermvullend maken.

## Techniek

Gewone HTML en JavaScript, zonder bouwstap. Alle tekeningen en geluiden worden door de code zelf
gemaakt. Het spel werkt ook door `index.html` dubbel te klikken.

- `spel.js`: besturing en verhaal
- `wereld.js`: de heuvel, onder de grond en de lucht
- `tekenen.js`: Tina, haar vriendjes en de voorwerpen
- `geluid.js`: muziek, effecten en de voorleesstem
