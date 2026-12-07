// Recepten: een paar standaardrecepten en de logica "hebben we dit al in huis?".
// Ingrediënten verwijzen naar producten uit catalog.js (of eigen producten).
// qty = aantal verpakkingen om te kopen; amount = hoeveelheid voor het recept (alleen ter info).

import { PRODUCT_BY_ID, preferredAlternative } from "./catalog.js";

const I = (id, amount = "", qty = 1) => ({ id, amount, qty });

export const STANDARD_RECIPES = [
  {
    id: "std:bolognese", name: "Spaghetti bolognese", servings: 4,
    ingredients: [I("spaghetti", "400 g"), I("rundergehakt", "400 g"), I("passata", "500 g"), I("uien", "1 stuk"),
      I("knoflook", "2 tenen"), I("wortels", "2 stuks"), I("geraspte-kaas", "naar smaak"), I("olijfolie", "scheutje")],
    instructions: "Fruit ui, knoflook en geraspte wortel in olie. Bak het gehakt rul, voeg passata toe en laat 20 minuten zachtjes pruttelen. Kook de spaghetti en serveer met kaas.",
  },
  {
    id: "std:pesto", name: "Pasta pesto met tomaat en mozzarella", servings: 4,
    ingredients: [I("pasta", "400 g"), I("pesto", "1 pot"), I("cherrytomaten", "250 g"), I("rucola", "1 zak"), I("mozzarella", "2 bollen", 2)],
    instructions: "Kook de pasta. Meng met pesto, gehalveerde tomaatjes, rucola en stukjes mozzarella.",
  },
  {
    id: "std:curry", name: "Kikkererwtencurry met spinazie", servings: 4,
    ingredients: [I("kikkererwten", "2 blikken", 2), I("kokosmelk", "1 blik"), I("currypasta", "2 el"), I("spinazie", "300 g"),
      I("uien", "1 stuk"), I("knoflook", "2 tenen"), I("gemberwortel", "stukje"), I("basmatirijst", "300 g")],
    instructions: "Fruit ui, knoflook en gember. Bak de currypasta kort mee, voeg kokosmelk en kikkererwten toe. Laat 10 minuten koken, roer de spinazie erdoor. Serveer met rijst.",
  },
  {
    id: "std:stamppot", name: "Spinaziestamppot met rookworst", servings: 4,
    ingredients: [I("aardappelen", "1 kg"), I("spinazie", "300 g"), I("rookworst", "1 stuk"), I("halfvolle-melk", "scheut"), I("roomboter", "klontje")],
    instructions: "Kook de aardappelen gaar, stamp met melk en boter. Roer de rauwe spinazie erdoor. Verwarm de rookworst en serveer erbij.",
  },
  {
    id: "std:wraps", name: "Wraps met kip en groente", servings: 4,
    ingredients: [I("wraps", "8 stuks"), I("kipfilet", "400 g"), I("paprika", "2 stuks"), I("sla", "halve krop"), I("mais", "1 blik"), I("geraspte-kaas", "handje")],
    instructions: "Bak de kip in reepjes met de paprika. Vul de wraps met sla, kip, maïs en kaas.",
  },
  {
    id: "std:shakshuka", name: "Shakshuka", servings: 2,
    ingredients: [I("eieren", "4 stuks"), I("tomatenblokjes", "1 blik"), I("paprika", "1 stuk"), I("uien", "1 stuk"), I("knoflook", "1 teen"), I("feta", "halve"), I("volkorenbrood", "erbij")],
    instructions: "Fruit ui, paprika en knoflook. Voeg tomaten toe en laat inkoken. Maak kuiltjes, breek de eieren erin en laat met deksel garen. Verkruimel feta erover.",
  },
  {
    id: "std:tomatensoep", name: "Tomatensoep", servings: 4,
    ingredients: [I("tomatenblokjes", "2 blikken", 2), I("uien", "1 stuk"), I("knoflook", "1 teen"), I("wortels", "1 stuk"), I("bouillon", "1 blokje"), I("kookroom", "scheut")],
    instructions: "Fruit ui, knoflook en wortel. Voeg tomaten, bouillon en 500 ml water toe. Kook 15 minuten, pureer en maak af met room.",
  },
  {
    id: "std:zalm", name: "Zalm met rijst en broccoli", servings: 2,
    ingredients: [I("zalm", "2 moten"), I("zilvervliesrijst", "150 g"), I("broccoli", "1 stuk"), I("citroenen", "half"), I("sojasaus", "scheutje")],
    instructions: "Kook de rijst en de broccoli. Bak de zalm 3 minuten per kant. Besprenkel met citroen en sojasaus.",
  },
  {
    id: "std:ontbijt", name: "Yoghurt met fruit en muesli", servings: 2,
    ingredients: [I("griekse-yoghurt", "300 g"), I("blauwe-bessen", "1 bakje"), I("bananen", "1 stuk"), I("muesli", "handje"), I("honing", "lepel")],
    instructions: "Schep yoghurt in kommen, verdeel fruit en muesli erover en maak af met honing.",
  },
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
