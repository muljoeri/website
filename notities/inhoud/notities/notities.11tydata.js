// Standaardinstellingen voor alles in deze map (Obsidian negeert dit bestand).
import { urlVan, naamUitBestand } from "../../lib/notenindex.js";

export default {
	layout: "notitie.njk",
	soort: "notitie",
	eleventyComputed: {
		// Geen titel bovenin? Dan is de bestandsnaam de titel, net als in Obsidian.
		title: (data) => data.title || naamUitBestand(data.page.inputPath),
		summary: (data) => data.samenvatting,
		permalink: (data) => urlVan(data.page.inputPath),
	},
};
