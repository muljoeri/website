# Mulkuik AH-bot

Een klein programma dat op je eigen computer draait en de producten uit Mulkuik in je
winkelmandje op ah.nl legt. **Hij bestelt niets, kiest geen bezorgmoment en betaalt niets.**
Dat doe je daarna zelf, op ah.nl of in de AH-app (het mandje is hetzelfde).

> Let op: Albert Heijn heeft geen officiële manier om dit te doen. De bot klikt op de
> website zoals jij dat zou doen, in een gewoon browservenster. Gebruik op eigen risico:
> AH kan dit tegenhouden (bijvoorbeeld met een captcha) of in hun voorwaarden niet toestaan,
> en als AH de website verandert, kan de bot ineens knoppen niet meer vinden.
> Kijk daarom altijd je mandje na voordat je bestelt.

## Wat heb je nodig

- Een computer (Windows, Mac of Linux). Op een telefoon werkt het niet.
- [Node.js](https://nodejs.org) versie 18 of nieuwer (kies de LTS-versie).
- Deze map (`tools/ah-bot`) op je computer. Download de repository als zip via de groene
  knop **Code > Download ZIP** op GitHub en pak hem uit, of gebruik `git clone`.

## Eenmalig installeren

Open een terminal (Mac: Terminal, Windows: PowerShell) in deze map en voer uit:

```
npm install
npx playwright install chromium
```

## Elke keer dat je boodschappen doet

1. Maak in Mulkuik je lijst en ga naar **Bestellen**. Kies **Albert Heijn**.
2. Open **Laten doen door de AH-bot** en tik op **Download lijst voor de bot**.
   Doe dit op je computer (Mulkuik synchroniseert je lijst), dan staat het bestand
   `mulkuik-ah.json` meteen in je map Downloads.
3. Start de bot met dat bestand, bijvoorbeeld:

   ```
   node bot.mjs ~/Downloads/mulkuik-ah.json
   ```

   Op Windows: `node bot.mjs "$HOME\Downloads\mulkuik-ah.json"`

4. Er opent een browservenster met ah.nl. **De eerste keer log je daar zelf in**
   (ook een eventuele code per sms of mail vul je zelf in). Ga dan terug naar de terminal
   en druk op Enter. De bot onthoudt dat je bent ingelogd voor de volgende keer.
5. Kijk mee. Aan het eind zie je wat er is toegevoegd, wat al in je mandje lag en wat
   is overgeslagen of mislukt.
6. Controleer je mandje en rond de bestelling zelf af.

### Opties

- `--zoek`: producten die je niet aan AH hebt gekoppeld laat de bot zoeken op ah.nl. Hij neemt
  dan het eerste zoekresultaat met een toevoegknop. Dat is niet altijd het product dat je bedoelt,
  dus kijk die extra goed na. Zonder deze optie slaat de bot ze over.
- `--chrome`: gebruik je eigen Google Chrome in plaats van de meegeleverde browser.

## Tips

- **Koppel je vaste producten** in Mulkuik (knop *Koppel* in het bestelscherm). Dan opent de bot
  precies die productpagina en pakt hij nooit iets verkeerds.
- **Begin met een leeg mandje.** Ligt een product al in je mandje, dan laat de bot het aantal staan
  en meldt hij dat.
- Vraagt AH om een controle (captcha), dan stopt de bot. Los hem zelf op in het venster en druk
  op Enter in de terminal. De bot omzeilt zulke controles niet.
- De bot werkt rustig, met een paar seconden tussen de klikken, zoals een mens.
- Wil je uitloggen of opnieuw beginnen? Verwijder de map `profiel` in deze map.
- Lukt een product niet, dan staat er een schermafdruk in de map `fouten`. Stuur die gerust door
  als je wilt dat de bot verbeterd wordt.

## Privacy

- Je wachtwoord komt niet in een bestand. Je logt in in het browservenster zelf; alleen de
  inlogsessie (cookies) wordt bewaard in de map `profiel`, op je eigen computer.
- Deel de map `profiel` met niemand: daarmee kan iemand in je AH-account.
- De bot opent alleen pagina's op ah.nl. Links naar andere sites in de lijst negeert hij.
