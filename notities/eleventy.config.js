// Bouwinstructies voor de site (Eleventy 3).
//
//   npm start      -> site bekijken op http://localhost:8080 (ververst vanzelf)
//   npm run build  -> complete site in de map _site
//
// Mappen:
//   inhoud/   al je tekst: dit is je 'databank' (open deze map in Obsidian)
//   thema/    ontwerp: sjablonen, CSS, lettertypes en de vaste pagina's
//   lib/      de logica achter wikilinks, terugverwijzingen en leestijd

import fs from "node:fs";
import path from "node:path";
import { IdAttributePlugin, HtmlBasePlugin } from "@11ty/eleventy";
import { feedPlugin } from "@11ty/eleventy-plugin-rss";
import voetnoten from "markdown-it-footnote";

import site from "./thema/data/site.js";
import { bouwIndex, notitieVan, maakSlug } from "./lib/notenindex.js";
import wikilinks from "./lib/wikilinks.js";

const ontwikkelen = process.env.ELEVENTY_RUN_MODE === "serve" || process.env.ELEVENTY_RUN_MODE === "watch";

const maanden = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];

export default function (eleventyConfig) {
	// ---- Register van notities: voor elke build opnieuw opbouwen ------------
	eleventyConfig.on("eleventy.before", () => bouwIndex({ metConcepten: ontwikkelen }));
	eleventyConfig.addGlobalData("ontwikkelen", ontwikkelen);

	// ---- Markdown ------------------------------------------------------------
	eleventyConfig.amendLibrary("md", (md) => {
		md.set({ typographer: true, quotes: "“”‘’", linkify: true });
		md.use(wikilinks);
		md.use(voetnoten);
		md.renderer.rules.footnote_caption = (tokens, idx) => String(tokens[idx].meta.id + 1);
		md.renderer.rules.footnote_block_open = () =>
			'<section class="voetnoten" aria-label="Voetnoten">\n<ol class="voetnoten-lijst">\n';
	});

	eleventyConfig.addPlugin(IdAttributePlugin, {
		selector: "h2,h3,h4,h5,h6",
		slugify: maakSlug,
		checkDuplicates: false,
	});
	eleventyConfig.addPlugin(HtmlBasePlugin);

	// ---- Concepten: alleen zichtbaar op je eigen computer (npm start) ----------
	eleventyConfig.addPreprocessor("concepten", "md", (data) => {
		if (data.concept && !ontwikkelen) return false;
	});

	// ---- Verzamelingen -------------------------------------------------------
	const zichtbaar = (item) => ontwikkelen || !item.data.concept;

	eleventyConfig.addCollection("notities", (api) =>
		api
			.getFilteredByGlob("inhoud/notities/**/*.md")
			.filter(zichtbaar)
			.sort((a, b) => a.date - b.date),
	);

	// Alle tags met hun notities, alfabetisch: [{ naam, slug, notities }]
	eleventyConfig.addCollection("onderwerpen", (api) => {
		const perTag = new Map();
		for (const item of api.getFilteredByGlob("inhoud/notities/**/*.md").filter(zichtbaar)) {
			for (const tag of [].concat(item.data.tags || [])) {
				if (!perTag.has(tag)) perTag.set(tag, []);
				perTag.get(tag).push(item);
			}
		}
		return [...perTag.entries()]
			.map(([naam, notities]) => ({ naam, slug: maakSlug(naam), notities: notities.sort((a, b) => b.date - a.date) }))
			.sort((a, b) => a.naam.localeCompare(b.naam, "nl"));
	});

	// ---- Filters voor de sjablonen ---------------------------------------------
	const alsDatum = (d) => (d instanceof Date ? d : new Date(d));
	eleventyConfig.addFilter("datum", (d) => {
		const x = alsDatum(d);
		return `${x.getUTCDate()} ${maanden[x.getUTCMonth()]} ${x.getUTCFullYear()}`;
	});
	eleventyConfig.addFilter("korteDatum", (d) => {
		const x = alsDatum(d);
		return `${x.getUTCDate()} ${maanden[x.getUTCMonth()].slice(0, 3)}.`;
	});
	eleventyConfig.addFilter("isoDatum", (d) => alsDatum(d).toISOString().slice(0, 10));
	eleventyConfig.addFilter("jaar", (d) => alsDatum(d).getUTCFullYear());

	const info = (item) => notitieVan(item.inputPath ?? item) || {};
	eleventyConfig.addFilter("leestijd", (item) => info(item).leestijd || 1);
	eleventyConfig.addFilter("woorden", (item) => info(item).woorden || 0);
	eleventyConfig.addFilter("uittreksel", (item) => info(item).uittreksel || "");

	// Notities die naar deze notitie verwijzen, als items uit de verzameling.
	eleventyConfig.addFilter("terugverwijzingen", function (item, alle) {
		const paden = new Set((info(item).inkomend || []).map((n) => n.pad));
		return alle.filter((n) => paden.has(path.resolve(n.inputPath)));
	});

	// Notities met de meeste gedeelde tags (zonder de notitie zelf en de al gelinkte).
	eleventyConfig.addFilter("verwant", function (item, alle, aantal = 4) {
		const eigen = new Set([].concat(item.data?.tags || []));
		if (!eigen.size) return [];
		const gekoppeld = new Set([...(info(item).inkomend || []), ...(info(item).uitgaand || [])].map((n) => n.pad));
		return alle
			.filter((n) => n.inputPath !== item.inputPath && !gekoppeld.has(path.resolve(n.inputPath)))
			.map((n) => ({ n, score: [].concat(n.data.tags || []).filter((t) => eigen.has(t)).length }))
			.filter((x) => x.score > 0)
			.sort((a, b) => b.score - a.score || b.n.date - a.n.date)
			.slice(0, aantal)
			.map((x) => x.n);
	});

	eleventyConfig.addFilter("eerste", (lijst, n) => (lijst || []).slice(0, n));
	eleventyConfig.addFilter("slug", maakSlug);
	eleventyConfig.addFilter("domein", (url) => {
		try {
			return new URL(url).hostname.replace(/^www\./, "");
		} catch {
			return url;
		}
	});
	eleventyConfig.addFilter("soortNaam", (soort, meervoud = false) => {
		const s = site.soorten[soort] || site.soorten.notitie;
		return meervoud ? s.meervoud : s.naam;
	});

	// Tijdlijn: [{ jaar, maanden: [{ naam, notities }] }], nieuwste eerst.
	eleventyConfig.addFilter("perJaarEnMaand", (lijst) => {
		const jaren = [];
		for (const item of [...lijst].sort((a, b) => b.date - a.date)) {
			const jaar = item.date.getUTCFullYear();
			const maand = maanden[item.date.getUTCMonth()];
			let j = jaren.at(-1);
			if (!j || j.jaar !== jaar) jaren.push((j = { jaar, maanden: [] }));
			let m = j.maanden.at(-1);
			if (!m || m.naam !== maand) j.maanden.push((m = { naam: maand, notities: [] }));
			m.notities.push(item);
		}
		return jaren;
	});

	// Register: [{ letter, notities }] op titel, A tot Z.
	eleventyConfig.addFilter("perBeginletter", (lijst) => {
		const groepen = new Map();
		const gesorteerd = [...lijst].sort((a, b) => a.data.title.localeCompare(b.data.title, "nl", { sensitivity: "base" }));
		for (const item of gesorteerd) {
			const eerste = item.data.title.normalize("NFKD").replace(/[^\p{L}\p{N}]/gu, "").charAt(0).toUpperCase();
			const letter = /[A-Z]/.test(eerste) ? eerste : "#";
			if (!groepen.has(letter)) groepen.set(letter, []);
			groepen.get(letter).push(item);
		}
		return [...groepen.entries()].map(([letter, notities]) => ({ letter, notities }));
	});

	// ---- Vaste pagina's uit thema/paginas (zo blijft inhoud/ puur tekst) ------
	for (const bestand of fs.readdirSync("thema/paginas")) {
		eleventyConfig.addTemplate(`_paginas/${bestand}`, fs.readFileSync(path.join("thema/paginas", bestand), "utf8"));
	}

	// ---- Atom-feed: /feed.xml ------------------------------------------------
	eleventyConfig.addPlugin(feedPlugin, {
		type: "atom",
		outputPath: "/feed.xml",
		collection: { name: "notities", limit: 30 },
		metadata: {
			language: site.taal,
			title: site.titel,
			subtitle: site.beschrijving,
			base: site.url,
			author: { name: site.auteur },
		},
	});

	// ---- Bestanden die ongewijzigd mee moeten ---------------------------------
	eleventyConfig.addPassthroughCopy({
		"thema/css": "css",
		"thema/fonts": "fonts",
		"thema/js": "js",
		"thema/favicon.svg": "favicon.svg",
		"inhoud/bijlagen": "bijlagen",
	});

	eleventyConfig.ignores.add("inhoud/sjablonen/**");
	eleventyConfig.ignores.add("inhoud/.obsidian/**");
	eleventyConfig.ignores.add("inhoud/.trash/**");
	eleventyConfig.addWatchTarget("./thema/");
	eleventyConfig.addWatchTarget("./lib/");

}

export const config = {
	dir: {
		input: "inhoud",
		includes: "../thema/includes",
		data: "../thema/data",
		output: "_site",
	},
	// Notities zijn gewone tekst: {{ en {% hoeven niet als code gelezen te worden.
	markdownTemplateEngine: false,
	htmlTemplateEngine: "njk",
	templateFormats: ["md", "njk"],
	pathPrefix: process.env.PAD_VOORVOEGSEL || "/",
};
