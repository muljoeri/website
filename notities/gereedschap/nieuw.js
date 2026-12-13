// Nieuwe notitie aanmaken.
//
//   npm run nieuw -- "Titel van de notitie"
//   npm run nieuw -- "Titel" --soort artikel --tags "drukkunst, ontwerp"
//
// Maakt inhoud/notities/Titel van de notitie.md aan, met de datum van vandaag.

import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { NOTENMAP, vrijPad, yamlTekst, vandaag } from "./bestandsnaam.js";

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		soort: { type: "string", default: "notitie" },
		tags: { type: "string", default: "" },
		bron: { type: "string", default: "" },
		concept: { type: "boolean", default: false },
	},
});

const titel = positionals.join(" ").trim();
if (!titel) {
	console.error('Geef een titel mee, bijvoorbeeld:  npm run nieuw -- "Over steendruk"');
	process.exit(1);
}

const soorten = ["notitie", "artikel", "linkedin", "notebook"];
if (!soorten.includes(values.soort)) {
	console.error(`Onbekende soort "${values.soort}". Kies uit: ${soorten.join(", ")}.`);
	process.exit(1);
}

const tags = values.tags
	.split(",")
	.map((t) => t.trim())
	.filter(Boolean);

const regels = [
	"---",
	`title: ${yamlTekst(titel)}`,
	`date: ${vandaag()}`,
	`soort: ${values.soort}`,
	`tags: [${tags.map(yamlTekst).join(", ")}]`,
	values.bron ? `bron: ${values.bron}` : null,
	values.concept ? "concept: true" : null,
	"---",
	"",
	"",
].filter((r) => r !== null);

fs.mkdirSync(NOTENMAP, { recursive: true });
const pad = vrijPad(titel);
fs.writeFileSync(pad, regels.join("\n"));
console.log(`Aangemaakt: ${path.relative(process.cwd(), pad)}`);
