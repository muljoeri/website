// Markdown-it-uitbreiding voor [[wikilinks]], zoals in Obsidian.
//
//   [[Over steendruk]]                 -> link naar die notitie
//   [[Over steendruk|deze notitie]]    -> zelfde link, eigen tekst
//   [[Over steendruk#Geschiedenis]]    -> link naar een kopje in die notitie
//   ![[schets.jpg]]                    -> afbeelding uit inhoud/bijlagen
//   ![[schets.jpg|Mijn eerste schets]] -> afbeelding met bijschrift als alt-tekst
//
// Bestaat de notitie (nog) niet, dan wordt de tekst gemarkeerd als
// "nog te schrijven" in plaats van een kapotte link te worden.

import { zoekNotitie, maakSlug } from "./notenindex.js";

const AFBEELDING = /\.(avif|gif|jpe?g|png|svg|webp)$/i;

export default function wikilinks(md) {
	md.inline.ruler.before("link", "wikilink", (state, silent) => {
		const src = state.src;
		let start = state.pos;
		let insluiten = false;

		if (src.charCodeAt(start) === 0x21 /* ! */ && src.startsWith("[[", start + 1)) {
			insluiten = true;
			start += 1;
		}
		if (!src.startsWith("[[", start)) return false;

		const eind = src.indexOf("]]", start + 2);
		if (eind < 0) return false;
		const binnen = src.slice(start + 2, eind);
		if (!binnen.trim() || /[\[\]\n]/.test(binnen)) return false;

		if (!silent) {
			const [doelMetKop, eigenTekst] = binnen.split("|").map((s) => s.trim());
			const [doel, kop] = doelMetKop.split("#").map((s) => s.trim());

			if (insluiten && AFBEELDING.test(doel)) {
				const token = state.push("html_inline", "", 0);
				const bron = "/bijlagen/" + doel.split("/").map(encodeURIComponent).join("/");
				const alt = md.utils.escapeHtml(eigenTekst || "");
				token.content = `<img src="${bron}" alt="${alt}" loading="lazy">`;
			} else {
				const notitie = doel ? zoekNotitie(doel) : null;
				const tekst = eigenTekst || (kop ? `${doel || ""}${doel ? " › " : ""}${kop}` : doel);
				if (notitie || (!doel && kop)) {
					const anker = kop ? `#${maakSlug(kop)}` : "";
					const open = state.push("link_open", "a", 1);
					open.attrs = [
						["href", (notitie ? notitie.url : "") + anker],
						["class", "wikilink"],
					];
					const t = state.push("text", "", 0);
					t.content = tekst;
					state.push("link_close", "a", -1);
				} else {
					const open = state.push("wikilink_leeg_open", "span", 1);
					open.attrs = [
						["class", "wikilink nog-te-schrijven"],
						["title", "Over dit onderwerp is nog geen notitie"],
					];
					const t = state.push("text", "", 0);
					t.content = tekst;
					state.push("wikilink_leeg_close", "span", -1);
				}
			}
		}

		state.pos = eind + 2;
		return true;
	});

	// Gewone afbeeldingen als ![tekst](../bijlagen/foto.jpg) wijzen op de site naar /bijlagen/foto.jpg.
	md.core.ruler.push("bijlagen", (state) => {
		for (const blok of state.tokens) {
			for (const token of blok.children || []) {
				if (token.type !== "image") continue;
				const src = token.attrGet("src") || "";
				const m = src.match(/^(?:\.\.?\/)*bijlagen\/(.+)$/);
				if (m) token.attrSet("src", "/bijlagen/" + m[1]);
			}
		}
	});
}
