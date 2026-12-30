# Mijn webapps

Zelfgemaakte webapps, online via GitHub Pages op `https://muljoeri.github.io/website/`.
Elke app staat in een eigen map met een eigen LEESMIJ.

| App | Map | Online |
|---|---|---|
| **Mulchelin**: samen kiezen wat we eten, recepten en koken (afgerond, versie 11; export in `EXPORT.md`) | `public_html/mulchelin/` | [openen](https://muljoeri.github.io/website/public_html/mulchelin/) |
| **Mulschappen**: de boodschappen-app | `public_html/boodschappen/` | [openen](https://muljoeri.github.io/website/public_html/boodschappen/) |
| **Smulmul**: Mulschappen voor Albert Heijn | `public_html/smulmul/` | [openen](https://muljoeri.github.io/website/public_html/smulmul/) |
| **Mulschappen koppeling**: Chrome-extensie voor het AH-mandje | `tools/mulkuik-extensie/` | zie de README daar |
| **Pax**: planner voor agenda en taken, op de computer | `public_html/pax/` | [openen](https://muljoeri.github.io/website/public_html/pax/) |
| **Tina Ballerina**: avonturenspel voor een kleuter | `public_html/tina/` | [openen](https://muljoeri.github.io/website/public_html/tina/) |

De boodschappen- en kookapps delen hun gegevens via één Firebase-project (inloggen met Google, een gedeeld huishouden).
De beveiligingsregels staan in `public_html/mulchelin/firestore.rules`.

## Werkwijze

- `master` is wat online staat. Wijzigingen komen via een branch en een pull request.
- Na het samenvoegen zet GitHub Pages de nieuwe versie binnen een paar minuten online.

## Overig

- `public_html/index.html`: mijn allereerste webpagina ("Joeri's secret basement").
- `archief-2020/`: wat er nog meer van die eerste website over is (een plan, een testpagina en de uitleg van de cursus).
- `firebase.json`: instellingen voor de Firebase-emulator (testen op je eigen computer).
