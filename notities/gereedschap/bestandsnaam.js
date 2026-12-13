// Gedeelde hulpjes voor de scripts in deze map.
import fs from "node:fs";
import path from "node:path";

export const NOTENMAP = path.resolve("inhoud/notities");

/** Een titel die als bestandsnaam kan, ook in Obsidian en op Windows. */
export function veiligeNaam(titel) {
	return (
		titel
			.replace(/[\\/:*?"<>|#^\[\]]/g, " ")
			.replace(/\s+/g, " ")
			.trim()
			.replace(/[. ]+$/, "")
			.slice(0, 90) || "Zonder titel"
	);
}

/** Een vrij bestandspad: "Titel.md", of "Titel (2).md" als dat al bestaat. */
export function vrijPad(titel) {
	const basis = veiligeNaam(titel);
	let pad = path.join(NOTENMAP, `${basis}.md`);
	for (let i = 2; fs.existsSync(pad); i++) pad = path.join(NOTENMAP, `${basis} (${i}).md`);
	return pad;
}

/** Tekst veilig tussen aanhalingstekens voor de gegevens bovenin (YAML). */
export function yamlTekst(tekst) {
	return JSON.stringify(String(tekst));
}

export function vandaag() {
	const d = new Date();
	const twee = (n) => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${twee(d.getMonth() + 1)}-${twee(d.getDate())}`;
}
