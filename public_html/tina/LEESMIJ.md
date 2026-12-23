# Tina Ballarina

Een avonturenspel voor een kind van vier, met een tweede rol voor een kleiner broertje of zusje.
Tina, een konijntje in een balletpakje, woont op een grote heuvel in het diepe bos. Balthazar
Frederiks, een vos met een goed gevoel voor mode, gaat graag mee. Na "Spelen" kies je uit een
prentenboek een avontuur.

| Avontuur | Wat je doet |
|---|---|
| Het dansfeest | muziekdoosje (toverbloem), balletschoentjes (bij Mol) en kroontje (op Meneer Maan) zoeken |
| De taart voor Mol | aardbeien plukken, honing bij de bijtjes, slagroom van een wolk, roeren en de taart brengen |
| De regenboog | zes kleuren terugzoeken (met hun namen) en van de regenboog glijden |
| De kikkervisjes | in de vijver duiken, vijf kikkervisjes verzamelen, kikkerkoor |
| Het sneeuwkonijn | sneeuwballen rollen, neus, sjaal en muts zoeken, en het konijn tot leven dansen |
| Welterusten, bos | vuurvliegjes vangen, de vriendjes instoppen en zelf naar bed |
| De modeshow | Balthazar aankleden: de goede kleur en vorm kiezen, vijf knopen tellen, de catwalk op |

Elk avontuur duurt een paar minuten. Een gelukt avontuur krijgt een ster in het boek.

## Wat ze ervan leren

- **Tellen:** bij alles wat je verzamelt verschijnt een groot cijfer met evenveel plaatjes.
- **Letters:** bij een vondst komt er een kaartje, bijvoorbeeld "Aa" met een aardbei.
- **Kleuren en vormen:** in de regenboog, in de modeshow en bij Balthazars kleren. In de modeshow
  is een verkeerde keuze niet erg: je hoort wat het wél is en probeert het nog eens.

## Bediening

| Toets | PS4-controller | Doet |
|---|---|---|
| ← → | stick of pijltjes | lopen |
| ↑ | ✕ of omhoog | springen (vasthouden = zweven), in de lucht en onder water omhoog |
| ↓ | omlaag | het konijnenhol of de vijver in, in de lucht en onder water omlaag |
| spatie | □, ○ of △ | pirouette: hiermee gebeurt de magie |
| Esc | OPTIONS | terug naar het boek |

In het boek kies je met de pijltjes en start je met de spatiebalk of ✕. Op een tablet of telefoon
staan er knoppen op het scherm.

### Speler twee: Balthazar

Gemaakt voor een kind van twee: elke knop doet iets leuks, hij kan niets fout doen, houdt niemand
tegen en duikt vanzelf weer naast Tina op als hij uit beeld loopt. Doet de speler even niets, dan
loopt hij mee. Hij doet mee zodra er op de tweede controller een knop wordt ingedrukt.

| Tweede controller | Toetsenbord | Doet |
|---|---|---|
| stick of pijltjes | W A S D | lopen, springen |
| ✕ | W | springen |
| □ | F | pirouette |
| ○ | Q | andere kleur kleren (en de naam van de kleur) |
| △ | E | andere hoed en bril |
| andere knoppen | | een nootje en een pirouette |

Wie als eerste op een knop drukt, is Tina. Staat het verkeerd om, druk dan op **SHARE**: de
controllers wisselen van rol. Alleen de speler van Tina kan terug naar het boek.

## Op de tv met Steam Link

Dit moet op de computer waar Steam draait. Steam Link en een echte controller heb ik niet kunnen
testen; de besturing is getest met nagebootste controllers.

1. Open Steam, ga naar de bibliotheek en kies linksonder **Spel toevoegen → Niet-Steam-spel
   toevoegen**. Blader naar Google Chrome
   (`C:\Program Files\Google\Chrome\Application\chrome.exe`) en voeg het toe.
2. Rechtsklik erop → **Eigenschappen**. Noem het "Tina Ballarina" en zet bij **Opstartopties**:

   ```
   --kiosk --autoplay-policy=no-user-gesture-required --user-data-dir="C:\TinaBallarina" https://muljoeri.github.io/website/public_html/tina/
   ```

   `--kiosk` geeft volledig scherm, `--autoplay-policy` zorgt dat er geluid is zonder eerst te
   klikken, en `--user-data-dir` zorgt dat dit een los Chrome-venster is, ook als Chrome al openstaat.
3. Koppel de PS4-controllers aan de Steam Link (of aan de computer). Kies bij de
   controller-indeling van "Tina Ballarina" het sjabloon **Gamepad** (niet "Toetsenbord" of
   "Desktop"), anders ziet het spel de twee controllers niet apart.
4. Start op de tv via Steam Link "Tina Ballarina". Stoppen: houd de PS-knop ingedrukt en sluit
   het spel, of druk op de computer op Alt+F4.

Heb je zelf stemmen ingesproken? Dit venster heeft een eigen opslag. Bewaar ze in je gewone
browser als `stemmen.json`, start "Tina Ballarina" één keer op de computer zelf, en kies daar
**Stemmen inspreken → Open bestand**.

Op een Mac werkt het in principe ook (Google Chrome als niet-Steam-spel met dezelfde opties, en
een map als `--user-data-dir="/Users/Shared/TinaBallarina"`), maar dat is niet uitgeprobeerd.

## Zelf de stemmen inspreken

Klik op het startscherm op **Stemmen inspreken**. Je ziet alle zinnen, per avontuur, met wie het
zegt (Balthazar mag best bekakt klinken). Opnemen en stoppen met de knop of de spatiebalk, Enter
gaat naar de volgende zin. Je hoeft niet alles in te spreken: zinnen zonder opname leest de
Nederlandse computerstem voor (als de browser die heeft), en de tekst staat altijd in het wolkje.
Zeg bij de letters de klank ("mmm van muziekdoos"), niet de letternaam.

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
gemaakt; de liedjes zijn eigen wijsjes. Het spel werkt ook door `index.html` dubbel te klikken.

- `spel.js`: besturing, reizen, vertellen, het boek
- `pad.js`: controllers
- `vos.js`: speler twee, Balthazar
- `avonturen.js` en `modeshow.js`: de avonturen
- `leren.js`: de cijfer-, letter-, kleur- en vormkaartjes
- `wereld.js`: de heuvel, onder de grond, de lucht en onder water
- `figuren.js`: Tina, Balthazar, hun vriendjes en de voorwerpen
- `stijl.js`: de stijl (zachte kleurvlakken, trillende randjes, korrel)
- `teksten.js`: alles wat er gezegd wordt
- `muziek.js`: het liedje
- `geluid.js`: afspelen van muziek, effecten en stemmen
- `opname.js`: inspreken en bewaren van opnames
