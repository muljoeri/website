// Tijdlijn: filteren op soort tekst en de volgorde omdraaien.
// Zonder JavaScript werkt de tijdlijn ook; dan zie je gewoon alles.
const keuze = document.querySelector(".tijdlijn-keuze");
const tijdlijn = document.querySelector(".tijdlijn");

if (keuze && tijdlijn) {
	keuze.hidden = false;
	const knoppen = keuze.querySelectorAll("[data-soort]");
	const leeg = tijdlijn.querySelector(".tijdlijn-leeg");

	function filter(soort) {
		let zichtbaar = 0;
		for (const item of tijdlijn.querySelectorAll(".tijdlijn-item")) {
			const toon = !soort || item.dataset.soort === soort;
			item.hidden = !toon;
			if (toon) zichtbaar++;
		}
		// Maanden en jaren zonder zichtbare teksten verbergen.
		for (const groep of tijdlijn.querySelectorAll(".tijdlijn-maand, .tijdlijn-jaar")) {
			groep.hidden = !groep.querySelector(".tijdlijn-item:not([hidden])");
		}
		leeg.hidden = zichtbaar > 0;
	}

	for (const knop of knoppen) {
		knop.addEventListener("click", () => {
			for (const k of knoppen) k.setAttribute("aria-pressed", String(k === knop));
			filter(knop.dataset.soort);
		});
	}

	// Volgorde omdraaien: jaren, maanden en teksten binnen een maand.
	const omdraaien = keuze.querySelector(".omdraaien");
	omdraaien.addEventListener("click", () => {
		const oudsteEerst = omdraaien.getAttribute("aria-pressed") !== "true";
		omdraaien.setAttribute("aria-pressed", String(oudsteEerst));
		const keerOm = (ouder, selector) => {
			const kinderen = [...ouder.querySelectorAll(`:scope > ${selector}`)];
			for (const kind of kinderen.reverse()) ouder.insertBefore(kind, leeg && ouder === tijdlijn ? leeg : null);
		};
		keerOm(tijdlijn, ".tijdlijn-jaar");
		for (const jaar of tijdlijn.querySelectorAll(".tijdlijn-jaar")) keerOm(jaar, ".tijdlijn-maand");
		for (const maand of tijdlijn.querySelectorAll(".tijdlijn-maand")) keerOm(maand, ".tijdlijn-item");
	});
}
