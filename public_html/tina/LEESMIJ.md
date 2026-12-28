# Tina Ballerina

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

## De trailer

Bij het opstarten speelt een filmpje van ruim een halve minuut: de heuvel bij nacht, Tina,
Balthazar, alle werelden en de titel met vuurwerk, met een vertelstem en een vrolijk deuntje.

- **Overslaan:** houd een knop, toets of je vinger even ingedrukt, of druk op OPTIONS of Esc.
  Kort rammen is niet genoeg.
- **Geluid:** een browser speelt meestal niets af voordat er op een knop is gedrukt. Dan staat er
  eerst "Druk op een knop". Met de Steam-instelling hieronder begint de trailer meteen.
- **Nog eens kijken:** met de knop "Trailer" op het beginscherm, of in het boek via het menu.
- **Eigen filmstem:** bij "Stemmen inspreken" staan de acht zinnen onder "De trailer".

## Wat ze ervan leren

Een letter, kleur, vorm of getal neemt het **hele scherm** over. Het spel wacht, je kind zegt het
hardop na ("Nu jij!") en krijgt een pluim. ✕ of spatie gaat verder; wie niets doet, gaat na een
tijdje vanzelf verder.

- **Letters:** bij een vondst, bijvoorbeeld een grote "M m" met een muziekdoos.
- **Kleuren en vormen:** in de regenboog, in de modeshow en zo nu en dan bij andere kleren.
- **Tellen:** onderweg een cijferkaartje; bij een volle set (aardbeien, visjes, vuurvliegjes) tellen jullie samen na.

## Bediening

| Toets | PS4-controller | Doet |
|---|---|---|
| ← → | stick of pijltjes | lopen |
| ↑ | ✕ of omhoog | springen (vasthouden = zweven), in de lucht en onder water omhoog |
| ↓ | omlaag | het konijnenhol of de vijver in, in de lucht en onder water omlaag |
| spatie | □ | toveren (pirouette) |
| C | ○ | andere kleur kleren |
| V | △ | andere hoed |
| X | L1 of R1 | wisselen tussen Tina en Balthazar |
| Esc | OPTIONS | menu |

In het boek kies je met de pijltjes en start je met de spatiebalk of ✕. Op een tablet of telefoon
staan er knoppen op het scherm, met ⇄ om te wisselen. Aan het begin van een avontuur en na een
wissel staat onderin even welke knop wat doet.

### Het menu

Met OPTIONS (of Esc, of ☰ rechtsboven) staat het spel stil. Je kiest met de pijltjes of de stick en
✕: verder spelen, wie je speelt, natuurgeluiden, geluid, pixels (fijn, grof of uit), tekstgrootte (normaal,
groot of reuze) en stoppen (in het boek: de trailer bekijken). **Stoppen vraagt eerst of je het zeker weet**, met "Nee, verder spelen"
voorgeselecteerd. ○ sluit het menu. "Volledig scherm" staat er niet bij als je een controller
gebruikt, omdat een browser dat niet toestaat vanaf een controller.

### Speler twee

Tina en Balthazar lopen altijd samen. Speler één bestuurt er een, speler twee de ander. Speler twee
is gemaakt voor een kind van twee: elke knop doet iets leuks, er kan niets fout gaan, het houdt
niemand tegen en wie uit beeld loopt duikt vanzelf weer op. Doet de speler even niets, dan loopt de
figuur mee. Speler twee doet mee zodra er op de tweede controller een knop wordt ingedrukt.

| Tweede controller | Toetsenbord | Doet |
|---|---|---|
| stick of pijltjes | W A S D | lopen, springen |
| ✕ | W | springen |
| □ | F | pirouette |
| ○ | Q | andere kleur kleren |
| △ | E | andere hoed |
| andere knoppen | | een nootje en een pirouette |

Wie als eerste op een controllerknop drukt, is speler één. Staat het verkeerd om, druk dan op
**SHARE**: de controllers wisselen van rol. Alleen speler één heeft het menu.

## Het spel afsluiten

Druk op **OPTIONS** (of Esc), kies **Spel afsluiten** en dan **Ja, afsluiten**. Op het beginscherm
staat ook een knop "Afsluiten". Er komt een welterusten-plaatje en daarna sluit het venster.

Dat sluiten lukt als het spel rechtstreeks in een eigen venster is geopend, zoals met de
Steam-instelling hieronder. In een gewoon tabblad waar je al eerder iets bekeek staat de browser het
niet toe; dan blijft het welterusten-plaatje staan en kun je het tabblad zelf sluiten.

## Op de tv met Steam Link

Dit moet op de computer waar Steam draait. Steam Link en een echte controller heb ik niet kunnen
testen; de besturing is getest met nagebootste controllers.

1. Open Steam, ga naar de bibliotheek en kies linksonder **Spel toevoegen → Niet-Steam-spel
   toevoegen**. Blader naar Google Chrome
   (`C:\Program Files\Google\Chrome\Application\chrome.exe`) en voeg het toe.
2. Rechtsklik erop → **Eigenschappen**. Noem het "Tina Ballerina" en zet bij **Opstartopties**:

   ```
   --kiosk --autoplay-policy=no-user-gesture-required --user-data-dir="C:\TinaBallarina" https://muljoeri.github.io/website/public_html/tina/
   ```

   `--kiosk` geeft volledig scherm, `--autoplay-policy` zorgt dat er geluid is zonder eerst te
   klikken, en `--user-data-dir` zorgt dat dit een los Chrome-venster is, ook als Chrome al openstaat.
3. Koppel de PS4-controllers aan de Steam Link (of aan de computer). Kies bij de
   controller-indeling van "Tina Ballerina" het sjabloon **Gamepad** (niet "Toetsenbord" of
   "Desktop"), anders ziet het spel de twee controllers niet apart.
4. Start op de tv via Steam Link "Tina Ballerina". Stoppen: zie hieronder.

Heb je zelf stemmen ingesproken? Dit venster heeft een eigen opslag. Bewaar ze in je gewone
browser als `stemmen.json`, start "Tina Ballerina" één keer op de computer zelf, en kies daar
**Stemmen inspreken → Open bestand**.

Op een Mac werkt het in principe ook (Google Chrome als niet-Steam-spel met dezelfde opties, en
een map als `--user-data-dir="/Users/Shared/TinaBallarina"`), maar dat is niet uitgeprobeerd.

## Zelf de stemmen inspreken

Klik op het startscherm op **Stemmen inspreken**. Je ziet alle zinnen, per avontuur, met wie het
zegt (Balthazar mag best bekakt klinken). Opnemen en stoppen met de knop of de spatiebalk, Enter
gaat naar de volgende zin. Je hoeft niet alles in te spreken: zinnen zonder opname zegt de
ingebouwde stem, en de tekst staat altijd in het wolkje. Zeg bij de letters de klank ("mmm van
muziekdoos"), niet de letternaam. Wil je toch overal de ingebouwde stem, wis dan je opname in de
studio.

## De ingebouwde stem

Alle zinnen zijn vooraf gemaakt met Google Text-to-Speech, stem **Leda** (`nl-NL-Chirp3-HD-Leda`).
Balthazar heeft een eigen mannenstem (**Puck**), de anderen zijn Leda op een iets andere toonhoogte.
Ze staan in `stemmen-ai.js`; het spel zelf praat niet met Google en heeft geen sleutel nodig.

Verander je een tekst in `teksten.js`, maak de stemmen dan bij (alleen wat veranderde wordt opnieuw
gemaakt):

```
python3 tools/tina-stemmen/maak.py
```

Daarvoor zijn `node`, `ffmpeg` en een sleutel voor Google Text-to-Speech nodig, in de omgevings-
variabele `GOOGLE_TTS_KEY` of toegevoegd door de cloudomgeving. Zet de sleutel nooit in de code.

- Opnames worden bewaard in de browser waarin je ze maakt. Op de Claude-pagina ook in je eigen
  account.
- Met **Bewaar in bestand** krijg je `stemmen.json`. Met **Open bestand** zet je die op een ander
  apparaat terug.
- Zet je `stemmen.json` in deze map (naast `index.html`), dan hoort iedereen die het spel op de
  website speelt jouw stem. De website is openbaar, dus dan kan iedereen de opnames horen.
- Opnemen werkt in een gewone browser. In de Claude-app op een telefoon niet.

## Voor de ouder

- Niets kan misgaan: er zijn geen vijanden, levens of tijdsdruk.
- Rechtsboven: terug naar het boek (vraagt eerst of je het zeker weet), het menu, natuurgeluiden uit (het
  blaadje; stemmen en geluidjes blijven, en het spel onthoudt dit), al het geluid uit en volledig
  scherm.
- Vind je de pixels niet mooi, zet ze dan in het menu op "grof" of "uit".

## Techniek

Gewone HTML en JavaScript, zonder bouwstap. Alle tekeningen en geluiden worden door de code zelf
gemaakt, behalve de stemmen. In het spel is geen muziek, maar vrolijke, een beetje digitale geluiden
van bos, grot, lucht, water en sneeuw; alleen de trailer heeft een deuntje. Het spel werkt ook door `index.html` dubbel te klikken.

- `spel.js`: besturing, reizen, vertellen, het boek
- `menu.js`: het menu en de vraag om te stoppen
- `trailer.js`: het filmpje bij het opstarten
- `pad.js`: controllers
- `vos.js`: wisselen tussen Tina en Balthazar, speler twee, wat ze doen als ze stilstaan
- `avonturen.js` en `modeshow.js`: de avonturen
- `leren.js`: de leermomenten en het cijferkaartje
- `wereld.js`: de heuvel, onder de grond, de lucht en onder water
- `landschap.js`: seizoenen, weer en de dingen die je onderweg ziet
- `camera.js`: in- en uitzoomen
- `figuren.js`: Tina, Balthazar, hun vriendjes en de voorwerpen
- `stijl.js`: de kleurvlakken en schaduwen
- `pixel.js`: de pixellaag (lage resolutie, vast palet, randjes om de figuren)
- `teksten.js`: alles wat er gezegd wordt
- `muziek.js`: de natuurgeluiden op de achtergrond (elke plek heeft zijn eigen geluiden) en het
  deuntje van de trailer
- `geluid.js`: afspelen van de achtergrond, effecten en stemmen
- `opname.js`: inspreken en bewaren van opnames
- `stemmen-ai.js`: de ingebouwde stem (gemaakt door `tools/tina-stemmen/maak.py`)
