// Herkent producten op foto's van koelkast en voorraadkast met Claude.
// De API-sleutel staat alleen lokaal in deze browser (localStorage) en wordt rechtstreeks
// naar Anthropic gestuurd. Zet deze sleutel NIET in een openbaar gedeelde versie van de app:
// gebruik daar een kleine eigen server/functie die de sleutel bewaart (zie LEESMIJ.md).

import { PRODUCTS } from "./catalog.js";

const MODEL = "claude-opus-5-5";

let AnthropicCtor = null;
async function loadSdk() {
  if (!AnthropicCtor) {
    const mod = await import("https://esm.sh/@anthropic-ai/sdk");
    AnthropicCtor = mod.default;
  }
  return AnthropicCtor;
}

// Elke vraag aan Claude gaat als stream: dan blijven er tijdens het werk steeds wat gegevens binnenkomen.
// Een iPhone verbreekt een verbinding waar een minuut lang niets over binnenkomt, en zoeken op
// receptensites duurt vaak langer ("Connection to api.anthropic.com failed: TypeError").
async function send(client, params) {
  try {
    return await client.beta.messages.stream(params).finalMessage();
  } catch (e) {
    if (e?.status) throw e; // een echt antwoord van de API (sleutel, limiet...): zoals het is
    const err = new Error("De verbinding met Claude viel weg. Houd de app open tijdens het zoeken en probeer het nog eens.");
    err.connection = true;
    throw err;
  }
}

// Verklein telefoonfoto's (vaak 4000px+) tot max 1568px JPEG voordat ze verstuurd worden.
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
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Kon foto niet lezen")); };
    img.src = url;
  });
}

const SCHEMA = {
  type: "object",
  properties: {
    seen: {
      type: "array",
      items: {
        type: "object",
        properties: {
          product_id: { type: "string", description: "id uit de catalogus, of lege string als het product er niet in staat" },
          name: { type: "string", description: "korte generieke Nederlandse productnaam" },
          level: { type: "string", enum: ["ruim", "weinig", "bijna_op"] },
        },
        required: ["product_id", "name", "level"],
        additionalProperties: false,
      },
    },
  },
  required: ["seen"],
  additionalProperties: false,
};

const RECIPE_SCHEMA = {
  type: "object",
  properties: {
    name: { type: "string", description: "naam van het recept in het Nederlands" },
    servings: { type: "integer", description: "aantal personen" },
    ingredients: {
      type: "array",
      items: {
        type: "object",
        properties: {
          product_id: { type: "string", description: "id uit de catalogus, of lege string als niets past" },
          name: { type: "string", description: "korte generieke Nederlandse productnaam" },
          amount: { type: "string", description: "hoeveelheid uit het recept, bijv. '400 g' of '2 tenen'" },
          packages: { type: "integer", description: "aantal verpakkingen om te kopen, meestal 1" },
        },
        required: ["product_id", "name", "amount", "packages"],
        additionalProperties: false,
      },
    },
    instructions: { type: "string", description: "korte bereiding in het Nederlands" },
    image_url: { type: "string", description: "adres van de hoofdfoto van het recept op de pagina (og:image), of lege string" },
    minutes: { type: "integer", description: "totale bereidingstijd in minuten, 0 als onbekend" },
    meal: { type: "string", enum: ["avond", "lunch", "tussendoor"], description: "soort gerecht" },
    tags: { type: "array", items: { type: "string", enum: ["italiaans", "aziatisch", "mexicaans", "hollands", "mediterraan", "indiaas", "vis", "kip", "vlees", "vega", "snel", "comfort", "licht", "pittig", "zoet", "hartig"] } },
  },
  required: ["name", "servings", "ingredients", "instructions", "image_url", "minutes", "meal", "tags"],
  additionalProperties: false,
};

// Haal een recept uit een link, geplakte tekst en/of foto's (bijvoorbeeld een kookboekpagina).
// Bij een link haalt Claude de pagina zelf op met de web_fetch-tool: de browser kan andere
// websites niet direct lezen.
export async function extractRecipe(apiKey, { url = "", text = "", images = [], diets = [] }) {
  const Anthropic = await loadSdk();
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  const catalogText = PRODUCTS.map((p) => `${p.id}: ${p.name} (${p.unit})`).join("\n");
  const content = [
    ...images.map((img) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: img.base64 } })),
    {
      type: "text",
      text:
        (url
          ? `Haal met de web_fetch-tool deze receptpagina op: ${url}\n` +
            "Gebruik alleen het recept op die pagina, niet reacties of andere recepten die erbij staan. " +
            "Lukt het ophalen niet, of staat er geen recept op de pagina, geef dan een lege lijst ingrediënten terug.\n\n"
          : "Haal het recept uit de foto('s) en/of de tekst hieronder. ") +
        "Vertaal naar het Nederlands als dat nodig is. " +
        "Koppel elk ingrediënt aan het best passende id uit de catalogus (gebruik een lege product_id als niets past). " +
        "Laat water weg. Schat per ingrediënt hoeveel verpakkingen uit de catalogus nodig zijn.\n" +
        (diets.length ? `Voedingswensen van dit huishouden: ${diets.join(", ")}. Neem het recept over zoals het is, ` +
          "maar kies bij een ingrediënt dat op meerdere catalogusproducten past de variant die het best bij deze wensen past.\n" : "") +
        "\n" +
        (text ? "Recepttekst:\n" + text + "\n\n" : "") +
        "Catalogus:\n" + catalogText,
    },
  ];
  const messages = [{ role: "user", content }];
  let response;
  let fetchFailed = false;
  // Een server-tool kan halverwege pauzeren (pause_turn); stuur het antwoord dan terug om verder te gaan.
  for (let round = 0; round < 4; round++) {
    response = await send(client, {
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      ...(url ? { tools: [{ type: "web_fetch_20260318", name: "web_fetch" }] } : {}),
      output_config: { effort: "medium", format: { type: "json_schema", schema: RECIPE_SCHEMA } },
      messages,
    });
    for (const b of response.content) {
      if (b.type === "web_fetch_tool_result" && /error/.test(b.content?.type || "")) fetchFailed = true;
    }
    if (response.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: response.content });
  }
  if (response.stop_reason === "refusal") throw new Error("Dit recept kon niet worden gelezen.");
  if (response.stop_reason === "pause_turn") throw new Error("Het ophalen duurde te lang. Probeer het nog een keer.");
  // Het laatste tekstblok is het JSON-antwoord; ervoor kan nog een korte toelichting staan.
  const texts = response.content.filter((b) => b.type === "text").map((b) => b.text).reverse();
  let recipe = null;
  for (const t of texts) {
    try { recipe = JSON.parse(t); break; } catch { /* volgende proberen */ }
  }
  if (!recipe) throw new Error("Geen antwoord ontvangen.");
  if (url && !recipe.ingredients?.length) {
    throw new Error(fetchFailed
      ? "Deze website kon niet worden geopend. Kopieer de tekst van het recept en plak die hieronder."
      : "Op deze pagina is geen recept gevonden. Kopieer de tekst van het recept en plak die hieronder.");
  }
  return recipe;
}

export async function recognizeProducts(apiKey, images) {
  const Anthropic = await loadSdk();
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });

  const catalogText = PRODUCTS.map((p) => `${p.id}: ${p.name}`).join("\n");
  const content = [
    ...images.map((img) => ({
      type: "image",
      source: { type: "base64", media_type: "image/jpeg", data: img.base64 },
    })),
    {
      type: "text",
      text:
        "Dit zijn foto's van een koelkast en/of voorraadkast in een Nederlands huishouden. " +
        "Noem alle levensmiddelen en huishoudproducten die je duidelijk ziet. " +
        "Koppel elk product aan het best passende id uit de catalogus hieronder; " +
        "gebruik een lege product_id als niets past. Schat per product of er nog ruim, weinig " +
        "of bijna niets van over is. Noem alleen wat je echt ziet, niet wat je verwacht.\n\n" +
        "Catalogus:\n" + catalogText,
    },
  ];

  const response = await send(client, {
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
    messages: [{ role: "user", content }],
  });

  if (response.stop_reason === "refusal") {
    throw new Error("De foto's konden niet worden geanalyseerd. Probeer andere foto's.");
  }
  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock) throw new Error("Geen antwoord ontvangen.");
  const parsed = JSON.parse(textBlock.text);
  return parsed.seen || [];
}

const NUTRITION_SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string", description: "de productnaam precies zoals gegeven" },
          is_food: { type: "boolean", description: "false voor huishoud- en verzorgingsproducten" },
          sugars: { type: "number", description: "suikers (koolhydraten waarvan suikers) in gram per 100 g (0 als geen voedsel)" },
          salt: { type: "number", description: "zout in gram per 100 g (0 als geen voedsel)" },
          satfat: { type: "number", description: "verzadigd vet in gram per 100 g (0 als geen voedsel)" },
        },
        required: ["name", "is_food", "sugars", "salt", "satfat"],
        additionalProperties: false,
      },
    },
  },
  required: ["items"],
  additionalProperties: false,
};

// Schat gemiddelde voedingswaarden per 100 g voor eigen producten (zoals op een Nederlands etiket).
export async function estimateNutrition(apiKey, names) {
  const Anthropic = await loadSdk();
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  const response = await send(client, {
    model: MODEL,
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: { type: "json_schema", schema: NUTRITION_SCHEMA } },
    messages: [{
      role: "user",
      content:
        "Geef voor elk product hieronder de gemiddelde voedingswaarden per 100 gram zoals die op een " +
        "Nederlands etiket staan: suikers (koolhydraten waarvan suikers), zout en verzadigd vet, in gram. Gebruik een typisch " +
        "supermarktproduct als de naam algemeen is. Is het geen voedsel (bijvoorbeeld schoonmaakmiddel), " +
        "zet is_food dan op false en de waarden op 0. Neem elke naam precies over.\n\n" +
        names.map((n) => `- ${n}`).join("\n"),
    }],
  });
  if (response.stop_reason === "refusal") throw new Error("Voedingswaarden konden niet worden opgezocht.");
  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock) throw new Error("Geen antwoord ontvangen.");
  return JSON.parse(textBlock.text).items || [];
}

const CART_MATCH_SCHEMA = {
  type: "object",
  properties: {
    matches: {
      type: "array",
      items: {
        type: "object",
        properties: { cart: { type: "integer" }, list: { type: "integer" } },
        required: ["cart", "list"],
        additionalProperties: false,
      },
    },
  },
  required: ["matches"],
  additionalProperties: false,
};

// Koppelt producten uit een winkelmandje aan producten op de boodschappenlijst.
// Geeft [{ cart, list }] met indexen terug; producten zonder duidelijke tegenhanger ontbreken.
export async function matchCartItems(apiKey, listNames, cartNames) {
  const Anthropic = await loadSdk();
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  const response = await send(client, {
    model: MODEL,
    max_tokens: 2000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: { type: "json_schema", schema: CART_MATCH_SCHEMA } },
    messages: [{
      role: "user",
      content:
        "Hieronder staan producten van mijn boodschappenlijst en producten uit mijn winkelmandje bij de " +
        "supermarkt. Koppel elk mandjesproduct aan het lijstproduct waarvoor het gekocht is (bijvoorbeeld " +
        "'AH Volkoren penne' bij 'Volkoren pasta', of een ander merk of formaat van hetzelfde product). " +
        "Koppel alleen als het duidelijk hetzelfde soort product is; elk lijstproduct hooguit één keer. " +
        "Laat producten zonder tegenhanger weg.\n\nLijst:\n" +
        listNames.map((n, i) => `${i}. ${n}`).join("\n") +
        "\n\nWinkelmandje:\n" +
        cartNames.map((n, i) => `${i}. ${n}`).join("\n"),
    }],
  });
  if (response.stop_reason === "refusal") throw new Error("Koppelen lukte niet.");
  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock) throw new Error("Geen antwoord ontvangen.");
  return (JSON.parse(textBlock.text).matches || [])
    .filter((m) => Number.isInteger(m.cart) && Number.isInteger(m.list) && m.cart >= 0 && m.list >= 0
      && m.cart < cartNames.length && m.list < listNames.length);
}

// Nieuwe recepten bedenken die passen bij de smaak van het huishouden ("Gerechten kiezen").
const TAG_ENUM = ["italiaans", "aziatisch", "mexicaans", "hollands", "mediterraan", "indiaas", "vis", "kip", "vlees", "vega",
  "snel", "comfort", "licht", "pittig", "zoet", "hartig"];
const SUGGEST_SCHEMA = {
  type: "object",
  properties: {
    recipes: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string", description: "naam van het gerecht in het Nederlands" },
          servings: { type: "integer" },
          minutes: { type: "integer", description: "totale bereidingstijd in minuten" },
          tags: { type: "array", items: { type: "string", enum: TAG_ENUM } },
          ingredients: RECIPE_SCHEMA.properties.ingredients,
          instructions: { type: "string", description: "korte bereiding in het Nederlands, 2 tot 4 zinnen" },
        },
        required: ["name", "servings", "minutes", "tags", "ingredients", "instructions"],
        additionalProperties: false,
      },
    },
  },
  required: ["recipes"],
  additionalProperties: false,
};

const MEAL_TEXT = { avond: "avondgerechten", lunch: "lunchgerechten", tussendoor: "tussendoortjes (snacks voor tussendoor)" };

const MEAT_MIX_TEXT = "Kies ongeveer een kwart gerechten met vlees, kip of vis en de rest vegetarisch. " +
  "De app maakt van gerechten met vlees of vis zelf een vegetarische versie (bijv. vegetarische kipstukjes, vegetarisch gehakt of tofu), " +
  "dus een vegetarische voedingswens is geen reden om ze over te slaan.\n";

export async function suggestRecipes(apiKey, { meal, count = 4, likes = [], dislikes = [], avoid = [], diets = [], household = 2, meatMix = false }) {
  const Anthropic = await loadSdk();
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  const catalogText = PRODUCTS.map((p) => `${p.id}: ${p.name} (${p.unit})`).join("\n");
  const text =
    `Bedenk ${count} ${MEAL_TEXT[meal] || "gerechten"} voor een huishouden van ${household} personen in Nederland. ` +
    "Gewone, haalbare gerechten met ingrediënten uit een Nederlandse supermarkt; varieer in keuken en hoofdingrediënt.\n" +
    (likes.length ? `Ze houden van: ${likes.join(", ")}.\n` : "") +
    (dislikes.length ? `Minder enthousiast over: ${dislikes.join(", ")}.\n` : "") +
    (diets.length ? `Voedingswensen: ${diets.join(", ")}. Alle gerechten moeten daarbij passen.\n` : "") +
    (meatMix ? MEAT_MIX_TEXT : "") +
    (avoid.length ? `Deze gerechten kennen ze al, bedenk iets anders: ${avoid.join("; ")}.\n` : "") +
    "Koppel elk ingrediënt aan het best passende id uit de catalogus (lege product_id als niets past). " +
    "Laat water, zout en peper weg. Schat per ingrediënt hoeveel verpakkingen nodig zijn. " +
    "Kies tags uit de lijst die echt bij het gerecht passen.\n\nCatalogus:\n" + catalogText;
  const response = await send(client, {
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: { type: "json_schema", schema: SUGGEST_SCHEMA } },
    messages: [{ role: "user", content: text }],
  });
  if (response.stop_reason === "refusal") throw new Error("Claude kon nu geen recepten bedenken.");
  const t = response.content.filter((b) => b.type === "text").map((b) => b.text).pop();
  try { return JSON.parse(t).recipes || []; } catch { throw new Error("Geen bruikbaar antwoord ontvangen."); }
}

// Echte recepten zoeken op de receptensites van het huishouden (web_search) en openen (web_fetch).
// Alleen recepten die Claude echt heeft geopend tellen; de app controleert het adres nog eens.
const ONLINE_SCHEMA = {
  type: "object",
  properties: {
    recipes: {
      type: "array",
      items: {
        type: "object",
        properties: {
          url: { type: "string", description: "exact adres van de receptpagina die je met web_fetch hebt geopend" },
          source: { type: "string", description: "naam van de site, bijv. Allerhande of Ottolenghi" },
          name: { type: "string", description: "naam van het gerecht in het Nederlands" },
          original_name: { type: "string", description: "naam zoals op de site" },
          image_url: { type: "string", description: "adres van de hoofdfoto (og:image) van de pagina, of lege string" },
          servings: { type: "integer" },
          minutes: { type: "integer", description: "totale tijd in minuten, 0 als onbekend" },
          tags: { type: "array", items: { type: "string", enum: TAG_ENUM } },
          ingredients: RECIPE_SCHEMA.properties.ingredients,
          steps: { type: "array", items: { type: "string" }, description: "bereiding in korte stappen, in eigen woorden, in het Nederlands" },
        },
        required: ["url", "source", "name", "original_name", "image_url", "servings", "minutes", "tags", "ingredients", "steps"],
        additionalProperties: false,
      },
    },
  },
  required: ["recipes"],
  additionalProperties: false,
};

// Recepten zoeken op receptensites gebeurt met Claude Haiku 5.5: het werk is vooral overnemen en samenvatten,
// en Haiku kost een fractie van Opus. (Haiku heeft geen server-side fallback, dus die opties gaan hier niet mee.)
const SEARCH_MODEL = "claude-haiku-5-5";

// Het vaste deel van de opdracht staat in de systeemprompt, voor alle zoekopdrachten precies gelijk. Zo kan de API
// het tijdelijk onthouden (prompt caching): opnieuw lezen kost dan een fractie van de normale prijs.
let searchSystem = "";
function searchSystemText() {
  if (!searchSystem) {
    searchSystem =
      "Je zoekt echte recepten op receptensites voor een Nederlandse boodschappen-app.\n" +
      "Werkwijze, en werk vlot: doe één of hooguit twee zoekopdrachten met web_search, open dan meteen de beste treffers met " +
      "web_fetch (geen overzichtspagina's, alleen receptpagina's) en stop zodra je er genoeg hebt. Neem alleen recepten over die je " +
      "echt hebt geopend, met het exacte adres van die pagina. Verzin niets: lukt het niet, geef dan minder recepten terug.\n" +
      "Neem per recept over: ingrediënten met hoeveelheden (reken cups en ounces om naar gram en milliliter), aantal personen, " +
      "totale tijd en de hoofdfoto (og:image). Schrijf de bereiding in hooguit 8 korte stappen in je eigen woorden, in het Nederlands. " +
      "Koppel elk ingrediënt aan het best passende id uit de catalogus (lege product_id als niets past). " +
      "Laat water, zout en peper weg. Schat per ingrediënt hoeveel verpakkingen nodig zijn.\n\nCatalogus:\n" +
      PRODUCTS.map((p) => `${p.id}: ${p.name} (${p.unit})`).join("\n");
  }
  return searchSystem;
}

// Met "dish" ({ name, ingredients }) zoekt Claude één echt recept dat zo goed mogelijk op dat gerecht lijkt.
// "sites" zijn de sites waar deze opdracht zich op richt; "toolSites" (alle gekozen sites) bepaalt waar Claude mag zoeken.
// Die laatste is voor alle opdrachten gelijk, zodat het onthouden vaste deel (tools + systeemprompt) gedeeld wordt.
export async function findOnlineRecipes(apiKey, { meal, count = 3, sites = [], toolSites = sites, likes = [], dislikes = [], avoid = [], diets = [], household = 2, dish = null, meatMix = false }) {
  const domains = toolSites.map((x) => x.domain);
  if (!domains.length) throw new Error("Kies eerst je receptensites bij Instellingen.");
  const Anthropic = await loadSdk();
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  const siteText = sites.map((x) => `${x.name} (${x.domain})`).join(", ");
  const text =
    (dish
      ? `Zoek één echt recept voor het gerecht "${dish.name}"` + (dish.ingredients?.length ? ` (met onder meer ${dish.ingredients.join(", ")})` : "") +
        ` op deze receptensites: ${siteText}. Kies het recept dat er het meest op lijkt; op details mag het afwijken. ` +
        `Vind je niets dat er echt op lijkt, geef dan een lege lijst. Huishouden: ${household} personen.\n`
      : `Zoek ${count} ${MEAL_TEXT[meal] || "gerechten"} voor een huishouden van ${household} personen, op deze receptensites: ` +
        siteText + ". Spreid ze over de sites als dat kan.\n") +
    (likes.length ? `Ze houden van: ${likes.join(", ")}.\n` : "") +
    (dislikes.length ? `Minder enthousiast over: ${dislikes.join(", ")}.\n` : "") +
    (diets.length ? `Voedingswensen: ${diets.join(", ")}. Kies alleen recepten die daarbij passen (of met een eenvoudige vervanging).\n` : "") +
    (meatMix && !dish ? MEAT_MIX_TEXT : "") +
    (avoid.length ? `Deze hebben ze al, kies andere: ${avoid.join("; ")}.\n` : "");
  const tools = [
    { type: "web_search_20260318", name: "web_search", allowed_domains: domains, max_uses: 3 },
    { type: "web_fetch_20260318", name: "web_fetch", allowed_domains: domains, max_uses: 5 },
  ];
  const messages = [{ role: "user", content: text }];
  const seen = new Set();
  let response;
  let container;
  // Server-tools kunnen pauzeren (pause_turn); stuur het antwoord dan terug om verder te gaan.
  for (let round = 0; round < 6; round++) {
    response = await send(client, {
      model: SEARCH_MODEL,
      max_tokens: 20000,
      // Vaste deel onthouden (expliciet), en daarnaast automatisch het groeiende deel met de opgehaalde pagina's,
      // zodat Claude die bij elke volgende stap niet opnieuw tegen de volle prijs leest.
      system: [{ type: "text", text: searchSystemText(), cache_control: { type: "ephemeral" } }],
      cache_control: { type: "ephemeral" },
      tools,
      ...(container ? { container } : {}),
      // Overnemen en samenvatten vraagt weinig denkwerk; lage inspanning maakt het zoeken een stuk sneller.
      output_config: { effort: "low", format: { type: "json_schema", schema: ONLINE_SCHEMA } },
      messages,
    });
    if (response.container?.id) container = response.container.id;
    // Welke adressen kwamen echt uit zoeken of ophalen?
    for (const b of response.content) {
      if (!/_tool_result$/.test(b.type || "")) continue;
      for (const m of JSON.stringify(b).matchAll(/https?:\/\/[^\s"'\\<>]+/g)) seen.add(m[0]);
    }
    if (response.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: response.content });
  }
  if (response.stop_reason === "refusal") throw new Error("Claude kon nu geen recepten zoeken.");
  if (response.stop_reason === "pause_turn") throw new Error("Het zoeken duurde te lang. Probeer het nog een keer.");
  const texts = response.content.filter((b) => b.type === "text").map((b) => b.text).reverse();
  for (const t of texts) {
    try { return { recipes: JSON.parse(t).recipes || [], seen: [...seen] }; } catch { /* volgende proberen */ }
  }
  throw new Error("Geen bruikbaar antwoord ontvangen.");
}

const RECIPE_NUTRITION_SCHEMA = {
  type: "object",
  properties: {
    kcal: { type: "number", description: "energie in kcal per portie" },
    protein: { type: "number", description: "eiwit in gram per portie" },
    carbs: { type: "number", description: "koolhydraten in gram per portie" },
    sugars: { type: "number", description: "waarvan suikers, in gram per portie" },
    fat: { type: "number", description: "vet in gram per portie" },
    satfat: { type: "number", description: "waarvan verzadigd vet, in gram per portie" },
    fiber: { type: "number", description: "voedingsvezel in gram per portie" },
    salt: { type: "number", description: "zout in gram per portie" },
    steps: { type: "array", items: { type: "string" }, description: "bereiding in korte stappen, of een lege lijst als daar niet om gevraagd is" },
  },
  required: ["kcal", "protein", "carbs", "sugars", "fat", "satfat", "fiber", "salt", "steps"],
  additionalProperties: false,
};

// Schat de voedingswaarden per portie van een recept, op basis van de ingrediënten en hoeveelheden.
// Met het snelle model: het is een rekensom met gemiddelde waarden, geen speurwerk.
// Met "method" (een korte bereiding) schrijft Claude die meteen uit in duidelijke stappen.
export async function estimateRecipeNutrition(apiKey, { name, servings, ingredients, method = null }) {
  const Anthropic = await loadSdk();
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  const response = await send(client, {
    model: SEARCH_MODEL,
    max_tokens: 4000,
    output_config: { effort: "low", format: { type: "json_schema", schema: RECIPE_NUTRITION_SCHEMA } },
    messages: [{
      role: "user",
      content:
        `Schat de voedingswaarden per portie van dit recept voor ${servings} personen ("${name}"). Gebruik gemiddelde ` +
        "waarden van gewone Nederlandse supermarktproducten (zoals op het etiket) en de hoeveelheden hieronder. Staat er " +
        "geen hoeveelheid (of 'naar smaak'), neem dan een gebruikelijke hoeveelheid voor dit recept. Olie om in te bakken telt mee. " +
        "Deel het totaal door het aantal personen. Rond kcal af op hele getallen en de rest op één decimaal.\n" +
        (method != null
          ? "Schrijf ook de bereiding uit in 4 tot 8 korte, duidelijke stappen in het Nederlands (steps): met de ingrediënten " +
            "hieronder, temperaturen en tijden waar dat helpt, en volg de korte bereiding" + (method ? `: "${method}"` : " die bij dit gerecht hoort") + ".\n"
          : "Laat steps leeg.\n") +
        "\nIngrediënten:\n" + ingredients.map((i) => `- ${i.name}${i.amount ? `: ${i.amount}` : ""}`).join("\n"),
    }],
  });
  if (response.stop_reason === "refusal") throw new Error("Voedingswaarden konden niet worden geschat.");
  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock) throw new Error("Geen antwoord ontvangen.");
  return JSON.parse(textBlock.text);
}
