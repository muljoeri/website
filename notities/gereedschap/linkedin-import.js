// LinkedIn-posts importeren als notities.
//
// 1. Vraag op LinkedIn een kopie van je gegevens op (Instellingen > Gegevensprivacy >
//    Een kopie van je gegevens downloaden). Na een tijdje krijg je een zip-bestand.
// 2. Pak het uit en zoek het bestand Shares.csv.
// 3. Draai:  npm run linkedin -- pad/naar/Shares.csv
//
// Elke post met tekst wordt een notitie met "soort: linkedin", de datum van de post
// en een link naar het origineel. Hashtags in de post worden onderwerpen.
// Posts die al eerder zijn geïmporteerd (zelfde link), worden overgeslagen.
// Met --concept komen ze binnen als concept, zodat je ze eerst kunt nalopen.

import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { NOTENMAP, vrijPad, yamlTekst } from "./bestandsnaam.js";

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: { concept: { type: "boolean", default: false }, proef: { type: "boolean", default: false } },
});

const bestand = positionals[0];
if (!bestand || !fs.existsSync(bestand)) {
	console.error("Geef het pad naar Shares.csv mee, bijvoorbeeld:  npm run linkedin -- ~/Downloads/Shares.csv");
	process.exit(1);
}

/** CSV lezen volgens de standaard: velden tussen "", "" binnen een veld, regeleinden binnen een veld. */
function leesCsv(tekst) {
	const rijen = [];
	let rij = [];
	let veld = "";
	let binnen = false;
	tekst = tekst.replace(/^﻿/, "");
	for (let i = 0; i < tekst.length; i++) {
		const t = tekst[i];
		if (binnen) {
			if (t === '"' && tekst[i + 1] === '"') {
				veld += '"';
				i++;
			} else if (t === '"') binnen = false;
			else veld += t;
		} else if (t === '"') binnen = true;
		else if (t === ",") {
			rij.push(veld);
			veld = "";
		} else if (t === "\n" || t === "\r") {
			if (t === "\r" && tekst[i + 1] === "\n") i++;
			rij.push(veld);
			rijen.push(rij);
			rij = [];
			veld = "";
		} else veld += t;
	}
	if (veld || rij.length) {
		rij.push(veld);
		rijen.push(rij);
	}
	const [kop, ...rest] = rijen.filter((r) => r.some((v) => v.trim()));
	const namen = kop.map((k) => k.trim().toLowerCase());
	return rest.map((r) => Object.fromEntries(namen.map((n, i) => [n, (r[i] ?? "").trim()])));
}

function kolom(rij, ...namen) {
	for (const n of namen) if (rij[n.toLowerCase()]) return rij[n.toLowerCase()];
	return "";
}

// Welke posts staan er al? (herkend aan de link naar het origineel)
const alBekend = new Set();
if (fs.existsSync(NOTENMAP)) {
	for (const naam of fs.readdirSync(NOTENMAP, { recursive: true })) {
		if (!String(naam).endsWith(".md")) continue;
		const inhoud = fs.readFileSync(path.join(NOTENMAP, String(naam)), "utf8");
		const m = inhoud.match(/^bron:\s*["']?([^\s"']+)/m);
		if (m) alBekend.add(m[1]);
	}
}

const posts = leesCsv(fs.readFileSync(bestand, "utf8"));
let nieuw = 0;
let overgeslagen = 0;
fs.mkdirSync(NOTENMAP, { recursive: true });

for (const post of posts) {
	const tekst = kolom(post, "ShareCommentary", "Commentary", "Text")
		.replace(/\r\n?/g, "\n")
		.trim();
	const link = kolom(post, "ShareLink", "Link", "Url");
	const gedeeld = kolom(post, "SharedUrl", "SharedURL");
	const datum = kolom(post, "Date", "Datum").slice(0, 10);

	if (!tekst || !/^\d{4}-\d{2}-\d{2}$/.test(datum)) {
		overgeslagen++;
		continue; // repost zonder eigen tekst, of onleesbare regel
	}
	if (link && alBekend.has(link)) {
		overgeslagen++;
		continue;
	}

	// Titel: de eerste zin of regel, ingekort.
	const eersteRegel = tekst.split("\n").find((r) => r.trim()) || "LinkedIn-post";
	let titel = eersteRegel.split(/(?<=[.!?])\s/)[0].replace(/#[\p{L}\p{N}_]+/gu, "").trim();
	if (titel.length > 70) titel = titel.slice(0, 70).replace(/\s+\S*$/, "") + "…";
	titel = titel.replace(/[.:;,]+$/, "");
	if (!titel) titel = `LinkedIn-post van ${datum}`;

	const tags = [...new Set([...tekst.matchAll(/#([\p{L}\p{N}_]+)/gu)].map((m) => m[1].toLowerCase()))];

	// Elke regel van een post wordt een eigen alinea, zoals op LinkedIn;
	// opeenvolgende opsommingstekens blijven één lijst.
	const lijstregel = /^([-*+]|\d+[.)])\s/;
	const lichaam = tekst
		.split("\n")
		.map((r) => r.trim())
		.filter(Boolean)
		.reduce((uit, r, i, alle) => uit + (i === 0 ? "" : lijstregel.test(r) && lijstregel.test(alle[i - 1]) ? "\n" : "\n\n") + r, "");

	const regels = [
		"---",
		`title: ${yamlTekst(titel)}`,
		`date: ${datum}`,
		"soort: linkedin",
		`tags: [${tags.map(yamlTekst).join(", ")}]`,
		link ? `bron: ${link}` : null,
		values.concept ? "concept: true" : null,
		"---",
		"",
		lichaam,
		gedeeld ? `\nGedeelde link: <${gedeeld}>` : null,
		"",
	].filter((r) => r !== null);

	const pad = vrijPad(titel);
	if (values.proef) console.log(`(proef) zou aanmaken: ${path.basename(pad)}`);
	else fs.writeFileSync(pad, regels.join("\n"));
	if (link) alBekend.add(link);
	nieuw++;
}

console.log(`${nieuw} posts ${values.proef ? "gevonden" : "geïmporteerd"}, ${overgeslagen} overgeslagen (zonder tekst of al aanwezig).`);
