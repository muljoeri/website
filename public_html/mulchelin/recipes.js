// Recepten: de standaardrecepten van Mulchelin, smaak leren en porties omrekenen.
//
// Huisregel voor elk gerecht: vooral groente en een eiwitbron, met een beetje koolhydraten
// (aardappel, pasta, rijst, brood, couscous). Tussendoortjes: groente of fruit met een eiwitbron.
// Ingrediënten zijn gewone tekst: { amount: "400 g", name: "kikkererwten" }.

export const MEALS = [
  ["avond", "Diner", "utensils"],
  ["lunch", "Lunch", "salad"],
  ["tussendoor", "Tussendoortje", "cookie"],
];
export const MEAL_LABEL = Object.fromEntries(MEALS.map(([k, l]) => [k, l]));
export const MEAL_ICON = Object.fromEntries(MEALS.map(([k, , i]) => [k, i]));

// Kenmerken van recepten (om uit te kiezen en waar de app van leert).
export const TASTES = [
  ["italiaans", "Italiaans"], ["aziatisch", "Aziatisch"], ["mexicaans", "Mexicaans"], ["hollands", "Hollands"],
  ["mediterraan", "Mediterraan & Midden-Oosten"], ["indiaas", "Indiaas"], ["vis", "Vis"], ["kip", "Kip"],
  ["vlees", "Vlees"], ["vega", "Vegetarisch"], ["snel", "Snel klaar"], ["comfort", "Comfortfood"],
  ["licht", "Licht & fris"], ["pittig", "Pittig"], ["zoet", "Zoet"], ["hartig", "Hartig"],
];
export const TASTE_LABEL = Object.fromEntries(TASTES);
export const TAG_IDS = TASTES.map(([k]) => k);

// Receptensites waar Claude echte recepten zoekt (met een eigen API-sleutel).
export const RECIPE_SITES = [
  { id: "allerhande", name: "Allerhande", domain: "ah.nl" },
  { id: "picnic", name: "Picnic", domain: "picnic.app" },
  { id: "greenkitchen", name: "Green Kitchen Stories", domain: "greenkitchenstories.com" },
  { id: "ottolenghi", name: "Ottolenghi", domain: "ottolenghi.co.uk" },
  { id: "guardian", name: "The Guardian", domain: "theguardian.com" },
  { id: "lekkerensimpel", name: "Lekker en Simpel", domain: "lekkerensimpel.com" },
  { id: "paulines", name: "Uit Paulines Keuken", domain: "uitpaulineskeuken.nl" },
  { id: "leukerecepten", name: "Leuke Recepten", domain: "leukerecepten.nl" },
  { id: "jamie", name: "Jamie Oliver", domain: "jamieoliver.com" },
  { id: "bbc", name: "BBC Good Food", domain: "bbcgoodfood.com" },
];
export const DEFAULT_SITES = ["allerhande", "lekkerensimpel", "greenkitchen"];

// Vergelijkbare receptensites: hier zoekt Claude ook, als er op de gekozen sites te weinig te vinden is.
export const SIMILAR_SITES = [
  { name: "Jumbo", domain: "jumbo.com" },
  { name: "24Kitchen", domain: "24kitchen.nl" },
  { name: "Smulweb", domain: "smulweb.nl" },
  { name: "Eef Kookt Zo", domain: "eefkooktzo.nl" },
  { name: "Culy", domain: "culy.nl" },
  { name: "Miljuschka", domain: "miljuschka.nl" },
  { name: "Francesca Kookt", domain: "francescakookt.nl" },
  { name: "Keukenliefde", domain: "keukenliefde.nl" },
  { name: "Dagelijkse kost", domain: "dagelijksekost.vrt.be" },
  { name: "HelloFresh", domain: "hellofresh.nl" },
  { name: "Voedingscentrum", domain: "voedingscentrum.nl" },
];

// R(id, naam, soort, minuten, kenmerken, personen, [[hoeveelheid, ingrediënt]], [stappen])
const R = (id, name, meal, minutes, tags, servings, ing, steps) => ({
  id: "std:" + id, name, meal, minutes, tags, servings,
  ingredients: ing.map(([amount, n]) => ({ amount, name: n })), steps,
});

export const STANDARD_RECIPES = [
  /* ----- Diner (4 personen) ----- */
  R("bolognese", "Volkoren spaghetti bolognese met veel groente", "avond", 40, ["italiaans", "vlees", "comfort"], 4,
    [["250 g", "volkoren spaghetti"], ["300 g", "mager rundergehakt"], ["2", "wortels"], ["1", "courgette"], ["1", "rode paprika"],
      ["1", "ui"], ["2 tenen", "knoflook"], ["500 g", "passata"], ["1 el", "olijfolie"], ["naar smaak", "Parmezaanse kaas"]],
    ["Snijd ui, knoflook, wortel, courgette en paprika fijn.", "Bak het gehakt rul in de olie, voeg de groente toe en bak 5 minuten mee.",
      "Voeg de passata toe en laat 20 minuten zachtjes pruttelen. Breng op smaak met peper en zout.",
      "Kook ondertussen de spaghetti en serveer met de saus en wat Parmezaanse kaas."]),
  R("curry", "Kikkererwtencurry met spinazie", "avond", 30, ["indiaas", "vega", "pittig"], 4,
    [["2 blikken", "kikkererwten"], ["300 g", "spinazie"], ["1 blik", "tomatenblokjes"], ["200 ml", "lichte kokosmelk"],
      ["2 el", "currypasta"], ["1", "ui"], ["2 tenen", "knoflook"], ["1 stukje", "gember"], ["150 g", "zilvervliesrijst"]],
    ["Kook de rijst.", "Fruit ui, knoflook en geraspte gember. Bak de currypasta 1 minuut mee.",
      "Voeg tomatenblokjes, kokosmelk en uitgelekte kikkererwten toe en laat 10 minuten pruttelen.",
      "Roer de spinazie erdoor tot hij geslonken is. Serveer met de rijst."]),
  R("stamppot", "Spinaziestamppot met kipgehaktballetjes", "avond", 35, ["hollands", "kip", "comfort"], 4,
    [["600 g", "kruimige aardappelen"], ["600 g", "spinazie"], ["400 g", "kipgehakt"], ["1", "ui"], ["scheutje", "halfvolle melk"],
      ["1 tl", "mosterd"], ["1 el", "olijfolie"]],
    ["Kook de aardappelen in 20 minuten gaar.", "Draai van het kipgehakt kleine balletjes en bak ze rondom bruin en gaar.",
      "Fruit de ui en laat de spinazie erin slinken.", "Stamp de aardappelen met melk en mosterd, schep de spinazie erdoor en serveer met de balletjes."]),
  R("wraps", "Volkoren wraps met kip en veel groente", "avond", 20, ["mexicaans", "kip", "snel"], 4,
    [["4", "volkoren wraps"], ["400 g", "kipfilet"], ["2", "paprika's"], ["1", "rode ui"], ["½", "ijsbergsla"], ["2", "tomaten"],
      ["1 blikje", "maïs"], ["150 g", "magere kwark"], ["1 el", "fajitakruiden"]],
    ["Snijd kip, paprika en ui in reepjes. Bak de kip met de kruiden gaar en bak paprika en ui kort mee.",
      "Snijd sla en tomaat. Roer wat peper en limoen door de kwark.", "Vul de warme wraps met kip, groente, maïs en een schep kwark."]),
  R("zalm", "Zalm met broccoli, citroen en rijst", "avond", 25, ["vis", "licht", "snel"], 4,
    [["4", "zalmfilets"], ["600 g", "broccoli"], ["200 g", "sperziebonen"], ["150 g", "zilvervliesrijst"], ["1", "citroen"], ["1 el", "olijfolie"]],
    ["Kook de rijst.", "Kook of stoom broccoli en sperziebonen beetgaar.",
      "Bak de zalm in de olie 3 tot 4 minuten per kant. Knijp er citroen over.", "Serveer de zalm met de groente en een klein schepje rijst."]),
  R("gnocchi", "Gnocchi uit de oven met spinazie, witte bonen en mozzarella", "avond", 30, ["italiaans", "vega", "comfort"], 4,
    [["400 g", "gnocchi"], ["250 g", "cherrytomaten"], ["1", "courgette"], ["200 g", "spinazie"], ["1 blik", "witte bonen"],
      ["500 g", "passata"], ["1 bol", "mozzarella"], ["2 tenen", "knoflook"]],
    ["Verwarm de oven voor op 200 °C.", "Meng passata, knoflook, gehalveerde tomaatjes, blokjes courgette, spinazie en uitgelekte bonen in een ovenschaal.",
      "Roer de rauwe gnocchi erdoor en leg er stukjes mozzarella op.", "Bak 20 tot 25 minuten tot de kaas goudbruin is."]),
  R("pasta-tonijn", "Volkoren penne met tonijn, courgette en tomaat", "avond", 20, ["italiaans", "vis", "snel"], 4,
    [["250 g", "volkoren penne"], ["2 blikjes", "tonijn op water"], ["300 g", "cherrytomaten"], ["1", "courgette"], ["1", "rode ui"],
      ["50 g", "zwarte olijven"], ["75 g", "rucola"], ["1 el", "olijfolie"]],
    ["Kook de penne.", "Bak ui en courgette in de olie, voeg de tomaatjes toe en bak 3 minuten mee.",
      "Schep tonijn, olijven en pasta erdoor.", "Serveer met rucola."]),
  R("nasi", "Nasi met bloemkoolrijst, kip en ei", "avond", 30, ["aziatisch", "kip", "pittig"], 4,
    [["150 g", "zilvervliesrijst"], ["400 g", "bloemkoolrijst"], ["300 g", "kipfilet"], ["4", "eieren"], ["1", "prei"], ["2", "wortels"],
      ["1", "rode paprika"], ["2 el", "nasikruiden"], ["2 el", "ketjap"]],
    ["Kook de rijst en laat hem afkoelen (of gebruik rijst van gisteren).", "Bak de kipblokjes gaar met de nasikruiden.",
      "Roerbak prei, wortel en paprika, voeg bloemkoolrijst en rijst toe en bak 5 minuten.",
      "Breng op smaak met ketjap. Bak de eieren en leg ze erop."]),
  R("sate", "Kipsaté met sperziebonen en komkommersalade", "avond", 30, ["aziatisch", "kip", "comfort"], 4,
    [["500 g", "kipdijfilet"], ["400 g", "sperziebonen"], ["1", "komkommer"], ["150 g", "zilvervliesrijst"], ["4 el", "pindasaus"],
      ["2 el", "ketjap"], ["1 el", "rijstazijn"]],
    ["Snijd de kip in blokjes, marineer met ketjap en rijg ze aan spiesjes.", "Kook de rijst en de sperziebonen.",
      "Gril of bak de spiesjes gaar.", "Snijd de komkommer in dunne plakjes met de azijn. Serveer met een beetje pindasaus."]),
  R("groene-curry", "Thaise groene curry met kip en groente", "avond", 30, ["aziatisch", "kip", "pittig"], 4,
    [["400 g", "kipfilet"], ["2", "paprika's"], ["250 g", "sperziebonen"], ["1", "courgette"], ["200 ml", "lichte kokosmelk"],
      ["2 el", "groene currypasta"], ["150 g", "pandanrijst"], ["1", "limoen"], ["handje", "koriander"]],
    ["Kook de rijst.", "Bak de currypasta kort, voeg de kip toe en bak tot hij kleur heeft.",
      "Voeg kokosmelk en de groente toe en laat 10 minuten zachtjes koken.", "Maak af met limoensap en koriander."]),
  R("roerbak-tofu", "Roerbak met tofu, broccoli en noedels", "avond", 20, ["aziatisch", "vega", "snel", "licht"], 4,
    [["400 g", "tofu"], ["400 g", "broccoli"], ["300 g", "paksoi"], ["1", "rode paprika"], ["150 g", "mienestjes"],
      ["3 el", "sojasaus"], ["2 tenen", "knoflook"], ["1 stukje", "gember"], ["1 el", "sesamzaad"]],
    ["Snijd de tofu in blokjes, dep droog en bak goudbruin.", "Kook de noedels.",
      "Roerbak knoflook, gember, broccoli, paprika en paksoi beetgaar.", "Meng tofu, noedels en sojasaus erdoor en bestrooi met sesamzaad."]),
  R("teriyaki", "Teriyaki-zalm met edamame en paksoi", "avond", 25, ["aziatisch", "vis", "snel"], 4,
    [["4", "zalmfilets"], ["300 g", "edamame"], ["400 g", "paksoi"], ["1", "komkommer"], ["150 g", "sushirijst"], ["4 el", "teriyakisaus"]],
    ["Kook de rijst.", "Bak de zalm en glazuur hem de laatste minuut met teriyakisaus.",
      "Kook de edamame 4 minuten en roerbak de paksoi kort.", "Serveer met komkommer en een klein schepje rijst."]),
  R("pad-thai", "Pad thai met garnalen en veel groente", "avond", 25, ["aziatisch", "vis", "pittig"], 4,
    [["150 g", "rijstnoedels"], ["300 g", "garnalen"], ["3", "eieren"], ["200 g", "taugé"], ["2", "wortels"], ["1", "rode paprika"],
      ["4", "lente-uitjes"], ["3 el", "pad-thaisaus"], ["2 el", "ongezouten pinda's"], ["1", "limoen"]],
    ["Week de noedels volgens de verpakking.", "Roerbak wortel en paprika, voeg de garnalen toe tot ze roze zijn.",
      "Schuif opzij, roerbak de eieren en meng alles met noedels, taugé en saus.", "Maak af met lente-ui, pinda's en limoen."]),
  R("chili", "Chili sin carne met bonen en paprika", "avond", 35, ["mexicaans", "vega", "pittig", "comfort"], 4,
    [["1 blik", "kidneybonen"], ["1 blik", "zwarte bonen"], ["2", "paprika's"], ["1 blikje", "maïs"], ["1", "ui"], ["2 tenen", "knoflook"],
      ["1 blik", "tomatenblokjes"], ["2 tl", "chilipoeder"], ["150 g", "zilvervliesrijst"], ["4 el", "magere yoghurt"]],
    ["Kook de rijst.", "Fruit ui en knoflook, bak de paprika en het chilipoeder mee.",
      "Voeg tomaten, bonen en maïs toe en laat 20 minuten pruttelen.", "Serveer met rijst en een schep yoghurt."]),
  R("burrito", "Burrito bowl met mager gehakt en bonen", "avond", 30, ["mexicaans", "vlees"], 4,
    [["300 g", "mager rundergehakt"], ["1 blik", "zwarte bonen"], ["150 g", "zilvervliesrijst"], ["2", "paprika's"], ["1", "avocado"],
      ["250 g", "cherrytomaten"], ["½", "ijsbergsla"], ["1", "limoen"], ["1 el", "Mexicaanse kruiden"]],
    ["Kook de rijst.", "Bak het gehakt rul met de kruiden en warm de bonen erin op.",
      "Snijd paprika, tomaat, sla en avocado.", "Vul kommen met sla, groente, gehakt en wat rijst, en knijp er limoen over."]),
  R("hutspot", "Hutspot met magere gehaktballen", "avond", 45, ["hollands", "vlees", "comfort"], 4,
    [["500 g", "kruimige aardappelen"], ["1 kg", "winterwortel"], ["3", "uien"], ["400 g", "mager rundergehakt"], ["1", "ei"],
      ["scheutje", "halfvolle melk"], ["1 el", "paneermeel"]],
    ["Kneed gehakt met ei, paneermeel, peper en zout en draai er 8 balletjes van.", "Kook aardappel, wortel en ui samen in 25 minuten gaar.",
      "Bak de gehaktballen rondom bruin en laat ze 15 minuten zachtjes garen.", "Stamp de groente met wat melk en serveer met de balletjes."]),
  R("kip-boontjes", "Kip met sperziebonen en krieltjes", "avond", 35, ["hollands", "kip"], 4,
    [["500 g", "kipfilet"], ["600 g", "sperziebonen"], ["500 g", "krieltjes"], ["1 el", "olijfolie"], ["1 tl", "paprikapoeder"], ["1 tl", "tijm"]],
    ["Kook de krieltjes 10 minuten en bak ze daarna goudbruin.", "Kook de sperziebonen beetgaar.",
      "Bestrooi de kip met paprika en tijm en bak hem gaar.", "Snijd de kip in plakken en serveer met boontjes en krieltjes."]),
  R("spitskool", "Spitskool met kipreepjes, kerrie en aardappeltjes", "avond", 30, ["hollands", "kip", "snel"], 4,
    [["1", "spitskool"], ["400 g", "kipreepjes"], ["1", "ui"], ["2 tl", "kerriepoeder"], ["500 g", "kleine aardappelen"], ["1 el", "olijfolie"]],
    ["Kook de aardappeltjes gaar.", "Bak de kipreepjes met ui en kerrie.",
      "Voeg de spitskool in reepjes toe en roerbak 5 minuten tot hij net gaar is.", "Serveer met de aardappeltjes."]),
  R("bloemkool", "Bloemkool met gehakt-tomatensaus en krieltjes", "avond", 35, ["hollands", "vlees", "comfort"], 4,
    [["1", "bloemkool"], ["300 g", "mager rundergehakt"], ["1 blik", "tomatenblokjes"], ["1", "ui"], ["400 g", "krieltjes"], ["1 tl", "nootmuskaat"]],
    ["Kook de bloemkool in roosjes beetgaar en bak de krieltjes.", "Bak het gehakt met de ui rul.",
      "Voeg de tomatenblokjes toe en laat 10 minuten inkoken.", "Bestrooi de bloemkool met nootmuskaat en schep de saus erover."]),
  R("vispakketje", "Witvis uit de oven met venkel, courgette en tomaat", "avond", 30, ["vis", "licht"], 4,
    [["4", "kabeljauwfilets"], ["1", "venkelknol"], ["1", "courgette"], ["250 g", "cherrytomaten"], ["1", "citroen"],
      ["400 g", "krieltjes"], ["1 el", "olijfolie"]],
    ["Verwarm de oven voor op 200 °C en bak de krieltjes 30 minuten.", "Snijd venkel en courgette dun en leg ze met de tomaatjes op bakpapier.",
      "Leg de vis erop met citroen, olie, peper en zout en vouw dicht.", "Bak de pakketjes 18 tot 20 minuten mee."]),
  R("souvlaki", "Kip souvlaki met tzatziki en Griekse salade", "avond", 30, ["mediterraan", "kip", "licht"], 4,
    [["500 g", "kipdijfilet"], ["1", "komkommer"], ["300 g", "tomaten"], ["1", "rode ui"], ["100 g", "feta"], ["200 g", "Griekse yoghurt"],
      ["2", "pitabroodjes"], ["1", "citroen"], ["1 tl", "oregano"]],
    ["Marineer de kip met citroen, oregano en olie, rijg aan spiesjes en gril gaar.",
      "Rasp een stuk komkommer en meng met yoghurt en knoflook tot tzatziki.", "Maak een salade van komkommer, tomaat, ui en feta.",
      "Serveer met de tzatziki en een half pitabroodje per persoon."]),
  R("falafel", "Falafelbowl met bulgur, hummus en rauwkost", "avond", 25, ["mediterraan", "vega", "snel"], 4,
    [["16", "falafelballetjes"], ["150 g", "bulgur"], ["1", "komkommer"], ["250 g", "cherrytomaten"], ["200 g", "rode kool"],
      ["150 g", "hummus"], ["100 g", "feta"], ["handje", "peterselie"]],
    ["Kook de bulgur.", "Verwarm de falafel in de oven of pan.", "Snijd komkommer, tomaat en rode kool.",
      "Vul kommen met veel rauwkost, wat bulgur, falafel, hummus en feta."]),
  R("moussaka", "Aubergine-ovenschotel met gehakt", "avond", 60, ["mediterraan", "vlees", "comfort"], 4,
    [["2", "aubergines"], ["300 g", "mager rundergehakt"], ["1", "ui"], ["1 blik", "tomatenblokjes"], ["300 g", "aardappelen"],
      ["200 g", "Griekse yoghurt"], ["1", "ei"], ["1 tl", "kaneel"], ["50 g", "geraspte kaas"]],
    ["Snijd aubergine en aardappel in plakken en gril of bak ze kort.", "Bak het gehakt met ui en kaneel en voeg de tomaten toe.",
      "Leg aardappel, aubergine en gehakt in laagjes in een ovenschaal.", "Klop yoghurt met ei, giet erover, bestrooi met kaas en bak 35 minuten op 190 °C."]),
  R("halloumi", "Halloumi met geroosterde groente, kikkererwten en couscous", "avond", 30, ["mediterraan", "vega", "snel"], 4,
    [["250 g", "halloumi"], ["1 blik", "kikkererwten"], ["2", "paprika's"], ["1", "courgette"], ["1", "rode ui"], ["150 g", "couscous"],
      ["1", "citroen"], ["handje", "munt"]],
    ["Rooster paprika, courgette, ui en kikkererwten 20 minuten op 220 °C.", "Wel de couscous met heet water.",
      "Bak de halloumi in plakken goudbruin.", "Meng de groente met couscous, citroen en munt en leg de halloumi erop."]),
  R("dahl", "Rode linzendahl met spinazie en tomaat", "avond", 30, ["indiaas", "vega", "comfort"], 4,
    [["250 g", "rode linzen"], ["300 g", "spinazie"], ["1 blik", "tomatenblokjes"], ["1", "ui"], ["2 tenen", "knoflook"], ["1 stukje", "gember"],
      ["2 tl", "kerriepoeder"], ["100 g", "basmatirijst"], ["4 el", "magere yoghurt"]],
    ["Kook de rijst.", "Fruit ui, knoflook, gember en kerrie.", "Voeg linzen, tomaten en 600 ml water toe en kook 20 minuten tot de linzen zacht zijn.",
      "Roer de spinazie erdoor en serveer met wat rijst en yoghurt."]),
  R("butter-chicken", "Lichte butter chicken met bloemkool en spinazie", "avond", 35, ["indiaas", "kip", "comfort"], 4,
    [["500 g", "kipfilet"], ["½", "bloemkool"], ["200 g", "spinazie"], ["1", "ui"], ["500 g", "passata"], ["200 g", "Griekse yoghurt"],
      ["2 el", "garam masala"], ["2 tenen", "knoflook"], ["150 g", "basmatirijst"]],
    ["Kook de rijst en bak de bloemkoolroosjes goudbruin.", "Bak de kip met ui, knoflook en garam masala.",
      "Voeg passata toe en laat 15 minuten zacht koken.", "Roer yoghurt en spinazie erdoor (niet meer laten koken) en serveer met bloemkool en rijst."]),
  R("ovengroente-feta", "Ovengroente met feta, kikkererwten en krieltjes", "avond", 35, ["mediterraan", "vega", "licht"], 4,
    [["2", "paprika's"], ["1", "courgette"], ["1", "rode ui"], ["250 g", "cherrytomaten"], ["1 blik", "kikkererwten"], ["200 g", "feta"],
      ["400 g", "krieltjes"], ["2 el", "olijfolie"], ["1 tl", "oregano"]],
    ["Verwarm de oven voor op 210 °C.", "Meng groente, krieltjes en kikkererwten met olie en oregano op een bakplaat.",
      "Leg de feta in het midden en rooster 30 minuten.", "Schep alles om en serveer."]),
  R("gevulde-paprika", "Gevulde paprika's met linzen, feta en bulgur", "avond", 40, ["mediterraan", "vega"], 4,
    [["4", "rode paprika's"], ["1 blik", "linzen"], ["100 g", "bulgur"], ["100 g", "feta"], ["1", "courgette"], ["1", "ui"],
      ["1 blik", "tomatenblokjes"], ["1 tl", "komijn"]],
    ["Kook de bulgur en verwarm de oven voor op 200 °C.", "Bak ui en courgette met komijn en voeg linzen en tomaten toe.",
      "Meng met de bulgur en de helft van de feta en vul de gehalveerde paprika's.", "Bestrooi met de rest van de feta en bak 25 minuten."]),
  R("kip-zoete-aardappel", "Ovenschotel met kip, broccoli en zoete aardappel", "avond", 40, ["kip", "comfort"], 4,
    [["500 g", "kipfilet"], ["1", "zoete aardappel"], ["500 g", "broccoli"], ["1", "rode ui"], ["250 g", "cherrytomaten"],
      ["1 tl", "gerookt paprikapoeder"], ["1 el", "olijfolie"]],
    ["Verwarm de oven voor op 210 °C.", "Snijd zoete aardappel en kip in blokjes en meng met olie en paprikapoeder.",
      "Rooster 15 minuten, voeg broccoli, ui en tomaatjes toe en rooster nog 15 minuten."]),
  R("kabeljauw-spinazie", "Kabeljauw met tomaat-olijvensaus, spinazie en krieltjes", "avond", 30, ["mediterraan", "vis", "licht"], 4,
    [["4", "kabeljauwfilets"], ["600 g", "spinazie"], ["1 blik", "tomatenblokjes"], ["50 g", "olijven"], ["2 tenen", "knoflook"],
      ["400 g", "krieltjes"], ["1", "citroen"]],
    ["Bak de krieltjes goudbruin.", "Laat knoflook, tomaten en olijven 10 minuten inkoken tot een saus.",
      "Leg de vis in de saus en gaar hem met de deksel op in 8 minuten.", "Laat de spinazie slinken en serveer met citroen."]),

  /* ----- Lunch (2 personen) ----- */
  R("shakshuka", "Shakshuka met feta", "lunch", 25, ["mediterraan", "vega", "pittig"], 2,
    [["4", "eieren"], ["1", "rode paprika"], ["1", "ui"], ["1 blik", "tomatenblokjes"], ["50 g", "feta"], ["1 tl", "komijn"],
      ["2 sneetjes", "volkorenbrood"]],
    ["Bak ui en paprika zacht met de komijn.", "Voeg de tomaten toe en laat 10 minuten inkoken.",
      "Maak kuiltjes, breek de eieren erin en gaar ze met de deksel op.", "Verkruimel de feta erover en serveer met brood."]),
  R("tomatensoep", "Tomatensoep met rode linzen", "lunch", 30, ["hollands", "vega", "comfort"], 2,
    [["1 blik", "tomatenblokjes"], ["2", "tomaten"], ["75 g", "rode linzen"], ["1", "wortel"], ["1", "ui"], ["500 ml", "groentebouillon"],
      ["1 sneetje", "volkorenbrood"]],
    ["Fruit ui en wortel.", "Voeg tomaten, linzen en bouillon toe en kook 20 minuten.", "Pureer glad en serveer met een half sneetje brood."]),
  R("pompoensoep", "Pompoensoep met kikkererwten", "lunch", 30, ["vega", "licht", "comfort"], 2,
    [["½", "flespompoen"], ["1", "ui"], ["1 blik", "kikkererwten"], ["500 ml", "groentebouillon"], ["1 tl", "komijn"], ["2 el", "magere yoghurt"]],
    ["Snijd pompoen en ui in stukken en kook ze 20 minuten in de bouillon.", "Pureer glad.",
      "Rooster de kikkererwten met komijn in een pan.", "Serveer de soep met yoghurt en kikkererwten erop."]),
  R("tabouleh", "Couscoussalade met kikkererwten, komkommer en feta", "lunch", 15, ["mediterraan", "vega", "licht", "snel"], 2,
    [["60 g", "couscous"], ["1 blik", "kikkererwten"], ["½", "komkommer"], ["200 g", "cherrytomaten"], ["50 g", "feta"], ["handje", "munt"],
      ["1", "citroen"]],
    ["Wel de couscous met heet water.", "Snijd komkommer en tomaat.", "Meng alles met kikkererwten, munt, feta en citroensap."]),
  R("griekse-salade", "Griekse salade met kikkererwten en pita", "lunch", 10, ["mediterraan", "vega", "licht", "snel"], 2,
    [["1", "komkommer"], ["3", "tomaten"], ["½", "rode ui"], ["100 g", "feta"], ["½ blik", "kikkererwten"], ["50 g", "olijven"], ["1", "pitabroodje"]],
    ["Snijd komkommer, tomaat en ui in stukken.", "Meng met kikkererwten, olijven en feta.", "Serveer met een half pitabroodje per persoon."]),
  R("omelet", "Omelet met spinazie en champignons", "lunch", 10, ["vega", "snel"], 2,
    [["4", "eieren"], ["150 g", "spinazie"], ["150 g", "champignons"], ["2", "tomaten"], ["2 sneetjes", "volkorenbrood"]],
    ["Bak de champignons en laat de spinazie erin slinken.", "Klop de eieren los en giet ze erover.",
      "Bak de omelet op laag vuur gaar en serveer met tomaat en brood."]),
  R("caprese", "Caprese met witte bonen", "lunch", 10, ["italiaans", "vega", "licht", "snel"], 2,
    [["3", "tomaten"], ["1 bol", "mozzarella"], ["½ blik", "witte bonen"], ["handje", "basilicum"], ["1 el", "olijfolie"], ["2 sneetjes", "zuurdesembrood"]],
    ["Snijd tomaat en mozzarella in plakken.", "Schep de uitgelekte bonen erbij en maak af met basilicum, olie, peper en zout.",
      "Serveer met een sneetje brood."]),
  R("pastasalade", "Pastasalade met kip, rucola en paprika", "lunch", 20, ["italiaans", "kip"], 2,
    [["80 g", "volkoren pasta"], ["200 g", "kipfilet"], ["1", "rode paprika"], ["150 g", "cherrytomaten"], ["50 g", "rucola"], ["2 el", "pesto"]],
    ["Kook de pasta en spoel koud.", "Bak de kip gaar en snijd in reepjes.", "Meng met paprika, tomaat, rucola en pesto."]),
  R("linzensoep", "Linzensoep met citroen", "lunch", 30, ["mediterraan", "vega", "comfort"], 2,
    [["125 g", "rode linzen"], ["1", "wortel"], ["1", "ui"], ["2 stengels", "bleekselderij"], ["100 g", "spinazie"], ["750 ml", "groentebouillon"],
      ["½", "citroen"]],
    ["Fruit ui, wortel en selderij.", "Voeg linzen en bouillon toe en kook 20 minuten.", "Roer de spinazie erdoor en maak af met citroen."]),
  R("poke", "Pokébowl met zalm en edamame", "lunch", 20, ["aziatisch", "vis", "licht"], 2,
    [["80 g", "sushirijst"], ["200 g", "zalm"], ["100 g", "edamame"], ["½", "komkommer"], ["1", "wortel"], ["½", "avocado"], ["2 el", "sojasaus"]],
    ["Kook de rijst.", "Snijd de zalm in blokjes en marineer met sojasaus.", "Vul kommen met wat rijst, veel groente, edamame en zalm."]),
  R("avocado-toast", "Avocado-toast met ei en tomaat", "lunch", 10, ["vega", "licht", "snel"], 2,
    [["2 sneetjes", "volkorenbrood"], ["1", "avocado"], ["2", "eieren"], ["2", "tomaten"], ["50 g", "rucola"]],
    ["Pocheer of kook de eieren.", "Prak de avocado met peper, zout en citroen.", "Beleg het brood met avocado, tomaat, rucola en ei."]),
  R("noedelsoep", "Aziatische noedelsoep met kip en paksoi", "lunch", 25, ["aziatisch", "kip", "licht"], 2,
    [["50 g", "mienestjes"], ["200 g", "kipfilet"], ["200 g", "paksoi"], ["100 g", "champignons"], ["1", "wortel"], ["750 ml", "kippenbouillon"],
      ["1 stukje", "gember"], ["1 el", "sojasaus"]],
    ["Breng bouillon met gember aan de kook.", "Pocheer de kip erin gaar en snijd hem in reepjes.",
      "Kook noedels, paksoi, champignons en wortel kort mee.", "Breng op smaak met sojasaus."]),
  R("kip-linzensalade", "Lauwwarme salade met kip, linzen en geroosterde groente", "lunch", 25, ["mediterraan", "kip", "licht"], 2,
    [["200 g", "kipfilet"], ["½ blik", "linzen"], ["1", "rode paprika"], ["1", "courgette"], ["50 g", "spinazie"], ["1 el", "balsamicoazijn"]],
    ["Rooster paprika en courgette 15 minuten op 220 °C.", "Bak de kip gaar.", "Meng met linzen, spinazie en balsamico."]),

  /* ----- Tussendoortjes (2 personen) ----- */
  R("hummus-sticks", "Hummus met groentesticks", "tussendoor", 10, ["hartig", "mediterraan", "vega", "licht"], 2,
    [["100 g", "hummus"], ["2", "wortels"], ["½", "komkommer"], ["1", "paprika"]],
    ["Snijd de groente in sticks en serveer met de hummus."]),
  R("edamame", "Edamame met zeezout", "tussendoor", 8, ["hartig", "aziatisch", "vega", "licht"], 2,
    [["200 g", "edamame"], ["snufje", "zeezout"]],
    ["Kook de edamame 4 minuten en bestrooi met zeezout."]),
  R("kwark-fruit", "Kwark met aardbeien en een beetje granola", "tussendoor", 5, ["zoet", "licht", "snel"], 2,
    [["250 g", "magere kwark"], ["200 g", "aardbeien"], ["2 el", "granola"]],
    ["Verdeel de kwark over twee kommetjes en schep er aardbeien en granola op."]),
  R("smoothie", "Groene smoothie met kwark", "tussendoor", 5, ["zoet", "licht", "snel"], 2,
    [["50 g", "spinazie"], ["1", "banaan"], ["150 g", "magere kwark"], ["200 ml", "halfvolle melk"]],
    ["Mix alles glad in de blender."]),
  R("ei-tomaat", "Gekookt ei met cherrytomaatjes en komkommer", "tussendoor", 10, ["hartig", "vega", "licht", "snel"], 2,
    [["2", "eieren"], ["150 g", "cherrytomaten"], ["½", "komkommer"]],
    ["Kook de eieren in 8 minuten hard.", "Serveer met tomaatjes, komkommer, peper en zout."]),
  R("cottage-cheese", "Cottage cheese met komkommer en radijs", "tussendoor", 5, ["hartig", "vega", "licht", "snel"], 2,
    [["200 g", "cottage cheese"], ["½", "komkommer"], ["6", "radijsjes"], ["handje", "bieslook"]],
    ["Snijd komkommer en radijs klein en schep ze door de cottage cheese met bieslook en peper."]),
  R("kikkererwten", "Geroosterde kikkererwten met paprikapoeder", "tussendoor", 30, ["hartig", "vega"], 2,
    [["1 blik", "kikkererwten"], ["1 tl", "gerookt paprikapoeder"], ["1 el", "olijfolie"]],
    ["Laat de kikkererwten goed uitlekken en dep ze droog.", "Meng met olie en paprikapoeder en rooster 25 minuten op 200 °C tot ze krokant zijn."]),
  R("tzatziki", "Tzatziki met paprika en wortel", "tussendoor", 10, ["hartig", "mediterraan", "vega", "licht"], 2,
    [["150 g", "Griekse yoghurt"], ["¼", "komkommer"], ["1 teen", "knoflook"], ["1", "paprika"], ["1", "wortel"]],
    ["Rasp de komkommer, knijp uit en meng met yoghurt en knoflook.", "Serveer met sticks van paprika en wortel."]),
];

/* ---------- Porties omrekenen ---------- */

const FRAC = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3 };
const NUM = String.raw`(?:\d+\s*\/\s*\d+|\d+(?:[.,]\d+)?\s*[½¼¾⅓⅔]?|[½¼¾⅓⅔])`;
// Meervoud als er meer dan één van wordt: "1 blik" → "2 blikken".
const PLURAL = { blik: "blikken", blikje: "blikjes", teen: "tenen", stukje: "stukjes", sneetje: "sneetjes", bol: "bollen", plak: "plakken",
  plakje: "plakjes", bos: "bossen", zak: "zakken", zakje: "zakjes", pot: "potten", bakje: "bakjes", stengel: "stengels", handje: "handjes",
  takje: "takjes", krop: "kroppen", pak: "pakken", stuk: "stuks", pitabroodje: "pitabroodjes", ei: "eieren", wrap: "wraps" };
function toNum(s) {
  s = s.trim();
  const frac = s.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (frac) return Number(frac[1]) / Number(frac[2] || 1);
  const m = s.match(/^(\d+(?:[.,]\d+)?)?\s*([½¼¾⅓⅔])?$/);
  if (!m) return NaN;
  return (m[1] ? parseFloat(m[1].replace(",", ".")) : 0) + (m[2] ? FRAC[m[2]] : 0);
}
function fmt(n, unit) {
  const u = unit.toLowerCase();
  if (/^(g|gr|gram|ml)\b/.test(u)) {
    const step = n >= 200 ? 10 : n >= 30 ? 5 : 1;
    return String(Math.max(step, Math.round(n / step) * step));
  }
  if (/^(kg|l|liter)\b/.test(u)) return String(Math.round(n * 10) / 10).replace(".", ",");
  // Stuks, blikken, eetlepels: op halven afronden.
  const half = Math.max(0.5, Math.round(n * 2) / 2);
  const whole = Math.floor(half);
  const rest = half - whole ? "½" : "";
  return whole ? `${whole}${rest}` : rest;
}

// "400 g" voor 4 personen → "300 g" voor 3. Woorden zonder getal ("naar smaak", "scheutje") blijven staan.
export function scaleAmount(amount, factor) {
  const a = String(amount || "").trim();
  if (!a || !Number.isFinite(factor) || Math.abs(factor - 1) < 0.001) return a;
  const half = a.match(/^(halve?|half)\b\s*(.*)$/i);
  if (half) return `${fmt(0.5 * factor, half[2])} ${half[2]}`.trim();
  const m = a.match(new RegExp(String.raw`^(${NUM})(?:\s*(?:-|tot)\s*(${NUM}))?\s*(.*)$`));
  if (!m) return a;
  const lo = toNum(m[1]);
  if (!Number.isFinite(lo)) return a;
  const unit = m[3] || "";
  const hi = m[2] ? toNum(m[2]) : null;
  const num = fmt(lo * factor, unit) + (hi != null && Number.isFinite(hi) ? `-${fmt(hi * factor, unit)}` : "");
  const first = unit.split(/\s+/)[0];
  const many = toNum(num.split("-").pop().replace("½", ".5").replace(/^\./, "0.")) > 1 || /\d½/.test(num);
  const single = Object.keys(PLURAL).find((k) => PLURAL[k] === first);
  const u = many && PLURAL[first] ? unit.replace(first, PLURAL[first]) : !many && single ? unit.replace(first, single) : unit;
  return `${num}${u ? ` ${u}` : ""}`;
}

// "400 g kikkererwten", "knoflook (2 tenen)" wordt "2 tenen knoflook", "peper naar smaak".
export function ingredientText(ing, factor = 1) {
  const name = String(ing.name || "").trim();
  const amount = scaleAmount(ing.amount, factor);
  if (!amount) return name;
  if (/^naar smaak$/i.test(amount)) return `${name} naar smaak`;
  return `${amount} ${name}`;
}

/* ---------- Smaak leren ---------- */
// taste = { asked, base: [kenmerken die je bij het begin koos], tags: { kenmerk: gewicht }, rec: { recept-id: { p, u, d, last } } }
// p = zo vaak op het menu gezet, u/d = lekker of niet (oude duimpjes), last = laatst op het menu.
// Sterren (1 tot 5) staan apart in ratings; die tellen hieronder zwaar mee.

export const emptyTaste = () => ({ asked: false, base: [], tags: {}, rec: {} });

const DAY = 24 * 3600 * 1000;
const STEP = { pick: 1, pass: -0.15, up: 1.5, down: -1.5 };
const STAR_STEP = { 1: -2, 2: -1, 3: 0, 4: 1, 5: 2 };

// kind: "pick" (op het menu), "pass" (in de waaier gezien, niet gekozen), "up"/"down", of een aantal sterren (1 tot 5).
export function learnTaste(taste, recipe, kind, now = Date.now()) {
  const t = { ...emptyTaste(), ...taste, tags: { ...(taste?.tags || {}) }, rec: { ...(taste?.rec || {}) } };
  const step = typeof kind === "number" ? STAR_STEP[kind] ?? 0 : STEP[kind] ?? 0;
  for (const tag of recipe.tags || []) {
    const v = (t.tags[tag] || 0) + step;
    t.tags[tag] = Math.round(Math.max(-6, Math.min(12, v)) * 100) / 100;
  }
  if (kind === "pick") {
    const h = { ...(t.rec[recipe.id] || {}) };
    h.p = (h.p || 0) + 1; h.last = now;
    t.rec[recipe.id] = h;
  }
  return t;
}

// Gemiddeld aantal sterren van een recept, of null.
export function averageStars(list) {
  const s = (list || []).map((x) => Number(x.stars)).filter((n) => n >= 1 && n <= 5);
  return s.length ? s.reduce((a, b) => a + b, 0) / s.length : null;
}

// Hoe goed past een recept bij je smaak? Hoger is beter.
export function recipeScore(recipe, taste, ratings = {}, now = Date.now()) {
  const base = new Set(taste?.base || []);
  const tags = recipe.tags || [];
  const w = tags.reduce((sum, tag) => sum + (base.has(tag) ? 3 : 0) + (taste?.tags?.[tag] || 0), 0);
  let s = w / Math.sqrt(Math.max(1, tags.length));
  const h = taste?.rec?.[recipe.id] || {};
  s += 2 * (h.u || 0) - 3 * (h.d || 0) + 0.4 * Math.min(5, h.p || 0);
  const avg = averageStars(ratings[recipe.id]);
  if (avg != null) s += (avg - 3) * 2.5;
  if (h.last && now - h.last < 12 * DAY) s -= 5; // net gegeten: even niet
  if (!h.p) s += 0.5; // nog nooit gekozen: af en toe iets nieuws
  return s;
}

// Vast "toeval" per ronde, zodat de volgorde niet verspringt bij elke tik.
function jitter(seed, id) {
  let h = 2166136261 ^ seed;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

// De beste recepten van één soort, met wat variatie; "skip" zijn recepten die al in de waaier liggen.
export function rankRecipes(recipes, meal, taste, { ratings = {}, seed = 1, skip = [], count = 10, now = Date.now() } = {}) {
  const without = new Set(skip);
  return recipes
    .filter((r) => (r.meal || "avond") === meal && !without.has(r.id))
    .map((r) => ({ r, s: recipeScore(r, taste, ratings, now) + jitter(seed, r.id) * 2.5 }))
    .sort((a, b) => b.s - a.s)
    .slice(0, count)
    .map(({ r }) => r);
}
