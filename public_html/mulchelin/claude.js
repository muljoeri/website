// Alles wat Mulchelin aan Claude vraagt: recepten lezen (link, tekst, foto), nieuwe ideeën,
// een gerecht maken van een paar ingrediënten, een recept aanpassen en echte recepten zoeken.
// De API-sleutel staat alleen lokaal in deze browser (localStorage) en gaat rechtstreeks naar Anthropic.

import { TAG_IDS } from "./recipes.js";

const MODEL = "claude-opus-5-5";
// Recepten zoeken op sites is vooral overnemen en samenvatten: het snelle, goedkope model.
const SEARCH_MODEL = "claude-haiku-5-5";

// Huisregel van dit huishouden: geldt voor elk gerecht dat Claude bedenkt of aanpast.
export const HOUSE_RULE =
  "Huisregel voor elk gerecht: vooral groente en een eiwitbron (vis, kip, mager vlees, ei, peulvruchten, tofu, of zuivel zoals " +
  "kwark, feta of halloumi), met maar een beetje koolhydraten (aardappel, pasta, rijst, brood, couscous, noedels). Groente is het " +
  "grootste deel van het bord: reken op minstens 150 tot 200 g groente per persoon bij een diner, en hooguit zo'n 60 g droge pasta " +
  "of rijst of 150 g aardappel per persoon. Een tussendoortje is groente of fruit met een eiwitbron, zonder koek, snoep of chips.";

let AnthropicCtor = null;
async function client(apiKey) {
  if (!AnthropicCtor) AnthropicCtor = (await import("https://esm.sh/@anthropic-ai/sdk")).default;
  return new AnthropicCtor({ apiKey, dangerouslyAllowBrowser: true });
}

// Elke vraag gaat als stream: zo blijven er gegevens binnenkomen en verbreekt een telefoon de verbinding niet.
async function send(c, params) {
  try {
    return await c.beta.messages.stream(params).finalMessage();
  } catch (e) {
    if (e?.status) throw e;
    const err = new Error("De verbinding met Claude viel weg. Houd de app open en probeer het nog eens.");
    err.connection = true;
    throw err;
  }
}

// Het laatste tekstblok met geldige JSON (ervoor kan nog een korte toelichting staan).
function lastJson(response) {
  for (const t of response.content.filter((b) => b.type === "text").map((b) => b.text).reverse()) {
    try { return JSON.parse(t); } catch { /* volgende proberen */ }
  }
  return null;
}

// Een server-tool (web_fetch, web_search) kan pauzeren: stuur het antwoord dan terug om verder te gaan.
async function runWithTools(c, params, rounds = 5) {
  const messages = [...params.messages];
  let response;
  let container;
  const all = [];
  for (let i = 0; i < rounds; i++) {
    response = await send(c, { ...params, messages, ...(container ? { container } : {}) });
    all.push(...response.content);
    if (response.container?.id) container = response.container.id;
    if (response.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: response.content });
  }
  response.allContent = all; // alles uit alle rondes, ook zoek- en ophaalresultaten van eerdere rondes
  return response;
}

/* ---------- Vorm van een recept ---------- */

const INGREDIENTS = {
  type: "array",
  items: {
    type: "object",
    properties: {
      amount: { type: "string", description: "hoeveelheid, bijv. '400 g', '2 tenen', '1 blik', 'naar smaak'; lege string als er geen is" },
      name: { type: "string", description: "het ingrediënt, kort en in kleine letters, bijv. 'kikkererwten' of 'rode paprika'" },
    },
    required: ["amount", "name"],
    additionalProperties: false,
  },
};

const RECIPE_PROPS = {
  name: { type: "string", description: "naam van het gerecht in het Nederlands" },
  servings: { type: "integer", description: "aantal personen" },
  minutes: { type: "integer", description: "totale bereidingstijd in minuten, 0 als onbekend" },
  meal: { type: "string", enum: ["avond", "lunch", "tussendoor"], description: "diner (avond), lunch of tussendoortje" },
  tags: { type: "array", items: { type: "string", enum: TAG_IDS } },
  ingredients: INGREDIENTS,
  steps: { type: "array", items: { type: "string" }, description: "bereiding in 3 tot 8 korte stappen, in het Nederlands" },
};
const RECIPE_KEYS = Object.keys(RECIPE_PROPS);
const RECIPE = { type: "object", properties: RECIPE_PROPS, required: RECIPE_KEYS, additionalProperties: false };

const FORMAT_TEXT =
  "Schrijf alles in het Nederlands. Hoeveelheden in gram, milliliter, stuks of lepels (reken cups en ounces om). " +
  "Laat water, zout en peper weg. Kies tags die echt bij het gerecht passen (vis, kip, vlees of vega altijd invullen).";

function profileText({ household = 2, diets = [], likes = [], dislikes = [], avoidIngredients = [], notes = [] } = {}) {
  return [
    `Huishouden: ${household} personen.`,
    diets.length ? `Voedingswensen: ${diets.join(", ")}. Alles moet daarbij passen.` : "",
    likes.length ? `Ze houden van: ${likes.join(", ")}.` : "",
    dislikes.length ? `Minder enthousiast over: ${dislikes.join(", ")}.` : "",
    avoidIngredients.length ? `Gebruik deze ingrediënten niet: ${avoidIngredients.join(", ")}.` : "",
    notes.length ? `Andere wensen van het huishouden: ${notes.join("; ")}.` : "",
  ].filter(Boolean).join("\n");
}

/* ---------- Recept lezen: link, geplakte tekst of foto's ---------- */

const EXTRACT = {
  type: "object",
  properties: {
    ...RECIPE_PROPS,
    image_url: { type: "string", description: "adres van de hoofdfoto van het recept op de pagina (og:image), of lege string" },
    fits_house_rule: { type: "boolean", description: "past het recept bij de huisregel" },
    advice: { type: "string", description: "als het niet past: één korte zin hoe het wel past (bijv. 'Neem de helft van de pasta en voeg een salade toe'); anders lege string" },
  },
  required: [...RECIPE_KEYS, "image_url", "fits_house_rule", "advice"],
  additionalProperties: false,
};

// Bij foto's (bijvoorbeeld uit een kookboek) ook: waar staat de foto van het gerecht?
const PCT = { type: "number", description: "percentage van de breedte of hoogte van de foto, 0 tot 100" };
const EXTRACT_PHOTO = {
  ...EXTRACT,
  properties: {
    ...EXTRACT.properties,
    dish_photo: {
      type: "object",
      description: "waar op de foto's een afbeelding van het bereide gerecht staat (niet de tekst, niet de ingrediënten los)",
      properties: {
        photo: { type: "integer", description: "nummer van de foto (1 is de eerste); 0 als er geen afbeelding van het gerecht op staat" },
        left: PCT, top: PCT, right: PCT, bottom: PCT,
      },
      required: ["photo", "left", "top", "right", "bottom"],
      additionalProperties: false,
    },
  },
  required: [...EXTRACT.required, "dish_photo"],
};

const CONCISE =
  "Houd het beknopt, zoals de app het laat zien: korte namen bij de ingrediënten, en de bereiding in hoogstens 6 korte stappen " +
  "van één of twee zinnen. Laat inleidingen, verhaaltjes, varianten en tips weg.";

export async function extractRecipe(apiKey, { url = "", text = "", images = [] }) {
  const c = await client(apiKey);
  const photos = images.length > 0;
  const content = [
    ...images.map((img) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: img.base64 } })),
    {
      type: "text",
      text:
        (url
          ? `Haal met de web_fetch-tool deze receptpagina op: ${url}\nGebruik alleen het recept op die pagina, niet reacties of andere ` +
            "recepten. Lukt het ophalen niet, of staat er geen recept op, geef dan een lege lijst ingrediënten terug.\n\n"
          : photos
            ? `Haal het recept uit ${images.length > 1 ? `deze ${images.length} foto's` : "deze foto"} (bijvoorbeeld van een kookboek) en/of de tekst hieronder. ` +
              "Staan er meer recepten op, neem dan het recept dat het meeste ruimte krijgt. Geef ook aan waar een afbeelding van het " +
              "bereide gerecht staat: het nummer van de foto en de randen als percentage (links, boven, rechts, onder), zo krap " +
              "mogelijk om de afbeelding heen, zonder tekst. Geen afbeelding van het gerecht? Geef dan foto 0.\n\n"
            : "Haal het recept uit de tekst hieronder.\n\n") +
        "Neem het recept over zoals het is (vertaal als dat nodig is) en vat de bereiding samen in eigen woorden. " +
        CONCISE + " " + FORMAT_TEXT + "\nBeoordeel daarna of het past bij deze huisregel en geef zo nodig één kort advies:\n" + HOUSE_RULE +
        (text ? `\n\nRecepttekst:\n${text}` : ""),
    },
  ];
  const response = await runWithTools(c, {
    model: MODEL,
    max_tokens: 16000,
    ...(url ? { tools: [{ type: "web_fetch_20260318", name: "web_fetch", max_uses: 3 }] } : {}),
    output_config: { effort: "medium", format: { type: "json_schema", schema: photos ? EXTRACT_PHOTO : EXTRACT } },
    messages: [{ role: "user", content }],
  });
  if (response.stop_reason === "refusal") throw new Error("Dit recept kon niet worden gelezen.");
  if (response.stop_reason === "pause_turn") throw new Error("Het ophalen duurde te lang. Probeer het nog een keer.");
  const fetchFailed = response.content.some((b) => b.type === "web_fetch_tool_result" && /error/.test(b.content?.type || ""));
  const recipe = lastJson(response);
  if (!recipe) throw new Error("Geen antwoord ontvangen.");
  if (!recipe.ingredients?.length) {
    throw new Error(url && fetchFailed
      ? "Deze website kon niet worden geopend. Kopieer de tekst van het recept en plak die hieronder."
      : "Hier is geen recept gevonden. Kopieer de tekst van het recept en plak die hieronder.");
  }
  return recipe;
}

const MEAL_TEXT = { avond: "diners", lunch: "lunchgerechten", tussendoor: "tussendoortjes" };


/* ---------- Eigen gerecht van een paar ingrediënten (bijvoorbeeld een aanbieding) ---------- */

export async function recipeFromIngredients(apiKey, { ingredients, meal = "avond", wish = "", ...profile }) {
  const c = await client(apiKey);
  const response = await send(c, {
    model: MODEL,
    max_tokens: 8000,
    output_config: { effort: "low", format: { type: "json_schema", schema: RECIPE } },
    messages: [{
      role: "user",
      content:
        `Maak één ${meal === "lunch" ? "lunchgerecht" : meal === "tussendoor" ? "tussendoortje" : "diner"} rond deze ingrediënten ` +
        `(bijvoorbeeld een aanbieding die ze tegenkwamen): ${ingredients}.\n` +
        "Gebruik ze allemaal als hoofdingrediënt en vul aan met gewone ingrediënten uit een Nederlandse supermarkt.\n" +
        (wish ? `Extra wens: ${wish}\n` : "") + profileText(profile) + "\n" + HOUSE_RULE + "\n" + FORMAT_TEXT,
    }],
  });
  if (response.stop_reason === "refusal") throw new Error("Claude kon hier geen gerecht van maken.");
  const r = lastJson(response);
  if (!r?.ingredients?.length) throw new Error("Geen bruikbaar antwoord ontvangen.");
  return r;
}

/* ---------- Recept aanpassen ("vervang de room door kokosmelk") ---------- */

const REVISE = {
  type: "object",
  properties: {
    changed: { type: "boolean", description: "true als het recept is aangepast; false bij alleen een vraag of als er niets te veranderen viel" },
    reply: { type: "string", description: "kort antwoord aan de gebruiker in het Nederlands: wat je hebt veranderd, of het antwoord op de vraag" },
    recipe: RECIPE,
  },
  required: ["changed", "reply", "recipe"],
  additionalProperties: false,
};

export async function reviseRecipe(apiKey, { recipe, instruction, ...profile }) {
  const c = await client(apiKey);
  const current = {
    name: recipe.name, servings: recipe.servings, minutes: recipe.minutes || 0, meal: recipe.meal || "avond", tags: recipe.tags || [],
    ingredients: recipe.ingredients.map((i) => ({ amount: i.amount || "", name: i.name })), steps: recipe.steps || [],
  };
  const response = await send(c, {
    model: MODEL,
    max_tokens: 8000,
    output_config: { effort: "low", format: { type: "json_schema", schema: REVISE } },
    messages: [{
      role: "user",
      content:
        "Dit is een recept uit onze receptenapp. Pas het aan volgens wat ik zeg (ik spreek het vaak in, dus het kan wat rommelig " +
        "zijn). Verander alleen wat ik vraag en wat daardoor logisch mee moet veranderen (hoeveelheden, bereiding, naam, tags). " +
        "Houd de rest precies gelijk. Is het een vraag in plaats van een wijziging, beantwoord hem dan in reply, zet changed op false " +
        "en geef het recept ongewijzigd terug.\n" +
        profileText(profile) + "\n" + HOUSE_RULE + " Vraag ik iets dat daar niet bij past, doe het dan toch, en zeg het kort in reply.\n" +
        FORMAT_TEXT + "\n\nRecept:\n" + JSON.stringify(current) + "\n\nWat ik wil: " + instruction,
    }],
  });
  if (response.stop_reason === "refusal") throw new Error("Claude kon dit recept niet aanpassen.");
  const out = lastJson(response);
  if (!out?.recipe?.ingredients?.length) throw new Error("Geen bruikbaar antwoord ontvangen.");
  return out;
}

/* ---------- Echte recepten zoeken op receptensites ---------- */

// In twee stappen, zodat het sneller gaat:
// 1. één zoekronde levert een handvol receptpagina's op (alleen adressen en titels);
// 2. die pagina's worden tegelijk geopend en uitgelezen, elk door een eigen vraag aan Claude.
const CANDIDATES = {
  type: "object",
  properties: {
    candidates: {
      type: "array",
      items: {
        type: "object",
        properties: {
          url: { type: "string", description: "exact adres van een receptpagina uit de zoekresultaten" },
          title: { type: "string" },
          source: { type: "string", description: "naam van de site, bijv. Allerhande" },
        },
        required: ["url", "title", "source"],
        additionalProperties: false,
      },
    },
  },
  required: ["candidates"],
  additionalProperties: false,
};

const urlKey = (u) => String(u || "").trim().replace(/[?#].*$/, "").replace(/\/$/, "").toLowerCase();
function urlsIn(blocks) {
  const seen = new Set();
  for (const b of blocks) {
    if (!/_tool_result$/.test(b.type || "")) continue;
    for (const m of JSON.stringify(b).matchAll(/https?:\/\/[^\s"'\\<>]+/g)) seen.add(urlKey(m[0]));
  }
  return seen;
}

// Sommige sites weigeren Claude. De API weigert dan de hele vraag en noemt die sites; die slaan we
// voortaan over (onthouden op dit apparaat) en we proberen het meteen opnieuw zonder.
const BLOCKED_KEY = "mulchelin-geweigerde-sites";
const blockedDomains = () => { try { return JSON.parse(localStorage.getItem(BLOCKED_KEY)) || []; } catch { return []; } };
const usable = (domains) => domains.filter((d) => !blockedDomains().includes(d));
function refusedDomains(e) {
  const m = String(e?.message || "").match(/not accessible to our user agent:\s*\[([^\]]*)\]/i);
  return m ? [...m[1].matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1].toLowerCase()) : [];
}
async function withDomains(domains, call) {
  let list = usable(domains);
  for (let attempt = 0; attempt < 3; attempt++) {
    if (!list.length) throw new Error("Geen van de receptensites is nu te doorzoeken. Kies andere sites bij Instellingen.");
    try {
      return await call(list);
    } catch (e) {
      const refused = refusedDomains(e);
      if (!refused.length) throw e;
      localStorage.setItem(BLOCKED_KEY, JSON.stringify([...new Set([...blockedDomains(), ...refused])]));
      list = list.filter((d) => !refused.includes(d));
    }
  }
  throw new Error("Het zoeken lukte niet. Probeer het nog eens.");
}

// Wacht niet langer dan ms; een trage pagina wordt dan overgeslagen.
const within = (promise, ms) => Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error("te traag")), ms))]);

async function readRecipePage(c, url, domains) {
  const response = await withDomains(domains, (allowed) => runWithTools(c, {
    model: SEARCH_MODEL,
    max_tokens: 6000,
    tools: [{ type: "web_fetch_20260318", name: "web_fetch", allowed_domains: allowed, max_uses: 1 }],
    output_config: { effort: "low", format: { type: "json_schema", schema: EXTRACT } },
    messages: [{
      role: "user",
      content:
        `Haal met web_fetch deze receptpagina op: ${url}\nGebruik alleen het recept op die pagina. Lukt het ophalen niet, of staat er ` +
        "geen recept op, geef dan een lege lijst ingrediënten terug. Vat de bereiding samen in eigen woorden. " + FORMAT_TEXT +
        "\nBeoordeel of het past bij deze huisregel:\n" + HOUSE_RULE,
    }],
  }, 3));
  const r = lastJson(response);
  return r?.ingredients?.length ? r : null; // past het niet helemaal, dan komt het erin met een advies
}

export async function findOnlineRecipes(apiKey, { meal, count = 6, sites = [], extraSites = [], avoid = [], ...profile }) {
  const own = sites.map((x) => x.domain);
  const extra = extraSites.filter((x) => !own.includes(x.domain));
  const domains = [...own, ...extra.map((x) => x.domain)];
  if (!domains.length) throw new Error("Kies eerst je receptensites bij Instellingen.");
  const list = (xs) => xs.map((x) => `${x.name} (${x.domain})`).join(", ");
  const c = await client(apiKey);
  let searched = domains;
  const search = await withDomains(domains, (allowed) => { searched = allowed; return runWithTools(c, {
    model: SEARCH_MODEL,
    max_tokens: 5000,
    tools: [{ type: "web_search_20260318", name: "web_search", allowed_domains: allowed, max_uses: 4 }],
    output_config: { effort: "low", format: { type: "json_schema", schema: CANDIDATES } },
    messages: [{
      role: "user",
      content:
        `Zoek met web_search ${count + 4} echte ${MEAL_TEXT[meal] || "gerechten"}.\n` +
        (own.length ? `Begin op hun favoriete sites: ${list(sites)}.\n` : "") +
        (extra.length ? `${own.length ? "Vind je daar te weinig, zoek dan verder op" : "Zoek op"} deze vergelijkbare sites: ${list(extra)}.\n` : "") +
        "Gebruik gerust verschillende zoekwoorden (bijvoorbeeld een groente of eiwit met 'recept'). Doe hooguit vier zoekopdrachten. " +
        "Geef alleen adressen van losse receptpagina's (geen overzichts- of zoekpagina's) die letterlijk in de zoekresultaten staan.\n" +
        "Kies recepten die bij de huisregel passen, of met een kleine aanpassing:\n" + HOUSE_RULE + "\n" + profileText(profile) + "\n" +
        (avoid.length ? `Deze hebben ze al, kies andere: ${avoid.join("; ")}.` : ""),
    }],
  }, 3); });
  if (search.stop_reason === "refusal") throw new Error("Claude kon nu geen recepten zoeken.");
  const seen = urlsIn(search.allContent);
  const known = new Set(avoid.map((x) => x.toLowerCase()));
  const picks = [];
  for (const cand of lastJson(search)?.candidates || []) {
    const k = urlKey(cand.url);
    if (!seen.has(k) || known.has(String(cand.title || "").toLowerCase()) || picks.some((x) => urlKey(x.url) === k)) continue;
    picks.push(cand);
    if (picks.length >= count) break;
  }
  if (!picks.length) return [];
  const read = await Promise.allSettled(picks.map((cand) => within(readRecipePage(c, cand.url, usable(searched)), 75000)));
  const found = read.map((x, i) => (x.status === "fulfilled" && x.value ? { ...x.value, url: picks[i].url, source: picks[i].source } : null)).filter(Boolean);
  // Wat helemaal past eerst; de rest met een advies erachter.
  return [...found.filter((r) => r.fits_house_rule), ...found.filter((r) => !r.fits_house_rule)];
}

/* ---------- Foto verkleinen voor het versturen ---------- */

export function fileToJpegBase64(file, maxSide = 1568) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      resolve({ dataUrl, base64: dataUrl.split(",")[1] });
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Kon de foto niet lezen")); };
    img.src = url;
  });
}

// Snijd de foto van het gerecht uit (box in procenten) tot een klein plaatje, dat met het recept mee kan.
// Klein houden: alle eigen recepten staan samen in één gedeeld document.
export function cropThumb(dataUrl, box, maxSide = 420) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const pct = (v) => Math.min(100, Math.max(0, Number(v) || 0)) / 100;
      let [l, t, r, b] = [pct(box.left), pct(box.top), pct(box.right), pct(box.bottom)];
      if (r < l) [l, r] = [r, l];
      if (b < t) [t, b] = [b, t];
      // Een klein stukje van de randen af: zo valt een witte rand of een stukje tekst eerder weg.
      const iw = (r - l) * 0.03, ih = (b - t) * 0.03;
      const sx = (l + iw) * img.width, sy = (t + ih) * img.height;
      const sw = (r - l - 2 * iw) * img.width, sh = (b - t - 2 * ih) * img.height;
      if (sw < 40 || sh < 40) { reject(new Error("Te klein")); return; }
      const encode = (side, q) => {
        const scale = Math.min(1, side / Math.max(sw, sh));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(sw * scale);
        canvas.height = Math.round(sh * scale);
        canvas.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
        const webp = canvas.toDataURL("image/webp", q);
        return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", q);
      };
      let out = encode(maxSide, 0.7);
      if (out.length > 45000) out = encode(320, 0.6);
      resolve(out);
    };
    img.onerror = () => reject(new Error("Kon de foto niet lezen"));
    img.src = dataUrl;
  });
}

/* ---------- Voedingswensen in je eigen woorden ---------- */

export const DIET_IDS = ["vega", "vegan", "pescotarisch", "glutenvrij", "lactosevrij", "varkensvrij"];
const TAGS = { type: "array", items: { type: "string", enum: TAG_IDS } };
const PREFS = {
  type: "object",
  properties: {
    diets_add: { type: "array", items: { type: "string", enum: DIET_IDS } },
    diets_remove: { type: "array", items: { type: "string", enum: DIET_IDS } },
    avoid_add: { type: "array", items: { type: "string" }, description: "ingrediënten die ze niet willen, kort en in kleine letters (bijv. 'champignons')" },
    avoid_remove: { type: "array", items: { type: "string" }, description: "ingrediënten uit de huidige lijst die ze nu wel weer willen, precies zoals ze in die lijst staan" },
    likes_add: TAGS,
    likes_remove: TAGS,
    dislikes_add: TAGS,
    note: { type: "string", description: "wat niet in de velden hierboven past, als één korte zin om te onthouden (bijv. 'Doordeweeks binnen 30 minuten klaar'); anders lege string" },
    reply: { type: "string", description: "één of twee korte zinnen in het Nederlands: wat je hebt aangepast" },
  },
  required: ["diets_add", "diets_remove", "avoid_add", "avoid_remove", "likes_add", "likes_remove", "dislikes_add", "note", "reply"],
  additionalProperties: false,
};

// "We eten sinds kort geen vlees meer, maar vis mag nog wel. En liever geen koriander."
// geeft: pescotarisch erbij, koriander bij "liever niet", enzovoort.
export async function parsePreferences(apiKey, { sentence, current }) {
  const c = await client(apiKey);
  const response = await send(c, {
    model: MODEL,
    max_tokens: 4000,
    output_config: { effort: "low", format: { type: "json_schema", schema: PREFS } },
    messages: [{
      role: "user",
      content:
        "Een huishouden beschrijft in eigen woorden (vaak ingesproken) wat ze wel of niet willen eten. Zet dat om in wijzigingen " +
        "van hun instellingen in de receptenapp. Verander alleen wat ze echt zeggen.\n" +
        "- diets: vega (geen vlees, kip of vis), vegan, pescotarisch (geen vlees of kip, wel vis), glutenvrij, lactosevrij, " +
        "varkensvrij.\n- avoid: losse ingrediënten die ze niet willen.\n- likes/dislikes: keukens of kenmerken waar ze meer of " +
        "minder van willen.\n- note: de rest, als korte zin om bij het voorstellen van recepten rekening mee te houden.\n" +
        "Huidige instellingen: " + JSON.stringify(current) + "\n\nWat ze zeggen: " + sentence,
    }],
  });
  if (response.stop_reason === "refusal") throw new Error("Claude kon dit niet verwerken.");
  const out = lastJson(response);
  if (!out) throw new Error("Geen bruikbaar antwoord ontvangen.");
  return out;
}

/* ---------- Naam bedenken bij losse ingrediënten ---------- */

const NAME = { type: "object", properties: { name: { type: "string" } }, required: ["name"], additionalProperties: false };

export async function nameDish(apiKey, { ingredients, meal = "avond" }) {
  const c = await client(apiKey);
  const response = await send(c, {
    model: SEARCH_MODEL,
    max_tokens: 300,
    output_config: { format: { type: "json_schema", schema: NAME } },
    messages: [{
      role: "user",
      content:
        "Bedenk een naam voor een " + ({ avond: "diner", lunch: "lunch", tussendoor: "tussendoortje" }[meal] || "gerecht") +
        " met deze ingrediënten: " + ingredients.join(", ") + ".\n" +
        "Zoals je het thuis zou noemen: kort (hooguit vijf woorden), gewoon Nederlands, geen reclametaal. Een klassieke " +
        "Hollandse maaltijd van aardappel, groente en vlees (of vleesvervanger) heet gewoon AVG, eventueel met de groente " +
        "erbij, zoals \"AVG met spruitjes\". Bekende gerechten krijgen hun gewone naam (\"Stamppot boerenkool\", " +
        "\"Nasi\"). Anders noem je de hoofdingrediënten (\"Zalm met spinazie en krieltjes\").",
    }],
  });
  if (response.stop_reason === "refusal") throw new Error("Claude kon hier geen naam voor bedenken.");
  const out = lastJson(response);
  if (!out?.name?.trim()) throw new Error("Geen naam ontvangen.");
  return out.name.trim();
}
