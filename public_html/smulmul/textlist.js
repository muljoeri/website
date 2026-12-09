// Zet een getypt of geplakt boodschappenlijstje om in producten uit de catalogus.
// Voorbeelden die werken: "2x melk", "melk 2", "3 pakken melk", "1 kg aardappelen", "- brood",
// of alles op één regel met komma's: "melk, brood, 2 kaas".
// Ook afvinklijstjes zoals "🥛 Zuivel ☐ Eieren ☐ Kaas – jong belegen ☐ Feta" worden opgesplitst:
// hokjes scheiden producten, een emoji begint een kopje, tekst na " – " is uitleg.

import { PRODUCTS, PRODUCT_BY_ID, STARTER_IDS, preferredAlternative, dietConflicts } from "./catalog.js";

const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

// Veelgebruikte woorden die anders niet (goed) gevonden worden.
const SYNONYMS = {
  melk: "halfvolle-melk", brood: "volkorenbrood", kaas: "jonge-kaas", kaasje: "jonge-kaas",
  kip: "kipfilet", gehakt: "rundergehakt", rijst: "witte-rijst", ei: "eieren", eitjes: "eieren", eiers: "eieren",
  banaan: "bananen", appel: "appels", peer: "peren", tomaat: "tomaten", trostomaten: "tomaten", bloemenhoning: "honing", conference: "peren", doyenne: "peren", trostomaat: "tomaten", roma: "tomaten", ui: "uien", uitjes: "uien",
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
  "vega kip": "vega-kipstukjes", "plantaardige melk": "haverdrink", havermelk: "haverdrink", sojamelk: "sojadrink",
  "plantaardige yoghurt": "soja-yoghurt", "parmezaanse kaas": "parmezaan", parmezaan: "parmezaan", parmigiano: "parmezaan",
  "eiwitrijke yoghurt": "skyr", "eiwit yoghurt": "skyr", "proteine yoghurt": "skyr", zuurdesem: "zuurdesembrood",
  pita: "pitabroodjes", pitabrood: "pitabroodjes", naanbrood: "naan", kiwi: "kiwi", limoen: "limoenen",
  "vega smeerworst": "vega-smeerworst", smeerworst: "vega-smeerworst", "vegetarische balletjes": "vega-balletjes",
  "vega balletjes": "vega-balletjes", "vegetarische burgers": "vega-burgers", "vega burgers": "vega-burgers",
  tamari: "sojasaus", tahini: "tahin", bouillonblokjes: "bouillon", groentebouillonblokjes: "bouillon",
  groentebouillon: "bouillon", cottage: "cottage-cheese", "huttenkase": "cottage-cheese", amandel: "amandeldrink", amandelmelk: "amandeldrink",
  "jong belegen": "jong-belegen-kaas", "jong belegen kaas": "jong-belegen-kaas", "griekse yoghurt": "griekse-yoghurt", water: "water", bier: "bier", wijn: "wijn", pizza: "pizza", ijs: "ijs",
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
  const n = norm(name).replace(/['’]s$/, "s");
  const out = [n];
  if (n.endsWith("en")) out.push(n.slice(0, -2));
  if (n.endsWith("s")) out.push(n.slice(0, -1));
  out.push(n + "en", n + "s");
  return [...new Set(out)];
}

// Exacte treffer (naam, id of synoniem), zonder te gokken. Voor het opnieuw koppelen van eigen producten.
export function matchCatalogExact(name) {
  return exactMatch(String(name || "").trim());
}

function exactMatch(name) {
  for (const c of candidates(name)) {
    if (SYNONYMS[c]) return PRODUCT_BY_ID[SYNONYMS[c]];
    const exact = PRODUCTS.find((p) => norm(p.name) === c || p.id === c);
    if (exact) return exact;
  }
  return null;
}

// Vulwoorden die niets zeggen over het product: "goede olijfolie", "lekkere kaas".
const FILLER = /^(goede|lekkere|verse|wat|een paar|beetje|evt\.?|eventueel)\s+(?=\S)/i;

// "Muesli / granola", "Naan of pitabroodjes" -> eerste keuze eerst, dan de rest.
// "Volkoren- of zuurdesembrood" -> "volkorenbrood", dan "zuurdesembrood".
function alternatives(name) {
  const opts = name.split(/\s+of\s+|\s*\/\s*/i).map((o) => o.replace(FILLER, "").trim()).filter(Boolean);
  const out = [];
  opts.forEach((o, i) => {
    if (/-$/.test(o) && opts[i + 1]) {
      const stem = o.slice(0, -1);
      const next = opts[i + 1];
      for (let k = 3; k < next.length; k++) {
        const compound = stem + next.slice(-k);
        if (exactMatch(compound)) { out.push(compound); break; }
      }
    } else out.push(o);
  });
  return out.length ? out : [name];
}

function bestMatch(name, diets) {
  const exact = exactMatch(name);
  if (exact) return exact;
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

const CHECKBOX = /[☐☑☒□▢◻◼▪◦•✓✔✅]|\[\s*[xX✓]?\s*\]/gu;
const EMOJI = /\p{Extended_Pictographic}/u;
const EMOJI_ALL = /[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D]/gu;
const MAX_NAME = 60;

function isHeading(s) {
  return /:\s*$/.test(s) || /^(boodschappen(lijst|lijstje)?|lijst(je)?)\s*:?$/i.test(s);
}

// Hakt geplakte tekst in losse productregels.
function splitItems(text) {
  const checklist = CHECKBOX.test(text);
  CHECKBOX.lastIndex = 0;
  const out = [];
  for (const rawLine of text.split(/\r?\n/)) {
    for (let seg of rawLine.split(CHECKBOX)) {
      seg = seg.trim();
      const e = seg.search(EMOJI);
      if (e >= 0) {
        const after = seg.slice(e).replace(EMOJI_ALL, "").trim();
        // Bij een afvinklijst is tekst na een emoji altijd een kopje ("🥛 Zuivel & vervangers").
        // Zonder hokjes alleen als het er als kopje uitziet; anders is het een product ("🥛 melk").
        const heading = checklist || isHeading(after) || / & /.test(after);
        seg = (seg.slice(0, e) + (heading ? "" : " " + after)).replace(EMOJI_ALL, "").trim();
      }
      if (!seg || isHeading(seg)) continue;
      // "(Plantaardige) melk" -> "Plantaardige melk"; "Kaas (jong belegen)" -> "Kaas"
      seg = seg.replace(/^\(([^)]*)\)\s*/, "$1 ").replace(/\([^)]*\)?/g, " ").replace(/[()]/g, " ");
      // Uitleg na een gedachtestreepje weglaten: "Yoghurt – Grieks, plantaardig of volle yoghurt"
      const [main, ...rest] = seg.split(/\s[–—-]\s|\s[–—]|[–—]\s|:\s/);
      // Eerste optie uit de uitleg als hint: "Kaas – jong belegen" -> probeer "jong belegen kaas"
      const first = rest.join(" ").split(/[,;]|\sof\s/)[0].trim();
      const hint = first && first.split(/\s+/).length <= 2 && !/-$/.test(first) ? first : "";
      for (let part of main.split(/[,;]/)) {
        part = part.replace(/\s+/g, " ").trim();
        if (!part || !/\p{L}/u.test(part)) continue;
        out.push({ line: part.length > MAX_NAME ? part.slice(0, MAX_NAME).replace(/\s\S*$/, "") : part, hint });
      }
    }
  }
  return out;
}

// Geeft [{ line, name, qty, id | null }] terug. id is null als er niets passends is gevonden.
export function parseShoppingText(text, diets = []) {
  return splitItems(text).map(({ line, hint }) => {
    const { name, qty } = parseQuantity(line);
    let product = null;
    for (const opt of alternatives(name)) {
      product = (hint && bestMatch(`${hint} ${opt}`, diets)) || bestMatch(opt, diets);
      if (product) break;
    }
    if (product) {
      const alt = preferredAlternative(product, diets);
      if (alt) product = alt;
    }
    return { line, name, qty, id: product ? product.id : null };
  });
}

// Woorden in winkelnamen die niets zeggen over welk product het is ("AH Biologisch Komkommer").
const STORE_NOISE = new Set(["ah", "jumbo", "plus", "picnic", "biologisch", "biologische", "bio", "terra", "excellent",
  "basic", "gwoon", "huismerk", "eetrijp", "vers", "verse", "de", "het", "een", "en", "met", "mix", "voordeelverpakking",
  // verpakking en vorm zeggen ook niet welk product het is ("Bananen tros", "Conference bak")
  "tros", "zak", "zakje", "bak", "bakje", "pak", "pakje", "net", "doos", "pot", "potje", "fles", "blik", "schaal",
  "bos", "bosje", "stuk", "stuks", "los", "vloeibaar", "vlokken", "reep", "plakken", "blok", "rol", "rollen"]);

const ADJECTIVES = new Set(["volkoren", "halfvolle", "volle", "magere", "griekse", "plantaardige", "plantaardig", "vegetarische",
  "vega", "vegan", "ongezoet", "naturel", "light", "jong", "jonge", "belegen", "extra", "lang", "lekker", "grove", "fijne",
  "pure", "puur", "mild", "witte", "zwarte", "rode", "groene", "gele", "zoete", "zure", "gezouten", "ongezouten",
  "gerookte", "geraspte", "gesneden", "verse", "hele", "heel", "kleine", "grote", "mini", "vrije", "uitloop", "nederlandse"]);

// Catalogusproduct bij een productnaam van een winkel, of null. Probeert eerst de langste
// aaneengesloten woordreeks, zodat "Campina halfvolle melk" op halfvolle melk uitkomt.
export function matchStoreProduct(name) {
  const words = norm(String(name || "")).replace(/[^a-z0-9\s-]/g, " ").split(/\s+/)
    .filter((w) => w && !STORE_NOISE.has(w) && !/^\d/.test(w));
  // 1. Meerdere woorden die samen een product zijn ("halfvolle melk", "volkoren heel").
  for (let len = Math.min(words.length, 5); len > 1; len--) {
    for (let start = 0; start + len <= words.length; start++) {
      const m = bestMatch(words.slice(start, start + len).join(" "), []);
      if (m) return m;
    }
  }
  // 2. Het eerste echte productwoord, na merknamen en bijvoeglijke naamwoorden:
  //    "Griekse feta" -> feta, "Naanbrood volkoren knoflook" -> naanbrood.
  for (let i = 0; i < words.length; i++) {
    if (ADJECTIVES.has(words[i])) continue;
    const m = bestMatch(words[i], []);
    if (!m) continue;
    // Een bijvoeglijk naamwoord ervoor kan het preciezer maken: volkoren + pasta -> volkoren pasta.
    const adj = words.slice(0, i).filter((w) => ADJECTIVES.has(w));
    const base = norm(m.name).replace(/\(.*?\)/g, " ").replace(/\s+/g, " ").trim();
    for (const a of adj) {
      const better = bestMatch(`${a} ${base}`, []) || bestMatch(`${a} ${m.id.replace(/-/g, " ")}`, []);
      if (better && better.id !== m.id) return better;
    }
    return m;
  }
  return null;
}
