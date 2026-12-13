// Het register van alle notities.
//
// Voor elke build leest dit bestand alle Markdown-bestanden in inhoud/notities
// en houdt het bij: de titel, het adres, de leestijd, een kort uittreksel en
// naar welke andere notities elke notitie verwijst. Daarmee worden de
// [[wikilinks]] opgelost en de terugverwijzingen ("wat verwijst hierheen?")
// berekend.

import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

export const NOTENMAP = path.resolve("inhoud/notities");
export const WOORDEN_PER_MINUUT = 220;

const DATUM_VOORAF = /^\d{4}-\d{2}-\d{2}[-_ ]*/;

let opPad = new Map(); // absoluut bestandspad -> notitie
let opNaam = new Map(); // genormaliseerde naam -> notitie

/** "Café & Co." -> "cafe-en-co". Gebruikt voor adressen en om namen te vergelijken. */
export function maakSlug(tekst) {
	return (
		String(tekst)
			.normalize("NFKD")
			.replace(/[̀-ͯ]/g, "")
			.toLowerCase()
			.replace(/&/g, " en ")
			.replace(/[^a-z0-9]+/g, "-")
			.replace(/^-+|-+$/g, "") || "notitie"
	);
}

/** Bestandsnaam zonder map, extensie en datum ervoor: "2026-12-13 Over steendruk.md" -> "Over steendruk". */
export function naamUitBestand(bestandspad) {
	return path.basename(bestandspad, path.extname(bestandspad)).replace(DATUM_VOORAF, "").trim();
}

export function slugVan(bestandspad) {
	return maakSlug(naamUitBestand(bestandspad));
}

export function urlVan(bestandspad) {
	return `/notities/${slugVan(bestandspad)}/`;
}

function alleBestanden(map) {
	if (!fs.existsSync(map)) return [];
	return fs
		.readdirSync(map, { recursive: true, withFileTypes: true })
		.filter((d) => d.isFile() && d.name.endsWith(".md"))
		.map((d) => path.join(d.parentPath ?? d.path, d.name));
}

/** Platte tekst van Markdown, zonder opmaaktekens, code of HTML. */
export function kaleTekst(markdown) {
	return markdown
		.replace(/```[\s\S]*?```/g, " ")
		.replace(/`[^`]*`/g, " ")
		.replace(/<!--[\s\S]*?-->/g, " ")
		.replace(/<[^>]+>/g, " ")
		.replace(/!\[\[[^\]]*\]\]/g, " ")
		.replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
		.replace(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g, (_, doel, label) => label || doel)
		.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
		.replace(/\[\^[^\]]+\]:?/g, " ")
		.replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
		.replace(/[*_~]+/g, "")
		.replace(/\s+/g, " ")
		.trim();
}

function telWoorden(tekst) {
	return (tekst.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;
}

function maakUittreksel(markdown, maxWoorden = 40) {
	const zonderKoppen = markdown.replace(/^\s{0,3}#{1,6}\s.*$/gm, "");
	const alinea = zonderKoppen
		.split(/\n\s*\n/)
		.map(kaleTekst)
		.find((a) => a.length > 0);
	if (!alinea) return "";
	const woorden = alinea.split(" ");
	return woorden.length > maxWoorden ? woorden.slice(0, maxWoorden).join(" ") + " …" : alinea;
}

/** Alle verwijzingen in een tekst: [[wikilinks]] en gewone links naar /notities/…/ of naar een .md-bestand. */
function verwijzingenIn(markdown) {
	const namen = [];
	for (const m of markdown.matchAll(/(!?)\[\[([^\[\]\n]+?)\]\]/g)) {
		if (m[1]) continue; // ![[afbeelding.jpg]] is geen verwijzing
		namen.push(m[2].split("|")[0].split("#")[0]);
	}
	for (const m of markdown.matchAll(/\]\(([^)\s]+)/g)) {
		const doel = decodeURIComponent(m[1]).split("#")[0];
		const notitie = doel.match(/\/notities\/([^/]+)\/?$/);
		if (notitie) namen.push(notitie[1]);
		else if (doel.endsWith(".md")) namen.push(naamUitBestand(doel));
	}
	return namen;
}

function leesNotitie(bestandspad) {
	const ruw = fs.readFileSync(bestandspad, "utf8");
	let data = {};
	let inhoud = ruw;
	try {
		({ data, content: inhoud } = matter(ruw));
	} catch (fout) {
		console.warn(`[notities] Kan de gegevens bovenin ${path.relative(process.cwd(), bestandspad)} niet lezen: ${fout.message}`);
	}
	const woorden = telWoorden(kaleTekst(inhoud));
	const naam = naamUitBestand(bestandspad);
	const aliassen = [].concat(data.aliases || [], data.aliassen || []).filter(Boolean);
	return {
		pad: bestandspad,
		naam,
		titel: data.title || naam,
		url: urlVan(bestandspad),
		slug: slugVan(bestandspad),
		aliassen,
		concept: Boolean(data.concept),
		woorden,
		leestijd: Math.max(1, Math.round(woorden / WOORDEN_PER_MINUUT)),
		uittreksel: data.samenvatting || maakUittreksel(inhoud),
		verwijzingNamen: verwijzingenIn(inhoud),
		heeftDatum: Boolean(data.date) || /\d{4}-\d{2}-\d{2}/.test(bestandspad),
		uitgaand: [],
		inkomend: [],
	};
}

export async function bouwIndex({ metConcepten = false } = {}) {
	const nieuwOpPad = new Map();
	const nieuwOpNaam = new Map();
	const slugs = new Map();

	for (const bestand of alleBestanden(NOTENMAP)) {
		const notitie = leesNotitie(bestand);
		if (notitie.concept && !metConcepten) continue;
		if (slugs.has(notitie.slug)) {
			console.warn(
				`[notities] Twee notities krijgen hetzelfde adres ${notitie.url}: ` +
					`${path.relative(NOTENMAP, slugs.get(notitie.slug))} en ${path.relative(NOTENMAP, bestand)}. Geef er één een andere bestandsnaam.`,
			);
		}
		slugs.set(notitie.slug, bestand);
		if (!notitie.heeftDatum) {
			console.warn(`[notities] ${path.relative(NOTENMAP, bestand)} heeft geen datum; zet "date: JJJJ-MM-DD" bovenin.`);
		}
		nieuwOpPad.set(path.resolve(bestand), notitie);
		const sleutels = [notitie.naam, path.basename(bestand, ".md"), notitie.titel, notitie.slug, ...notitie.aliassen];
		for (const sleutel of sleutels) {
			const s = maakSlug(sleutel);
			if (!nieuwOpNaam.has(s)) nieuwOpNaam.set(s, notitie);
		}
	}

	for (const notitie of nieuwOpPad.values()) {
		for (const naam of notitie.verwijzingNamen) {
			const doel = nieuwOpNaam.get(maakSlug(naam));
			if (!doel || doel === notitie) continue;
			if (!notitie.uitgaand.includes(doel)) notitie.uitgaand.push(doel);
			if (!doel.inkomend.includes(notitie)) doel.inkomend.push(notitie);
		}
	}

	opPad = nieuwOpPad;
	opNaam = nieuwOpNaam;
}

/** Zoek een notitie op naam, titel, bestandsnaam of alias (hoofdletters en accenten maken niet uit). */
export function zoekNotitie(naam) {
	return opNaam.get(maakSlug(naam));
}

export function notitieVan(inputPath) {
	return opPad.get(path.resolve(inputPath));
}
