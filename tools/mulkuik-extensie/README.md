# Mulschappen koppeling (Chrome-extensie)

Met deze extensie leest Mulschappen je **winkelmandje bij Albert Heijn** in als je je bestelling afrondt,
ook als je dat op je telefoon doet. Producten die je bij AH hebt vervangen, worden je nieuwe vaste
keuze, en Mulschappen weet precies wat je hebt gekocht. Vanaf versie 0.3.0 neemt hij ook de
**productfoto** en een **bonuslabel** (zoals "2e halve prijs") mee: Smulmul laat die daarna bij
je boodschappen zien.

**De extensie bestelt, betaalt en klikt niets op ah.nl.** Hij opent alleen je mandje in een tabblad,
leest wat erin staat en sluit het tabblad weer. Dat gebeurt alleen als jij in Mulschappen op
*Mandje inlezen* of *Mandje inlezen en afronden* tikt.

Daarnaast verstuurt de extensie de melding **Claude is klaar** naar je telefoon, ook als Mulschappen daar
dicht is. Mulschappen maakt die melding versleuteld klaar; de extensie stuurt hem alleen door naar de
meldingendienst van je telefoon (Google, Apple, Mozilla of Microsoft).

Vanaf versie 0.4.0 kan de extensie ook de **AH-bot** op je computer starten als je in Smulmul op je
telefoon op *Bestel via mijn computer* tikt (zie hieronder). De extensie start dan alleen het
startprogramma in de map van de bot; de bot zelf vult je mandje in zijn eigen browservenster.

## Installeren (eenmalig, op je computer)

1. Download **[mulkuik-extensie.zip](https://muljoeri.github.io/website/public_html/smulmul/mulkuik-extensie.zip)**
   en pak hem uit (rechtsklik > *Alles uitpakken*). Zet de uitgepakte map op een vaste plek,
   bijvoorbeeld in Documenten: Chrome gebruikt de extensie vanuit die map.
2. Open in Chrome de pagina `chrome://extensions`.
3. Zet rechtsboven **Ontwikkelaarsmodus** aan.
4. Klik op **Uitgepakte extensie laden** en kies de uitgepakte map `mulkuik-extensie`.
5. Klik op het puzzelstukje rechtsboven in Chrome en zet *Mulschappen koppeling* vast.

## Klaarzetten

1. Log in Chrome in bij **ah.nl** (vink *ingelogd blijven* aan).
2. Open **Mulschappen** in Chrome (https://muljoeri.github.io/website/public_html/boodschappen/, of
   Smulmul: https://muljoeri.github.io/website/public_html/smulmul/; één van de twee is genoeg),
   log in met Google zodat je gedeelde lijst er is, en laat dat tabblad open. Tip: rechtsklik op het
   tabblad > *Vastzetten*.
3. Zorg dat Chrome het Mulschappen-tabblad niet in slaap zet: *Instellingen > Prestaties > Geheugenbesparing*,
   en voeg bij *Deze sites altijd actief houden* `muljoeri.github.io` toe.
4. Zet de slaapstand van je computer uit (het scherm mag wel uit).
5. Test het: klik op het extensie-icoon en dan op **Test: lees mijn mandje**. Je ziet dan wat er in je
   mandje ligt.

Zet op je telefoon in Mulschappen bij *Instellingen > Meldingen* de meldingen aan. Op een iPhone
werkt dat alleen als Mulschappen op je beginscherm staat (Delen > *Zet op beginscherm*).

## Gebruiken

1. Tik in Mulschappen bij Bestellen op **Open in Claude**. Claude vult je mandje bij AH in Chrome.
2. Is Claude klaar, dan krijg je op je telefoon de melding *Claude is klaar*. Mulschappen vraagt dan:
   *Is je bestelling bij Albert Heijn compleet?* Kijk je mandje rustig na. Klopt het, tik dan op
   **Ja, mandje inlezen**; je computer leest je mandje dan in (een paar seconden). Nog niet klaar? Tik
   op **Nog niet** en later bij Bestellen op **Mandje inlezen en afronden**.
3. Mulschappen laat zien wat er in je mandje ligt en wat anders is dan je lijst. Vervang je nog iets in
   de AH-app? Tik dan op **Opnieuw inlezen**.
4. Tik op **Opslaan en afronden** en reken af in de AH-app. **Lees je mandje in vóór je afrekent**:
   daarna is het mandje leeg.

## Bijwerken naar een nieuwe versie

Chrome werkt een zelf geladen (uitgepakte) extensie nooit vanzelf bij. Doe dit bij een nieuwe versie:

1. Download de zip opnieuw en pak hem uit over de oude map heen (zelfde plek, bestanden vervangen).
2. Open `chrome://extensions` en klik bij *Mulschappen koppeling* op het ronde pijltje (*Opnieuw laden*).
3. Laad het Mulschappen-tabblad opnieuw. Bij `chrome://extensions` zie je de versie (nu 0.4.0).

**Van 0.3.0 naar 0.4.0:** de extensie heeft vanaf 0.4.0 een vast ID, zodat de AH-bot weet dat hij hem
mag vertrouwen. Verwijder daarom bij `chrome://extensions` de oude *Mulschappen koppeling*
(*Verwijderen*) en laad de nieuwe map met **Uitgepakte extensie laden**. Daarna staat er bij de
extensie het ID `hkikmiadgecmlmnfefocdfilhpmfifip`.

## De AH-bot starten vanaf je telefoon (vanaf 0.4.0)

1. Zet de AH-bot op je computer (zip van Claude) en dubbelklik in die map een keer op
   **Start AH-bot.bat**: log daar in het venster in bij AH.
2. Dubbelklik in die map op **Installeer startknop.bat** en start Chrome opnieuw.
3. Zet in Smulmul **Samen gebruiken** aan, op je telefoon en je computer (dezelfde lijst).
4. Open Smulmul in Chrome op je computer. Bij Bestellen > *Of met de AH-bot op je computer* staat dan
   "De bot is gekoppeld".
5. Op je telefoon: Bestellen > *Of met de AH-bot op je computer* > **Bestel via mijn computer**.
   Je computer moet aan staan, met Chrome open en daarin Smulmul.

Wat er gebeurt: je telefoon zet het verzoek in de gedeelde lijst. Smulmul op je computer ziet het en
vraagt de extensie de bot te starten. De extensie geeft de opdracht aan het startprogramma
(`host.mjs` in de map van de bot), dat hem in `opdracht.txt` zet en de bot in een eigen venster start.
Elk verzoek wordt maar één keer gestart, en niet als de bot al bezig is. Op je telefoon zie je of het
gelukt is; als de bot klaar is, krijg je een melding.

## Als het niet werkt

- *Je computer reageert niet*: staat de computer aan, met Chrome open en het Mulschappen-tabblad open?
- *Niet ingelogd*: log in Chrome opnieuw in bij ah.nl.
- *Kon je winkelmandje niet vinden*: open je mandje een keer zelf op ah.nl, dan onthoudt de extensie
  het adres.
- *AH blokkeerde het*: de extensie probeert het dan niet opnieuw. Wacht een tijdje.
- *Producten konden niet worden gelezen*: AH heeft de pagina waarschijnlijk veranderd. Klik op het
  extensie-icoon > **Kopieer diagnose** en plak die in je gesprek met Claude, dan kan de extensie
  worden aangepast. Daarna download je de zip opnieuw en klik je bij `chrome://extensions` op het
  ronde pijltje (*Opnieuw laden*).

- *Geen melding op je telefoon*: staan de meldingen aan in Mulschappen (Instellingen > Meldingen) en
  heb je de nieuwste versie van de extensie (0.2.0 of hoger, zie `chrome://extensions`)? De melding
  wordt verstuurd door de computer waarop Claude klaar is.

- *Je computer kon de bot niet starten / niet gekoppeld*: dubbelklik in de map van de bot op
  *Installeer startknop.bat*, start Chrome opnieuw en controleer dat de extensie 0.4.0 is met het ID
  hierboven. Is Node.js net geïnstalleerd, start Chrome dan ook opnieuw.

## Privacy

De extensie werkt alleen op ah.nl en op de Mulschappen-pagina, en verstuurt verder alleen de melding
*Claude is klaar* naar de meldingendienst van je telefoon. Daarnaast kan hij (vanaf 0.4.0) het
startprogramma van de AH-bot op je eigen computer aanroepen; dat gaat niet over internet. Wat hij leest (productnamen, aantallen,
productlinks, productfoto's en bonuslabels) gaat alleen naar je eigen Mulschappen-lijst. Geen wachtwoorden, geen betaalgegevens.
