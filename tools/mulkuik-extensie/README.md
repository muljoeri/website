# Mulschappen koppeling (Chrome-extensie)

Met deze extensie leest Mulschappen je **winkelmandje bij Albert Heijn** in als je je bestelling afrondt,
ook als je dat op je telefoon doet. Producten die je bij AH hebt vervangen, worden je nieuwe vaste
keuze, en Mulschappen weet precies wat je hebt gekocht.

**De extensie bestelt, betaalt en klikt niets op ah.nl.** Hij opent alleen je mandje in een tabblad,
leest wat erin staat en sluit het tabblad weer. Dat gebeurt alleen als jij in Mulschappen op
*Mandje inlezen* of *Mandje inlezen en afronden* tikt.

## Installeren (eenmalig, op je computer)

1. Download **[mulkuik-extensie.zip](https://muljoeri.github.io/website/public_html/boodschappen/mulkuik-extensie.zip)**
   en pak hem uit (rechtsklik > *Alles uitpakken*). Zet de uitgepakte map op een vaste plek,
   bijvoorbeeld in Documenten: Chrome gebruikt de extensie vanuit die map.
2. Open in Chrome de pagina `chrome://extensions`.
3. Zet rechtsboven **Ontwikkelaarsmodus** aan.
4. Klik op **Uitgepakte extensie laden** en kies de uitgepakte map `mulkuik-extensie`.
5. Klik op het puzzelstukje rechtsboven in Chrome en zet *Mulschappen koppeling* vast.

## Klaarzetten

1. Log in Chrome in bij **ah.nl** (vink *ingelogd blijven* aan).
2. Open **Mulschappen** in Chrome (https://muljoeri.github.io/website/public_html/boodschappen/),
   log in met Google zodat je gedeelde lijst er is, en laat dat tabblad open. Tip: rechtsklik op het
   tabblad > *Vastzetten*.
3. Zorg dat Chrome het Mulschappen-tabblad niet in slaap zet: *Instellingen > Prestaties > Geheugenbesparing*,
   en voeg bij *Deze sites altijd actief houden* `muljoeri.github.io` toe.
4. Zet de slaapstand van je computer uit (het scherm mag wel uit).
5. Test het: klik op het extensie-icoon en dan op **Test: lees mijn mandje**. Je ziet dan wat er in je
   mandje ligt.

Daarna leest Mulschappen je AH-mandje vanzelf in zodra Claude klaar is.

## Gebruiken

1. Tik in Mulschappen bij Bestellen op **Open in Claude**. Claude vult je mandje bij AH in Chrome.
2. Is Claude klaar, dan krijg je op je telefoon de melding *Claude is klaar* en leest je computer je
   mandje in (een paar seconden).
3. Mulschappen laat zien wat er in je mandje ligt en wat anders is dan je lijst. Vervang je nog iets in
   de AH-app? Tik dan op **Opnieuw inlezen**.
4. Tik op **Opslaan en afronden** en reken af in de AH-app. **Lees je mandje in vóór je afrekent**:
   daarna is het mandje leeg.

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

## Privacy

De extensie werkt alleen op ah.nl en op de Mulschappen-pagina. Wat hij leest (productnamen, aantallen en
productlinks) gaat alleen naar je eigen Mulschappen-lijst. Geen wachtwoorden, geen betaalgegevens.
