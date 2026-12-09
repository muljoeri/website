// Recepten: een paar standaardrecepten en de logica "hebben we dit al in huis?".
// Ingrediënten verwijzen naar producten uit catalog.js (of eigen producten).
// qty = aantal verpakkingen om te kopen; amount = hoeveelheid voor het recept (alleen ter info).

import { PRODUCT_BY_ID, preferredAlternative } from "./catalog.js";

const I = (id, amount = "", qty = 1) => ({ id, amount, qty });

// Maaltijdsoorten voor "Gerechten kiezen".
export const MEALS = [
  ["avond", "Avondeten", "utensils"],
  ["lunch", "Lunch", "salad"],
  ["tussendoor", "Tussendoortje", "cookie"],
];
export const DEFAULT_MEAL_COUNTS = { avond: 4, lunch: 2, tussendoor: 1 };

// Smaken om uit te kiezen (en waar de app van leert). De sleutel is een kenmerk (tag) van recepten.
export const TASTES = [
  ["italiaans", "Italiaans"], ["aziatisch", "Aziatisch"], ["mexicaans", "Mexicaans"], ["hollands", "Hollandse pot"],
  ["mediterraan", "Mediterraan & Midden-Oosten"], ["indiaas", "Indiaas"], ["vis", "Vis"], ["kip", "Kip"],
  ["vlees", "Vlees"], ["vega", "Vegetarisch"], ["snel", "Snel klaar"], ["comfort", "Comfortfood"],
  ["licht", "Licht & fris"], ["pittig", "Pittig"], ["zoet", "Zoete tussendoortjes"], ["hartig", "Hartige tussendoortjes"],
];
export const TASTE_LABEL = Object.fromEntries(TASTES);

// Receptensites waar Claude echte recepten zoekt (met een eigen API-sleutel).
export const RECIPE_SITES = [
  { id: "allerhande", name: "Allerhande", domain: "ah.nl" },
  { id: "picnic", name: "Picnic", domain: "picnic.app" },
  { id: "greenkitchen", name: "Green Kitchen Stories", domain: "greenkitchenstories.com" },
  { id: "ottolenghi", name: "Ottolenghi", domain: "ottolenghi.co.uk" },
  { id: "guardian", name: "The Guardian (Ottolenghi, Meera Sodha)", domain: "theguardian.com" },
  { id: "lekkerensimpel", name: "Lekker en Simpel", domain: "lekkerensimpel.com" },
  { id: "paulines", name: "Uit Paulines Keuken", domain: "uitpaulineskeuken.nl" },
  { id: "leukerecepten", name: "Leuke Recepten", domain: "leukerecepten.nl" },
  { id: "jamie", name: "Jamie Oliver", domain: "jamieoliver.com" },
  { id: "bbc", name: "BBC Good Food", domain: "bbcgoodfood.com" },
  { id: "minimalist", name: "Minimalist Baker", domain: "minimalistbaker.com" },
  { id: "cookieandkate", name: "Cookie and Kate", domain: "cookieandkate.com" },
  { id: "smitten", name: "Smitten Kitchen", domain: "smittenkitchen.com" },
  { id: "rainbow", name: "Rainbow Plant Life", domain: "rainbowplantlife.com" },
];
export const DEFAULT_SITES = ["allerhande", "picnic", "greenkitchen", "ottolenghi", "guardian"];

// R(id, naam, soort, minuten, kenmerken, Wikipedia-artikel (wordt niet meer gebruikt), personen, ingrediënten, bereiding)
const R = (id, name, meal, minutes, tags, wiki, servings, ingredients, instructions) =>
  ({ id: "std:" + id, name, meal, minutes, tags, wiki, servings, ingredients, instructions });

export const STANDARD_RECIPES = [
  /* ----- Avondeten ----- */
  R("bolognese", "Spaghetti bolognese", "avond", 40, ["italiaans", "vlees", "comfort"], "en:Bolognese sauce", 4,
    [I("spaghetti", "400 g"), I("rundergehakt", "400 g"), I("passata", "500 g"), I("uien", "1 stuk"),
      I("knoflook", "2 tenen"), I("wortels", "2 stuks"), I("geraspte-kaas", "naar smaak"), I("olijfolie", "scheutje")],
    "Fruit ui, knoflook en geraspte wortel in olie. Bak het gehakt rul, voeg passata toe en laat 20 minuten zachtjes pruttelen. Kook de spaghetti en serveer met kaas."),
  R("pesto", "Pasta pesto met tomaat en mozzarella", "avond", 15, ["italiaans", "vega", "snel"], "en:Pesto", 4,
    [I("pasta", "400 g"), I("pesto", "1 pot"), I("cherrytomaten", "250 g"), I("rucola", "1 zak"), I("mozzarella", "2 bollen", 2)],
    "Kook de pasta. Meng met pesto, gehalveerde tomaatjes, rucola en stukjes mozzarella."),
  R("curry", "Kikkererwtencurry met spinazie", "avond", 30, ["indiaas", "vega", "pittig"], "en:Chana masala", 4,
    [I("kikkererwten", "2 blikken", 2), I("kokosmelk", "1 blik"), I("currypasta", "2 el"), I("spinazie", "300 g"),
      I("uien", "1 stuk"), I("knoflook", "2 tenen"), I("gemberwortel", "stukje"), I("basmatirijst", "300 g")],
    "Fruit ui, knoflook en gember. Bak de currypasta kort mee, voeg kokosmelk en kikkererwten toe. Laat 10 minuten koken, roer de spinazie erdoor. Serveer met rijst."),
  R("stamppot", "Spinaziestamppot met rookworst", "avond", 30, ["hollands", "vlees", "comfort"], "en:Stamppot", 4,
    [I("aardappelen", "1 kg"), I("spinazie", "300 g"), I("rookworst", "1 stuk"), I("halfvolle-melk", "scheut"), I("roomboter", "klontje")],
    "Kook de aardappelen gaar, stamp met melk en boter. Roer de rauwe spinazie erdoor. Verwarm de rookworst en serveer erbij."),
  R("wraps", "Wraps met kip en groente", "avond", 20, ["mexicaans", "kip", "snel"], "en:Wrap (food)", 4,
    [I("wraps", "8 stuks"), I("kipfilet", "400 g"), I("paprika", "2 stuks"), I("sla", "halve krop"), I("mais", "1 blik"), I("geraspte-kaas", "handje")],
    "Bak de kip in reepjes met de paprika. Vul de wraps met sla, kip, maïs en kaas."),
  R("zalm", "Zalm met rijst en broccoli", "avond", 25, ["vis", "licht", "snel"], "en:Salmon as food", 2,
    [I("zalm", "2 moten"), I("zilvervliesrijst", "150 g"), I("broccoli", "1 stuk"), I("citroenen", "half"), I("sojasaus", "scheutje")],
    "Kook de rijst en de broccoli. Bak de zalm 3 minuten per kant. Besprenkel met citroen en sojasaus."),
  R("lasagne", "Lasagne", "avond", 75, ["italiaans", "vlees", "comfort"], "en:Lasagna", 4,
    [I("lasagnebladen", "250 g"), I("rundergehakt", "500 g"), I("passata", "700 g"), I("uien", "1 stuk"), I("knoflook", "2 tenen"),
      I("courgette", "1 stuk"), I("kookroom", "250 ml"), I("geraspte-kaas", "150 g")],
    "Maak een saus van ui, knoflook, gehakt, courgette en passata. Leg om en om saus, lasagnebladen en een scheut room in een ovenschaal. Bestrooi met kaas en bak 40 minuten op 180 graden."),
  R("risotto", "Romige risotto met champignons", "avond", 35, ["italiaans", "vega", "comfort"], "en:Risotto", 4,
    [I("risottorijst", "300 g"), I("champignons", "500 g", 2), I("uien", "1 stuk"), I("knoflook", "1 teen"), I("bouillon", "1 liter"),
      I("parmezaan", "50 g"), I("roomboter", "klontje")],
    "Fruit ui en knoflook, bak de rijst kort mee. Voeg steeds een scheut bouillon toe en roer tot de rijst gaar en romig is (ca. 20 minuten). Bak de champignons apart en roer ze met boter en parmezaan erdoor."),
  R("gnocchi", "Gnocchi uit de oven met tomaat en mozzarella", "avond", 25, ["italiaans", "vega", "snel", "comfort"], "en:Gnocchi", 3,
    [I("gnocchi", "500 g"), I("passata", "500 g"), I("mozzarella", "1 bol"), I("spinazie", "200 g"), I("knoflook", "1 teen"), I("verse-kruiden", "basilicum")],
    "Warm passata met knoflook en spinazie, meng met de gnocchi in een ovenschaal. Leg plakjes mozzarella erop en gratineer 15 minuten op 200 graden."),
  R("carbonara", "Pasta carbonara", "avond", 20, ["italiaans", "vlees", "snel", "comfort"], "en:Carbonara", 4,
    [I("spaghetti", "400 g"), I("speklapjes", "150 g"), I("eieren", "3 stuks"), I("parmezaan", "60 g"), I("peper", "flink wat")],
    "Bak de spekreepjes krokant. Klop eieren met parmezaan en peper. Meng de hete spaghetti van het vuur af met spek en eimengsel tot een romige saus."),
  R("pasta-tonijn", "Pasta met tonijn, tomaat en olijven", "avond", 20, ["italiaans", "vis", "snel"], "en:Tuna", 4,
    [I("pasta", "400 g"), I("tonijn", "2 blikjes", 2), I("tomatenblokjes", "1 blik"), I("olijven", "handje"), I("rode-uien", "1 stuk"), I("knoflook", "1 teen"), I("rucola", "1 zak")],
    "Fruit ui en knoflook, voeg tomaten, olijven en tonijn toe en laat 10 minuten pruttelen. Meng met de pasta en rucola."),
  R("nasi", "Nasi goreng met ei", "avond", 30, ["aziatisch", "kip", "pittig"], "en:Nasi goreng", 4,
    [I("witte-rijst", "300 g"), I("kipfilet", "300 g"), I("prei", "1 stuk"), I("wortels", "2 stuks"), I("eieren", "4 stuks"),
      I("sojasaus", "3 el"), I("knoflook", "2 tenen"), I("komkommer", "erbij")],
    "Kook de rijst (liefst een dag van tevoren). Bak kip, knoflook, prei en wortel, roerbak de rijst mee met sojasaus. Serveer met een gebakken ei en komkommer."),
  R("bami", "Bami goreng met groente", "avond", 25, ["aziatisch", "kip", "snel"], "en:Mie goreng", 4,
    [I("noedels", "250 g"), I("kipdijfilet", "400 g"), I("spitskool", "half"), I("tauge", "200 g"), I("bosui", "1 bos"), I("sojasaus", "3 el"), I("knoflook", "2 tenen")],
    "Kook de noedels. Roerbak kip en knoflook, voeg kool en taugé toe. Schep de noedels en sojasaus erdoor en bestrooi met bosui."),
  R("sate", "Kipsaté met rijst en komkommer", "avond", 30, ["aziatisch", "kip", "comfort"], "en:Satay", 4,
    [I("kipdijfilet", "500 g"), I("pindakaas", "4 el"), I("kokosmelk", "1 blik"), I("sojasaus", "2 el"), I("witte-rijst", "300 g"), I("komkommer", "1 stuk"), I("knoflook", "1 teen")],
    "Bak de kip in blokjes. Verwarm pindakaas met kokosmelk, sojasaus en knoflook tot een saus. Serveer met rijst en komkommer."),
  R("groene-curry", "Thaise groene curry met kip", "avond", 30, ["aziatisch", "kip", "pittig"], "en:Green curry", 4,
    [I("kipfilet", "400 g"), I("currypasta", "2 el"), I("kokosmelk", "1 blik"), I("sperziebonen", "300 g"), I("paprika", "1 stuk"), I("basmatirijst", "300 g"), I("limoenen", "1 stuk")],
    "Bak de currypasta kort, voeg kokosmelk, kip en groente toe en laat 10 minuten zacht koken. Maak af met limoensap en serveer met rijst."),
  R("roerbak-tofu", "Roerbakschotel met tofu en noedels", "avond", 20, ["aziatisch", "vega", "snel", "licht"], "en:Stir frying", 3,
    [I("tofu", "375 g"), I("noedels", "250 g"), I("broccoli", "1 stuk"), I("paprika", "1 stuk"), I("sojasaus", "3 el"), I("gemberwortel", "stukje"), I("bosui", "1 bos")],
    "Bak de tofu in blokjes krokant. Roerbak broccoli, paprika en gember, voeg de gekookte noedels en sojasaus toe. Bestrooi met bosui."),
  R("teriyaki", "Teriyaki-zalm met edamame en rijst", "avond", 25, ["aziatisch", "vis", "snel"], "en:Teriyaki", 2,
    [I("zalm", "2 moten"), I("sojasaus", "3 el"), I("honing", "1 el"), I("gemberwortel", "stukje"), I("edamame", "200 g"), I("basmatirijst", "150 g")],
    "Meng sojasaus, honing en geraspte gember. Bak de zalm en glaceer hem met de saus. Serveer met rijst en gekookte edamame."),
  R("pad-thai", "Pad thai met garnalen", "avond", 25, ["aziatisch", "vis", "pittig"], "en:Pad thai", 3,
    [I("noedels", "250 g"), I("garnalen", "200 g"), I("eieren", "2 stuks"), I("tauge", "200 g"), I("bosui", "1 bos"), I("noten", "handje pinda's"), I("limoenen", "1 stuk"), I("sojasaus", "2 el")],
    "Roerbak garnalen, schuif opzij en roer de eieren erdoor. Voeg noedels, taugé, sojasaus en limoensap toe. Bestrooi met bosui en gehakte pinda's."),
  R("chili", "Chili sin carne", "avond", 35, ["mexicaans", "vega", "pittig", "comfort"], "en:Chili con carne", 4,
    [I("kidneybonen", "2 blikken", 2), I("zwarte-bonen", "1 blik"), I("tomatenblokjes", "1 blik"), I("mais", "1 blik"), I("paprika", "2 stuks"),
      I("uien", "1 stuk"), I("taco-kruiden", "1 zakje"), I("witte-rijst", "300 g"), I("creme-fraiche", "erbij")],
    "Fruit ui en paprika, voeg kruiden, tomaten, bonen en maïs toe en laat 20 minuten pruttelen. Serveer met rijst en crème fraîche."),
  R("burrito", "Burrito bowl met gehakt", "avond", 30, ["mexicaans", "vlees"], "en:Burrito", 4,
    [I("rundergehakt", "400 g"), I("taco-kruiden", "1 zakje"), I("witte-rijst", "300 g"), I("zwarte-bonen", "1 blik"), I("mais", "1 blik"),
      I("avocado", "2 stuks", 2), I("tomaten", "3 stuks"), I("limoenen", "1 stuk")],
    "Bak het gehakt met de kruiden. Vul kommen met rijst, gehakt, bonen, maïs, tomaat en avocado. Besprenkel met limoensap."),
  R("nachos", "Nacho-ovenschotel", "avond", 25, ["mexicaans", "vlees", "comfort"], "en:Nachos", 4,
    [I("tortillachips", "1 zak"), I("rundergehakt", "400 g"), I("taco-kruiden", "1 zakje"), I("kidneybonen", "1 blik"), I("tomaten", "2 stuks"),
      I("geraspte-kaas", "150 g"), I("creme-fraiche", "erbij"), I("avocado", "1 stuk")],
    "Bak het gehakt met de kruiden en bonen. Leg de chips in een ovenschaal, schep het gehakt erover, bestrooi met kaas en bak 10 minuten op 200 graden. Serveer met tomaat, avocado en crème fraîche."),
  R("quesadilla", "Quesadilla's met bonen en kaas", "avond", 15, ["mexicaans", "vega", "snel"], "en:Quesadilla", 3,
    [I("wraps", "6 stuks"), I("zwarte-bonen", "1 blik"), I("mais", "1 blik"), I("geraspte-kaas", "150 g"), I("paprika", "1 stuk"), I("sla", "erbij")],
    "Beleg een halve wrap met bonen, maïs, paprika en kaas, vouw dicht en bak in een droge pan aan beide kanten goudbruin."),
  R("hutspot", "Hutspot met gehaktballen", "avond", 45, ["hollands", "vlees", "comfort"], "en:Hutspot", 4,
    [I("aardappelen", "1 kg"), I("wortels", "750 g", 2), I("uien", "3 stuks"), I("half-om-half-gehakt", "500 g"), I("roomboter", "klontje"), I("halfvolle-melk", "scheut")],
    "Kook aardappelen, wortel en ui samen gaar en stamp met boter en melk. Draai balletjes van het gehakt en bak ze rondom bruin en gaar."),
  R("kip-boontjes", "Kip met sperziebonen en gebakken aardappeltjes", "avond", 35, ["hollands", "kip"], "en:Green bean", 4,
    [I("kipfilet", "500 g"), I("sperziebonen", "500 g", 2), I("aardappelen", "1 kg"), I("roomboter", "klontje"), I("peper", "")],
    "Kook de aardappelen half gaar en bak ze in boter goudbruin. Kook de sperziebonen. Bak de kipfilet rondom bruin en gaar."),
  R("spitskool", "Spitskool met spekjes en aardappeltjes", "avond", 30, ["hollands", "vlees", "snel"], "en:Cabbage", 4,
    [I("spitskool", "1 stuk"), I("speklapjes", "150 g"), I("aardappelen", "1 kg"), I("kookroom", "scheut"), I("uien", "1 stuk")],
    "Bak spek en ui, voeg de gesneden spitskool toe en bak 5 minuten mee. Maak af met een scheut room. Serveer met gekookte aardappelen."),
  R("bloemkool", "Bloemkool met kaassaus en gehakt", "avond", 35, ["hollands", "vlees", "comfort"], "en:Cauliflower cheese", 4,
    [I("bloemkool", "1 stuk"), I("aardappelen", "1 kg"), I("rundergehakt", "300 g"), I("halfvolle-melk", "400 ml"), I("bloem", "2 el"), I("roomboter", "30 g"), I("belegen-kaas", "100 g")],
    "Kook bloemkool en aardappelen. Maak een saus van boter, bloem en melk en smelt de kaas erin. Bak het gehakt rul en serveer alles samen."),
  R("vispakketje", "Witvis uit de oven met groente", "avond", 30, ["vis", "licht"], "en:Fish as food", 2,
    [I("witvis", "2 filets"), I("courgette", "1 stuk"), I("cherrytomaten", "250 g"), I("citroenen", "1 stuk"), I("aardappelen", "500 g"), I("olijfolie", "scheutje")],
    "Leg vis en groente op bakpapier, besprenkel met olie en citroen en vouw dicht. Bak 20 minuten op 200 graden. Serveer met gekookte aardappeltjes."),
  R("souvlaki", "Kip souvlaki met tzatziki", "avond", 30, ["mediterraan", "kip", "licht"], "en:Souvlaki", 4,
    [I("kipfilet", "500 g"), I("griekse-yoghurt", "300 g"), I("komkommer", "1 stuk"), I("knoflook", "1 teen"), I("pitabroodjes", "4 stuks"),
      I("tomaten", "3 stuks"), I("rode-uien", "1 stuk"), I("citroenen", "1 stuk")],
    "Marineer blokjes kip in olie, citroen en knoflook en bak ze. Meng yoghurt met geraspte komkommer en knoflook. Vul pitabroodjes met kip, tomaat, ui en tzatziki."),
  R("falafel", "Falafelbowl met hummus", "avond", 20, ["mediterraan", "vega", "snel"], "en:Falafel", 3,
    [I("falafel", "1 pak"), I("hummus", "1 bakje"), I("couscous", "200 g"), I("komkommer", "1 stuk"), I("cherrytomaten", "250 g"), I("feta", "1 blok"), I("sla", "erbij")],
    "Wel de couscous met heet water. Bak of verwarm de falafel. Vul kommen met couscous, groente, feta, falafel en een flinke schep hummus."),
  R("moussaka", "Aubergine-ovenschotel met gehakt", "avond", 60, ["mediterraan", "vlees", "comfort"], "en:Moussaka", 4,
    [I("aubergine", "2 stuks", 2), I("rundergehakt", "400 g"), I("tomatenblokjes", "1 blik"), I("uien", "1 stuk"), I("knoflook", "2 tenen"),
      I("griekse-yoghurt", "300 g"), I("eieren", "1 stuk"), I("geraspte-kaas", "100 g"), I("aardappelen", "500 g")],
    "Bak plakken aubergine en aardappel. Maak een saus van gehakt, ui, knoflook en tomaat. Stapel alles in een ovenschaal, giet er yoghurt met ei over, bestrooi met kaas en bak 30 minuten op 190 graden."),
  R("halloumi", "Halloumi met couscous en geroosterde groente", "avond", 25, ["mediterraan", "vega", "snel"], "en:Halloumi", 3,
    [I("halloumi", "1 blok"), I("couscous", "250 g"), I("courgette", "1 stuk"), I("paprika", "2 stuks"), I("rode-uien", "1 stuk"), I("citroenen", "1 stuk"), I("verse-kruiden", "munt")],
    "Rooster de groente 20 minuten in de oven. Wel de couscous. Bak plakken halloumi goudbruin en serveer met citroen en kruiden."),
  R("shoarma", "Kipshoarma met pita en knoflooksaus", "avond", 25, ["mediterraan", "kip", "snel"], "en:Shawarma", 4,
    [I("kipdijfilet", "500 g"), I("komijn", "1 tl"), I("paprikapoeder", "1 tl"), I("pitabroodjes", "4 stuks"), I("griekse-yoghurt", "200 g"),
      I("knoflook", "1 teen"), I("sla", "halve krop"), I("tomaten", "2 stuks")],
    "Bak reepjes kip met komijn en paprikapoeder. Roer knoflook door de yoghurt. Vul warme pita's met sla, tomaat, kip en saus."),
  R("dahl", "Rode linzendahl met naan", "avond", 30, ["indiaas", "vega", "comfort"], "en:Dal", 4,
    [I("linzen", "250 g"), I("kokosmelk", "1 blik"), I("tomatenblokjes", "1 blik"), I("currypasta", "2 el"), I("uien", "1 stuk"),
      I("knoflook", "2 tenen"), I("spinazie", "200 g"), I("naan", "4 stuks")],
    "Fruit ui, knoflook en currypasta. Voeg linzen, tomaten, kokosmelk en een glas water toe en laat 20 minuten zacht koken. Roer de spinazie erdoor en serveer met naan."),
  R("butter-chicken", "Butter chicken met rijst", "avond", 35, ["indiaas", "kip", "comfort"], "en:Butter chicken", 4,
    [I("kipdijfilet", "500 g"), I("passata", "500 g"), I("kookroom", "250 ml"), I("currypasta", "2 el"), I("roomboter", "30 g"),
      I("uien", "1 stuk"), I("knoflook", "2 tenen"), I("basmatirijst", "300 g")],
    "Bak de kip in boter met ui, knoflook en currypasta. Voeg passata toe, laat 15 minuten pruttelen en roer de room erdoor. Serveer met rijst."),
  R("zoete-aardappel-curry", "Zoete-aardappelcurry met kikkererwten", "avond", 35, ["indiaas", "vega", "pittig"], "en:Sweet potato", 4,
    [I("zoete-aardappel", "2 stuks", 2), I("kikkererwten", "1 blik"), I("kokosmelk", "1 blik"), I("currypasta", "2 el"), I("spinazie", "200 g"), I("basmatirijst", "300 g"), I("koriander", "erbij")],
    "Bak de currypasta, voeg blokjes zoete aardappel, kokosmelk en kikkererwten toe en laat 20 minuten koken. Roer spinazie erdoor, serveer met rijst en koriander."),
  R("burgers", "Burgers met zoete-aardappelfriet", "avond", 35, ["vlees", "comfort"], "en:Hamburger", 4,
    [I("rundergehakt", "500 g"), I("zoete-aardappel", "2 stuks", 2), I("sla", "erbij"), I("tomaten", "2 stuks"), I("jonge-kaas", "plakjes"), I("rode-uien", "1 stuk"), I("ketchup", "")],
    "Snijd de zoete aardappel in frieten en bak ze 25 minuten in de oven. Vorm burgers van het gehakt en bak ze. Serveer met sla, tomaat, ui en kaas."),
  R("ovengroente-feta", "Ovengroente met feta en kikkererwten", "avond", 35, ["mediterraan", "vega", "licht"], "en:Feta", 3,
    [I("feta", "1 blok"), I("kikkererwten", "1 blik"), I("paprika", "2 stuks"), I("courgette", "1 stuk"), I("rode-uien", "1 stuk"), I("cherrytomaten", "250 g"), I("olijfolie", "scheut"), I("stokbrood", "erbij")],
    "Meng groente en kikkererwten met olie, leg de feta in het midden en rooster 30 minuten op 200 graden. Serveer met stokbrood."),

  /* ----- Lunch ----- */
  R("shakshuka", "Shakshuka", "lunch", 25, ["mediterraan", "vega", "pittig"], "en:Shakshouka", 2,
    [I("eieren", "4 stuks"), I("tomatenblokjes", "1 blik"), I("paprika", "1 stuk"), I("uien", "1 stuk"), I("knoflook", "1 teen"), I("feta", "halve"), I("volkorenbrood", "erbij")],
    "Fruit ui, paprika en knoflook. Voeg tomaten toe en laat inkoken. Maak kuiltjes, breek de eieren erin en laat met deksel garen. Verkruimel feta erover."),
  R("tomatensoep", "Tomatensoep", "lunch", 30, ["hollands", "vega", "comfort"], "en:Tomato soup", 4,
    [I("tomatenblokjes", "2 blikken", 2), I("uien", "1 stuk"), I("knoflook", "1 teen"), I("wortels", "1 stuk"), I("bouillon", "1 blokje"), I("kookroom", "scheut")],
    "Fruit ui, knoflook en wortel. Voeg tomaten, bouillon en 500 ml water toe. Kook 15 minuten, pureer en maak af met room."),
  R("tosti", "Tosti ham-kaas met tomatensalade", "lunch", 10, ["hollands", "vlees", "snel", "comfort"], "en:Croque monsieur", 2,
    [I("tarwebrood", "4 sneetjes"), I("jonge-kaas", "4 plakken"), I("vleeswaren", "ham"), I("tomaten", "2 stuks"), I("ketchup", "erbij")],
    "Beleg brood met kaas en ham en bak in een tosti-ijzer of pan goudbruin. Serveer met plakjes tomaat."),
  R("pompoensoep", "Romige pompoensoep", "lunch", 30, ["vega", "licht", "comfort"], "en:Pumpkin soup", 4,
    [I("pompoen", "1 stuk"), I("uien", "1 stuk"), I("bouillon", "1 liter"), I("kookroom", "scheut"), I("gemberwortel", "stukje"), I("stokbrood", "erbij")],
    "Fruit ui en gember, voeg blokjes pompoen en bouillon toe en kook 20 minuten. Pureer en maak af met room. Serveer met stokbrood."),
  R("tabouleh", "Couscoussalade met munt en feta", "lunch", 15, ["mediterraan", "vega", "licht", "snel"], "en:Tabbouleh", 2,
    [I("couscous", "150 g"), I("komkommer", "1 stuk"), I("cherrytomaten", "250 g"), I("peterselie", "1 bos"), I("citroenen", "1 stuk"), I("feta", "half blok")],
    "Wel de couscous. Meng met fijngesneden komkommer, tomaat en kruiden. Maak aan met citroensap en olie en verkruimel feta erover."),
  R("bagel-zalm", "Bagel met gerookte zalm en roomkaas", "lunch", 5, ["vis", "snel", "licht"], "en:Bagel and cream cheese", 2,
    [I("bagels", "2 stuks"), I("gerookte-zalm", "100 g"), I("roomkaas", "1 bakje"), I("rode-uien", "half"), I("rucola", "handje")],
    "Rooster de bagels, smeer er roomkaas op en beleg met zalm, rode ui en rucola."),
  R("griekse-salade", "Griekse salade met pita", "lunch", 10, ["mediterraan", "vega", "licht", "snel"], "en:Greek salad", 2,
    [I("komkommer", "1 stuk"), I("tomaten", "3 stuks"), I("feta", "1 blok"), I("olijven", "handje"), I("rode-uien", "half"), I("pitabroodjes", "2 stuks")],
    "Snijd komkommer, tomaat en ui grof. Meng met olijven, leg de feta erop en besprenkel met olijfolie. Serveer met warme pita."),
  R("uitsmijter", "Uitsmijter met kaas", "lunch", 10, ["hollands", "snel", "vega"], "en:Uitsmijter", 2,
    [I("eieren", "4 stuks"), I("volkorenbrood", "4 sneetjes"), I("jonge-kaas", "plakken"), I("komkommer", "erbij"), I("roomboter", "klontje")],
    "Bak de eieren in boter. Beleg het brood met kaas en leg de spiegeleieren erop. Serveer met komkommer."),
  R("caprese", "Caprese met stokbrood", "lunch", 10, ["italiaans", "vega", "licht", "snel"], "en:Caprese salad", 2,
    [I("mozzarella", "1 bol"), I("tomaten", "3 stuks"), I("verse-kruiden", "basilicum"), I("stokbrood", "1 stuk"), I("olijfolie", "scheut")],
    "Leg plakjes tomaat en mozzarella om en om, met basilicum, olijfolie, zout en peper. Serveer met stokbrood."),
  R("pastasalade", "Pastasalade met pesto en kip", "lunch", 20, ["italiaans", "kip"], "en:Pasta salad", 3,
    [I("pasta", "250 g"), I("pesto", "1 pot"), I("kipfilet", "250 g"), I("cherrytomaten", "250 g"), I("rucola", "1 zak"), I("parmezaan", "erbij")],
    "Kook de pasta en laat afkoelen. Bak de kip. Meng alles met pesto, tomaatjes en rucola en rasp er parmezaan over."),
  R("linzensoep", "Linzensoep met citroen", "lunch", 30, ["mediterraan", "vega", "comfort"], "en:Lentil soup", 4,
    [I("linzen", "250 g"), I("uien", "1 stuk"), I("wortels", "2 stuks"), I("komijn", "1 tl"), I("bouillon", "1 liter"), I("citroenen", "1 stuk"), I("pitabroodjes", "erbij")],
    "Fruit ui, wortel en komijn. Voeg linzen en bouillon toe en kook 20 minuten. Pureer half en maak af met citroensap."),
  R("poke", "Pokébowl met zalm", "lunch", 20, ["aziatisch", "vis", "licht"], "en:Poke (dish)", 2,
    [I("zalm", "2 moten"), I("witte-rijst", "150 g"), I("edamame", "150 g"), I("avocado", "1 stuk"), I("komkommer", "half"), I("mango", "1 stuk"), I("sojasaus", "2 el")],
    "Kook de rijst. Snijd zalm (gebakken of rauw van goede kwaliteit), avocado, komkommer en mango in blokjes. Verdeel over kommen met edamame en besprenkel met sojasaus."),
  R("avocado-toast", "Avocado-toast met ei", "lunch", 10, ["vega", "licht", "snel"], "en:Avocado toast", 2,
    [I("zuurdesembrood", "4 sneetjes"), I("avocado", "2 stuks", 2), I("eieren", "2 stuks"), I("limoenen", "half"), I("cherrytomaten", "erbij")],
    "Rooster het brood. Prak de avocado met limoensap, zout en peper en smeer op de toast. Leg er een gekookt of gepocheerd ei op."),
  R("noedelsoep", "Aziatische noedelsoep met kip", "lunch", 25, ["aziatisch", "kip", "licht"], "en:Chicken soup", 3,
    [I("noedels", "150 g"), I("kipfilet", "250 g"), I("bouillon", "1 liter"), I("gemberwortel", "stukje"), I("bosui", "1 bos"), I("spinazie", "handje"), I("sojasaus", "2 el")],
    "Trek bouillon met gember en sojasaus. Pocheer de kip erin en trek hem in draadjes. Voeg noedels en groente toe en bestrooi met bosui."),
  R("quiche", "Quiche met prei en kaas", "lunch", 50, ["vega", "comfort", "hartig"], "en:Quiche", 4,
    [I("bladerdeeg", "6 plakjes"), I("prei", "2 stuks", 2), I("eieren", "4 stuks"), I("kookroom", "250 ml"), I("geraspte-kaas", "150 g")],
    "Bekleed een vorm met bladerdeeg. Bak de prei zacht en verdeel over de bodem. Klop eieren met room en kaas, giet erover en bak 35 minuten op 190 graden."),

  /* ----- Tussendoortjes ----- */
  R("ontbijt", "Yoghurt met fruit en muesli", "tussendoor", 5, ["zoet", "licht", "snel"], "en:Muesli", 2,
    [I("griekse-yoghurt", "300 g"), I("blauwe-bessen", "1 bakje"), I("bananen", "1 stuk"), I("muesli", "handje"), I("honing", "lepel")],
    "Schep yoghurt in kommen, verdeel fruit en muesli erover en maak af met honing."),
  R("hummus-sticks", "Hummus met groentesticks", "tussendoor", 10, ["hartig", "mediterraan", "vega", "licht"], "en:Hummus", 2,
    [I("hummus", "1 bakje"), I("wortels", "2 stuks"), I("komkommer", "half"), I("paprika", "1 stuk")],
    "Snijd wortel, komkommer en paprika in staafjes en dip in de hummus."),
  R("edamame", "Edamame met zeezout", "tussendoor", 8, ["hartig", "aziatisch", "vega", "licht"], "en:Edamame", 2,
    [I("edamame", "200 g"), I("zout", "snufje")],
    "Kook de edamame 4 minuten, giet af en bestrooi met grof zout. Eet de boontjes uit de peul."),
  R("bananenbrood", "Bananenbrood", "tussendoor", 60, ["zoet", "comfort"], "en:Banana bread", 8,
    [I("bananen", "3 rijpe"), I("bloem", "200 g"), I("eieren", "2 stuks"), I("roomboter", "75 g"), I("suiker", "75 g"), I("noten", "handje walnoten")],
    "Prak de bananen en meng met gesmolten boter, eieren en suiker. Spatel bloem, een theelepel bakpoeder en de noten erdoor. Bak 50 minuten op 175 graden."),
  R("smoothie", "Smoothie met mango en banaan", "tussendoor", 5, ["zoet", "licht", "snel"], "en:Smoothie", 2,
    [I("mango", "1 stuk"), I("bananen", "1 stuk"), I("yoghurt", "250 ml"), I("diepvries-fruit", "handje")],
    "Mix alles glad in de blender. Te dik? Voeg een scheutje melk of water toe."),
  R("dadels", "Dadels met pindakaas en chocola", "tussendoor", 10, ["zoet", "snel"], "en:Date palm", 4,
    [I("dadels", "250 g"), I("pindakaas", "2 el"), I("chocolade", "1 reep")],
    "Ontpit de dadels en vul ze met een beetje pindakaas. Haal ze door gesmolten chocola en laat opstijven in de koelkast."),
  R("guacamole", "Tortillachips met guacamole", "tussendoor", 10, ["hartig", "mexicaans", "vega", "snel"], "en:Guacamole", 4,
    [I("avocado", "2 stuks", 2), I("limoenen", "1 stuk"), I("tomaten", "1 stuk"), I("rode-uien", "half"), I("tortillachips", "1 zak")],
    "Prak de avocado met limoensap, fijne tomaat, ui, zout en peper. Serveer met de chips."),
  R("appel-pindakaas", "Appel met pindakaas", "tussendoor", 3, ["zoet", "snel", "licht"], "en:Peanut butter", 2,
    [I("appels", "2 stuks"), I("pindakaas", "2 el")],
    "Snijd de appel in partjes en dip ze in pindakaas."),
  R("popcorn", "Zelfgemaakte popcorn", "tussendoor", 10, ["hartig", "snel"], "en:Popcorn", 4,
    [I("popcorn", "1 zak"), I("zonnebloemolie", "scheutje"), I("zout", "snufje")],
    "Verhit olie in een pan met deksel, voeg de maïs toe en laat poffen. Bestrooi met zout (of een beetje suiker)."),
  R("kwark-fruit", "Kwark met aardbeien en granola", "tussendoor", 5, ["zoet", "licht", "snel"], "en:Quark (dairy product)", 2,
    [I("kwark", "500 g"), I("aardbeien", "1 bakje"), I("granola", "handje"), I("honing", "lepel")],
    "Schep de kwark in kommen en verdeel aardbeien, granola en honing erover."),
  R("ontbijtkoek", "Ontbijtkoek met roomboter", "tussendoor", 2, ["zoet", "hollands", "snel"], "en:Ontbijtkoek", 4,
    [I("ontbijtkoek", "1 stuk"), I("roomboter", "")],
    "Snijd een dikke plak ontbijtkoek en besmeer met roomboter."),
  R("lassi", "Mango-lassi", "tussendoor", 5, ["zoet", "indiaas", "licht"], "en:Lassi", 2,
    [I("mango", "1 stuk"), I("yoghurt", "400 ml"), I("honing", "1 el")],
    "Mix mango, yoghurt, honing en een paar ijsblokjes glad."),
];

// Pas ingrediënten van een recept aan op de voedingswensen (bijv. gehakt -> vegetarisch gehakt).
export function adaptRecipe(recipe, diets) {
  return {
    ...recipe,
    ingredients: recipe.ingredients.map((ing) => {
      const p = PRODUCT_BY_ID[ing.id];
      const alt = p ? preferredAlternative(p, diets) : null;
      return alt ? { ...ing, id: alt.id, swappedFrom: ing.id } : ing;
    }),
  };
}

// Producten die elkaars vervanger zijn (bijv. melk en haverdrink) tellen als hetzelfde.
function related(a, b) {
  if (a === b) return true;
  const pa = PRODUCT_BY_ID[a];
  const pb = PRODUCT_BY_ID[b];
  return Boolean((pa && Object.values(pa.alt || {}).includes(b)) || (pb && Object.values(pb.alt || {}).includes(a)));
}

// Status van één ingrediënt: "huis" (in huis), "lijst" (staat al op de boodschappenlijst) of "nodig".
export function ingredientStatus(id, pantry, cart) {
  const inPantry = Object.keys(pantry).find((p) => related(p, id));
  if (inPantry) return { status: "huis", entry: pantry[inPantry], pantryId: inPantry };
  const onList = Object.keys(cart).find((c) => cart[c] > 0 && related(c, id));
  if (onList) return { status: "lijst" };
  return { status: "nodig" };
}

export function recipeSummary(recipe, pantry, cart) {
  const statuses = recipe.ingredients.map((ing) => ingredientStatus(ing.id, pantry, cart).status);
  const have = statuses.filter((s) => s === "huis").length;
  const onList = statuses.filter((s) => s === "lijst").length;
  return { have, onList, missing: statuses.length - have - onList, total: statuses.length };
}

/* ---------- Smaak leren ---------- */
// taste = { base: [kenmerken die je bij het begin koos], tags: { kenmerk: gewicht }, rec: { recept-id: { p, u, d, last } } }
// p = zo vaak gekozen, u/d = duim omhoog/omlaag, last = laatst gekozen.

export const emptyTaste = () => ({ asked: false, base: [], tags: {}, rec: {} });

const DAY = 24 * 3600 * 1000;
const STEP = { pick: 1, pass: -0.15, up: 1.5, down: -1.5 };

export function learnTaste(taste, recipe, kind, now = Date.now()) {
  const t = { ...emptyTaste(), ...taste, tags: { ...(taste?.tags || {}) }, rec: { ...(taste?.rec || {}) } };
  for (const tag of recipe.tags || []) {
    const v = (t.tags[tag] || 0) + STEP[kind];
    t.tags[tag] = Math.round(Math.max(-6, Math.min(12, v)) * 100) / 100;
  }
  if (kind !== "pass") {
    const h = { ...(t.rec[recipe.id] || {}) };
    if (kind === "pick") { h.p = (h.p || 0) + 1; h.last = now; }
    if (kind === "up") h.u = (h.u || 0) + 1;
    if (kind === "down") h.d = (h.d || 0) + 1;
    t.rec[recipe.id] = h;
  }
  return t;
}

// Hoe goed past een recept bij je smaak? Hoger is beter.
export function recipeScore(recipe, taste, now = Date.now()) {
  const base = new Set(taste?.base || []);
  const tags = recipe.tags || [];
  const w = tags.reduce((sum, tag) => sum + (base.has(tag) ? 3 : 0) + (taste?.tags?.[tag] || 0), 0);
  let s = w / Math.sqrt(Math.max(1, tags.length));
  const h = taste?.rec?.[recipe.id] || {};
  s += 2 * (h.u || 0) - 3 * (h.d || 0) + 0.4 * Math.min(5, h.p || 0);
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
export function rankRecipes(recipes, meal, taste, { seed = 1, skip = [], count = 10, now = Date.now(), bonus = () => 0 } = {}) {
  const without = new Set(skip);
  return recipes
    .filter((r) => (r.meal || "avond") === meal && !without.has(r.id))
    .map((r) => ({ r, s: recipeScore(r, taste, now) + bonus(r) + jitter(seed, r.id) * 2.5 }))
    .sort((a, b) => b.s - a.s)
    .slice(0, count)
    .map(({ r }) => r);
}
