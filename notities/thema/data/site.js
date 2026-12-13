// Algemene gegevens van de site. Pas hier je naam, adres en de soorten teksten aan.
export default {
	titel: "Joeri Mul",
	beschrijving: "Notities, artikelen en overpeinzingen, verzameld en onderling verbonden.",
	auteur: "Joeri Mul",
	// Het adres van de site zodra je een domein hebt (gebruikt in de feed en bij delen).
	url: "https://joerimul.nl",
	taal: "nl",
	sindsJaar: 2026,
	bouwjaar: new Date().getFullYear(),
	// De soorten tekst. Zet in een notitie bijvoorbeeld "soort: artikel".
	soorten: {
		notitie: { naam: "Notitie", meervoud: "Notities" },
		artikel: { naam: "Artikel", meervoud: "Artikelen" },
		linkedin: { naam: "LinkedIn-post", meervoud: "LinkedIn" },
		notebook: { naam: "Uit het notebook", meervoud: "Notebook" },
	},
};
