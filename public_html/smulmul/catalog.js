// Generieke productcatalogus.
// Prijzen zijn SCHATTINGEN (indicatieve basisprijs in euro's), geen live winkelprijzen.
// tags: vlees, vis, zuivel, ei, gluten, volkoren, vega, vegan, glutenvrij, lactosevrij, bio
// alt: generiek alternatief dat beter past bij een voedingswens.

export const CATEGORIES = [
  "Groente & fruit",
  "Zuivel & eieren",
  "Kaas",
  "Brood & ontbijt",
  "Pasta, rijst & wereld",
  "Vlees, vis & vega",
  "Voorraad",
  "Diepvries",
  "Dranken",
  "Snacks",
  "Huishouden",
  "Verzorging",
];

const P = (id, name, cat, price, unit, tags = [], alt = {}) => ({ id, name, cat, price, unit, tags, alt });

export const PRODUCTS = [
  // Groente & fruit
  P("bananen", "Bananen", "Groente & fruit", 1.69, "tros", ["vegan", "glutenvrij"]),
  P("appels", "Appels", "Groente & fruit", 2.29, "zak 1 kg", ["vegan", "glutenvrij"]),
  P("peren", "Peren", "Groente & fruit", 2.49, "zak 1 kg", ["vegan", "glutenvrij"]),
  P("mandarijnen", "Mandarijnen", "Groente & fruit", 2.49, "net 1 kg", ["vegan", "glutenvrij"]),
  P("sinaasappels", "Sinaasappels", "Groente & fruit", 2.99, "net 1,5 kg", ["vegan", "glutenvrij"]),
  P("citroenen", "Citroenen", "Groente & fruit", 1.29, "net 3 st", ["vegan", "glutenvrij"]),
  P("aardbeien", "Aardbeien", "Groente & fruit", 2.99, "bakje 400 g", ["vegan", "glutenvrij"]),
  P("blauwe-bessen", "Blauwe bessen", "Groente & fruit", 2.79, "bakje 125 g", ["vegan", "glutenvrij"]),
  P("druiven", "Pitloze druiven", "Groente & fruit", 2.69, "bakje 500 g", ["vegan", "glutenvrij"]),
  P("avocado", "Avocado", "Groente & fruit", 1.39, "st", ["vegan", "glutenvrij"]),
  P("tomaten", "Tomaten", "Groente & fruit", 1.99, "500 g", ["vegan", "glutenvrij"]),
  P("cherrytomaten", "Cherrytomaten", "Groente & fruit", 1.89, "250 g", ["vegan", "glutenvrij"]),
  P("komkommer", "Komkommer", "Groente & fruit", 0.89, "st", ["vegan", "glutenvrij"]),
  P("paprika", "Paprika mix", "Groente & fruit", 2.29, "3 st", ["vegan", "glutenvrij"]),
  P("uien", "Uien", "Groente & fruit", 1.19, "net 1 kg", ["vegan", "glutenvrij"]),
  P("rode-uien", "Rode uien", "Groente & fruit", 1.39, "net 500 g", ["vegan", "glutenvrij"]),
  P("knoflook", "Knoflook", "Groente & fruit", 0.99, "net 3 bollen", ["vegan", "glutenvrij"]),
  P("aardappelen", "Kruimige aardappelen", "Groente & fruit", 2.79, "zak 2,5 kg", ["vegan", "glutenvrij"]),
  P("zoete-aardappel", "Zoete aardappel", "Groente & fruit", 2.29, "1 kg", ["vegan", "glutenvrij"]),
  P("wortels", "Winterpeen", "Groente & fruit", 1.19, "1 kg", ["vegan", "glutenvrij"]),
  P("broccoli", "Broccoli", "Groente & fruit", 1.49, "st", ["vegan", "glutenvrij"]),
  P("bloemkool", "Bloemkool", "Groente & fruit", 1.99, "st", ["vegan", "glutenvrij"]),
  P("courgette", "Courgette", "Groente & fruit", 0.99, "st", ["vegan", "glutenvrij"]),
  P("champignons", "Champignons", "Groente & fruit", 1.49, "250 g", ["vegan", "glutenvrij"]),
  P("spinazie", "Spinazie", "Groente & fruit", 1.99, "zak 300 g", ["vegan", "glutenvrij"]),
  P("sla", "IJsbergsla", "Groente & fruit", 1.09, "krop", ["vegan", "glutenvrij"]),
  P("rucola", "Rucola", "Groente & fruit", 1.29, "zak 75 g", ["vegan", "glutenvrij"]),
  P("prei", "Prei", "Groente & fruit", 1.29, "st", ["vegan", "glutenvrij"]),
  P("sperziebonen", "Sperziebonen", "Groente & fruit", 1.99, "400 g", ["vegan", "glutenvrij"]),
  P("gemberwortel", "Gember", "Groente & fruit", 0.79, "stuk", ["vegan", "glutenvrij"]),
  P("verse-kruiden", "Verse kruiden (peterselie/koriander)", "Groente & fruit", 0.99, "bosje", ["vegan", "glutenvrij"]),
  P("peterselie", "Peterselie", "Groente & fruit", 0.99, "bosje", ["vegan", "glutenvrij"]),
  P("koriander", "Koriander", "Groente & fruit", 0.99, "bosje", ["vegan", "glutenvrij"]),
  P("kiwi", "Kiwi's", "Groente & fruit", 1.99, "6 st", ["vegan", "glutenvrij"]),
  P("limoenen", "Limoenen", "Groente & fruit", 1.29, "net 3 st", ["vegan", "glutenvrij"]),

  // Zuivel & eieren
  P("halfvolle-melk", "Halfvolle melk", "Zuivel & eieren", 1.25, "1 L", ["zuivel", "vega", "glutenvrij"], { vegan: "haverdrink", lactosevrij: "lactosevrije-melk" }),
  P("volle-melk", "Volle melk", "Zuivel & eieren", 1.39, "1 L", ["zuivel", "vega", "glutenvrij"], { vegan: "haverdrink", lactosevrij: "lactosevrije-melk" }),
  P("lactosevrije-melk", "Lactosevrije melk", "Zuivel & eieren", 1.79, "1 L", ["zuivel", "vega", "glutenvrij", "lactosevrij"], { vegan: "sojadrink" }),
  P("haverdrink", "Haverdrink", "Zuivel & eieren", 1.99, "1 L", ["vegan", "lactosevrij"]),
  P("sojadrink", "Sojadrink", "Zuivel & eieren", 1.79, "1 L", ["vegan", "lactosevrij", "glutenvrij"]),
  P("amandeldrink", "Amandeldrink ongezoet", "Zuivel & eieren", 1.99, "1 L", ["vegan", "lactosevrij", "glutenvrij"]),
  P("yoghurt", "Halfvolle yoghurt", "Zuivel & eieren", 1.29, "1 L", ["zuivel", "vega", "glutenvrij"], { vegan: "soja-yoghurt", lactosevrij: "soja-yoghurt", eiwitrijk: "skyr" }),
  P("griekse-yoghurt", "Griekse yoghurt", "Zuivel & eieren", 2.49, "1 kg", ["zuivel", "vega", "glutenvrij"], { vegan: "soja-yoghurt", eiwitrijk: "skyr" }),
  P("kwark", "Magere kwark", "Zuivel & eieren", 1.69, "500 g", ["zuivel", "vega", "glutenvrij"], { vegan: "soja-yoghurt" }),
  P("skyr", "Skyr naturel (eiwitrijk)", "Zuivel & eieren", 1.99, "450 g", ["zuivel", "vega", "glutenvrij"], { vegan: "soja-yoghurt" }),
  P("vla", "Vanillevla", "Zuivel & eieren", 1.39, "1 L", ["zuivel", "vega", "glutenvrij"]),
  P("soja-yoghurt", "Plantaardige yoghurt (soja)", "Zuivel & eieren", 2.19, "500 g", ["vegan", "lactosevrij", "glutenvrij"]),
  P("roomboter", "Roomboter", "Zuivel & eieren", 2.79, "250 g", ["zuivel", "vega", "glutenvrij"], { vegan: "plantaardige-boter" }),
  P("plantaardige-boter", "Plantaardige margarine", "Zuivel & eieren", 1.99, "250 g", ["vegan", "lactosevrij", "glutenvrij"]),
  P("slagroom", "Slagroom", "Zuivel & eieren", 1.49, "250 ml", ["zuivel", "vega", "glutenvrij"]),
  P("kookroom", "Kookroom", "Zuivel & eieren", 1.29, "250 ml", ["zuivel", "vega", "glutenvrij"], { vegan: "haverroom" }),
  P("haverroom", "Plantaardige kookroom (haver)", "Zuivel & eieren", 1.69, "250 ml", ["vegan", "lactosevrij"]),
  P("eieren", "Vrije-uitloop eieren", "Zuivel & eieren", 3.29, "10 st", ["ei", "vega", "glutenvrij"]),

  // Kaas
  P("jonge-kaas", "Jonge kaas 48+ plakken", "Kaas", 2.79, "190 g", ["zuivel", "vega", "glutenvrij"], { vegan: "vegan-kaas" }),
  P("jonge-kaas-35", "Jonge kaas 35+ plakken", "Kaas", 2.89, "190 g", ["zuivel", "vega", "glutenvrij"], { vegan: "vegan-kaas" }),
  P("belegen-kaas", "Belegen kaas 48+ stuk", "Kaas", 5.99, "500 g", ["zuivel", "vega", "glutenvrij"], { vegan: "vegan-kaas" }),
  P("geraspte-kaas", "Geraspte kaas", "Kaas", 2.49, "175 g", ["zuivel", "vega", "glutenvrij"], { vegan: "vegan-kaas" }),
  P("mozzarella", "Mozzarella", "Kaas", 1.19, "125 g", ["zuivel", "vega", "glutenvrij"]),
  P("feta", "Feta", "Kaas", 2.29, "200 g", ["zuivel", "vega", "glutenvrij"]),
  P("jong-belegen-kaas", "Jong belegen kaas 48+ plakken", "Kaas", 2.99, "190 g", ["zuivel", "vega", "glutenvrij"], { vegan: "vegan-kaas" }),
  P("halloumi", "Halloumi", "Kaas", 2.99, "225 g", ["zuivel", "vega", "glutenvrij"]),
  P("ricotta", "Ricotta", "Kaas", 1.99, "250 g", ["zuivel", "vega", "glutenvrij"]),
  P("cottage-cheese", "Cottage cheese", "Kaas", 1.79, "200 g", ["zuivel", "vega", "glutenvrij"]),
  P("parmezaan", "Parmezaanse kaas", "Kaas", 3.49, "150 g", ["zuivel", "vega", "glutenvrij"]),
  P("roomkaas", "Roomkaas naturel", "Kaas", 1.59, "150 g", ["zuivel", "vega", "glutenvrij"]),
  P("vegan-kaas", "Plantaardig kaasalternatief plakken", "Kaas", 2.99, "160 g", ["vegan", "lactosevrij", "glutenvrij"]),

  // Brood & ontbijt
  P("volkorenbrood", "Volkorenbrood heel", "Brood & ontbijt", 2.29, "800 g", ["gluten", "vegan", "volkoren"], { glutenvrij: "glutenvrij-brood", eiwitrijk: "eiwitbrood" }),
  P("eiwitbrood", "Eiwitrijk brood", "Brood & ontbijt", 2.99, "400 g", ["gluten", "vega"], { glutenvrij: "glutenvrij-brood" }),
  P("zuurdesembrood", "Zuurdesembrood", "Brood & ontbijt", 2.99, "600 g", ["gluten", "vegan"], { glutenvrij: "glutenvrij-brood", eiwitrijk: "eiwitbrood" }),
  P("naan", "Naanbrood", "Brood & ontbijt", 1.99, "2 st", ["gluten", "vega"], { glutenvrij: "glutenvrij-brood" }),
  P("pitabroodjes", "Pitabroodjes", "Brood & ontbijt", 1.29, "6 st", ["gluten", "vegan"], { glutenvrij: "glutenvrij-brood" }),
  P("tarwebrood", "Tarwebrood heel", "Brood & ontbijt", 1.99, "800 g", ["gluten", "vegan"], { volkoren: "volkorenbrood", glutenvrij: "glutenvrij-brood", eiwitrijk: "eiwitbrood" }),
  P("witbrood", "Witbrood heel", "Brood & ontbijt", 1.79, "800 g", ["gluten", "vegan"], { volkoren: "volkorenbrood", glutenvrij: "glutenvrij-brood", eiwitrijk: "eiwitbrood" }),
  P("glutenvrij-brood", "Glutenvrij brood", "Brood & ontbijt", 3.49, "400 g", ["glutenvrij", "vegan"]),
  P("volkoren-wraps", "Volkoren wraps", "Brood & ontbijt", 1.79, "8 st", ["gluten", "vegan", "volkoren"]),
  P("wraps", "Tortilla wraps", "Brood & ontbijt", 1.59, "8 st", ["gluten", "vegan"], { volkoren: "volkoren-wraps" }),
  P("havermout", "Havermout", "Brood & ontbijt", 1.39, "500 g", ["vegan", "volkoren"]),
  P("muesli", "Muesli naturel", "Brood & ontbijt", 2.49, "750 g", ["vegan", "volkoren", "gluten"]),
  P("granola", "Granola", "Brood & ontbijt", 3.29, "500 g", ["vegan", "gluten", "volkoren"]),
  P("cruesli", "Cruesli", "Brood & ontbijt", 2.99, "450 g", ["vega", "gluten"]),
  P("beschuit", "Volkoren beschuit", "Brood & ontbijt", 1.19, "13 st", ["gluten", "vegan", "volkoren"]),
  P("crackers", "Volkoren crackers", "Brood & ontbijt", 1.49, "pak", ["gluten", "vegan", "volkoren"]),
  P("rijstwafels", "Rijstwafels", "Brood & ontbijt", 1.29, "pak", ["vegan", "glutenvrij"]),
  P("pindakaas", "Pindakaas", "Brood & ontbijt", 2.49, "350 g", ["vegan", "glutenvrij"]),
  P("hagelslag", "Hagelslag puur", "Brood & ontbijt", 2.39, "400 g", ["vega", "glutenvrij"]),
  P("jam", "Aardbeienjam", "Brood & ontbijt", 1.99, "450 g", ["vegan", "glutenvrij"]),
  P("hummus", "Hummus", "Brood & ontbijt", 1.79, "200 g", ["vegan", "glutenvrij"]),
  P("vega-smeerworst", "Vegetarische smeerworst", "Brood & ontbijt", 1.99, "150 g", ["vega", "vegan"]),
  P("honing", "Honing", "Brood & ontbijt", 3.29, "350 g", ["vega", "glutenvrij"]),
  P("koffie", "Koffiebonen", "Brood & ontbijt", 7.99, "500 g", ["vegan", "glutenvrij"]),
  P("koffiepads", "Koffiepads", "Brood & ontbijt", 3.49, "36 st", ["vegan", "glutenvrij"]),
  P("thee", "Thee (groene/zwarte)", "Brood & ontbijt", 1.99, "20 zakjes", ["vegan", "glutenvrij"]),

  // Pasta, rijst & wereld
  P("volkoren-pasta", "Volkoren pasta", "Pasta, rijst & wereld", 1.49, "500 g", ["gluten", "vegan", "volkoren"], { glutenvrij: "glutenvrije-pasta" }),
  P("pasta", "Pasta penne", "Pasta, rijst & wereld", 1.19, "500 g", ["gluten", "vegan"], { volkoren: "volkoren-pasta", glutenvrij: "glutenvrije-pasta" }),
  P("spaghetti", "Spaghetti", "Pasta, rijst & wereld", 1.19, "500 g", ["gluten", "vegan"], { volkoren: "volkoren-spaghetti", glutenvrij: "glutenvrije-pasta" }),
  P("volkoren-spaghetti", "Volkoren spaghetti", "Pasta, rijst & wereld", 1.49, "500 g", ["gluten", "vegan", "volkoren"], { glutenvrij: "glutenvrije-pasta" }),
  P("glutenvrije-pasta", "Glutenvrije pasta", "Pasta, rijst & wereld", 2.49, "500 g", ["glutenvrij", "vegan"]),
  P("zilvervliesrijst", "Zilvervliesrijst", "Pasta, rijst & wereld", 1.99, "1 kg", ["vegan", "glutenvrij", "volkoren"]),
  P("witte-rijst", "Witte rijst", "Pasta, rijst & wereld", 1.79, "1 kg", ["vegan", "glutenvrij"], { volkoren: "zilvervliesrijst" }),
  P("basmatirijst", "Basmatirijst", "Pasta, rijst & wereld", 2.49, "1 kg", ["vegan", "glutenvrij"], { volkoren: "zilvervliesrijst" }),
  P("couscous", "Volkoren couscous", "Pasta, rijst & wereld", 1.69, "500 g", ["gluten", "vegan", "volkoren"]),
  P("quinoa", "Quinoa", "Pasta, rijst & wereld", 2.99, "400 g", ["vegan", "glutenvrij", "volkoren"]),
  P("noedels", "Mie noedels", "Pasta, rijst & wereld", 1.29, "250 g", ["gluten", "vegan"]),
  P("tomatenblokjes", "Tomatenblokjes", "Pasta, rijst & wereld", 0.79, "blik 400 g", ["vegan", "glutenvrij"]),
  P("passata", "Passata", "Pasta, rijst & wereld", 1.19, "500 g", ["vegan", "glutenvrij"]),
  P("pastasaus", "Pastasaus basis", "Pasta, rijst & wereld", 1.89, "pot 500 g", ["vegan", "glutenvrij"]),
  P("pesto", "Pesto groen", "Pasta, rijst & wereld", 2.29, "pot 190 g", ["vega", "glutenvrij"]),
  P("kokosmelk", "Kokosmelk", "Pasta, rijst & wereld", 1.49, "blik 400 ml", ["vegan", "glutenvrij", "lactosevrij"]),
  P("currypasta", "Currypasta", "Pasta, rijst & wereld", 2.19, "pot", ["vegan", "glutenvrij"]),
  P("kikkererwten", "Kikkererwten", "Pasta, rijst & wereld", 0.99, "blik 400 g", ["vegan", "glutenvrij"]),
  P("kidneybonen", "Kidneybonen", "Pasta, rijst & wereld", 0.89, "blik 400 g", ["vegan", "glutenvrij"]),
  P("linzen", "Linzen", "Pasta, rijst & wereld", 1.19, "blik 400 g", ["vegan", "glutenvrij"]),
  P("zwarte-bonen", "Zwarte bonen", "Pasta, rijst & wereld", 0.99, "blik 400 g", ["vegan", "glutenvrij"]),
  P("witte-bonen", "Witte bonen (cannellini)", "Pasta, rijst & wereld", 0.99, "blik 400 g", ["vegan", "glutenvrij"]),
  P("boterbonen", "Boterbonen", "Pasta, rijst & wereld", 0.99, "blik 400 g", ["vegan", "glutenvrij"]),
  P("bulgur", "Bulgur", "Pasta, rijst & wereld", 1.79, "500 g", ["vegan", "gluten", "volkoren"]),
  P("mais", "Maïs", "Pasta, rijst & wereld", 0.99, "blik", ["vegan", "glutenvrij"]),

  // Vlees, vis & vega
  P("kipfilet", "Kipfilet", "Vlees, vis & vega", 5.49, "500 g", ["vlees", "glutenvrij"], { vega: "vega-kipstukjes", vegan: "vega-kipstukjes" }),
  P("rundergehakt", "Rundergehakt", "Vlees, vis & vega", 4.99, "500 g", ["vlees", "glutenvrij"], { vega: "vega-gehakt", vegan: "vega-gehakt" }),
  P("half-om-half-gehakt", "Half-om-half gehakt", "Vlees, vis & vega", 4.29, "500 g", ["vlees", "glutenvrij"], { vega: "vega-gehakt", vegan: "vega-gehakt" }),
  P("speklapjes", "Spekreepjes", "Vlees, vis & vega", 2.29, "150 g", ["vlees", "glutenvrij"], { vega: "vega-spekjes", vegan: "vega-spekjes" }),
  P("rookworst", "Rookworst", "Vlees, vis & vega", 2.49, "275 g", ["vlees"], { vega: "vega-rookworst", vegan: "vega-rookworst" }),
  P("vleeswaren", "Vleeswaren (kipfilet/ham)", "Vlees, vis & vega", 1.99, "100 g", ["vlees", "glutenvrij"], { vega: "vega-beleg", vegan: "vega-beleg" }),
  P("zalm", "Zalmfilet", "Vlees, vis & vega", 6.49, "250 g", ["vis", "glutenvrij"], { vega: "tofu", vegan: "tofu" }),
  P("witvis", "Witvisfilet (kabeljauw/koolvis)", "Vlees, vis & vega", 4.99, "300 g", ["vis", "glutenvrij"], { vega: "tofu", vegan: "tofu" }),
  P("tonijn", "Tonijn in water", "Vlees, vis & vega", 1.79, "blik", ["vis", "glutenvrij"], { vega: "kikkererwten", vegan: "kikkererwten" }),
  P("vega-gehakt", "Vegetarisch gehakt", "Vlees, vis & vega", 3.49, "300 g", ["vega", "vegan"]),
  P("vega-kipstukjes", "Vegetarische kipstukjes", "Vlees, vis & vega", 3.29, "175 g", ["vega", "vegan"]),
  P("vega-rookworst", "Vegetarische rookworst", "Vlees, vis & vega", 2.79, "220 g", ["vega", "vegan"]),
  P("vega-beleg", "Vegetarisch broodbeleg", "Vlees, vis & vega", 2.19, "80 g", ["vega", "vegan"]),
  P("tofu", "Tofu naturel", "Vlees, vis & vega", 2.29, "375 g", ["vegan", "glutenvrij"]),
  P("tempeh", "Tempeh", "Vlees, vis & vega", 2.49, "200 g", ["vegan", "glutenvrij"]),
  P("falafel", "Falafel", "Vlees, vis & vega", 2.49, "220 g", ["vegan"]),
  P("vega-balletjes", "Vegetarische balletjes", "Vlees, vis & vega", 2.99, "200 g", ["vega", "vegan"]),
  P("vega-burgers", "Vegetarische burgers", "Vlees, vis & vega", 3.29, "2 st", ["vega", "vegan"]),
  P("vega-spekjes", "Vegetarische spekreepjes", "Vlees, vis & vega", 2.49, "150 g", ["vega", "vegan"]),

  // Voorraad
  P("olijfolie", "Olijfolie extra vierge", "Voorraad", 7.49, "500 ml", ["vegan", "glutenvrij"]),
  P("zonnebloemolie", "Zonnebloemolie", "Voorraad", 2.49, "1 L", ["vegan", "glutenvrij"]),
  P("bloem", "Tarwebloem", "Voorraad", 0.99, "1 kg", ["gluten", "vegan"], { volkoren: "volkoren-meel" }),
  P("volkoren-meel", "Volkoren meel", "Voorraad", 1.39, "1 kg", ["gluten", "vegan", "volkoren"]),
  P("suiker", "Kristalsuiker", "Voorraad", 1.29, "1 kg", ["vegan", "glutenvrij"]),
  P("zout", "Zeezout", "Voorraad", 0.89, "pot", ["vegan", "glutenvrij"]),
  P("peper", "Zwarte peper", "Voorraad", 1.69, "molen", ["vegan", "glutenvrij"]),
  P("bouillon", "Groentebouillon blokjes", "Voorraad", 1.29, "pak", ["vegan"]),
  P("ketchup", "Tomatenketchup", "Voorraad", 1.99, "fles", ["vegan", "glutenvrij"]),
  P("mayonaise", "Mayonaise", "Voorraad", 2.29, "fles", ["vega", "ei", "glutenvrij"], { vegan: "vegan-mayo" }),
  P("vegan-mayo", "Plantaardige mayonaise", "Voorraad", 2.49, "fles", ["vegan", "glutenvrij"]),
  P("mosterd", "Mosterd", "Voorraad", 1.19, "pot", ["vegan", "glutenvrij"]),
  P("sojasaus", "Sojasaus", "Voorraad", 1.99, "fles", ["vegan"]),
  P("tahin", "Tahin", "Voorraad", 3.49, "pot", ["vegan", "glutenvrij"]),
  P("olijven", "Olijven", "Voorraad", 1.99, "pot", ["vegan", "glutenvrij"]),
  P("zongedroogde-tomaten", "Zongedroogde tomaten", "Voorraad", 2.49, "pot", ["vegan", "glutenvrij"]),
  P("azijn", "Azijn", "Voorraad", 0.89, "fles", ["vegan", "glutenvrij"]),
  P("noten", "Ongezouten notenmix", "Voorraad", 3.99, "200 g", ["vegan", "glutenvrij"]),
  P("rozijnen", "Rozijnen", "Voorraad", 1.69, "250 g", ["vegan", "glutenvrij"]),

  // Diepvries
  P("diepvries-groente", "Diepvriesgroente mix", "Diepvries", 1.89, "750 g", ["vegan", "glutenvrij"]),
  P("diepvries-spinazie", "Diepvries spinazie", "Diepvries", 1.39, "450 g", ["vegan", "glutenvrij"]),
  P("diepvries-fruit", "Diepvries fruitmix", "Diepvries", 2.79, "500 g", ["vegan", "glutenvrij"]),
  P("diepvries-erwten", "Doperwten diepvries", "Diepvries", 1.49, "450 g", ["vegan", "glutenvrij"]),
  P("pizza", "Diepvriespizza margherita", "Diepvries", 2.49, "st", ["vega", "gluten"]),
  P("friet", "Ovenfriet", "Diepvries", 2.29, "1 kg", ["vegan", "glutenvrij"]),
  P("ijs", "Roomijs vanille", "Diepvries", 2.99, "1 L", ["vega", "zuivel"]),

  // Dranken
  P("water", "Bronwater", "Dranken", 2.49, "6 x 1,5 L", ["vegan", "glutenvrij"]),
  P("bruiswater", "Bruisend water", "Dranken", 0.79, "1,5 L", ["vegan", "glutenvrij"]),
  P("sinaasappelsap", "Sinaasappelsap", "Dranken", 2.19, "1 L", ["vegan", "glutenvrij"]),
  P("appelsap", "Appelsap", "Dranken", 1.49, "1,5 L", ["vegan", "glutenvrij"]),
  P("frisdrank", "Frisdrank", "Dranken", 1.89, "1,5 L", ["vegan", "glutenvrij"]),
  P("bier", "Pils", "Dranken", 7.49, "krat/6-pack", ["vegan", "gluten"]),
  P("wijn", "Wijn (rood/wit)", "Dranken", 5.99, "fles", ["vegan", "glutenvrij"]),

  // Snacks
  P("chips", "Chips naturel", "Snacks", 1.69, "zak 225 g", ["vegan", "glutenvrij"]),
  P("chocolade", "Pure chocolade", "Snacks", 1.99, "reep", ["vegan", "glutenvrij"]),
  P("koekjes", "Koekjes", "Snacks", 1.79, "pak", ["vega", "gluten"]),
  P("ontbijtkoek", "Ontbijtkoek", "Snacks", 1.69, "st", ["vegan", "gluten"]),
  P("popcorn", "Popcorn", "Snacks", 1.49, "zak", ["vegan", "glutenvrij"]),
  P("mueslirepen", "Mueslirepen", "Snacks", 1.99, "6 st", ["vega", "gluten", "volkoren"]),

  // Huishouden
  P("wc-papier", "Toiletpapier", "Huishouden", 4.99, "12 rollen", []),
  P("keukenrol", "Keukenrol", "Huishouden", 2.79, "4 rollen", []),
  P("afwasmiddel", "Afwasmiddel", "Huishouden", 1.79, "fles", []),
  P("vaatwastabletten", "Vaatwastabletten", "Huishouden", 6.49, "40 st", []),
  P("wasmiddel", "Wasmiddel", "Huishouden", 8.99, "fles", []),
  P("vuilniszakken", "Vuilniszakken", "Huishouden", 2.29, "rol", []),
  P("allesreiniger", "Allesreiniger", "Huishouden", 1.99, "fles", []),
  P("aluminiumfolie", "Aluminiumfolie", "Huishouden", 1.99, "rol", []),
  P("bakpapier", "Bakpapier", "Huishouden", 1.79, "rol", []),
  P("diepvrieszakjes", "Diepvrieszakjes", "Huishouden", 1.49, "doos", []),

  // Verzorging
  P("tandpasta", "Tandpasta", "Verzorging", 1.99, "tube", []),
  P("shampoo", "Shampoo", "Verzorging", 3.49, "fles", []),
  P("douchegel", "Douchegel", "Verzorging", 2.49, "fles", []),
  P("deodorant", "Deodorant", "Verzorging", 3.29, "st", []),
  P("handzeep", "Handzeep", "Verzorging", 1.69, "fles", []),
  // Voor de recepten bij "Gerechten kiezen"
  P("aubergine", "Aubergine", "Groente & fruit", 1.29, "st", ["vegan", "glutenvrij"]),
  P("spitskool", "Spitskool", "Groente & fruit", 1.49, "st", ["vegan", "glutenvrij"]),
  P("bosui", "Bosui", "Groente & fruit", 0.89, "bos", ["vegan", "glutenvrij"]),
  P("tauge", "Taugé", "Groente & fruit", 0.99, "200 g", ["vegan", "glutenvrij"]),
  P("pompoen", "Pompoen", "Groente & fruit", 1.99, "st", ["vegan", "glutenvrij"]),
  P("mango", "Mango", "Groente & fruit", 1.49, "st", ["vegan", "glutenvrij"]),
  P("lasagnebladen", "Lasagnebladen", "Pasta, rijst & wereld", 1.39, "250 g", ["gluten", "vegan"]),
  P("gnocchi", "Gnocchi", "Pasta, rijst & wereld", 1.89, "500 g", ["gluten", "vegan"]),
  P("risottorijst", "Risottorijst", "Pasta, rijst & wereld", 1.99, "500 g", ["vegan", "glutenvrij"]),
  P("taco-kruiden", "Mexicaanse kruidenmix", "Voorraad", 0.99, "zakje", ["vegan", "glutenvrij"]),
  P("paprikapoeder", "Paprikapoeder", "Voorraad", 1.29, "potje", ["vegan", "glutenvrij"]),
  P("komijn", "Komijn", "Voorraad", 1.29, "potje", ["vegan", "glutenvrij"]),
  P("kipdijfilet", "Kippendijfilet", "Vlees, vis & vega", 5.29, "400 g", ["vlees", "glutenvrij"], { vega: "vega-kipstukjes", vegan: "vega-kipstukjes" }),
  P("garnalen", "Garnalen", "Vlees, vis & vega", 4.49, "200 g", ["vis", "glutenvrij"], { vega: "tofu", vegan: "tofu" }),
  P("gerookte-zalm", "Gerookte zalm", "Vlees, vis & vega", 3.99, "100 g", ["vis", "glutenvrij"], { vega: "vega-beleg", vegan: "vega-beleg" }),
  P("creme-fraiche", "Crème fraîche", "Zuivel & eieren", 1.39, "125 ml", ["zuivel", "vega", "glutenvrij"], { vegan: "haverroom" }),
  P("stokbrood", "Stokbrood", "Brood & ontbijt", 1.29, "st", ["gluten", "vegan"]),
  P("bagels", "Bagels", "Brood & ontbijt", 1.99, "4 st", ["gluten", "vegan"]),
  P("bladerdeeg", "Bladerdeeg", "Diepvries", 1.69, "10 plakjes", ["gluten", "vega"]),
  P("edamame", "Edamame", "Diepvries", 2.49, "400 g", ["vegan", "glutenvrij"]),
  P("tortillachips", "Tortillachips", "Snacks", 1.79, "zak 200 g", ["vegan", "glutenvrij"]),
  P("dadels", "Dadels", "Snacks", 2.29, "250 g", ["vegan", "glutenvrij"]),
  // Lichtere varianten (voor Gezonder kiezen)
  P("slagroom-light", "Slagroom light", "Zuivel & eieren", 1.69, "250 ml", ["zuivel", "vega", "glutenvrij"]),
  P("kookroom-light", "Kookroom light", "Zuivel & eieren", 1.39, "250 ml", ["zuivel", "vega", "glutenvrij"], { vegan: "haverroom" }),
  P("creme-fraiche-light", "Crème fraîche light", "Zuivel & eieren", 1.39, "125 ml", ["zuivel", "vega", "glutenvrij"], { vegan: "haverroom" }),
  P("roomkaas-light", "Roomkaas light", "Kaas", 1.69, "150 g", ["zuivel", "vega", "glutenvrij"]),
  P("geraspte-kaas-30", "Geraspte kaas 30+", "Kaas", 2.59, "175 g", ["zuivel", "vega", "glutenvrij"], { vegan: "vegan-kaas" }),
  P("mozzarella-light", "Mozzarella light", "Kaas", 1.29, "125 g", ["zuivel", "vega", "glutenvrij"]),
  P("halvanaise", "Halvanaise", "Voorraad", 2.19, "fles", ["vega", "ei", "glutenvrij"], { vegan: "vegan-mayo" }),
  P("kokosmelk-light", "Kokosmelk light", "Pasta, rijst & wereld", 1.59, "blik 400 ml", ["vegan", "glutenvrij", "lactosevrij"]),
  P("mager-rundergehakt", "Mager rundergehakt", "Vlees, vis & vega", 5.49, "500 g", ["vlees", "glutenvrij"], { vega: "vega-gehakt", vegan: "vega-gehakt" }),
  P("frisdrank-zero", "Frisdrank zero", "Dranken", 1.89, "1,5 L", ["vegan", "glutenvrij"]),
];

export const PRODUCT_BY_ID = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));

// Winkels. factor = gemiddeld prijsniveau t.o.v. de basisprijs (schatting).
// Bezorgkosten en minimale bestelling zijn indicatief en verschillen per regio en tijdvak.
export const STORES = [
  {
    id: "picnic", name: "Picnic", factor: 0.98, fee: 0, minOrder: 35,
    feeNote: "Gratis bezorging vanaf ca. € 35",
    search: null, // Picnic werkt via de eigen app; er is geen openbare webzoekpagina.
    appNote: "Picnic werkt alleen via de Picnic-app. Kopieer de lijst en zoek de producten op in de app.",
  },
  {
    id: "ah", name: "Albert Heijn", factor: 1.0, fee: 5.95, minOrder: 50,
    feeNote: "Bezorgkosten ca. € 3,95 - € 7,95 afhankelijk van tijdvak",
    search: (q) => `https://www.ah.nl/zoeken?query=${encodeURIComponent(q)}`,
    hosts: ["ah.nl"],
  },
  {
    id: "jumbo", name: "Jumbo", factor: 0.99, fee: 5.95, minOrder: 50,
    feeNote: "Bezorgkosten ca. € 4,95 - € 7,95",
    search: (q) => `https://www.jumbo.com/zoeken/?searchTerms=${encodeURIComponent(q)}`,
    hosts: ["jumbo.com"],
  },
  {
    id: "plus", name: "PLUS", factor: 1.01, fee: 5.95, minOrder: 50,
    feeNote: "Bezorgkosten ca. € 4,95 - € 6,95",
    search: (q) => `https://www.plus.nl/zoekresultaten?SearchTerm=${encodeURIComponent(q)}`,
    hosts: ["plus.nl"],
  },
  {
    id: "hoogvliet", name: "Hoogvliet", factor: 0.95, fee: 4.95, minOrder: 50,
    feeNote: "Bezorgen of afhalen; kosten verschillen per tijdvak",
    // Via Google binnen hoogvliet.com: werkt ook als de zoekpagina van de winkel verandert.
    search: (q) => `https://www.google.com/search?q=${encodeURIComponent(`site:hoogvliet.com ${q}`)}`,
    hosts: ["hoogvliet.com"],
  },
  {
    id: "lidl", name: "Lidl", factor: 0.86, fee: 0, minOrder: 0, inStore: true,
    feeNote: "Lidl bezorgt in Nederland geen boodschappen: je haalt ze in de winkel",
    search: null,
    appNote: "Lidl bezorgt in Nederland geen boodschappen. Neem deze lijst mee naar de winkel en vink af wat je in je karretje legt.",
  },
];

// Een winkel die de gebruiker zelf toevoegt: { id, name, site }. Geen prijsschatting;
// zoeken gaat via Google binnen de website van de winkel (als die is opgegeven).
export function makeCustomStore({ id, name, site }) {
  const host = siteHost(site);
  return {
    id, name, custom: true, site: host,
    factor: null, fee: null, minOrder: null,
    feeNote: "Eigen winkel: geen prijsschatting",
    hosts: host ? [host] : [],
    search: host ? (q) => `https://www.google.com/search?q=${encodeURIComponent(`site:${host} ${q}`)}` : null,
    appNote: host ? "" : `Zoek de producten op in de app of op de website van ${name}.`,
  };
}

// "https://www.dirk.nl/boodschappen" of "dirk.nl" -> "dirk.nl"
export function siteHost(site) {
  const raw = String(site || "").trim();
  if (!raw) return "";
  try {
    const host = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw).hostname.toLowerCase().replace(/^www\./, "");
    return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) ? host : "";
  } catch { return ""; }
}

// Bij welke winkel hoort een link? Geeft de winkel terug, of null.
export function storeForUrl(url, stores = STORES) {
  let u;
  try { u = new URL(url); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const host = u.hostname.toLowerCase();
  return stores.find((s) => (s.hosts || []).some((h) => host === h || host.endsWith("." + h))) || null;
}

// Een zoek- of overzichtspagina is geen product.
export function isSearchUrl(url) {
  return /zoeken|zoekresultaten|[?&](query|searchterms?)=/i.test(url);
}

// Leesbare naam uit een productlink: ".../wi123456/ah-jonge-kaas-35-plakken" -> "AH jonge kaas 35 plakken"
export function nameFromUrl(url) {
  try {
    const parts = new URL(url).pathname.split("/").filter(Boolean);
    const slug = [...parts].reverse().find((p) => /[a-z]{3}/i.test(p) && !/^(wi|product|producten)\d*$/i.test(p) && p.includes("-"));
    if (!slug) return "";
    const words = decodeURIComponent(slug).replace(/\.[a-z]+$/i, "").split("-").filter((w) => w && !/^\d{4,}[a-z]*$/i.test(w));
    const text = words.join(" ");
    return text.replace(/^ah\b/i, "AH").replace(/^plus\b/i, "PLUS").replace(/^jumbo\b/i, "Jumbo").replace(/^./, (c) => c.toUpperCase());
  } catch { return ""; }
}

// Kleine, vaste variatie per product per winkel, zodat niet elke winkel overal even duur is.
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

export function estimatePrice(productId, storeId, basePrice) {
  const store = STORES.find((s) => s.id === storeId);
  const variation = 0.92 + hash(productId + ":" + storeId) * 0.16; // 0.92 - 1.08
  return Math.round(basePrice * store.factor * variation * 100) / 100;
}

export const DIETS = [
  { id: "volkoren", label: "Volkoren producten" },
  { id: "vega", label: "Vegetarisch" },
  { id: "vegan", label: "Veganistisch" },
  { id: "glutenvrij", label: "Glutenvrij" },
  { id: "lactosevrij", label: "Lactosevrij" },
  { id: "bio", label: "Liefst biologisch" },
  { id: "eiwitrijk", label: "Eiwitrijk" },
];

// Past een product bij de gekozen voedingswensen?
export function dietConflicts(product, diets) {
  const t = product.tags || [];
  const issues = [];
  if (diets.includes("vegan") && !t.includes("vegan") && product.cat !== "Huishouden" && product.cat !== "Verzorging") issues.push("niet vegan");
  else if (diets.includes("vega") && (t.includes("vlees") || t.includes("vis"))) issues.push("niet vega");
  if (diets.includes("glutenvrij") && t.includes("gluten")) issues.push("bevat gluten");
  if (diets.includes("lactosevrij") && t.includes("zuivel") && !t.includes("lactosevrij")) issues.push("bevat lactose");
  return issues;
}

// Geeft het beste alternatief voor een product op basis van de wensen (of null).
// Volgt de keten: tarwebrood -> volkorenbrood (volkoren) -> eiwitrijk brood (eiwitrijk).
// Een alternatief dat botst met een andere wens (bijv. niet vegan) wordt overgeslagen.
const DIET_ORDER = ["vegan", "vega", "glutenvrij", "lactosevrij", "volkoren", "eiwitrijk"];
function oneStep(product, diets) {
  for (const d of DIET_ORDER) {
    if (diets.includes(d) && product.alt && product.alt[d]) {
      const alt = PRODUCT_BY_ID[product.alt[d]];
      if (alt && alt.id !== product.id && !dietConflicts(alt, diets).length) return alt;
    }
  }
  return null;
}
export function preferredAlternative(product, diets) {
  let current = product;
  const seen = new Set([product.id]);
  for (let i = 0; i < 4; i++) {
    const next = oneStep(current, diets);
    if (!next || seen.has(next.id)) break;
    seen.add(next.id);
    current = next;
  }
  return current === product ? null : current;
}

// Startsuggesties voor het lijstje met gebruikelijke boodschappen.
export const STARTER_IDS = [
  "halfvolle-melk", "eieren", "jonge-kaas", "volkorenbrood", "roomboter", "yoghurt",
  "bananen", "appels", "tomaten", "komkommer", "uien", "aardappelen", "volkoren-pasta",
  "zilvervliesrijst", "pindakaas", "koffie", "wc-papier", "kipfilet",
];

// Voedingswaarden per 100 g (of 100 ml), zoals verkocht: [suikers g, zout g, verzadigd vet g].
// Dit zijn GEMIDDELDE waarden voor een standaardproduct; het echte etiket kan afwijken.
// Producten zonder waarden (huishouden, verzorging, koffie, thee, kruiden) worden niet gecontroleerd.
export const NUTRITION = {
  // Groente & fruit
  "bananen": [12, 0, 0.1], "appels": [10.4, 0, 0], "peren": [10, 0, 0], "mandarijnen": [9, 0, 0],
  "sinaasappels": [8.5, 0, 0], "citroenen": [2.5, 0, 0], "aardbeien": [4.9, 0, 0], "blauwe-bessen": [10, 0, 0],
  "druiven": [16, 0, 0.1], "avocado": [0.7, 0, 2.1], "tomaten": [2.6, 0, 0], "cherrytomaten": [3.5, 0, 0],
  "komkommer": [1.7, 0, 0], "paprika": [4.2, 0, 0], "uien": [4.2, 0, 0], "rode-uien": [5, 0, 0],
  "knoflook": [1, 0, 0.1], "aardappelen": [0.8, 0, 0], "zoete-aardappel": [4.2, 0.1, 0], "wortels": [4.7, 0.1, 0],
  "broccoli": [1.7, 0, 0.1], "bloemkool": [1.9, 0, 0], "courgette": [2.5, 0, 0], "champignons": [0.2, 0, 0.1],
  "spinazie": [0.4, 0.2, 0.1], "sla": [1.2, 0, 0], "rucola": [2, 0, 0.1], "prei": [3.9, 0, 0],
  "sperziebonen": [3.3, 0, 0], "gemberwortel": [1.7, 0, 0.2], "verse-kruiden": [0.9, 0.1, 0.1],
  // Zuivel & eieren
  "halfvolle-melk": [4.7, 0.1, 1.1], "volle-melk": [4.6, 0.1, 2.3], "lactosevrije-melk": [4.7, 0.1, 1.0],
  "haverdrink": [4, 0.1, 0.2], "sojadrink": [0.5, 0.1, 0.3], "yoghurt": [4, 0.1, 1.0],
  "griekse-yoghurt": [3.5, 0.1, 6.5], "kwark": [3.8, 0.1, 0.1], "vla": [13, 0.15, 1.6],
  "soja-yoghurt": [2.1, 0.1, 0.4], "roomboter": [0.6, 0.02, 54], "plantaardige-boter": [0.5, 0.8, 20],
  "slagroom": [3, 0.1, 22], "kookroom": [3.5, 0.1, 10], "haverroom": [2, 0.1, 1.2], "eieren": [0.3, 0.35, 3.1],
  // Kaas
  "jonge-kaas": [0, 2.0, 19], "jonge-kaas-35": [0, 2.3, 14], "belegen-kaas": [0, 2.3, 20],
  "geraspte-kaas": [0, 2.0, 18], "mozzarella": [1, 0.5, 12], "feta": [0.5, 2.8, 14], "jong-belegen-kaas": [0, 1.9, 20], "halloumi": [1.5, 2.7, 17],
  "ricotta": [3, 0.2, 7], "parmezaan": [0, 1.6, 19], "roomkaas": [3.5, 0.8, 14],
  "vegan-kaas": [0.5, 2.0, 20],
  // Brood & ontbijt
  "volkorenbrood": [2.5, 1.0, 0.5], "tarwebrood": [3, 1.0, 0.4], "witbrood": [3.5, 1.0, 0.4],
  "glutenvrij-brood": [4, 1.0, 0.8], "volkoren-wraps": [3, 1.2, 1.5], "wraps": [3, 1.2, 1.5],
  "havermout": [1, 0, 1.3], "muesli": [16, 0.1, 1.2], "cruesli": [21, 0.3, 4.5], "beschuit": [6, 1.0, 1.5],
  "crackers": [3, 1.2, 1.5], "rijstwafels": [0.5, 0.4, 0.3], "pindakaas": [5, 1.1, 8], "hagelslag": [64, 0.05, 13],
  "jam": [50, 0, 0], "hummus": [1, 1.1, 1.8], "honing": [81, 0, 0],
  // Pasta, rijst & wereld (droog gewicht)
  "volkoren-pasta": [3, 0, 0.5], "pasta": [3, 0, 0.3], "spaghetti": [3, 0, 0.3], "volkoren-spaghetti": [3, 0, 0.5],
  "glutenvrije-pasta": [1, 0, 0.4], "zilvervliesrijst": [0.5, 0, 0.6], "witte-rijst": [0.3, 0, 0.2],
  "basmatirijst": [0.3, 0, 0.2], "couscous": [1, 0, 0.4], "quinoa": [5, 0, 0.7], "noedels": [2, 0.6, 0.5],
  "tomatenblokjes": [3.5, 0.2, 0], "passata": [4.5, 0.1, 0], "pastasaus": [6, 1.1, 0.3], "pesto": [3, 2.5, 6],
  "kokosmelk": [2, 0.05, 17], "currypasta": [8, 7, 3], "kikkererwten": [0.5, 0.6, 0.3], "kidneybonen": [2, 0.6, 0.1],
  "linzen": [1, 0.5, 0.1], "mais": [5, 0.5, 0.2],
  // Vlees, vis & vega
  "kipfilet": [0, 0.15, 0.4], "rundergehakt": [0, 0.15, 6.5], "half-om-half-gehakt": [0, 0.15, 7],
  "speklapjes": [0, 2.5, 13], "rookworst": [1, 2.2, 13], "vleeswaren": [1, 2.2, 0.5], "zalm": [0, 0.15, 2.5],
  "witvis": [0, 0.2, 0.1], "tonijn": [0, 0.9, 0.3], "vega-gehakt": [1.5, 1.2, 0.8], "vega-kipstukjes": [1, 1.3, 0.5],
  "vega-rookworst": [2, 2.0, 6], "vega-beleg": [2, 1.8, 2], "tofu": [0.5, 0.02, 0.9], "tempeh": [0.5, 0.02, 2.5],
  "falafel": [2, 1.3, 1.5],
  "peterselie": [0.9, 0.1, 0.1], "koriander": [0.9, 0.05, 0], "kiwi": [9, 0, 0], "limoenen": [1.7, 0, 0],
  "amandeldrink": [0.1, 0.1, 0.1], "skyr": [4, 0.1, 0.1], "cottage-cheese": [3, 0.4, 2.5],
  "zuurdesembrood": [2, 1.1, 0.3], "eiwitbrood": [2, 1.0, 1.0], "naan": [4, 1.0, 1.5], "pitabroodjes": [2.5, 1.0, 0.3], "granola": [19, 0.1, 3],
  "vega-smeerworst": [4, 1.6, 5], "zwarte-bonen": [0.5, 0.5, 0.1], "witte-bonen": [1, 0.5, 0.1], "boterbonen": [1, 0.5, 0.1],
  "bulgur": [0.5, 0, 0.2], "vega-balletjes": [2, 1.2, 1], "vega-burgers": [2, 1.2, 1.5], "tahin": [0.5, 0.1, 8],
  "olijven": [0, 2.5, 2], "zongedroogde-tomaten": [12, 1.2, 1.5],
  // Voorraad
  "olijfolie": [0, 0, 14], "zonnebloemolie": [0, 0, 11], "bloem": [1, 0, 0.2], "volkoren-meel": [1, 0, 0.4],
  "suiker": [100, 0, 0], "zout": [0, 99, 0], "bouillon": [8, 50, 3], "ketchup": [22, 1.8, 0],
  "mayonaise": [2, 1.2, 6], "vegan-mayo": [2, 1.2, 4], "mosterd": [3, 4.5, 0.5], "sojasaus": [1, 15, 0],
  "azijn": [0.5, 0, 0], "noten": [4, 0.03, 7], "rozijnen": [59, 0.1, 0.1],
  // Diepvries
  "diepvries-groente": [3, 0.05, 0.1], "diepvries-spinazie": [0.4, 0.2, 0.1], "diepvries-fruit": [8, 0, 0],
  "diepvries-erwten": [5, 0, 0.1], "pizza": [3.5, 1.2, 4.8], "friet": [0.5, 0.1, 1.5], "ijs": [21, 0.15, 7],
  // Dranken
  "water": [0, 0, 0], "bruiswater": [0, 0, 0], "sinaasappelsap": [8.5, 0, 0], "appelsap": [10, 0, 0],
  "frisdrank": [10.6, 0, 0], "bier": [0.2, 0, 0], "wijn": [0.5, 0, 0],
  // Snacks
  "chips": [0.5, 1.3, 3], "chocolade": [48, 0.02, 25], "koekjes": [30, 0.6, 10], "ontbijtkoek": [36, 0.6, 0.2],
  "popcorn": [1, 1.2, 1.5], "mueslirepen": [25, 0.3, 4],
  // Extra voor de gerechten
  "aubergine": [3.2, 0, 0], "spitskool": [3, 0, 0], "bosui": [2.3, 0, 0], "tauge": [4, 0, 0], "pompoen": [2.8, 0, 0.1],
  "mango": [14, 0, 0.1], "lasagnebladen": [3, 0, 0.4], "gnocchi": [1, 1.1, 0.2], "risottorijst": [0.5, 0, 0.2],
  "kipdijfilet": [0, 0.2, 2.5], "garnalen": [0, 1.3, 0.2], "gerookte-zalm": [0, 3, 2], "creme-fraiche": [3, 0.1, 20],
  "stokbrood": [3, 1.3, 0.3], "bagels": [6, 1.1, 0.3], "bladerdeeg": [1.5, 1, 12], "edamame": [2.5, 0, 0.6],
  "tortillachips": [1.5, 1.2, 2.5], "dadels": [63, 0, 0],
  "slagroom-light": [3.5, 0.1, 14], "kookroom-light": [4, 0.1, 4.5], "creme-fraiche-light": [4, 0.1, 6],
  "roomkaas-light": [4, 0.8, 7], "geraspte-kaas-30": [0, 2.2, 10], "mozzarella-light": [1, 0.5, 5.5],
  "halvanaise": [3, 1.2, 3], "kokosmelk-light": [1.5, 0.05, 7], "mager-rundergehakt": [0, 0.15, 2.5], "frisdrank-zero": [0, 0, 0],
};

export const DEFAULT_HEALTH = { on: true, sugar: 20, salt: 1, satfat: 5 };

const fmt = (n) => String(Math.round(n * 10) / 10).replace(".", ",");

// Welke grenzen overschrijdt een product? Geeft labels terug, bijv. ["veel zout (2,3 g)"].
// extra: voedingswaarden van een eigen product ([suikers, zout, verzadigd vet] per 100 g).
export function healthFlags(productId, health = DEFAULT_HEALTH, extra = null) {
  if (!health || !health.on) return [];
  const n = NUTRITION[productId] || extra;
  if (!n) return [];
  const [sugar, salt, satfat] = n;
  const out = [];
  if (sugar > (health.sugar ?? DEFAULT_HEALTH.sugar)) out.push(`veel suiker (${fmt(sugar)} g)`);
  if (salt > health.salt) out.push(`veel zout (${fmt(salt)} g)`);
  if (satfat > health.satfat) out.push(`veel verzadigd vet (${fmt(satfat)} g)`);
  return out;
}

// Gezonder kiezen: per product lichtere of volkoren varianten, met waarom.
export const HEALTH_SWAPS = {
  "slagroom": [["slagroom-light", "minder vet"], ["kookroom-light", "voor in een saus: veel minder vet"]],
  "kookroom": [["kookroom-light", "veel minder vet"]],
  "creme-fraiche": [["creme-fraiche-light", "minder vet"], ["kwark", "mager en eiwitrijk"]],
  "roomkaas": [["roomkaas-light", "minder vet"], ["cottage-cheese", "mager en eiwitrijk"]],
  "ricotta": [["cottage-cheese", "minder vet, meer eiwit"]],
  "mayonaise": [["halvanaise", "ongeveer de helft minder vet"], ["griekse-yoghurt", "als saus of dressing: veel minder vet"]],
  "griekse-yoghurt": [["skyr", "mager en eiwitrijk"], ["kwark", "mager en eiwitrijk"]],
  "volle-melk": [["halfvolle-melk", "minder vet"]],
  "jonge-kaas": [["jonge-kaas-35", "minder vet"]],
  "jong-belegen-kaas": [["jonge-kaas-35", "minder vet"]],
  "belegen-kaas": [["jonge-kaas-35", "minder vet"]],
  "geraspte-kaas": [["geraspte-kaas-30", "minder vet"]],
  "mozzarella": [["mozzarella-light", "minder vet"]],
  "kokosmelk": [["kokosmelk-light", "minder vet"]],
  "witte-rijst": [["zilvervliesrijst", "meer vezels"]],
  "pasta": [["volkoren-pasta", "meer vezels"]],
  "spaghetti": [["volkoren-spaghetti", "meer vezels"]],
  "wraps": [["volkoren-wraps", "meer vezels"]],
  "witbrood": [["volkorenbrood", "meer vezels"]],
  "tarwebrood": [["volkorenbrood", "meer vezels"]],
  "rundergehakt": [["mager-rundergehakt", "minder vet"]],
  "half-om-half-gehakt": [["mager-rundergehakt", "minder vet"]],
  "frisdrank": [["frisdrank-zero", "zonder suiker"], ["bruiswater", "zonder suiker"]],
  "chips": [["popcorn", "minder vet"]],
};
