// Zet een getypt of geplakt boodschappenlijstje om in producten uit de catalogus.
// Voorbeelden die werken: "2x melk", "melk 2", "3 pakken melk", "1 kg aardappelen", "- brood",
// of alles op één regel met komma's: "melk, brood, 2 kaas".

import { PRODUCTS, PRODUCT_BY_ID, STARTER_IDS, preferredAlternative, dietConflicts } from "./catalog.js";

const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

// Veelgebruikte woorden die anders niet (goed) gevonden worden.
const SYNONYMS = {
  melk: "halfvolle-melk", brood: "volkorenbrood", kaas: "jonge-kaas", kaasje: "jonge-kaas",
  kip: "kipfilet", gehakt: "rundergehakt", rijst: "witte-rijst", ei: "eieren", eitjes: "eieren", eiers: "eieren",
  banaan: "bananen", appel: "appels", peer: "peren", tomaat: "tomaten", ui: "uien", uitjes: "uien",
  aardappel: "aardappelen", aardappels: "aardappelen", piepers: "aardappelen", wortel: "wortels", wortelen: "wortels",
  peen: "wortels", boter: "roomboter", margarine: "plantaardige-boter", wcpapier: "wc-papier", "wc papier": "wc-papier",
  "wc-papier": "wc-papier", "toilet papier": "wc-papier", wcrollen: "wc-papier", keukenpapier: "keukenrol",
  afwas: "afwasmiddel", "afwas middel": "afwasmiddel", vaatwas: "vaatwastabletten", "vaatwas tabletten": "vaatwastabletten",
  zeep: "handzeep", sap: "sinaasappelsap", jus: "sinaasappelsap", "jus d'orange": "sinaasappelsap", "jus dorange": "sinaasappelsap",
  cola: "frisdrank", fris: "frisdrank", spa: "bruiswater", "spa rood": "bruiswater", "spa blauw": "water",
  chocola: "chocolade", koek: "ontbijtkoek", hagel: "hagelslag", olie: "olijfolie", vis: "witvis",
  ham: "vleeswaren", beleg: "vleeswaren", vleesbeleg: "vleeswaren", worst: "rookworst", spek: "speklapjes",
  spekjes: "speklapjes", tortilla: "wraps", tortillas: "wraps", wrap: "wraps", mie: "noedels", noodles: "noedels",
  mayo: "mayonaise", meel: "volkoren-meel", bonen: "kidneybonen", erwten: "diepvries-erwten", doperwten: "diepvries-erwten",
  patat: "friet", frietjes: "friet", deo: "deodorant", room: "slagroom", kruiden: "verse-kruiden",
  bessen: "blauwe-bessen", aardbei: "aardbeien", citroen: "citroenen", sinaasappel: "sinaasappels",
  mandarijn: "mandarijnen", druif: "druiven", champignon: "champignons", paprikas: "paprika", "paprika's": "paprika",
  komkommers: "komkommer", courgettes: "courgette", avocados: "avocado", "avocado's": "avocado",
  yoghurtje: "yoghurt", pindakaas: "pindakaas", koffie: "koffie", pads: "koffiepads", koffiecups: "koffiepads",
  vuilniszak: "vuilniszakken", vuilniszakjes: "vuilniszakken", groente: "diepvries-groente", fruit: "appels",
  sla: "sla", salade: "sla", vegagehakt: "vega-gehakt", "vega gehakt": "vega-gehakt", "vegetarisch gehakt": "vega-gehakt",
  "vega kip": "vega-kipstukjes", water: "water", bier: "bier", wijn: "wijn", pizza: "pizza", ijs: "ijs",
};

const COUNT_UNITS = "x|×|st|st\\.|stuk|stuks|pak|pakken|pakje|pakjes|zak|zakken|zakje|zakjes|fles|flessen|blik|blikken|" +
  "bakje|bakjes|pot|potten|potje|potjes|rol|rollen|doos|dozen|bos|bosje|bosjes|netje|net|keer|tros|trossen|krop|kroppen";
const MEASURE_UNITS = "kg|kilo|g|gr|gram|l|liter|ltr|ml|cl|dl|pond";

function parseQuantity(raw) {
  let s = raw.trim().replace(/^[-*•·–—>]+\s*/, "").replace(/\s+/g, " ");
  let qty = 1;
  let m;
  // "2x melk", "3 pakken melk", "1 kg aardappelen"
  if ((m = s.match(new RegExp(`^(\\d+)\\s*(${COUNT_UNITS})?\\.?\\s+(.+)$`, "i")))) {
    qty = Number(m[1]);
    s = m[3];
    const measure = s.match(new RegExp(`^(${MEASURE_UNITS})\\.?\\s+(.+)$`, "i"));
    if (measure) { s = measure[2]; qty = 1; }
  } else if ((m = s.match(new RegExp(`^\\d+[,.]?\\d*\\s*(${MEASURE_UNITS})\\.?\\s+(.+)$`, "i")))) {
    s = m[2]; // "1,5 kg aardappelen"
  } else if ((m = s.match(/^(.+?)\s*[(x×]?\s*(\d+)\s*[x×)]?$/i))) {
    // "melk 2", "melk x2", "melk 2x", "melk (2)"
    s = m[1];
    qty = Number(m[2]);
  }
  s = s.replace(/[.:!]+$/, "").trim();
  return { name: s, qty: Math.max(1, Math.min(20, qty || 1)) };
}

function candidates(name) {
  const n = norm(name);
  const out = [n];
  if (n.endsWith("en")) out.push(n.slice(0, -2));
  if (n.endsWith("s")) out.push(n.slice(0, -1));
  out.push(n + "en", n + "s");
  return [...new Set(out)];
}

function bestMatch(name, diets) {
  for (const c of candidates(name)) {
    if (SYNONYMS[c]) return PRODUCT_BY_ID[SYNONYMS[c]];
    const exact = PRODUCTS.find((p) => norm(p.name) === c || p.id === c);
    if (exact) return exact;
  }
  const words = norm(name).split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  let best = null;
  let bestScore = -Infinity;
  for (const p of PRODUCTS) {
    const pname = norm(p.name);
    const hay = `${pname} ${p.id} ${p.tags.join(" ")}`;
    if (!words.every((w) => hay.includes(w) || candidates(w).some((c) => hay.includes(c)))) continue;
    let score = 0;
    if (pname.startsWith(words[0])) score += 3;
    if (pname.split(/[\s-]+/).some((w) => words.includes(w))) score += 2;
    if (STARTER_IDS.includes(p.id)) score += 1;
    if (dietConflicts(p, diets).length) score -= 2;
    if (p.tags.includes("glutenvrij") && pname.includes("glutenvrij") && !diets.includes("glutenvrij")) score -= 2;
    score -= pname.length / 100; // kortere, algemenere naam bij gelijke stand
    if (score > bestScore) { best = p; bestScore = score; }
  }
  return best;
}

// Geeft [{ line, name, qty, id | null }] terug. id is null als er niets passends is gevonden.
export function parseShoppingText(text, diets = []) {
  const lines = text
    .split(/\r?\n/)
    .flatMap((l) => l.split(/[,;]/))
    .map((l) => l.trim())
    .filter((l) => l && !/^(boodschappen(lijst|lijstje)?|lijst(je)?)\s*:?$/i.test(l));
  return lines.map((line) => {
    const { name, qty } = parseQuantity(line);
    let product = bestMatch(name, diets);
    if (product) {
      const alt = preferredAlternative(product, diets);
      if (alt) product = alt;
    }
    return { line, name, qty, id: product ? product.id : null };
  });
}
