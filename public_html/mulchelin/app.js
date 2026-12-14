// Mulchelin: onze eigen sterrengids voor recepten.
// 1. Kiezen: de waaier stelt diners, lunches en tussendoortjes voor die passen bij wat jullie lekker vinden.
// 2. Menu: een voorlopige gerechtenlijst (uit de waaier, via een link of een eigen gerecht), met personen per gerecht.
//    Wat jullie gaan koken zet je vast; is het gekookt, dan vink je het af en geef je het sterren.
// 3. Recepten: de receptenbank, te filteren op favorieten. Elk recept is blijvend aan te passen,
//    met de knop Wijzigen of door het tegen Claude te zeggen.

import {
  STANDARD_RECIPES, MEALS, MEAL_LABEL, MEAL_ICON, TASTES, TASTE_LABEL, TAG_IDS, RECIPE_SITES, DEFAULT_SITES, SIMILAR_SITES,
  emptyTaste, learnTaste, averageStars, recipeScore, rankRecipes, ingredientText,
} from "./recipes.js";
import { extractRecipe, recipeFromIngredients, reviseRecipe, findOnlineRecipes, fileToJpegBase64, cropThumb, parsePreferences, nameDish } from "./claude.js";
import { knownPhoto, newPhoto, syncPhotos, photoSrc } from "./photos.js";
import { icon } from "./icons.js";
import {
  syncConfigured, syncState, initSync, signIn, signOutUser,
  createHousehold, joinHousehold, leaveHousehold, pushFields, inviteLink, photoSync,
} from "./sync.js";

/* ---------- Opslag ---------- */

// Gelijk houden met CACHE in sw.js: zo zie je in Instellingen of je de nieuwste versie hebt.
const APP_VERSION = "11";
const STORAGE_KEY = "mulchelin-v1";
const OLD_KEY = "boodschappen-v1"; // Mulschappen en Smulmul (met boodschappen): eenmalig overnemen, nooit wijzigen

const DIETS = [
  ["vega", "Vegetarisch"], ["vegan", "Veganistisch"], ["pescotarisch", "Pescotarisch"],
  ["glutenvrij", "Glutenvrij"], ["lactosevrij", "Lactosevrij"], ["varkensvrij", "Geen varkensvlees"],
];
const DIET_LABEL = Object.fromEntries(DIETS);

const defaultState = () => ({
  // per apparaat
  onboarded: false,
  theme: "pastel",
  apiKey: "",
  tab: "kiezen",     // kiezen | menu (Voorlopig) | koken | recepten
  deck: null,        // de waaiers: { seed, avond: [ids], lunch: [ids], tussendoor: [ids] }
  quick: { name: "", meal: "avond", items: [] }, // het open regeltje bij Voorlopig: losse ingrediënten die een gerecht worden
  // gedeeld binnen het huishouden
  household: 2,
  diets: [],
  avoid: [],         // ingrediënten die jullie liever niet eten
  notes: [],         // overige wensen in eigen woorden ("doordeweeks binnen 30 minuten")
  taste: emptyTaste(),
  ratings: {},       // recept-id -> [{ stars, note, at }]
  favorites: {},     // recept-id -> true
  recipes: [],       // eigen recepten (via link, foto, Claude of zelf geschreven)
  edits: {},         // standaardrecept-id -> aangepaste versie
  hidden: [],        // verborgen standaardrecepten
  plan: [],          // [{ key, id, persons, status: "voorlopig" | "koken" | "gekookt", at, cookedAt }]
  sites: { list: [...DEFAULT_SITES] },
});
const SHARED = ["household", "diets", "avoid", "notes", "taste", "ratings", "favorites", "recipes", "edits", "hidden", "plan", "sites"];

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...defaultState(), ...JSON.parse(raw) };
  } catch { /* kapotte opslag: begin opnieuw */ }
  return defaultState();
}

let state = load();
function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  scheduleSync();
}

/* ---------- Overnemen uit Mulschappen en Smulmul ---------- */

const lowerFirst = (s) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
function splitSteps(text) {
  const t = String(text || "").trim();
  if (!t) return [];
  const lines = t.split(/\n+/).map((x) => x.replace(/^\s*(\d+[.)]|[-•*])\s*/, "").trim()).filter(Boolean);
  if (lines.length > 1) return lines;
  return t.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ý0-9])/).map((x) => x.trim()).filter(Boolean);
}

// Eigen recepten, smaak, opmerkingen en verborgen recepten uit de oude opslag (lokaal of het gedeelde huishouden).
async function migrateOld(old) {
  let names = {};
  try { names = (await import("./oude-namen.js")).OLD_NAMES; } catch { /* zonder namen */ }
  const nameOf = (id) => lowerFirst(names[id] || old.custom?.[id]?.name || String(id).replace(/^eigen:/, "").replace(/-/g, " "));
  const std = new Set(STANDARD_RECIPES.map((r) => r.id));
  const recipes = (old.recipes || []).filter((r) => r?.id && r.name).map((r) => ({
    id: r.id, name: String(r.name), meal: ["avond", "lunch", "tussendoor"].includes(r.meal) ? r.meal : "avond",
    minutes: r.minutes || 0, servings: r.servings || old.household || 2, tags: (r.tags || []).filter((t) => TAG_IDS.includes(t)),
    ingredients: (r.ingredients || []).map((i) => ({ amount: String(i.amount || ""), name: i.name || nameOf(i.id) })),
    steps: r.steps?.length ? r.steps : splitSteps(r.instructions),
    ...(r.url ? { url: r.url } : {}), ...(r.source ? { source: r.source } : {}), ...(r.image?.src ? { image: { src: r.image.src } } : {}),
    origin: r.url ? "link" : r.generated ? "claude" : "eigen", added: Date.now(),
  }));
  const ratings = {};
  for (const [id, note] of Object.entries(old.recipeNotes || {})) if (note) ratings[id] = [{ stars: null, note: String(note), at: Date.now() }];
  const taste = { ...emptyTaste(), ...(old.taste || {}) };
  const favorites = {};
  for (const [id, h] of Object.entries(taste.rec || {})) if ((h.u || 0) > (h.d || 0)) favorites[id] = true;
  return {
    household: old.household || 2,
    diets: (old.diets || []).filter((d) => DIET_LABEL[d]),
    taste, ratings, favorites, recipes,
    hidden: (old.hiddenRecipes || []).filter((id) => std.has(id)),
  };
}

const migrating = (() => {
  if (localStorage.getItem(STORAGE_KEY)) return null;
  let old = null;
  try { old = JSON.parse(localStorage.getItem(OLD_KEY) || "null"); } catch { /* niets */ }
  if (!old || typeof old !== "object") return null;
  state.theme = old.theme === "zw" ? "zw" : "pastel";
  state.apiKey = old.apiKey || "";
  state.onboarded = true;
  return migrateOld(old).then((m) => {
    Object.assign(state, m);
    recipeMemo = null;
    save();
    render();
  });
})();

/* ---------- Samen gebruiken (Firebase) ---------- */

// De velden heten in het gedeelde huishouden "mc_...": zo blijven de velden van de oude apps ongemoeid.
const R = (f) => "mc_" + f;
const INVITE_KEY = "mulchelin-uitnodiging";
const sync = { loaded: false, migrating: false, last: {}, dirty: new Set(), timer: null };

(() => {
  const params = new URLSearchParams(location.search);
  const hid = params.get("huishouden");
  if (!hid) return;
  localStorage.setItem(INVITE_KEY, hid);
  params.delete("huishouden");
  const qs = params.toString();
  history.replaceState(history.state, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
})();

function sharedSnapshot() {
  const out = {};
  for (const f of SHARED) out[R(f)] = state[f] ?? null;
  return out;
}

function scheduleSync() {
  if (!syncState.householdId || !sync.loaded) return;
  for (const f of SHARED) if (JSON.stringify(state[f] ?? null) !== sync.last[f]) sync.dirty.add(f);
  if (!sync.dirty.size) return;
  clearTimeout(sync.timer);
  sync.timer = setTimeout(flushSync, 500);
}

function flushSync() {
  const fields = {};
  for (const f of sync.dirty) {
    fields[R(f)] = state[f] ?? null;
    sync.last[f] = JSON.stringify(state[f] ?? null);
  }
  sync.dirty.clear();
  return Object.keys(fields).length ? pushFields(fields).catch((e) => { syncState.error = e.message; renderSoon(); }) : Promise.resolve();
}

function resetSyncTracking() {
  clearTimeout(sync.timer);
  sync.dirty.clear();
  sync.last = {};
  sync.loaded = false;
}

// Eigen foto's van gerechten delen en opruimen (zie photos.js).
const photoIdsInUse = () => new Set([...(state.recipes || []), ...Object.values(state.edits || {}), ui.draft]
  .map((r) => r?.image?.photo).filter(Boolean));
let photoTimer = null;
function photosSoon() {
  clearTimeout(photoTimer);
  photoTimer = setTimeout(() => {
    // Opruimen alleen als zeker is welke recepten er zijn: zonder delen, of als het huishouden binnen is.
    const mayDelete = syncState.householdId ? sync.loaded : !syncConfigured || syncState.ready;
    syncPhotos(photoIdsInUse(), { mayDelete }).catch(() => {});
  }, 1500);
}

function onRemote(data) {
  // Een huishouden van Mulschappen of Smulmul: de recepten en smaak eenmalig overnemen.
  if (!sync.loaded && !Object.keys(data).some((k) => k.startsWith("mc_"))) {
    if (sync.migrating) return;
    sync.migrating = true;
    migrateOld(data).then((m) => {
      Object.assign(state, m);
      state.onboarded = true;
      recipeMemo = null;
      sync.loaded = true;
      sync.migrating = false;
      for (const f of SHARED) sync.dirty.add(f);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      flushSync();
      renderSoon();
    });
    return;
  }
  let changed = false;
  for (const f of SHARED) {
    if (!(R(f) in data) || sync.dirty.has(f)) continue;
    const json = JSON.stringify(data[R(f)] ?? null);
    if (json !== JSON.stringify(state[f] ?? null)) { state[f] = data[R(f)] ?? defaultState()[f]; changed = true; }
    sync.last[f] = json;
  }
  if (!sync.loaded) {
    sync.loaded = true;
    state.onboarded = true;
    scheduleSync(); // wat hier al stond en daar nog niet
    photosSoon();
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  if (changed) { recipeMemo = null; renderSoon(); }
}

async function onAuthChange(user) {
  resetSyncTracking();
  photosSoon();
  const invite = localStorage.getItem(INVITE_KEY);
  if (!user || !invite) return;
  if (syncState.householdId === invite) { localStorage.removeItem(INVITE_KEY); return; }
  if (syncState.householdId && !confirm("Je deelt Mulchelin al met een huishouden. Overstappen naar het huishouden uit de uitnodiging?")) {
    localStorage.removeItem(INVITE_KEY);
    return;
  }
  try {
    await joinHousehold(invite);
    toast("Jullie delen nu Mulchelin");
  } catch (e) {
    syncState.error = e.message;
  }
  localStorage.removeItem(INVITE_KEY);
  render();
}

async function startSharing() {
  resetSyncTracking();
  await createHousehold(sharedSnapshot());
  for (const f of SHARED) sync.last[f] = JSON.stringify(state[f] ?? null);
  sync.loaded = true;
  photosSoon();
}

/* ---------- Schermstatus (niet bewaard) ---------- */

const ui = {
  view: "main",       // main | settings | detail | edit | add
  stack: [],          // waar je vandaan kwam: [{ view, recipeId, planKey, y }]
  recipeId: null,
  planKey: null,      // het menu-item waarvan je het recept bekijkt (voor het aantal personen)
  persons: {},        // recept-id -> personen (als je een recept buiten het menu bekijkt)
  draft: null,        // recept dat je wijzigt of toevoegt
  addKind: "link",    // link | deal | foto
  addToMenu: true,
  addBusy: false,
  addError: "",
  addUrl: "",
  addText: "",
  dealText: "",
  dealWish: "",
  dealMeal: "avond",
  photos: [],
  recFilter: "alle",  // alle | fav
  recMeal: "alle",
  openIng: new Set(),  // plan-items waarvan de ingrediënten zijn uitgeklapt
  recCuisine: "alle", // keuken (italiaans, aziatisch, ...)
  recOrigin: "alle",  // herkomst: std | eigen | claude | foto | link | site:<naam>
  recSearch: "",
  viewed: new Set(),
  fanScroll: {},
  busyMeal: {},       // soort -> "claude" | "online"
  mealError: {},
  rate: null,         // { key, id, stars, note }
  aiText: "",
  aiBusy: false,
  aiLog: {},          // recept-id -> [{ who, text }]
  aiUndo: null,       // { id, before, std }
  listening: false,   // "ai" | "pref" | false
  quickBusy: false,
  quickError: "",
  prefText: "",
  prefBusy: false,
  prefReply: "",
  deferRender: false,
};

/* ---------- Hulpjes ---------- */

const app = document.getElementById("app");
const popupRoot = document.getElementById("popup-root");
let popupHtml = "";
let toastTimer = null;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const uid = () => Math.random().toString(36).slice(2, 10);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

// Korte melding onderin. Met undo erbij staat er een knop "Herstel", een paar seconden lang.
let toastUndo = null;
function toast(msg, undo = null) {
  const el = document.getElementById("toast");
  toastUndo = undo;
  el.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button type="button" class="toast-undo" data-action="toast-undo">${icon("undo-2", "inline")} Herstel</button>` : ""}`;
  el.classList.toggle("has-undo", !!undo);
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.classList.remove("show"); toastUndo = null; }, undo ? 6000 : 2800);
}

const taste = () => ({ ...emptyTaste(), ...(state.taste || {}) });
// Een nette melding in plaats van de ruwe tekst van de API (zonder request-id en foutcodes).
function apiError(e, fallback) {
  if (e?.status === 401) return "De API-sleutel klopt niet. Controleer hem bij Instellingen.";
  if (e?.status === 429) return "Claude heeft het even te druk. Probeer het over een minuut nog eens.";
  if (e?.status >= 500) return "Claude is nu even niet bereikbaar. Probeer het straks nog eens.";
  if (e?.status) {
    const msg = String(e.message || "").replace(/^\d{3}\s*/, "").replace(/\s*\(request_id[\s\S]*$/, "").replace(/\s*Read more:[\s\S]*$/, "").trim();
    return `Claude gaf een foutmelding${msg ? `: ${msg.slice(0, 160)}` : ""}. Probeer het nog eens.`;
  }
  return e?.message || fallback;
}

// Haalt een link uit een veld of uit geplakte tekst ("Bekijk dit recept: https://...").
function findUrl(s) {
  const m = String(s || "").match(/https?:\/\/[^\s<>"']+/i);
  return m ? m[0].replace(/[).,;!?]+$/, "") : "";
}

/* ---------- Recepten ---------- */

let recipeMemo = null;
function allRecipes() {
  const hidden = new Set(state.hidden || []);
  const std = STANDARD_RECIPES.filter((r) => !hidden.has(r.id))
    .map((r) => (state.edits?.[r.id] ? { ...r, ...state.edits[r.id], id: r.id, edited: true } : r));
  return [...std, ...(state.recipes || [])];
}
function recipeById(id) {
  if (!recipeMemo) recipeMemo = new Map(allRecipes().map((r) => [r.id, r]));
  return recipeMemo.get(id) || null;
}
const isOwn = (r) => !String(r.id).startsWith("std:");

// Past een recept bij de voedingswensen en wat jullie liever niet eten?
function fitsWishes(r) {
  const tags = new Set(r.tags || []);
  const d = new Set(state.diets || []);
  if ((d.has("vega") || d.has("vegan")) && (tags.has("vlees") || tags.has("kip") || tags.has("vis"))) return false;
  if (d.has("pescotarisch") && (tags.has("vlees") || tags.has("kip"))) return false;
  const avoid = (state.avoid || []).map(norm).filter(Boolean);
  if (avoid.length && r.ingredients.some((i) => avoid.some((a) => norm(i.name).includes(a)))) return false;
  return true;
}

// Een recept blijvend opslaan: eigen recepten in de lijst, standaardrecepten als aangepaste versie.
const RECIPE_FIELDS = ["name", "meal", "minutes", "servings", "tags", "ingredients", "steps", "url", "source", "image", "origin", "advice", "added"];
function storeRecipe(r) {
  const clean = Object.fromEntries(RECIPE_FIELDS.filter((k) => r[k] !== undefined && r[k] !== null && r[k] !== "").map((k) => [k, r[k]]));
  clean.ingredients = (clean.ingredients || []).map((i) => ({ amount: String(i.amount || "").trim(), name: String(i.name || "").trim() })).filter((i) => i.name);
  clean.steps = (clean.steps || []).map((x) => String(x).trim()).filter(Boolean);
  if (String(r.id).startsWith("std:")) {
    state.edits = { ...(state.edits || {}), [r.id]: clean };
  } else {
    const list = [...(state.recipes || [])];
    const i = list.findIndex((x) => x.id === r.id);
    if (i >= 0) list[i] = { ...clean, id: r.id }; else list.unshift({ ...clean, id: r.id });
    state.recipes = list;
  }
  recipeMemo = null;
}

// Antwoord van Claude omzetten naar een recept van de app.
function fromClaude(c, extra = {}) {
  return {
    id: "eigen:" + uid(),
    name: String(c.name || "Recept").slice(0, 120),
    meal: ["avond", "lunch", "tussendoor"].includes(c.meal) ? c.meal : extra.meal || "avond",
    minutes: Math.max(0, Number(c.minutes) || 0),
    servings: clamp(Number(c.servings) || state.household, 1, 20),
    tags: (c.tags || []).filter((t) => TAG_IDS.includes(t)),
    ingredients: (c.ingredients || []).map((i) => ({ amount: String(i.amount || "").slice(0, 40), name: String(i.name || "").slice(0, 80) })).filter((i) => i.name),
    steps: (c.steps || []).map((x) => String(x).slice(0, 500)).filter(Boolean).slice(0, 14),
    ...(/^https:\/\//.test(c.image_url || "") ? { image: { src: c.image_url.slice(0, 500) } } : {}),
    added: Date.now(),
    ...extra,
  };
}

function profile() {
  const t = taste();
  const top = Object.entries(t.tags || {}).sort((a, b) => b[1] - a[1]);
  const likes = [...new Set([...(t.base || []), ...top.filter(([, v]) => v >= 2).map(([k]) => k)])].slice(0, 6).map((k) => TASTE_LABEL[k] || k);
  const dislikes = top.filter(([, v]) => v <= -2).map(([k]) => TASTE_LABEL[k] || k).slice(0, 4);
  return { household: state.household, diets: (state.diets || []).map((d) => DIET_LABEL[d] || d), likes, dislikes, avoidIngredients: state.avoid || [], notes: state.notes || [] };
}

/* ---------- Menu ---------- */

const planItems = (status) => (state.plan || []).filter((p) => p.status === status && recipeById(p.id));
const onMenu = (id) => (state.plan || []).find((p) => p.id === id && p.status !== "gekookt") || null;

function addToPlan(id, status = "voorlopig") {
  const r = recipeById(id);
  if (!r || onMenu(id)) return false;
  state.plan = [...(state.plan || []), { key: uid(), id, persons: state.household, status, at: Date.now() }];
  state.taste = learnTaste(state.taste, r, "pick");
  return true;
}
const updatePlan = (key, patch) => { state.plan = (state.plan || []).map((p) => (p.key === key ? { ...p, ...patch } : p)); };
const removePlan = (key) => { state.plan = (state.plan || []).filter((p) => p.key !== key); };

// Weghalen van Voorlopig of Koken, met een paar seconden "Herstel".
function removePlanWithUndo(key) {
  const at = (state.plan || []).findIndex((x) => x.key === key);
  if (at < 0) return;
  const p = state.plan[at];
  removePlan(key);
  toast(`Weggehaald: ${recipeById(p.id)?.name || "gerecht"}`, () => {
    if ((state.plan || []).some((x) => x.key === key)) return;
    const plan = [...(state.plan || [])];
    plan.splice(Math.min(at, plan.length), 0, p);
    state.plan = plan;
  });
}

// Het pannetje uit het logo, met een ster die opspringt als iets gekookt is.
const PAN = `<svg class="pan" viewBox="0 0 44 30" aria-hidden="true">
  <polygon class="pan-star" points="15,1 16.9,5.6 21.8,5.9 18,9 19.2,13.8 15,11.2 10.8,13.8 12,9 8.2,5.9 13.1,5.6"/>
  <path class="pan-body" d="M1.5 15.5 H29.5 Q28.6 27 21.5 27 H9.5 Q2.4 27 1.5 15.5 Z"/>
  <path class="pan-body" d="M29.5 16.6 L41.2 12.9 a1.6 1.6 0 0 1 1 3 L29.3 20.5 Z"/>
</svg>`;

/* ---------- Waaier ---------- */

const DECK_SIZE = 8;
function buildDeck(meal, skip = []) {
  const pool = allRecipes().filter(fitsWishes);
  const opts = { ratings: state.ratings, count: DECK_SIZE };
  let list = rankRecipes(pool, meal, taste(), { ...opts, seed: state.deck.seed, skip });
  if (list.length < 3) {
    // Alles al gezien: opnieuw schudden.
    state.deck.seed = Math.floor(Math.random() * 1e9);
    list = rankRecipes(pool, meal, taste(), { ...opts, seed: state.deck.seed });
  }
  return list.map((r) => r.id);
}
function ensureDeck() {
  if (!state.deck?.seed) state.deck = { seed: Math.floor(Math.random() * 1e9) };
  for (const [k] of MEALS) {
    const ids = (state.deck[k] || []).filter((id) => recipeById(id));
    state.deck[k] = ids.length >= 3 ? ids : buildDeck(k);
  }
}

function photoBox(r, cls = "") {
  const k = knownPhoto(r);
  return `<div class="photo m-${esc(r.meal || "avond")} ${k ? "has-photo" : ""} ${cls}" ${r.image?.photo ? `data-pid="${esc(r.image.photo)}"` : ""}>
      <span class="photo-fallback">${icon(MEAL_ICON[r.meal] || "utensils")}</span>
      <img data-photo="${esc(r.id)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" ${k ? `src="${esc(k.src)}"` : ""}>
      ${k?.credit && cls !== "thumb" ? `<a class="photo-credit" ${k.page ? `href="${esc(k.page)}"` : ""} target="_blank" rel="noopener">Foto: ${esc(k.credit)}</a>` : ""}
    </div>`;
}

const starNum = (avg) => avg.toFixed(1).replace(".", ",").replace(/,0$/, "");
function starsLine(id) {
  const list = (state.ratings?.[id] || []).filter((x) => x.stars);
  const avg = averageStars(list);
  if (avg == null) return "";
  return `<span class="stars-line">${icon("star", "inline filled")} ${starNum(avg)}<span class="muted"> (${list.length}×)</span></span>`;
}

function dishMeta(r) {
  const tags = (r.tags || []).filter((t) => !["zoet", "hartig"].includes(t)).slice(0, 2).map((t) => TASTE_LABEL[t] || t);
  return [r.minutes ? `${icon("clock", "inline")} ${r.minutes} min` : "", ...tags.map(esc)].filter(Boolean).join(" · ");
}

function dishCard(r) {
  const on = onMenu(r.id);
  const stars = starsLine(r.id);
  const h = taste().rec?.[r.id] || {};
  const kind = stars ? `<span class="dish-kind known">${stars}</span>`
    : h.p ? `<span class="dish-kind known">${icon("repeat", "inline")} Eerder gekozen</span>`
    : isOwn(r) ? `<span class="dish-kind known">${icon("book-open", "inline")} Eigen recept</span>`
    : `<span class="dish-kind new">${icon("sparkles", "inline")} Nieuw</span>`;
  return `
    <article class="dish ${on ? "picked" : ""}" data-dish="${esc(r.id)}">
      <div class="dish-photo" data-action="dish-open" data-id="${esc(r.id)}" role="button" aria-label="Recept ${esc(r.name)} bekijken">${photoBox(r)}</div>
      ${r.source ? `<span class="dish-source">${esc(r.source)}</span>` : ""}
      ${on ? `<span class="dish-check" aria-label="${on.status === "koken" ? "Bij Koken" : "Bij Voorlopig"}">${icon("check")}</span>`
        : state.favorites?.[r.id] ? `<span class="dish-check fav" aria-label="Favoriet">${icon("heart", "filled")}</span>` : ""}
      <div class="dish-body">
        ${kind}
        <h4 data-action="dish-open" data-id="${esc(r.id)}" role="button">${esc(r.name)}</h4>
        <div class="small muted dish-meta">${dishMeta(r)}</div>
        <div class="small dish-ing">${esc(r.ingredients.slice(0, 6).map((i) => i.name).join(", "))}</div>
        <button type="button" class="btn small block ${on ? "" : "primary"}" data-action="dish-pick" data-id="${esc(r.id)}" aria-pressed="${!!on}">
          ${on ? `${icon("check", "inline")} ${on.status === "koken" ? "Gaan we koken" : "Voorlopig"}` : `${icon("plus", "inline")} Voorlopig`}</button>
      </div>
    </article>`;
}

function fanBlock(meal) {
  const ids = (state.deck?.[meal] || []).filter((id) => recipeById(id));
  const busy = ui.busyMeal[meal];
  const n = (state.plan || []).filter((p) => p.status !== "gekookt" && recipeById(p.id)?.meal === meal).length;
  return `
    <section class="meal-block">
      <div class="meal-head">
        <h3>${icon(MEAL_ICON[meal])} ${MEAL_LABEL[meal]}</h3>
        ${n ? `<span class="badge good">${n} gekozen</span>` : ""}
      </div>
      ${busy ? `<p class="small muted search-note"><span class="spinner"></span> Claude zoekt recepten${chosenSites().length ? ` op ${esc(chosenSites().map((x) => x.name).join(", "))}` : ""}${searchWide() ? `${chosenSites().length ? " en" : " op"} vergelijkbare sites` : ""}...</p>` : ""}
      ${ui.mealError[meal] ? `<p class="small bad search-note">${esc(ui.mealError[meal])}</p>` : ""}
      <div class="fan" data-fan="${meal}">
        ${ids.map((id) => dishCard(recipeById(id))).join("")}
        <article class="dish more">
          <div class="popup-icon">${icon("refresh-cw")}</div>
          <p class="small">Zit er niets lekkers bij?</p>
          <button type="button" class="btn small block" data-action="deck-more" data-id="${meal}">Andere gerechten</button>
          ${!state.apiKey ? `<p class="small muted">Met een API-sleutel (Instellingen) zoekt Claude er echte recepten bij.</p>`
            : canSearch() ? `<button type="button" class="btn small block primary" data-action="deck-online" data-id="${meal}" ${busy ? "disabled" : ""}>${icon("search", "inline")} Recepten zoeken op internet</button>`
            : `<button type="button" class="btn small block" data-action="open-settings">Kies receptensites om te zoeken</button>`}
        </article>
      </div>
    </section>`;
}

function renderKiezen() {
  if (!taste().asked) {
    return `
      ${hero("utensils", "Wat eten jullie graag?", "Kies wat jullie normaal lekker vinden. De waaier stelt daar gerechten bij voor en leert van wat jullie kiezen en hoe jullie ze beoordelen.")}
      <div class="card">${tasteChips()}</div>
      ${bottomBar(`<button type="button" class="btn primary" data-action="taste-done">Verder</button>`)}`;
  }
  ensureDeck();
  const n = planItems("voorlopig").length;
  return `
    ${toRateCard()}
    ${MEALS.map(([k]) => fanBlock(k)).join("")}
    <div class="spacer"></div>
    ${addCard("Zelf een gerecht toevoegen", true)}
    ${bottomBar(`<button type="button" class="btn primary" data-action="tab" data-id="menu">${icon("users", "inline")} Naar voorlopig${n ? ` (${n})` : ""}</button>`)}`;
}

function addCard(title, toMenu) {
  const m = toMenu ? "1" : "";
  return `
    <div class="card tint-butter">
      <h3>${title}</h3>
      <p class="small muted">Een recept van een website (bijvoorbeeld Allerhande), een gerecht rond een paar ingrediënten die je in de aanbieding zag, of een foto uit een kookboek.</p>
      <div class="add-grid">
        <button type="button" class="btn" data-action="add" data-id="link" data-menu="${m}">${icon("link", "inline")} Via link</button>
        <button type="button" class="btn" data-action="add" data-id="deal" data-menu="${m}">${icon("sparkles", "inline")} Van ingrediënten</button>
        <button type="button" class="btn" data-action="add" data-id="foto" data-menu="${m}">${icon("camera", "inline")} Foto</button>
        <button type="button" class="btn" data-action="add" data-id="zelf" data-menu="${m}">${icon("pencil", "inline")} Zelf schrijven</button>
      </div>
    </div>`;
}

// Waaier: hoe verder een kaart van het midden, hoe kleiner en schuiner. Scrollpositie blijft bewaard.
function setupFans() {
  for (const fan of app.querySelectorAll("[data-fan]")) {
    const saved = ui.fanScroll[fan.dataset.fan];
    if (saved) fan.scrollLeft = saved;
    let raf = 0;
    fan.addEventListener("scroll", () => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; ui.fanScroll[fan.dataset.fan] = fan.scrollLeft; layoutFan(fan); });
    }, { passive: true });
    layoutFan(fan);
  }
}
function layoutFan(fan) {
  const mid = fan.scrollLeft + fan.clientWidth / 2;
  for (const card of fan.children) {
    const w = card.offsetWidth || 1;
    const d = Math.max(-3, Math.min(3, (card.offsetLeft + w / 2 - mid) / (w * 0.8)));
    if (card._d !== undefined && Math.abs(card._d - d) < 0.002) continue;
    card._d = d;
    card.style.setProperty("--d", d.toFixed(3));
    card.style.setProperty("--ad", Math.abs(d).toFixed(3));
    card.style.zIndex = String(50 - Math.round(Math.abs(d) * 10));
    if (Math.abs(d) < 0.35 && card.dataset.dish) ui.viewed.add(card.dataset.dish);
  }
}
function centerDish(card) {
  const fan = card.parentElement;
  fan.scrollTo({ left: card.offsetLeft + card.offsetWidth / 2 - fan.clientWidth / 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

// Echte recepten van de gekozen sites, vooraan in de waaier.
const ONLINE_COUNT = 6;
async function moreFromClaude(meal) {
  if (ui.busyMeal[meal]) return;
  ui.busyMeal[meal] = "online"; ui.mealError[meal] = ""; render();
  try {
    const avoid = allRecipes().filter((r) => r.meal === meal).map((r) => r.name).slice(0, 60);
    const found = await findOnlineRecipes(state.apiKey, { meal, count: ONLINE_COUNT, sites: chosenSites(), extraSites: extraSites(), avoid, ...profile() });
    const added = found.map((c) => fromClaude(c, { meal, origin: "online", url: c.url, source: String(c.source || "").slice(0, 60),
      ...(c.fits_house_rule === false && c.advice ? { advice: String(c.advice).slice(0, 300) } : {}) }));
    if (!added.length) throw new Error("Er zijn nu geen passende recepten gevonden. Probeer het nog eens.");
    for (const r of added) storeRecipe(r);
    ensureDeck();
    state.deck[meal] = [...added.map((r) => r.id), ...state.deck[meal].filter((id) => !added.some((r) => r.id === id))];
    ui.fanScroll[meal] = 0;
    toast(`${added.length} nieuwe ${added.length === 1 ? "gerecht" : "gerechten"} in de waaier`);
  } catch (e) {
    ui.mealError[meal] = apiError(e, "Dat lukte niet.");
  }
  ui.busyMeal[meal] = null;
  save();
  render();
}

/* ---------- Menu-scherm ---------- */

function personsCtl(scope, id, n) {
  return `
    <div class="qty persons" role="group" aria-label="Aantal personen">
      <button type="button" data-action="dec" data-scope="${scope}" data-id="${esc(id)}" aria-label="Minder personen">−</button>
      <span class="count">${n}<span class="unit"> pers.</span></span>
      <button type="button" class="plus" data-action="inc" data-scope="${scope}" data-id="${esc(id)}" aria-label="Meer personen">+</button>
    </div>`;
}

function planRow(p, mode) {
  const r = recipeById(p.id);
  const open = `data-action="plan-open" data-id="${esc(p.key)}"`;
  return `
    <div class="plan-row ${mode}">
      <div class="plan-top">
        <button type="button" class="plan-thumb" ${open} aria-label="Recept ${esc(r.name)} bekijken">${photoBox(r, "thumb")}</button>
        <div class="info">
          <button type="button" class="name link-like" ${open}>${esc(r.name)}</button>
          <div class="meta small muted">${MEAL_LABEL[r.meal || "avond"]}${r.minutes ? ` · ${r.minutes} min` : ""} ${starsLine(r.id)}</div>
        </div>
        <button type="button" class="btn small ghost icon-only" data-action="plan-remove" data-id="${esc(p.key)}" aria-label="${esc(r.name)} weghalen">${icon("x")}</button>
      </div>
      ${ingredientsFold(p, r)}
      <div class="plan-ctl">
        ${personsCtl("plan", p.key, p.persons || state.household)}
        ${mode === "voorlopig"
          ? `<button type="button" class="btn small primary" data-action="plan-confirm" data-id="${esc(p.key)}">Gaan we koken</button>`
          : `<button type="button" class="cooked-btn" data-action="plan-cooked" data-id="${esc(p.key)}" aria-label="${esc(r.name)} is gekookt">${PAN}<span>Gekookt!</span></button>`}
      </div>
    </div>`;
}

// Uitklapbare ingrediëntenlijst, omgerekend naar het aantal personen van dit gerecht (om te bestellen).
function ingredientsFold(p, r) {
  const open = ui.openIng.has(p.key);
  const persons = p.persons || state.household;
  const factor = persons / (r.servings || persons);
  return `
    <button type="button" class="ing-fold ${open ? "open" : ""}" data-action="ing-fold" data-id="${esc(p.key)}" aria-expanded="${open}">
      ${icon("shopping-basket", "inline")} Ingrediënten (${r.ingredients.length}) <span class="fold-arrow" aria-hidden="true"></span></button>
    ${open ? `<ul class="ing-list fold-list">${r.ingredients.map((i) => `<li>${esc(ingredientText(i, factor))}</li>`).join("")}</ul>
      <p class="small muted fold-note">Voor ${persons} ${persons === 1 ? "persoon" : "personen"}${Math.abs(factor - 1) > 0.01 ? ` (recept is voor ${r.servings})` : ""}.</p>` : ""}`;
}

function starButtons(action, id, current = 0, big = false) {
  return `<div class="stars ${big ? "big" : ""}" role="group" aria-label="Sterren">${[1, 2, 3, 4, 5].map((n) => `
    <button type="button" class="star-btn ${n <= current ? "on" : ""}" data-action="${action}" data-id="${esc(id)}" data-n="${n}" aria-label="${n} ${n === 1 ? "ster" : "sterren"}">${icon("star", n <= current ? "filled" : "")}</button>`).join("")}</div>`;
}

// Gekookt maar nog geen sterren: met één tik beoordelen.
function toRateCard() {
  const list = planItems("gekookt");
  if (!list.length) return "";
  return `
    <div class="card tint-mint">
      <h3>${icon("star", "inline")} Hoe was het?</h3>
      <p class="small muted">Tik het aantal sterren aan. Daar leert de waaier van.</p>
      <div class="rate-list">${list.map((p) => {
        const r = recipeById(p.id);
        return `
        <div class="rate-item">
          <div class="name">${esc(r.name)}</div>
          ${starButtons("rate-quick", p.key)}
          <div class="btn-row tight">
            <button type="button" class="btn small ghost" data-action="rate-open" data-id="${esc(p.key)}">Met opmerking</button>
            <button type="button" class="btn small ghost" data-action="rate-skip" data-id="${esc(p.key)}">Overslaan</button>
          </div>
        </div>`;
      }).join("")}</div>
    </div>`;
}

function renderMenu() {
  const draft = planItems("voorlopig");
  return `
    <div class="card">
      <h3>${icon("users", "inline")} Samen kiezen ${draft.length ? `<span class="badge">${draft.length}</span>` : ""}</h3>
      <p class="small muted">${draft.length ? "Ideeën voor de komende tijd. Kies samen wat jullie echt gaan koken; dat gaat naar Koken." : `Nog niets voorlopig. Kies gerechten uit de <button type="button" class="link-inline" data-action="tab" data-id="kiezen">waaier</button>, of schrijf hieronder losse ingrediënten op.`}</p>
      ${draft.length ? `${foldAllBtn("voorlopig", draft)}<div class="plan-list">${draft.map((p) => planRow(p, "voorlopig")).join("")}</div>` : ""}
      ${quickBlock()}
    </div>
    ${addCard("Iets anders toevoegen", true)}
    ${draft.length ? bottomBar(`<button type="button" class="btn primary" data-action="plan-confirm-all">${icon("cooking-pot", "inline")} Alles naar Koken (${draft.length})</button>`) : ""}`;
}

function foldAllBtn(status, list) {
  if (list.length < 2) return "";
  const allOpen = list.every((p) => ui.openIng.has(p.key));
  return `<button type="button" class="link-inline fold-all" data-action="ing-fold-all" data-id="${status}">${allOpen ? "Alle ingrediënten inklappen" : "Alle ingrediënten uitklappen"}</button>`;
}

function renderKoken() {
  const cook = planItems("koken");
  return `
    ${toRateCard()}
    <div class="card">
      <h3>${icon("cooking-pot", "inline")} Gaan we koken ${cook.length ? `<span class="badge good">${cook.length}</span>` : ""}</h3>
      ${cook.length
        ? `<p class="small muted">Wat hier staat, gaan we maken. Tik op een gerecht voor het recept, en op <em>Gekookt!</em> als het op tafel heeft gestaan.</p>
           ${foldAllBtn("koken", cook)}<div class="plan-list">${cook.map((p) => planRow(p, "koken")).join("")}</div>`
        : `<p class="small muted">Nog niets om te koken. Kies samen bij <button type="button" class="link-inline" data-action="tab" data-id="menu">Voorlopig</button> wat jullie gaan maken.</p>`}
    </div>`;
}

/* ---------- Het open regeltje: losse ingrediënten die een gerecht worden ---------- */

const QUICK_MIN = 2;
// Altijd minstens drie regels, en altijd één lege regel onderaan.
function quickItems() {
  const items = [...(state.quick?.items || [])];
  while (items.length && !items.at(-1).trim() && !(items.at(-2) ?? "x").trim()) items.pop();
  if (!items.length || items.at(-1).trim()) items.push("");
  while (items.length < QUICK_MIN) items.push("");
  return items;
}

function quickBlock() {
  const q = state.quick || {};
  const items = quickItems();
  return `
    <div class="quick">
      <div class="quick-head">${icon("plus", "inline")} Nieuw gerecht van losse ingrediënten</div>
      <label class="quick-label" for="quick-name">Naam</label>
      <div class="input-btn">
        <input type="text" id="quick-name" data-input="quick-name" value="${esc(q.name || "")}">
        ${state.apiKey ? `<button type="button" class="name-ai" data-action="quick-name-ai" ${ui.nameBusy ? "disabled" : ""} aria-label="Laat Claude een naam bedenken">${ui.nameBusy ? `<span class="spinner"></span>` : icon("sparkles")}</button>` : ""}
      </div>
      <div class="quick-label">Ingrediënten</div>
      <div class="quick-items">${items.map((v, i) => `
        <input type="text" class="quick-ing" data-input="quick-ing" data-id="${i}" value="${esc(v)}" aria-label="Ingrediënt ${i + 1}" enterkeyhint="next">`).join("")}</div>
      <div class="seg quick-meal" role="group" aria-label="Soort gerecht">${MEALS.map(([k, l]) => `<button type="button" class="${(q.meal || "avond") === k ? "on" : ""}" data-action="quick-meal" data-id="${k}">${l}</button>`).join("")}</div>
      ${ui.quickBusy ? `<p class="small muted"><span class="spinner"></span> Claude maakt er een recept van...</p>` : ""}
      ${ui.quickError ? `<p class="small bad">${esc(ui.quickError)}</p>` : ""}
      <div class="btn-row">
        ${state.apiKey ? `<button type="button" class="btn small primary" data-action="quick-claude" ${ui.quickBusy ? "disabled" : ""}>${icon("sparkles", "inline")} Maak er een recept van</button>` : ""}
        <button type="button" class="btn small" data-action="quick-save" ${ui.quickBusy ? "disabled" : ""}>Zo toevoegen</button>
      </div>
    </div>`;
}

// "400 g kipdijen" → { amount: "400 g", name: "kipdijen" }
const UNIT = "g|gr|gram|kg|ml|cl|dl|l|liter|el|tl|eetlepels?|theelepels?|stuks?|blik(?:ken|je|jes)?|pak(?:ken|je|jes)?|zak(?:ken|je|jes)?|bos(?:sen|je)?|tenen|teen|plakken|plak|snufje|handje|handjes";
function splitIngredient(text) {
  const t = text.trim();
  const m = t.match(new RegExp(`^((?:\\d+(?:[.,]\\d+)?|½|¼|¾|\\d+/\\d+)(?:\\s*-\\s*\\d+)?\\s*(?:(?:${UNIT})\\b)?)\\s+(.+)$`, "i"));
  return m ? { amount: m[1].trim(), name: m[2].trim() } : { amount: "", name: t };
}

function quickFilled() { return (state.quick?.items || []).map((x) => x.trim()).filter(Boolean); }
function clearQuick() { state.quick = { name: "", meal: state.quick?.meal || "avond", items: [] }; }

function quickSave() {
  const items = quickFilled();
  const name = (state.quick?.name || "").trim();
  if (!items.length) { toast("Schrijf eerst een paar ingrediënten op"); return; }
  if (!name) { toast("Geef het gerecht een naam, of laat Claude er een recept van maken"); app.querySelector('[data-input="quick-name"]')?.focus(); return; }
  const r = { id: "eigen:" + uid(), name, meal: state.quick.meal || "avond", minutes: 0, servings: state.household, tags: [],
    ingredients: items.map(splitIngredient), steps: [], origin: "eigen", added: Date.now() };
  storeRecipe(r);
  addToPlan(r.id);
  clearQuick();
  save(); render();
  toast("Staat bij Voorlopig. Tik erop om de bereiding toe te voegen.");
}

async function quickName() {
  const items = quickFilled();
  if (!items.length) { toast("Schrijf eerst een paar ingrediënten op"); return; }
  ui.nameBusy = true; ui.quickError = ""; render();
  try {
    state.quick = { ...state.quick, name: await nameDish(state.apiKey, { ingredients: items, meal: state.quick?.meal || "avond" }) };
    save();
  } catch (e) {
    ui.quickError = apiError(e, "Dat lukte niet.");
  }
  ui.nameBusy = false;
  render();
}

async function quickClaude() {
  const items = quickFilled();
  if (!items.length) { toast("Schrijf eerst een paar ingrediënten op"); return; }
  const name = (state.quick?.name || "").trim();
  const meal = state.quick?.meal || "avond";
  ui.quickBusy = true; ui.quickError = ""; render();
  try {
    const c = await recipeFromIngredients(state.apiKey, { ingredients: items.join(", "), meal, wish: name ? `Het gerecht heet "${name}".` : "", ...profile() });
    const r = fromClaude(c, { meal, origin: "deal", ...(name ? { name } : {}) });
    storeRecipe(r);
    addToPlan(r.id);
    clearQuick();
    save();
    toast(`${r.name} staat bij Voorlopig`);
  } catch (e) {
    ui.quickError = apiError(e, "Dat lukte niet.");
  }
  ui.quickBusy = false;
  render();
}

/* ---------- Receptenbank ---------- */

// Keukens om op te filteren (uit de kenmerken van een recept).
const CUISINES = ["italiaans", "aziatisch", "mexicaans", "hollands", "mediterraan", "indiaas"];
const cuisineOf = (r) => (r.tags || []).find((t) => CUISINES.includes(t)) || "";

// Waar een recept vandaan komt.
function originOf(r) {
  if (!isOwn(r)) return "std";
  if (r.source) return "site:" + r.source;
  if (r.origin === "foto") return "foto";
  if (r.origin === "claude" || r.origin === "deal") return "claude";
  if (r.origin === "link" || r.origin === "online") return "link";
  return "eigen";
}
const ORIGIN_LABEL = { std: "Mulchelin-basis", eigen: "Eigen recept", claude: "Bedacht door Claude", foto: "Foto uit kookboek", link: "Via een link" };
const originLabel = (k) => (k.startsWith("site:") ? k.slice(5) : ORIGIN_LABEL[k] || k);

function filterSelect(input, label, value, options) {
  return `<label class="filter-select ${value !== "alle" ? "on" : ""}"><span class="sr-only">${label}</span>
    <select data-input="${input}" aria-label="${label}">${options.map(([k, l]) => `<option value="${esc(k)}" ${k === value ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
}

function renderRecepten() {
  const q = norm(ui.recSearch).trim();
  const t = taste();
  const all = allRecipes();
  // Opties alleen voor wat er echt in de bibliotheek staat; een filter dat niet meer bestaat, valt terug op "alle".
  const cuisines = CUISINES.filter((k) => all.some((r) => cuisineOf(r) === k));
  const origins = [...new Set(all.map(originOf))].sort((a, b) => {
    const order = (k) => (k.startsWith("site:") ? 5 : ["std", "eigen", "claude", "foto", "link"].indexOf(k));
    return order(a) - order(b) || originLabel(a).localeCompare(originLabel(b), "nl");
  });
  if (ui.recCuisine !== "alle" && !cuisines.includes(ui.recCuisine)) ui.recCuisine = "alle";
  if (ui.recOrigin !== "alle" && !origins.includes(ui.recOrigin)) ui.recOrigin = "alle";
  const list = all
    .filter((r) => ui.recFilter !== "fav" || state.favorites?.[r.id])
    .filter((r) => ui.recMeal === "alle" || (r.meal || "avond") === ui.recMeal)
    .filter((r) => ui.recCuisine === "alle" || cuisineOf(r) === ui.recCuisine)
    .filter((r) => ui.recOrigin === "alle" || originOf(r) === ui.recOrigin)
    .filter((r) => !q || norm(r.name).includes(q) || r.ingredients.some((i) => norm(i.name).includes(q)))
    .map((r) => ({ r, s: (state.favorites?.[r.id] ? 100 : 0) + recipeScore(r, t, state.ratings) }))
    .sort((a, b) => b.s - a.s || a.r.name.localeCompare(b.r.name, "nl"))
    .map(({ r }) => r);
  ui.recList = list;
  const favCount = Object.keys(state.favorites || {}).filter((id) => recipeById(id)).length;
  const filtered = ui.recFilter === "fav" || ui.recMeal !== "alle" || ui.recCuisine !== "alle" || ui.recOrigin !== "alle" || q;
  const groups = MEALS
    .map(([k, l]) => [k, l, list.filter((r) => (r.meal || "avond") === k)])
    .filter(([, , rows]) => rows.length);
  return `
    <div class="card library-head">
      <div class="library-title">${icon("library-big")}<div><h2>Bibliotheek</h2>
        <div class="small muted">${filtered ? `${list.length} van ${all.length} recepten` : `${all.length} recepten`}${favCount ? ` · ${favCount} favoriet${favCount === 1 ? "" : "en"}` : ""}</div></div></div>
      <div class="search">
        <input type="search" data-input="rec-search" placeholder="Zoek op naam of ingrediënt" value="${esc(ui.recSearch)}" autocomplete="off" aria-label="Zoek recepten">
      </div>
      <div class="filters">
        <button type="button" class="chip ${ui.recFilter === "fav" ? "on" : ""}" data-action="rec-filter" data-id="${ui.recFilter === "fav" ? "alle" : "fav"}" aria-pressed="${ui.recFilter === "fav"}">${icon("heart", "inline")} Favorieten</button>
        ${filterSelect("rec-meal", "Soort", ui.recMeal, [["alle", "Alle soorten"], ...MEALS.map(([k, l]) => [k, l])])}
        ${filterSelect("rec-cuisine", "Keuken", ui.recCuisine, [["alle", "Alle keukens"], ...cuisines.map((k) => [k, TASTE_LABEL[k]])])}
        ${filterSelect("rec-origin", "Herkomst", ui.recOrigin, [["alle", "Alle herkomst"], ...origins.map((k) => [k, originLabel(k)])])}
        ${filtered ? `<button type="button" class="link-inline" data-action="rec-clear">Wis filters</button>` : ""}
      </div>
      ${list.length ? `<button type="button" class="btn small rec-export" data-action="rec-export" ${ui.exportBusy ? "disabled" : ""}>
        ${ui.exportBusy ? `<span class="spinner"></span> Bestand maken...` : `${icon("share", "inline")} ${list.length === 1 ? "Dit recept" : filtered ? `Deze ${list.length} recepten` : `Alle ${list.length} recepten`} delen als bestand`}</button>` : ""}
    </div>
    ${groups.length ? groups.map(([k, label, rows]) => `
      <section class="lib-group">
        <h3 class="lib-title">${icon(MEAL_ICON[k])} ${label} <span class="muted">${rows.length}</span></h3>
        <div class="card lib-list">${rows.map(libRow).join("")}</div>
      </section>`).join("")
      : `<div class="card"><div class="empty">${ui.recFilter === "fav" && !favCount ? "Nog geen favorieten. Tik bij een recept op het hartje." : "Geen recepten gevonden."}</div></div>`}
    ${addCard("Recept toevoegen", false)}
    ${(state.hidden || []).length ? `<button type="button" class="btn small ghost" data-action="recipes-unhide">Verwijderde basisrecepten terugzetten (${state.hidden.length})</button>` : ""}`;
}

function libRow(r) {
  const fav = !!state.favorites?.[r.id];
  const plan = onMenu(r.id);
  const origin = originOf(r);
  const meta = [r.minutes ? `${r.minutes} min` : "", TASTE_LABEL[cuisineOf(r)] || "", origin === "std" ? "" : originLabel(origin)].filter(Boolean).map(esc).join(" · ");
  return `
    <div class="lib-row">
      <button type="button" class="lib-open" data-action="recipe-open" data-id="${esc(r.id)}">
        ${photoBox(r, "thumb")}
        <span class="lib-info">
          <span class="lib-name">${esc(r.name)}</span>
          <span class="small muted">${meta}${r.edited ? " · aangepast" : ""}</span>
          ${starsLine(r.id) || plan ? `<span class="small">${starsLine(r.id)} ${plan ? `<span class="badge good">${plan.status === "koken" ? "bij Koken" : "voorlopig"}</span>` : ""}</span>` : ""}
        </span>
      </button>
      <button type="button" class="lib-btn ${fav ? "on" : ""}" data-action="fav-toggle" data-id="${esc(r.id)}" aria-pressed="${fav}" aria-label="Favoriet: ${esc(r.name)}">${icon("heart", fav ? "filled" : "")}</button>
      <button type="button" class="lib-btn" data-action="${isOwn(r) ? "recipe-delete" : "recipe-hide"}" data-id="${esc(r.id)}" aria-label="${esc(r.name)} verwijderen">${icon("trash-2")}</button>
    </div>`;
}

/* ---------- Recept bekijken ---------- */

function detailPlan(r) {
  return (ui.planKey && (state.plan || []).find((x) => x.key === ui.planKey && x.id === r.id)) || null;
}
function detailPersons(r) {
  const p = detailPlan(r);
  return p ? p.persons || state.household : ui.persons[r.id] || state.household;
}

const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;

function aiCard(r) {
  if (!state.apiKey) {
    return `<div class="card tint-lavender"><h3>${icon("sparkles", "inline")} Aanpassen met Claude</h3>
      <p class="small muted">Zeg of typ wat je anders wilt ("geen champignons, doe er paprika in"), en Claude past het recept blijvend aan.
      Daarvoor is een API-sleutel nodig.</p>
      <button type="button" class="btn small" data-action="open-settings">Naar Instellingen</button></div>`;
  }
  const log = ui.aiLog[r.id] || [];
  return `
    <div class="card tint-lavender ai-card">
      <h3>${icon("sparkles", "inline")} Aanpassen met Claude</h3>
      <p class="small muted">Zeg wat je anders wilt, bijvoorbeeld "vervang de room door kokosmelk" of "maak het pittiger". Claude past het recept blijvend aan; terugdraaien kan altijd.</p>
      ${log.length ? `<div class="ai-log">${log.slice(-6).map((m) => `<div class="ai-msg ${m.who}">${esc(m.text)}</div>`).join("")}</div>` : ""}
      ${ui.aiBusy ? `<p class="small muted"><span class="spinner"></span> Claude past het recept aan...</p>` : ""}
      <div class="ai-input">
        ${SR() ? `<button type="button" class="btn mic-btn ${ui.listening === "ai" ? "on" : ""}" data-action="ai-mic" data-id="${esc(r.id)}" aria-pressed="${ui.listening === "ai"}" aria-label="${ui.listening === "ai" ? "Stoppen met luisteren" : "Inspreken"}">${icon("mic")}</button>` : ""}
        <textarea data-input="ai-text" rows="2" aria-label="Wat wil je veranderen?" placeholder="${ui.listening === "ai" ? "Ik luister..." : "Wat wil je veranderen?"}">${esc(ui.aiText)}</textarea>
        <button type="button" class="btn primary send-btn" data-action="ai-send" data-id="${esc(r.id)}" ${ui.aiBusy ? "disabled" : ""} aria-label="Versturen">${icon("send")}</button>
      </div>
      ${SR() ? "" : `<p class="small muted" style="margin:8px 0 0">Inspreken: tik in het tekstvak en gebruik de microfoon van je toetsenbord.</p>`}
      ${ui.aiUndo?.id === r.id ? `<div class="btn-row" style="margin-top:10px"><button type="button" class="btn small" data-action="ai-undo">${icon("undo-2", "inline")} Laatste aanpassing terugdraaien</button></div>` : ""}
    </div>`;
}

function renderDetail(r) {
  const persons = detailPersons(r);
  const factor = persons / (r.servings || persons);
  const scaled = Math.abs(factor - 1) > 0.01;
  const ratings = (state.ratings?.[r.id] || []).slice().reverse();
  const plan = onMenu(r.id);
  const fav = !!state.favorites?.[r.id];
  return `
    <button type="button" class="btn small" data-action="back">${icon("arrow-left", "inline")} Terug</button>
    <div class="spacer"></div>
    <div class="card recipe-head">
      ${photoBox(r, "banner")}
      <div class="head-row">
        <h2>${esc(r.name)}</h2>
        <button type="button" class="fav-btn ${fav ? "on" : ""}" data-action="fav-toggle" data-id="${esc(r.id)}" aria-pressed="${fav}" aria-label="Favoriet">${icon("heart", fav ? "filled" : "")}</button>
      </div>
      <p class="small muted">${MEAL_LABEL[r.meal || "avond"]}${r.minutes ? ` · ${r.minutes} min` : ""}${r.source ? ` · ${esc(r.source)}` : ""}${r.edited ? " · aangepast" : ""} ${starsLine(r.id)}</p>
      ${r.tags?.length ? `<div class="chips">${r.tags.map((t) => `<span class="chip small">${esc(TASTE_LABEL[t] || t)}</span>`).join("")}</div>` : ""}
    </div>
    ${r.advice ? `
      <div class="card tint-peach">
        <p class="small" style="margin-top:0"><strong>Huisregel:</strong> ${esc(r.advice)}</p>
        <div class="btn-row">
          ${state.apiKey ? `<button type="button" class="btn small primary" data-action="ai-advice" data-id="${esc(r.id)}">Laat Claude het zo aanpassen</button>` : ""}
          <button type="button" class="btn small ghost" data-action="advice-hide" data-id="${esc(r.id)}">Zo laten</button>
        </div>
      </div>` : ""}
    <div class="card">
      <div class="sort-row">
        <h3 style="margin:0">Ingrediënten</h3>
        ${personsCtl("detail", r.id, persons)}
      </div>
      <ul class="ing-list">${r.ingredients.map((i) => `<li>${esc(ingredientText(i, factor))}</li>`).join("")}</ul>
      ${scaled ? `<p class="small muted">Omgerekend van ${r.servings} naar ${persons} personen.</p>` : ""}
    </div>
    <div class="card">
      <h3>Bereiding</h3>
      ${r.steps?.length ? `<ol class="recipe-steps">${r.steps.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>` : `<p class="small muted">Nog geen bereiding. Tik op Wijzigen om die toe te voegen.</p>`}
      ${scaled && r.steps?.length ? `<p class="small muted">De stappen zijn geschreven voor ${r.servings} personen.</p>` : ""}
      ${/^https?:\/\//i.test(r.url || "") ? `<a class="btn small" href="${esc(r.url)}" target="_blank" rel="noopener">${icon("external-link", "inline")} Origineel recept${r.source ? ` op ${esc(r.source)}` : ""}</a>` : ""}
    </div>
    ${aiCard(r)}
    <div class="card">
      <h3>Beoordelingen</h3>
      ${ratings.length ? `<div class="rating-list">${ratings.map((x) => `
        <div class="rating-item">
          ${x.stars ? `<span class="stars-text" aria-label="${x.stars} sterren">${"★".repeat(x.stars)}<span class="off">${"★".repeat(5 - x.stars)}</span></span> <span class="small">${STAR_LABEL[x.stars]}</span>` : ""}
          <span class="small muted">${new Date(x.at).toLocaleDateString("nl-NL", { day: "numeric", month: "short", year: "numeric" })}</span>
          ${x.note ? `<div class="small">“${esc(x.note)}”</div>` : ""}
        </div>`).join("")}</div>` : `<p class="small muted">Nog niet beoordeeld.</p>`}
      <button type="button" class="btn small" data-action="rate-recipe" data-id="${esc(r.id)}">${icon("star", "inline")} Beoordelen</button>
    </div>
    <div class="btn-row">
      <button type="button" class="btn" data-action="recipe-edit" data-id="${esc(r.id)}">${icon("pencil", "inline")} Wijzigen</button>
      ${r.edited ? `<button type="button" class="btn ghost" data-action="recipe-reset" data-id="${esc(r.id)}">Terug naar het origineel</button>` : ""}
      ${isOwn(r)
        ? `<button type="button" class="btn ghost" data-action="recipe-delete" data-id="${esc(r.id)}">${icon("trash-2", "inline")} Verwijderen</button>`
        : `<button type="button" class="btn ghost" data-action="recipe-hide" data-id="${esc(r.id)}">${icon("trash-2", "inline")} Verwijderen</button>`}
    </div>
    ${bottomBar(plan
      ? `<button type="button" class="btn" data-action="tab" data-id="${plan.status === "koken" ? "koken" : "menu"}">${icon("check", "inline")} Staat bij ${plan.status === "koken" ? "Koken" : "Voorlopig"}</button>`
      : `<button type="button" class="btn primary" data-action="plan-add" data-id="${esc(r.id)}">${icon("plus", "inline")} Bij Voorlopig zetten</button>`)}`;
}

/* ---------- Recept wijzigen of nieuw ---------- */

function draftFrom(r) {
  return {
    id: r.id || null, name: r.name || "", meal: r.meal || "avond", minutes: r.minutes || 0, servings: r.servings || state.household,
    tags: [...(r.tags || [])], ingredients: (r.ingredients || []).map((i) => ({ amount: i.amount || "", name: i.name || "" })),
    stepsText: (r.steps || []).join("\n"), url: r.url || "", source: r.source || "", image: r.image || null,
    origin: r.origin || "eigen", advice: r.advice || "", added: r.added || Date.now(), isNew: !!r.isNew,
  };
}

function renderEdit() {
  const d = ui.draft;
  return `
    <button type="button" class="btn small" data-action="back">Annuleren</button>
    <div class="spacer"></div>
    <div class="card tint-butter">
      <h2>${d.isNew ? "Nieuw recept" : "Recept wijzigen"}</h2>
      ${d.isNew ? "" : `<p class="small muted">Wat je hier verandert, blijft zo: ook in de waaier, bij Voorlopig en bij Koken.</p>`}
      ${d.image?.src || d.image?.photo ? `<div class="draft-photo">${photoBox({ ...d, id: "draft" }, "thumb")}
        <span class="small muted">${d.image.photo ? "Foto van het gerecht" : "Foto van de website"}</span>
        <button type="button" class="btn small ghost" data-action="draft-photo-remove" aria-label="Foto weghalen">${icon("x", "inline")} Weghalen</button></div>` : ""}
      <label class="field-label" for="d-name">Naam</label>
      <input id="d-name" type="text" data-input="draft-name" placeholder="Bijv. Ovenschotel met kip en broccoli" value="${esc(d.name)}">
      <div class="spacer"></div>
      <div class="seg" role="group" aria-label="Soort gerecht">${MEALS.map(([k, l]) => `<button type="button" class="${d.meal === k ? "on" : ""}" data-action="draft-meal" data-id="${k}">${l}</button>`).join("")}</div>
      <div class="spacer"></div>
      <div class="toggle-row"><span>Voor hoeveel personen</span>${personsCtl("draft", "servings", d.servings)}</div>
      <div class="toggle-row"><label for="d-min">Bereidingstijd (minuten)</label>
        <input id="d-min" class="narrow" type="number" inputmode="numeric" min="0" data-input="draft-minutes" value="${d.minutes || ""}"></div>
    </div>
    <div class="card">
      <h3>Ingrediënten</h3>
      <p class="small muted">Wil je iets niet? Verander de naam, of haal het weg met het kruisje.</p>
      <div class="ing-edit">${d.ingredients.map((i, n) => `
        <div class="ing-row">
          <input type="text" class="amount" data-input="draft-amount" data-id="${n}" placeholder="400 g" value="${esc(i.amount)}" aria-label="Hoeveelheid">
          <input type="text" class="ing-name" data-input="draft-ing" data-id="${n}" placeholder="ingrediënt" value="${esc(i.name)}" aria-label="Ingrediënt">
          <button type="button" class="btn small ghost icon-only" data-action="draft-ing-remove" data-id="${n}" aria-label="Weghalen">${icon("x")}</button>
        </div>`).join("")}</div>
      <button type="button" class="btn small" data-action="draft-ing-add">${icon("plus", "inline")} Ingrediënt</button>
    </div>
    <div class="card">
      <h3>Bereiding</h3>
      <p class="small muted">Elke regel is een stap.</p>
      <textarea data-input="draft-steps" rows="8" aria-label="Bereiding" placeholder="Snijd de groente.&#10;Bak de kip goudbruin.">${esc(d.stepsText)}</textarea>
      <div class="spacer"></div>
      <label class="field-label" for="d-url">Link naar het recept (mag leeg)</label>
      <input id="d-url" type="url" inputmode="url" data-input="draft-url" placeholder="https://..." value="${esc(d.url)}">
      <div class="spacer"></div>
      <span class="field-label">Kenmerken</span>
      <div class="chips">${TASTES.map(([k, l]) => `<button type="button" class="chip small ${d.tags.includes(k) ? "on" : ""}" data-action="draft-tag" data-id="${k}" aria-pressed="${d.tags.includes(k)}">${esc(l)}</button>`).join("")}</div>
    </div>
    ${d.isNew ? `<div class="card"><label class="toggle-row"><span>Ook bij Voorlopig zetten</span>
      <input type="checkbox" data-input="draft-tomenu" ${ui.addToMenu ? "checked" : ""}></label></div>` : ""}
    ${bottomBar(`<button type="button" class="btn primary" data-action="draft-save">Opslaan</button>`)}`;
}

function saveDraft() {
  const d = ui.draft;
  if (!d.name.trim()) { toast("Geef het recept een naam"); return null; }
  const ingredients = d.ingredients.filter((i) => i.name.trim());
  if (!ingredients.length) { toast("Voeg minstens één ingrediënt toe"); return null; }
  const url = d.url.trim();
  const r = {
    id: d.id || "eigen:" + uid(), name: d.name.trim(), meal: d.meal, minutes: Number(d.minutes) || 0, servings: d.servings,
    tags: d.tags, ingredients, steps: d.stepsText.split(/\n+/), url: /^https?:\/\//.test(url) ? url : undefined,
    source: d.source || undefined, image: d.image || undefined, origin: d.origin, advice: d.advice || undefined, added: d.added,
  };
  storeRecipe(r);
  if (d.isNew && ui.addToMenu) addToPlan(r.id);
  ui.draft = null;
  if (r.image?.photo) photosSoon();
  return r.id;
}

/* ---------- Recepten delen als bestand (schema.org/Recipe) ---------- */
// Eén JSON-bestand dat een andere receptenapp kan inlezen. Zie EXPORT.md voor het formaat.

const MEAL_CATEGORY = { avond: "Diner", lunch: "Lunch", tussendoor: "Tussendoortje" };

async function recipeForExport(r) {
  const ratings = (state.ratings?.[r.id] || []).filter((x) => x.stars || x.note);
  const stars = averageStars(ratings.filter((x) => x.stars));
  let image = "";
  if (r.image?.photo) image = (await photoSrc(r.image.photo).catch(() => null)) || "";
  else if (/^https:\/\//.test(r.image?.src || "")) image = r.image.src;
  const steps = (r.steps || []).map((x) => String(x).trim()).filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "Recipe",
    identifier: "mulchelin:" + r.id,
    name: r.name,
    recipeCategory: MEAL_CATEGORY[r.meal || "avond"],
    ...(cuisineOf(r) ? { recipeCuisine: TASTE_LABEL[cuisineOf(r)] } : {}),
    keywords: (r.tags || []).map((t) => TASTE_LABEL[t] || t).join(", "),
    recipeYield: `${r.servings || state.household} personen`,
    ...(r.minutes ? { totalTime: `PT${r.minutes}M` } : {}),
    recipeIngredient: (r.ingredients || []).map((i) => ingredientText(i)).filter(Boolean),
    recipeInstructions: steps.map((text) => ({ "@type": "HowToStep", text })),
    ...(image ? { image } : {}),
    ...(r.url ? { url: r.url } : {}),
    ...(r.source ? { publisher: { "@type": "Organization", name: r.source } } : {}),
    ...(stars != null ? { aggregateRating: { "@type": "AggregateRating", ratingValue: Math.round(stars * 10) / 10, ratingCount: ratings.filter((x) => x.stars).length, bestRating: 5, worstRating: 1 } } : {}),
    mulchelin: {
      meal: r.meal || "avond",
      servings: r.servings || state.household,
      minutes: r.minutes || 0,
      tags: r.tags || [],
      ingredients: (r.ingredients || []).map((i) => ({ amount: i.amount || "", name: i.name || "" })),
      favorite: !!state.favorites?.[r.id],
      ratings: ratings.map((x) => ({ stars: x.stars || null, note: x.note || "", at: x.at ? new Date(x.at).toISOString() : null })),
      origin: originLabel(originOf(r)),
      ...(r.advice ? { advice: r.advice } : {}),
      added: r.added ? new Date(r.added).toISOString() : null,
    },
  };
}

async function exportRecipes(list) {
  if (!list.length || ui.exportBusy) return;
  ui.exportBusy = true; render();
  try {
    const recipes = [];
    for (const r of list) recipes.push(await recipeForExport(r));
    const data = { format: "mulchelin-export", version: 1, exported: new Date().toISOString(), count: recipes.length, recipes };
    const name = `mulchelin-recepten-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([JSON.stringify(data, null, 2)], name, { type: "application/json" });
    let shared = false;
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: "Recepten uit Mulchelin" }); shared = true; }
      catch (e) { if (e?.name === "AbortError") shared = true; } // zelf geannuleerd: niet ook nog downloaden
    }
    if (!shared) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(file);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast(`${recipes.length} recepten opgeslagen als ${name}`);
    }
  } catch {
    toast("Het bestand kon niet worden gemaakt");
  }
  ui.exportBusy = false; render();
}

/* ---------- Toevoegen: link, eigen gerecht, foto ---------- */

// De foto van het gerecht (uit een kookboek) krijgt een eigen plekje: op dit toestel en, bij delen, als eigen
// document in het huishouden. Het recept bewaart alleen het nummer.
async function addDishPhoto(r, box) {
  const n = Number(box?.photo) || 0;
  const source = ui.photos[n - 1];
  if (!source) return;
  try {
    r.image = { photo: newPhoto(await cropThumb(source.dataUrl, box)) };
  } catch { /* geen bruikbare uitsnede: dan het gewone plaatje */ }
}

const MAX_PHOTOS = 4;
function renderAdd() {
  const k = ui.addKind;
  const needKey = !state.apiKey;
  const title = { link: "Recept via een link", deal: "Gerecht van een paar ingrediënten", foto: "Recept van een foto" }[k];
  const intro = {
    link: "Plak de link van een recept, bijvoorbeeld van Allerhande. Claude haalt de foto, ingrediënten en bereiding op; daarna kun je alles nog aanpassen. Tip: op je telefoon kun je ook vanuit de AH-app of de browser op Delen tikken en Mulchelin kiezen.",
    deal: "Zag je een goede aanbieding? Noem een paar ingrediënten en Claude maakt er een gerecht van dat bij jullie past: vooral groente en eiwit, met een beetje koolhydraten.",
    foto: "Maak een foto van een recept in een kookboek of tijdschrift (of twee, als het doorloopt).",
  }[k];
  let body = "";
  if (k === "link") {
    body = `
      <label class="field-label" for="add-url">Link naar het recept</label>
      <input id="add-url" type="url" inputmode="url" autocomplete="off" data-input="add-url" placeholder="https://www.ah.nl/allerhande/recept/..." value="${esc(ui.addUrl)}">
      <details class="how" style="margin-top:10px"><summary>Of plak de tekst van het recept</summary>
        <textarea data-input="add-text" rows="6" aria-label="Recepttekst" placeholder="Plak hier de recepttekst">${esc(ui.addText)}</textarea></details>`;
  } else if (k === "deal") {
    body = `
      <label class="field-label" for="deal-text">Welke ingrediënten?</label>
      <textarea id="deal-text" data-input="deal-text" rows="2" placeholder="Bijv. zalm en spinazie, of kipdijen en paprika">${esc(ui.dealText)}</textarea>
      <div class="spacer"></div>
      <div class="seg" role="group" aria-label="Soort gerecht">${MEALS.map(([m, l]) => `<button type="button" class="${ui.dealMeal === m ? "on" : ""}" data-action="deal-meal" data-id="${m}">${l}</button>`).join("")}</div>
      <div class="spacer"></div>
      <label class="field-label" for="deal-wish">Extra wens (mag leeg)</label>
      <input id="deal-wish" type="text" data-input="deal-wish" placeholder="Bijv. uit de oven, of binnen 30 minuten" value="${esc(ui.dealWish)}">`;
  } else {
    const full = ui.photos.length >= MAX_PHOTOS;
    body = `
      <div class="photo-pick">
        <label class="photo-drop ${full ? "disabled" : ""}"><input type="file" accept="image/*" capture="environment" data-input="add-photo" ${full ? "disabled" : ""}>${icon("camera", "big")}<span>Foto maken</span></label>
        <label class="photo-drop ${full ? "disabled" : ""}"><input type="file" accept="image/*" multiple data-input="add-photo" ${full ? "disabled" : ""}>${icon("images", "big")}<span>Uit je foto's</span></label>
      </div>
      ${ui.photos.length ? `<div class="thumbs">${ui.photos.map((p, i) => `
        <div class="thumb"><img src="${p.dataUrl}" alt="Foto ${i + 1}"><button type="button" data-action="photo-remove" data-id="${i}" aria-label="Foto weghalen">×</button></div>`).join("")}</div>` : ""}`;
  }
  return `
    <button type="button" class="btn small" data-action="back">Annuleren</button>
    <div class="spacer"></div>
    <div class="card tint-lavender">
      <h2>${title}</h2>
      <p class="muted">${intro}</p>
      ${needKey ? `<p class="small"><span class="badge rose">Let op</span> Hiervoor is een API-sleutel van Claude nodig.</p>
        <button type="button" class="btn small" data-action="open-settings">Naar Instellingen</button><div class="spacer"></div>` : ""}
      ${body}
      <div class="spacer"></div>
      <label class="toggle-row"><span class="small">Op het voorlopige menu zetten</span><input type="checkbox" data-input="add-tomenu" ${ui.addToMenu ? "checked" : ""}></label>
      <button type="button" class="btn primary block" data-action="add-run" ${ui.addBusy || needKey ? "disabled" : ""}>
        ${ui.addBusy ? `<span class="spinner"></span> ${k === "deal" ? "Claude bedenkt een gerecht..." : "Bezig met lezen..."}` : k === "deal" ? "Maak een gerecht" : k === "link" ? "Recept ophalen" : "Recept lezen"}</button>
      ${ui.addError ? `<p class="small"><span class="badge rose">Let op</span> ${esc(ui.addError)}</p>` : ""}
    </div>`;
}

function sourceName(url) {
  try {
    const host = new URL(url).host.replace(/^www\./, "");
    if (/(^|\.)ah\.nl$/.test(host)) return "Allerhande";
    return RECIPE_SITES.find((x) => host === x.domain || host.endsWith("." + x.domain))?.name || host;
  } catch { return ""; }
}

async function runAdd() {
  const k = ui.addKind;
  let url = "";
  let text = "";
  if (k === "link") {
    const field = ui.addUrl.trim();
    url = findUrl(field) || (field && !/\s/.test(field) && /\.[a-z]{2,}/i.test(field) ? "https://" + field.replace(/^\/+/, "") : "");
    text = ui.addText.trim();
    if (!url && text && findUrl(text) && text.replace(findUrl(text), "").trim().length < 40) { url = findUrl(text); text = ""; }
    if (!url && !text) { toast("Plak eerst een link of de tekst van een recept"); return; }
  } else if (k === "deal" && !ui.dealText.trim()) { toast("Noem eerst een paar ingrediënten"); return; }
  else if (k === "foto" && !ui.photos.length) { toast("Kies eerst een foto"); return; }
  ui.addBusy = true; ui.addError = ""; render();
  try {
    let r;
    if (k === "deal") {
      const c = await recipeFromIngredients(state.apiKey, { ingredients: ui.dealText.trim(), meal: ui.dealMeal, wish: ui.dealWish.trim(), ...profile() });
      r = fromClaude(c, { meal: ui.dealMeal, origin: "deal" });
    } else {
      const c = await extractRecipe(state.apiKey, { url, text, images: k === "foto" ? ui.photos : [] });
      r = fromClaude(c, {
        origin: k === "foto" ? "foto" : "link",
        ...(url ? { url, source: sourceName(url) } : {}),
        ...(c.fits_house_rule === false && c.advice ? { advice: String(c.advice).slice(0, 300) } : {}),
      });
      if (k === "foto") await addDishPhoto(r, c.dish_photo);
    }
    ui.draft = draftFrom({ ...r, isNew: true });
    ui.view = "edit";
    ui.photos = []; ui.addUrl = ""; ui.addText = ""; ui.dealText = ""; ui.dealWish = "";
    toast("Klaar. Kijk het even na en sla het op.");
  } catch (e) {
    ui.addError = apiError(e, "Dat lukte niet.");
  }
  ui.addBusy = false;
  render();
  scrollTo(0, 0);
}

/* ---------- Aanpassen met Claude (typen of inspreken) ---------- */

let recognition = null;
// target "ai": een recept aanpassen; "pref": wensen in eigen woorden.
function toggleMic(target, id) {
  const Rec = SR();
  if (!Rec) return;
  if (ui.listening) { recognition?.stop(); return; }
  const key = target === "pref" ? "prefText" : "aiText";
  recognition = new Rec();
  recognition.lang = "nl-NL";
  recognition.interimResults = true;
  recognition.continuous = false;
  ui[key] = "";
  recognition.onresult = (e) => {
    ui[key] = [...e.results].map((x) => x[0].transcript).join(" ").trim();
    const ta = app.querySelector(`[data-input="${target === "pref" ? "pref-text" : "ai-text"}"]`);
    if (ta) ta.value = ui[key];
  };
  recognition.onerror = (e) => {
    if (e.error === "not-allowed" || e.error === "service-not-allowed") toast("Geef Mulchelin toegang tot je microfoon, of typ wat je wilt.");
    else if (e.error !== "no-speech" && e.error !== "aborted") toast("Inspreken lukte niet. Typ het anders even.");
  };
  recognition.onend = () => {
    ui.listening = false;
    recognition = null;
    render();
    // Net als praten tegen een assistent: meteen versturen.
    if (ui[key].trim()) { if (target === "pref") prefSend(); else aiSend(id); }
  };
  try { recognition.start(); ui.listening = target; } catch { ui.listening = false; }
  render();
}

async function aiSend(id, instruction = ui.aiText.trim()) {
  const r = recipeById(id);
  if (!r || !instruction || ui.aiBusy) return;
  ui.aiBusy = true;
  ui.aiLog[id] = [...(ui.aiLog[id] || []), { who: "jij", text: instruction }];
  ui.aiText = "";
  render();
  try {
    const out = await reviseRecipe(state.apiKey, { recipe: r, instruction, ...profile() });
    const now = recipeById(id) || r;
    if (out.changed) {
      const before = isOwn(now) ? (state.recipes || []).find((x) => x.id === id) : state.edits?.[id] || null;
      ui.aiUndo = { id, before: before ? JSON.parse(JSON.stringify(before)) : null, std: !isOwn(now) };
      const c = out.recipe;
      storeRecipe({
        ...now,
        name: String(c.name || now.name).slice(0, 120),
        meal: ["avond", "lunch", "tussendoor"].includes(c.meal) ? c.meal : now.meal,
        minutes: Number(c.minutes) || now.minutes || 0,
        servings: clamp(Number(c.servings) || now.servings, 1, 20),
        tags: (c.tags || []).filter((t) => TAG_IDS.includes(t)),
        ingredients: (c.ingredients || []).map((i) => ({ amount: String(i.amount || ""), name: String(i.name || "") })),
        steps: c.steps || [],
        advice: undefined,
      });
      save();
    }
    ui.aiLog[id] = [...ui.aiLog[id], { who: "claude", text: out.reply || (out.changed ? "Aangepast." : "Er is niets veranderd.") }];
  } catch (e) {
    ui.aiLog[id] = [...ui.aiLog[id], { who: "claude fout", text: apiError(e, "Aanpassen lukte niet.") }];
  }
  ui.aiBusy = false;
  render();
}

function undoAi() {
  const u = ui.aiUndo;
  if (!u) return;
  if (u.std) {
    const edits = { ...(state.edits || {}) };
    if (u.before) edits[u.id] = u.before; else delete edits[u.id];
    state.edits = edits;
  } else if (u.before) {
    state.recipes = (state.recipes || []).map((x) => (x.id === u.id ? u.before : x));
  }
  ui.aiUndo = null;
  ui.aiLog[u.id] = [...(ui.aiLog[u.id] || []), { who: "claude", text: "Teruggedraaid naar de vorige versie." }];
  recipeMemo = null;
}

/* ---------- Beoordelen ---------- */

function saveRating(id, stars, note = "") {
  const r = recipeById(id);
  if (!r) return;
  state.ratings = { ...(state.ratings || {}), [id]: [...(state.ratings?.[id] || []), { stars, note: note.trim().slice(0, 300), at: Date.now() }].slice(-20) };
  if (stars) state.taste = learnTaste(state.taste, r, stars);
}

// Wat elk aantal sterren betekent.
const STAR_LABEL = { 1: "Liever niet meer", 2: "Gaat wel", 3: "Lekker", 4: "Heel lekker", 5: "Chef's kiss" };

function ratePopup() {
  const x = ui.rate;
  const r = x && recipeById(x.id);
  if (!r) return "";
  return `
    <div class="popup-backdrop">
      <div class="popup card" role="dialog" aria-modal="true" aria-labelledby="popup-title">
        <div class="popup-icon lemon">${icon("star", "filled")}</div>
        <h2 id="popup-title">Hoeveel Mulchelin-sterren?</h2>
        <p class="muted" style="margin-top:-6px">${esc(r.name)}</p>
        ${starButtons("rate-star", "", x.stars, true)}
        <p class="star-label" aria-live="polite">${x.stars ? STAR_LABEL[x.stars] : "Tik op een ster"}</p>
        <textarea data-input="rate-note" rows="2" aria-label="Opmerking" placeholder="Opmerking (mag leeg), bijv. 'meer knoflook' of 'rijst mag weg'">${esc(x.note || "")}</textarea>
        <div class="btn-row" style="margin-top:12px">
          <button type="button" class="btn" data-action="rate-later">${x.key ? "Later" : "Annuleren"}</button>
          <button type="button" class="btn primary" data-action="rate-save" ${x.stars ? "" : "disabled"}>Opslaan</button>
        </div>
      </div>
    </div>`;
}

function renderPopup() {
  syncHistory();
  const html = ui.rate ? ratePopup() : "";
  if (html === popupHtml) return;
  const opening = !popupHtml && !!html;
  popupRoot.innerHTML = html;
  popupHtml = html;
  if (opening) popupRoot.firstElementChild?.classList.add("opening");
  document.documentElement.classList.toggle("popup-open", !!html);
}

/* ---------- Instellingen ---------- */

const siteList = () => state.sites?.list || [];
const chosenSites = () => RECIPE_SITES.filter((x) => siteList().includes(x.id));
const searchWide = () => state.sites?.wide !== false;
// Waar het zoeken nog meer mag kijken: vergelijkbare sites plus de niet-gekozen sites uit de lijst.
const extraSites = () => (searchWide() ? [...RECIPE_SITES.filter((x) => !siteList().includes(x.id)), ...SIMILAR_SITES] : []);
const canSearch = () => chosenSites().length > 0 || searchWide();

function tasteChips() {
  const base = new Set(taste().base);
  return `<div class="chips">${TASTES.map(([k, l]) => `<button type="button" class="chip ${base.has(k) ? "on" : ""}" data-action="taste-toggle" data-id="${k}" aria-pressed="${base.has(k)}">${esc(l)}</button>`).join("")}</div>`;
}
function dietChips() {
  return `<div class="chips">${DIETS.map(([k, l]) => `<button type="button" class="chip ${state.diets.includes(k) ? "on" : ""}" data-action="diet-toggle" data-id="${k}" aria-pressed="${state.diets.includes(k)}">${esc(l)}</button>`).join("")}</div>`;
}
function avoidEditor() {
  return `
    ${(state.avoid || []).length ? `<div class="chips">${state.avoid.map((a, i) => `<button type="button" class="chip on" data-action="avoid-remove" data-id="${i}" aria-label="${esc(a)} weghalen">${esc(a)} ${icon("x", "inline")}</button>`).join("")}</div><div class="spacer"></div>` : ""}
    <div class="inline-form">
      <input type="text" data-input="avoid-new" placeholder="Bijv. champignons" autocomplete="off" aria-label="Ingrediënt dat jullie liever niet eten">
      <button type="button" class="btn small" data-action="avoid-add">Toevoegen</button>
    </div>`;
}
function learnedText() {
  const tags = Object.entries(taste().tags || {}).filter(([k]) => TASTE_LABEL[k]).sort((a, b) => b[1] - a[1]);
  const likes = tags.filter(([, v]) => v >= 1).slice(0, 6).map(([k]) => TASTE_LABEL[k]);
  const less = tags.filter(([, v]) => v <= -1).slice(-4).map(([k]) => TASTE_LABEL[k]);
  if (!likes.length && !less.length) return `<p class="small muted">Nog niets geleerd. Kies gerechten en geef ze sterren als ze gekookt zijn.</p>`;
  return `${likes.length ? `<p class="small"><strong>Vaker:</strong> ${esc(likes.join(", "))}</p>` : ""}${less.length ? `<p class="small"><strong>Minder vaak:</strong> ${esc(less.join(", "))}</p>` : ""}`;
}

// Wensen in je eigen woorden: Claude haalt eruit wat er in de instellingen moet veranderen.
function prefCard() {
  const notes = state.notes || [];
  return `
    <div class="card tint-lavender pref-card">
      <h3>${icon("sparkles", "inline")} Vertel het in je eigen woorden</h3>
      <p class="small muted">Bijvoorbeeld: "We eten geen vlees meer, vis mag nog wel" of "Liever geen koriander, en doordeweeks binnen een half uur klaar". Claude past de instellingen hieronder daarop aan.</p>
      ${state.apiKey ? `
        <div class="ai-input">
          ${SR() ? `<button type="button" class="btn mic-btn ${ui.listening === "pref" ? "on" : ""}" data-action="pref-mic" aria-pressed="${ui.listening === "pref"}" aria-label="${ui.listening === "pref" ? "Stoppen met luisteren" : "Inspreken"}">${icon("mic")}</button>` : ""}
          <textarea data-input="pref-text" rows="2" aria-label="Jullie wensen" placeholder="${ui.listening === "pref" ? "Ik luister..." : "Wat willen jullie (niet) eten?"}">${esc(ui.prefText)}</textarea>
          <button type="button" class="btn primary send-btn" data-action="pref-send" ${ui.prefBusy ? "disabled" : ""} aria-label="Verwerken">${icon("send")}</button>
        </div>
        ${ui.prefBusy ? `<p class="small muted"><span class="spinner"></span> Claude verwerkt jullie wensen...</p>` : ""}
        ${ui.prefReply ? `<div class="ai-msg claude pref-reply">${esc(ui.prefReply)}</div>` : ""}`
        : `<p class="small">Hiervoor is een API-sleutel nodig (zie hieronder).</p>`}
      ${notes.length ? `
        <h4 style="margin:14px 0 6px">Onthouden wensen</h4>
        <div class="note-list">${notes.map((n, i) => `
          <div class="note-item"><span>${esc(n)}</span><button type="button" class="btn small ghost icon-only" data-action="note-remove" data-id="${i}" aria-label="Wens weghalen">${icon("x")}</button></div>`).join("")}</div>` : ""}
    </div>`;
}

async function prefSend() {
  const sentence = ui.prefText.trim();
  if (!sentence || ui.prefBusy) return;
  ui.prefBusy = true; ui.prefReply = ""; render();
  try {
    const t = taste();
    const current = {
      diets: state.diets, avoid: state.avoid,
      likes: [...new Set([...(t.base || []), ...Object.entries(t.tags || {}).filter(([, v]) => v >= 2).map(([k]) => k)])],
      dislikes: Object.entries(t.tags || {}).filter(([, v]) => v <= -2).map(([k]) => k),
      notes: state.notes || [],
    };
    const out = await parsePreferences(state.apiKey, { sentence, current });
    const valid = (list, ok) => (list || []).filter((x) => ok.includes(x));
    const diets = new Set(state.diets || []);
    for (const d of valid(out.diets_remove, Object.keys(DIET_LABEL))) diets.delete(d);
    for (const d of valid(out.diets_add, Object.keys(DIET_LABEL))) diets.add(d);
    // Vegetarisch en pescotarisch sluiten elkaar uit: het nieuwste wint.
    if (out.diets_add?.includes("pescotarisch")) { diets.delete("vega"); diets.delete("vegan"); }
    if (out.diets_add?.includes("vega") || out.diets_add?.includes("vegan")) diets.delete("pescotarisch");
    state.diets = [...diets];
    const drop = new Set((out.avoid_remove || []).map(norm));
    state.avoid = [...new Set([...(state.avoid || []).filter((a) => !drop.has(norm(a))), ...(out.avoid_add || []).map((a) => String(a).trim().toLowerCase()).filter(Boolean)])];
    const tt = { ...t, tags: { ...(t.tags || {}) }, base: [...(t.base || [])] };
    for (const k of valid(out.likes_add, TAG_IDS)) { if (!tt.base.includes(k)) tt.base.push(k); tt.tags[k] = Math.max(tt.tags[k] || 0, 2); }
    for (const k of valid(out.likes_remove, TAG_IDS)) { tt.base = tt.base.filter((x) => x !== k); tt.tags[k] = Math.min(tt.tags[k] || 0, 0); }
    for (const k of valid(out.dislikes_add, TAG_IDS)) { tt.base = tt.base.filter((x) => x !== k); tt.tags[k] = Math.min(tt.tags[k] || 0, -3); }
    state.taste = tt;
    if (out.note?.trim()) state.notes = [...(state.notes || []), out.note.trim().slice(0, 200)].slice(-12);
    state.deck = null; // de waaier opnieuw schudden met de nieuwe wensen
    ui.prefText = "";
    ui.prefReply = out.reply || "Verwerkt.";
    save();
  } catch (e) {
    ui.prefReply = apiError(e, "Dat lukte niet.");
  }
  ui.prefBusy = false;
  render();
}

function sharingCard() {
  let body;
  if (!syncConfigured) body = `<p class="small muted">Samen gebruiken is niet ingesteld. Alles staat alleen op dit apparaat.</p>`;
  else if (!syncState.ready) body = `<p class="small"><span class="spinner"></span> Verbinden...</p>`;
  else if (!syncState.user) {
    body = `<p class="small muted">Log in met Google om Mulchelin te delen met je partner: dezelfde recepten, dezelfde keuzes en dezelfde beoordelingen op beide telefoons.</p>
      <button type="button" class="btn primary block" data-action="sign-in">Inloggen met Google</button>`;
  } else if (!syncState.householdId) {
    body = `<p class="small">Ingelogd als <strong>${esc(syncState.user.email)}</strong></p>
      <div class="btn-row"><button type="button" class="btn primary" data-action="start-sharing">Delen aanzetten</button>
        <button type="button" class="btn ghost" data-action="sign-out">Uitloggen</button></div>`;
  } else {
    body = `<p class="small">Ingelogd als <strong>${esc(syncState.user.email)}</strong> <span class="badge good">Gedeeld</span></p>
      <p class="small muted">${syncState.members === 1 ? "Alleen jij gebruikt dit nu. Stuur de uitnodigingslink naar je partner." : `${syncState.members} personen delen Mulchelin.`}</p>
      <div class="btn-row"><button type="button" class="btn primary" data-action="share-invite">Uitnodigingslink ${navigator.share ? "delen" : "kopiëren"}</button>
        <button type="button" class="btn ghost" data-action="sign-out">Uitloggen</button></div>
      <div class="spacer"></div><button type="button" class="btn small ghost" data-action="leave-household">Stoppen met delen</button>`;
  }
  return `<div class="card"><h3>${icon("users", "inline")} Samen gebruiken</h3>${body}
    ${syncState.error ? `<p class="small"><span class="badge rose">Let op</span> ${esc(syncState.error)}</p>` : ""}
    ${syncState.householdId && photoSync.error ? `<p class="small"><span class="badge rose">Let op</span> ${esc(photoSync.error)}</p>` : ""}</div>`;
}

function renderSettings() {
  return `
    <div class="topbar">
      <button type="button" class="btn small" data-action="back">${icon("arrow-left", "inline")} Terug</button>
      <div class="brand">Instellingen</div>
      <span></span>
    </div>
    ${installCard("settings")}
    ${sharingCard()}
    <div class="card">
      <h3>Huishouden</h3>
      <div class="toggle-row"><span>Standaard aantal personen</span>${personsCtl("household", "household", state.household)}</div>
    </div>
    ${prefCard()}
    <div class="card">
      <h3>Voedingswensen</h3>
      ${dietChips()}
    </div>
    <div class="card">
      <h3>Dit eten we liever niet</h3>
      <p class="small muted">Gerechten met deze ingrediënten komen niet in de waaier, en Claude gebruikt ze niet.</p>
      ${avoidEditor()}
    </div>
    <div class="card">
      <h3>Wat we lekker vinden</h3>
      ${tasteChips()}
      <div class="spacer"></div>
      <h4 style="margin:6px 0">Wat de app heeft geleerd</h4>
      ${learnedText()}
    </div>
    <div class="card">
      <h3>Receptensites</h3>
      <p class="small muted">Hier zoekt Claude recepten als je aan het eind van de waaier op "Recepten zoeken op internet" tikt.</p>
      <div class="chips">${RECIPE_SITES.map((x) => `<button type="button" class="chip ${siteList().includes(x.id) ? "on" : ""}" data-action="site-toggle" data-id="${x.id}" aria-pressed="${siteList().includes(x.id)}">${esc(x.name)}</button>`).join("")}</div>
      <label class="toggle-row" style="margin-top:12px"><span>Ook zoeken op vergelijkbare sites<br><span class="small muted">Eerst op jullie favorieten; is daar te weinig, dan ook op sites als ${esc(SIMILAR_SITES.slice(0, 4).map((x) => x.name).join(", "))}.</span></span>
        <input type="checkbox" data-input="sites-wide" ${searchWide() ? "checked" : ""}></label>
    </div>
    <div class="card">
      <h3>API-sleutel van Claude</h3>
      <p class="small muted">Nodig voor recepten zoeken op internet, recepten via een link of foto, gerechten van een paar ingrediënten en aanpassen met Claude. De sleutel blijft alleen op dit apparaat.</p>
      <input type="password" data-input="apikey" placeholder="sk-ant-..." value="${esc(state.apiKey)}" autocomplete="off" aria-label="API-sleutel">
      <div class="spacer"></div>
      <div class="btn-row">
        <button type="button" class="btn small primary" data-action="save-key">Opslaan</button>
        ${state.apiKey ? `<button type="button" class="btn small ghost" data-action="clear-key">Verwijderen</button>` : ""}
      </div>
    </div>
    <div class="card">${themeSwitch()}</div>
    <div class="card">
      <h3>Gegevens</h3>
      <div class="btn-row">
        <button type="button" class="btn small" data-action="export">Reservekopie maken</button>
        <label class="btn small" style="display:inline-grid;place-items:center">Terugzetten<input type="file" accept="application/json,.json" data-input="import" hidden></label>
      </div>
      <hr>
      <button type="button" class="btn small ghost" data-action="reset-all">Alles wissen</button>
      <p class="small muted" style="margin-top:12px">Versie ${APP_VERSION}</p>
    </div>`;
}

function themeSwitch() {
  return `
    <div class="toggle-row">
      <span>Kleuren</span>
      <div class="seg" role="group" aria-label="Kleurmodus">
        <button type="button" class="${state.theme === "pastel" ? "on" : ""}" data-action="theme" data-id="pastel">Pastel</button>
        <button type="button" class="${state.theme === "zw" ? "on" : ""}" data-action="theme" data-id="zw">Zwart-wit</button>
      </div>
    </div>`;
}

/* ---------- Installeren op de telefoon ---------- */

const INSTALL_HIDE_KEY = "mulchelin-installeren-verborgen";
const install = { prompt: null, open: false };
const ua = navigator.userAgent;
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); install.prompt = e; renderSoon(); });
window.addEventListener("appinstalled", () => { install.prompt = null; install.open = false; toast("Mulchelin staat nu op je beginscherm"); renderSoon(); });

function installCard(where) {
  if (isStandalone()) return "";
  if (where === "main" && localStorage.getItem(INSTALL_HIDE_KEY)) return "";
  const steps = isIOS()
    ? `<ol class="steps small"><li>Tik op het <strong>Deel-knopje</strong> (vierkantje met pijltje omhoog).</li><li>Kies <strong>Zet op beginscherm</strong>.</li><li>Tik op <strong>Voeg toe</strong>.</li></ol>`
    : `<ol class="steps small"><li>Tik rechtsboven op het <strong>menu</strong> (drie puntjes).</li><li>Kies <strong>App installeren</strong> of <strong>Toevoegen aan startscherm</strong>.</li></ol>`;
  return `
    <div class="card tint-sky install-card">
      <h3>Mulchelin op je telefoon</h3>
      <p class="small">Zet de app op je beginscherm. Dan opent hij als een gewone app, ook zonder internet.</p>
      <div class="btn-row">
        <button type="button" class="btn small primary" data-action="install">${install.open ? "Stappen verbergen" : "Installeren"}</button>
        ${where === "main" ? `<button type="button" class="btn small" data-action="install-hide">Niet nu</button>` : ""}
      </div>
      ${install.open ? `<div class="spacer"></div>${steps}` : ""}
    </div>`;
}

/* ---------- Welkom ---------- */

function renderWelcome() {
  return `
    ${hero("logo", "Welkom bij Mulchelin", "Jullie eigen sterrengids. Kies gerechten uit de waaier, beslis samen wat jullie gaan koken en geef wat jullie gekookt hebben Mulchelin-sterren. Wat veel sterren krijgt, komt vaker terug.")}
    <div class="card">
      <h3>Met hoeveel personen eten jullie meestal?</h3>
      <div class="toggle-row"><span>Personen</span>${personsCtl("household", "household", state.household)}</div>
    </div>
    <div class="card"><h3>Voedingswensen</h3>${dietChips()}</div>
    <div class="card"><h3>Wat vinden jullie lekker?</h3>${tasteChips()}</div>
    <div class="card"><h3>Dit eten we liever niet</h3>${avoidEditor()}
      <p class="small muted" style="margin:10px 0 0">Later kun je bij Instellingen ook in je eigen woorden vertellen wat jullie wel of niet willen.</p></div>
    ${sharingCard()}
    ${bottomBar(`<button type="button" class="btn primary" data-action="welcome-done">Beginnen</button>`)}`;
}

/* ---------- Bouwstenen ---------- */

function hero(name, title, text) {
  return `
    <div class="card hero step-card">
      <div class="hero-text"><h2>${title}</h2>${text ? `<p class="muted">${text}</p>` : ""}</div>
      <div class="hero-icon ${name === "logo" ? "logo" : ""}">${name === "logo" ? `<img src="icon.svg" alt="">` : icon(name)}</div>
    </div>`;
}
const bottomBar = (buttons) => `<div class="bottom-bar"><div class="inner">${buttons}</div></div>`;

function topbar() {
  return `
    <div class="topbar">
      <div class="brand"><img class="logo-img" src="icon.svg" alt=""><span>Mul<span class="accent">chelin</span></span></div>
      <div class="topbar-right"><button type="button" class="btn icon-btn" data-action="open-settings" aria-label="Instellingen">${icon("settings")}</button></div>
    </div>`;
}

function tabs() {
  const t = [["kiezen", "Kiezen", "sparkles", 0], ["menu", "Voorlopig", "users", planItems("voorlopig").length],
    ["koken", "Koken", "cooking-pot", planItems("koken").length], ["recepten", "Recepten", "library-big", 0]];
  return `<div class="seg sections" role="tablist">${t.map(([k, l, ic, n]) => `
    <button type="button" role="tab" class="${state.tab === k ? "on" : ""}" aria-selected="${state.tab === k}" data-action="tab" data-id="${k}">
      <span class="tab-ic">${icon(ic)}${n ? `<span class="tab-count">${n}</span>` : ""}</span><span class="tab-label">${l}</span></button>`).join("")}</div>`;
}

/* ---------- Render ---------- */

const STEP_COLOR = { kiezen: "gerechten", menu: "lijst", koken: "koken", recepten: "recepten" };

function render() {
  ui.deferRender = false;
  recipeMemo = null;
  for (const f of app.querySelectorAll("[data-fan]")) ui.fanScroll[f.dataset.fan] = f.scrollLeft;
  document.documentElement.dataset.theme = state.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", state.theme === "zw" ? "#ffffff" : "#f8f3ed");
  let html;
  let color = STEP_COLOR[state.tab] || "gerechten";
  if (!state.onboarded) { html = renderWelcome(); color = "start"; }
  else if (ui.view === "settings") { html = renderSettings(); color = "instellingen"; }
  else if (ui.view === "detail" && recipeById(ui.recipeId)) html = renderDetail(recipeById(ui.recipeId));
  else if (ui.view === "edit" && ui.draft) html = renderEdit();
  else if (ui.view === "add") html = renderAdd();
  else {
    ui.view = "main";
    const view = { kiezen: renderKiezen, menu: renderMenu, koken: renderKoken, recepten: renderRecepten }[state.tab] || renderKiezen;
    html = `${topbar()}${installCard("main")}${tabs()}${view()}`;
  }
  document.documentElement.dataset.step = color;
  app.innerHTML = html;
  setupFans();
  renderPopup();
}

// Niet opnieuw tekenen terwijl iemand typt.
function renderSoon() {
  const a = document.activeElement;
  if (a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA") && a.type !== "checkbox" && a.value) { ui.deferRender = true; return; }
  render();
}

function remember() {
  ui.stack = [...ui.stack.slice(-9), { view: ui.view, tab: state.tab, recipeId: ui.recipeId, planKey: ui.planKey, y: scrollY }];
}
function go(view, extra = {}) {
  remember();
  Object.assign(ui, { view, ...extra });
  render();
  scrollTo(0, 0);
}
function goBack() {
  ui.draft = null;
  const b = ui.stack.pop();
  if (b && (b.view !== "detail" || recipeById(b.recipeId))) {
    Object.assign(ui, { view: b.view, recipeId: b.recipeId, planKey: b.planKey });
    if (b.tab && b.tab !== state.tab) { state.tab = b.tab; save(); }
    render();
    scrollTo(0, b.y || 0);
  } else {
    ui.view = "main";
    ui.stack = [];
    render();
  }
}

/* ---------- Terug-gebaar van de telefoon ----------
   Elke stap die je terug kunt (een eerdere pagina of tab, of een open venster) krijgt een
   eigen plek in de browsergeschiedenis. Terugvegen of de terugknop van Android gaat dan
   eerst terug in de app; pas op de beginpagina sluit de app. */

let ignorePops = 0;
let handlingPop = false;
const historyDepth = () => ui.stack.length + (ui.rate ? 1 : 0);
const currentDepth = () => (history.state && Number.isInteger(history.state.mcDepth) ? history.state.mcDepth : 0);

function syncHistory() {
  if (ignorePops || handlingPop) return;
  const want = historyDepth();
  let cur = currentDepth();
  if (want > cur) {
    while (cur < want) history.pushState({ mcDepth: ++cur }, "");
  } else if (want < cur) {
    ignorePops++;
    history.go(want - cur);
  }
}

addEventListener("popstate", () => {
  if (ignorePops) {
    ignorePops--;
    syncHistory();
    return;
  }
  const target = currentDepth();
  let guard = 20;
  handlingPop = true;
  try {
    while (historyDepth() > target && guard--) {
      if (ui.rate) { ui.rate = null; renderPopup(); }
      else goBack();
    }
  } finally {
    handlingPop = false;
  }
  syncHistory();
});

/* ---------- Acties ---------- */

function changeQty(scope, id, delta) {
  if (scope === "household") state.household = clamp(state.household + delta, 1, 12);
  else if (scope === "plan") {
    const p = (state.plan || []).find((x) => x.key === id);
    if (p) updatePlan(id, { persons: clamp((p.persons || state.household) + delta, 1, 20) });
  } else if (scope === "detail") {
    const r = recipeById(id);
    if (!r) return;
    const p = detailPlan(r);
    if (p) updatePlan(p.key, { persons: clamp((p.persons || state.household) + delta, 1, 20) });
    else ui.persons[id] = clamp(detailPersons(r) + delta, 1, 20);
  } else if (scope === "draft") ui.draft.servings = clamp(ui.draft.servings + delta, 1, 20);
}

function openRecipe(id) {
  go("detail", { recipeId: id, planKey: onMenu(id)?.key || null });
}

document.addEventListener("click", async (ev) => {
  // Een kaart die niet in het midden van de waaier ligt: eerst naar het midden schuiven.
  const dish = ev.target.closest(".dish");
  if (dish && !ev.target.closest("button, a") && Math.abs(dish._d || 0) > 0.35) { centerDish(dish); return; }
  const el = ev.target.closest("[data-action]");
  if (!el || el.disabled) return;
  const { action, id } = el.dataset;
  switch (action) {
    case "inc": changeQty(el.dataset.scope, id, 1); break;
    case "dec": changeQty(el.dataset.scope, id, -1); break;
    case "tab":
      if (state.tab === id && ui.view === "main") { scrollTo({ top: 0, behavior: "smooth" }); return; }
      remember();
      state.tab = id; ui.view = "main"; ui.draft = null;
      save(); render(); scrollTo(0, 0);
      return;
    case "open-settings": go("settings"); return;
    case "back": goBack(); return;
    case "welcome-done":
      state.onboarded = true;
      state.taste = { ...taste(), asked: true };
      state.deck = null;
      break;
    case "taste-toggle": {
      const t = taste();
      const base = new Set(t.base);
      if (base.has(id)) base.delete(id); else base.add(id);
      state.taste = { ...t, base: [...base] };
      break;
    }
    case "taste-done":
      state.taste = { ...taste(), asked: true };
      state.deck = null;
      break;

    // Waaier
    case "dish-open": openRecipe(id); return;
    case "dish-pick": {
      const p = onMenu(id);
      if (p && p.status === "koken") { toast("Dit gerecht staat al bij Gaan we koken"); return; }
      if (p) { removePlan(p.key); toast("Weggehaald"); }
      else if (addToPlan(id)) toast("Bij Voorlopig gezet");
      break;
    }
    case "deck-more": {
      let t = state.taste;
      for (const rid of state.deck?.[id] || []) {
        const r = recipeById(rid);
        if (r && ui.viewed.has(rid) && !onMenu(rid)) t = learnTaste(t, r, "pass");
      }
      state.taste = t;
      ensureDeck();
      state.deck[id] = buildDeck(id, state.deck[id] || []);
      ui.fanScroll[id] = 0;
      break;
    }
    case "deck-online": moreFromClaude(id); return;

    // Menu
    case "plan-open": {
      const p = (state.plan || []).find((x) => x.key === id);
      if (p) go("detail", { recipeId: p.id, planKey: p.key });
      return;
    }
    case "plan-add":
      if (addToPlan(id)) toast("Bij Voorlopig gezet");
      ui.planKey = onMenu(id)?.key || null;
      if (ui.persons[id]) updatePlan(ui.planKey, { persons: ui.persons[id] });
      break;
    case "plan-confirm": updatePlan(id, { status: "koken" }); toast("Staat bij Koken"); break;
    case "plan-confirm-all": state.plan = (state.plan || []).map((p) => (p.status === "voorlopig" ? { ...p, status: "koken" } : p)); toast("Alles staat bij Koken"); break;
    case "plan-remove": removePlanWithUndo(id); break;
    case "ing-fold": ui.openIng.has(id) ? ui.openIng.delete(id) : ui.openIng.add(id); render(); return;
    case "ing-fold-all": {
      const keys = planItems(id).map((p) => p.key);
      const allOpen = keys.every((k) => ui.openIng.has(k));
      for (const k of keys) allOpen ? ui.openIng.delete(k) : ui.openIng.add(k);
      render();
      return;
    }
    case "plan-cooked": {
      const p = (state.plan || []).find((x) => x.key === id);
      if (!p || el.classList.contains("pop")) return;
      // Eerst springt de ster uit het pannetje, dan pas de vraag hoe het was.
      el.classList.add("pop");
      setTimeout(() => {
        updatePlan(id, { status: "gekookt", cookedAt: Date.now() });
        ui.rate = { key: id, id: p.id, stars: 0, note: "" };
        save(); render();
      }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 650);
      return;
    }

    // Beoordelen
    case "rate-star": ui.rate = { ...ui.rate, stars: Number(el.dataset.n) }; renderPopup(); return;
    case "rate-save": {
      const x = ui.rate;
      if (!x?.stars) return;
      saveRating(x.id, x.stars, x.note || "");
      if (x.key) removePlan(x.key);
      ui.rate = null;
      toast(`${STAR_LABEL[x.stars]}! Daar leert de waaier van.`);
      break;
    }
    case "rate-later": ui.rate = null; break;
    case "rate-quick": {
      const p = (state.plan || []).find((x) => x.key === id);
      if (!p) return;
      saveRating(p.id, Number(el.dataset.n));
      removePlan(id);
      toast(`${STAR_LABEL[el.dataset.n]}: ${el.dataset.n} ${el.dataset.n === "1" ? "ster" : "sterren"}`);
      break;
    }
    case "rate-open": {
      const p = (state.plan || []).find((x) => x.key === id);
      if (p) ui.rate = { key: id, id: p.id, stars: 0, note: "" };
      break;
    }
    case "rate-skip": removePlan(id); break;
    case "rate-recipe": ui.rate = { key: null, id, stars: 0, note: "" }; break;

    // Receptenbank
    case "rec-filter": ui.recFilter = id; break;
    case "rec-meal": ui.recMeal = id; break;
    case "toast-undo": {
      const undo = toastUndo;
      toastUndo = null;
      clearTimeout(toastTimer);
      document.getElementById("toast").classList.remove("show");
      if (undo) { undo(); save(); render(); }
      return;
    }
    case "rec-clear": Object.assign(ui, { recFilter: "alle", recMeal: "alle", recCuisine: "alle", recOrigin: "alle", recSearch: "" }); break;
    case "recipe-open": openRecipe(id); return;
    case "fav-toggle": {
      const f = { ...(state.favorites || {}) };
      if (f[id]) delete f[id]; else f[id] = true;
      state.favorites = f;
      toast(f[id] ? "Bij de favorieten gezet" : "Geen favoriet meer");
      break;
    }
    case "recipes-unhide": state.hidden = []; toast("Alle recepten staan er weer"); break;
    case "recipe-edit": {
      const r = recipeById(id);
      if (!r) return;
      go("edit", { draft: draftFrom(r) });
      return;
    }
    case "recipe-reset": {
      if (!confirm("Je aanpassingen weghalen en het originele recept terugzetten?")) return;
      const e = { ...(state.edits || {}) };
      delete e[id];
      state.edits = e;
      if (ui.aiUndo?.id === id) ui.aiUndo = null;
      break;
    }
    case "recipe-delete":
    case "recipe-hide": {
      const r = recipeById(id);
      if (!r) return;
      // Meteen weg, met een paar seconden "Ongedaan maken".
      const before = { recipes: state.recipes, hidden: state.hidden, plan: state.plan };
      if (action === "recipe-delete") state.recipes = (state.recipes || []).filter((x) => x.id !== id);
      else state.hidden = [...new Set([...(state.hidden || []), id])];
      state.plan = (state.plan || []).filter((p) => p.id !== id);
      toast(`Verwijderd: ${r.name}`, () => {
        if (action === "recipe-delete") {
          const own = (before.recipes || []).find((x) => x.id === id);
          if (own && !recipeById(id)) state.recipes = [...(state.recipes || []), own];
        } else state.hidden = (state.hidden || []).filter((x) => x !== id);
        const gone = (before.plan || []).filter((p) => p.id === id && !(state.plan || []).some((q) => q.key === p.key));
        state.plan = [...(state.plan || []), ...gone];
      });
      if (ui.view !== "main") { save(); goBack(); return; }
      break;
    }
    case "advice-hide": {
      const r = recipeById(id);
      if (r) storeRecipe({ ...r, advice: undefined });
      break;
    }
    case "ai-advice": { const r = recipeById(id); if (r?.advice) aiSend(id, r.advice); return; }
    case "ai-send": aiSend(id); return;
    case "ai-mic": toggleMic("ai", id); return;
    case "pref-mic": toggleMic("pref"); return;
    case "pref-send": prefSend(); return;
    case "note-remove": state.notes = (state.notes || []).filter((_, i) => i !== Number(id)); break;
    case "quick-meal": state.quick = { ...(state.quick || {}), meal: id }; break;
    case "quick-save": quickSave(); return;
    case "quick-name-ai": quickName(); return;
    case "quick-claude": quickClaude(); return;
    case "ai-undo": undoAi(); break;

    // Wijzigen
    case "draft-meal": ui.draft.meal = id; break;
    case "draft-tag": {
      const t = new Set(ui.draft.tags);
      if (t.has(id)) t.delete(id); else t.add(id);
      ui.draft.tags = [...t];
      break;
    }
    case "draft-ing-add": {
      ui.draft.ingredients.push({ amount: "", name: "" });
      render();
      const all = app.querySelectorAll('[data-input="draft-amount"]');
      all[all.length - 1]?.focus();
      return;
    }
    case "draft-ing-remove": ui.draft.ingredients.splice(Number(id), 1); break;
    case "draft-photo-remove": ui.draft.image = null; break;
    case "draft-save": {
      const saved = saveDraft();
      if (!saved) return;
      save();
      toast("Opgeslagen");
      const prev = ui.stack.at(-1);
      if (prev?.view === "detail" && prev.recipeId === saved) { goBack(); return; }
      if (prev?.view === "add") ui.stack.pop();
      ui.view = "detail"; ui.recipeId = saved; ui.planKey = onMenu(saved)?.key || null;
      render(); scrollTo(0, 0);
      return;
    }

    // Toevoegen
    case "add":
      ui.addToMenu = !!el.dataset.menu;
      ui.addError = "";
      if (id === "zelf") {
        go("edit", { draft: draftFrom({ meal: "avond", servings: state.household, ingredients: [{ amount: "", name: "" }, { amount: "", name: "" }], isNew: true }) });
        return;
      }
      go("add", { addKind: id });
      return;
    case "deal-meal": ui.dealMeal = id; break;
    case "photo-remove": ui.photos.splice(Number(id), 1); break;
    case "add-run": runAdd(); return;

    // Instellingen
    case "diet-toggle": state.diets = state.diets.includes(id) ? state.diets.filter((d) => d !== id) : [...state.diets, id]; state.deck = null; break;
    case "avoid-add": {
      const input = app.querySelector('[data-input="avoid-new"]');
      const v = (input?.value || "").trim().toLowerCase();
      if (!v) return;
      state.avoid = [...new Set([...(state.avoid || []), ...v.split(/\s*,\s*/).filter(Boolean)])];
      state.deck = null;
      break;
    }
    case "avoid-remove": state.avoid = (state.avoid || []).filter((_, i) => i !== Number(id)); state.deck = null; break;
    case "site-toggle": {
      const list = siteList();
      state.sites = { ...(state.sites || {}), list: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] };
      break;
    }
    case "save-key": {
      const v = app.querySelector('[data-input="apikey"]').value.trim();
      state.apiKey = v; toast(v ? "Sleutel opgeslagen" : "Sleutel verwijderd");
      break;
    }
    case "clear-key": state.apiKey = ""; toast("Sleutel verwijderd"); break;
    case "theme": state.theme = id === "zw" ? "zw" : "pastel"; break;
    case "rec-export": exportRecipes(ui.recList || []); return;
    case "export": {
      const { apiKey, ...rest } = state;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(rest, null, 2)], { type: "application/json" }));
      a.download = "mulchelin-recepten.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      return;
    }
    case "reset-all":
      if (!confirm("Alles wissen op dit apparaat? Eigen recepten, beoordelingen en wat bij Voorlopig en Koken staat gaan verloren (als je niet deelt).")) return;
      state = { ...defaultState(), apiKey: state.apiKey, theme: state.theme };
      ui.view = "main"; ui.stack = [];
      break;
    case "sign-in": syncState.error = ""; signIn(); return;
    case "sign-out":
      resetSyncTracking();
      await signOutUser();
      toast("Uitgelogd. Alles blijft op dit apparaat staan.");
      break;
    case "start-sharing":
      try { await startSharing(); toast("Delen staat aan"); } catch (e) { syncState.error = e.message; }
      break;
    case "share-invite": {
      const link = inviteLink();
      const text = "Doe je mee met onze recepten in Mulchelin? Open deze link en log in met Google:";
      if (navigator.share) { try { await navigator.share({ title: "Mulchelin", text, url: link }); } catch { /* geannuleerd */ } }
      else { try { await navigator.clipboard.writeText(`${text} ${link}`); toast("Link gekopieerd"); } catch { prompt("Kopieer deze link:", link); } }
      return;
    }
    case "leave-household":
      if (!confirm("Stoppen met delen? Alles blijft op dit apparaat staan, maar wordt niet meer gedeeld.")) return;
      resetSyncTracking();
      await leaveHousehold();
      break;
    case "install":
      if (install.prompt) {
        const p = install.prompt;
        install.prompt = null;
        await p.prompt();
        const choice = await p.userChoice.catch(() => null);
        if (choice?.outcome !== "accepted") install.open = true;
      } else install.open = !install.open;
      break;
    case "install-hide": localStorage.setItem(INSTALL_HIDE_KEY, "1"); break;
    default: return;
  }
  save();
  render();
});

document.addEventListener("input", (ev) => {
  const t = ev.target;
  const kind = t.dataset?.input;
  if (!kind) return;
  const d = ui.draft;
  switch (kind) {
    case "rec-search": {
      ui.recSearch = t.value;
      const pos = t.selectionStart;
      render();
      const again = app.querySelector('[data-input="rec-search"]');
      again?.focus();
      try { again?.setSelectionRange(pos, pos); } catch { /* niet elk veld kan dat */ }
      break;
    }
    case "ai-text": ui.aiText = t.value; break;
    case "pref-text": ui.prefText = t.value; break;
    case "quick-name": state.quick = { ...(state.quick || {}), name: t.value }; localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); break;
    case "quick-ing": {
      const n = Number(t.dataset.id);
      const items = quickItems();
      items[n] = t.value;
      state.quick = { ...(state.quick || {}), items };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      // Iets getypt in de laatste regel: er komt meteen een nieuwe lege regel bij.
      if (n === items.length - 1 && t.value.trim()) {
        const pos = t.selectionStart;
        render();
        const again = app.querySelector(`[data-input="quick-ing"][data-id="${n}"]`);
        again?.focus();
        try { again?.setSelectionRange(pos, pos); } catch { /* geen cursor */ }
      }
      break;
    }
    case "rate-note": if (ui.rate) ui.rate.note = t.value; break;
    case "add-url": ui.addUrl = t.value; break;
    case "add-text": ui.addText = t.value; break;
    case "deal-text": ui.dealText = t.value; break;
    case "deal-wish": ui.dealWish = t.value; break;
    case "draft-name": d.name = t.value; break;
    case "draft-minutes": d.minutes = Number(t.value) || 0; break;
    case "draft-steps": d.stepsText = t.value; break;
    case "draft-url": d.url = t.value; break;
    case "draft-amount": d.ingredients[Number(t.dataset.id)].amount = t.value; break;
    case "draft-ing": d.ingredients[Number(t.dataset.id)].name = t.value; break;
    default: break;
  }
});

document.addEventListener("keydown", (ev) => {
  if (ev.key !== "Enter") return;
  const kind = ev.target.dataset?.input;
  if (kind === "avoid-new") { ev.preventDefault(); app.querySelector('[data-action="avoid-add"]')?.click(); }
  if (kind === "ai-text" && !ev.shiftKey) { ev.preventDefault(); app.querySelector('[data-action="ai-send"]')?.click(); }
  if (kind === "add-url") { ev.preventDefault(); app.querySelector('[data-action="add-run"]')?.click(); }
  if (kind === "pref-text" && !ev.shiftKey) { ev.preventDefault(); app.querySelector('[data-action="pref-send"]')?.click(); }
  if (kind === "quick-ing" || kind === "quick-name") {
    // Enter: naar de volgende regel.
    ev.preventDefault();
    const next = kind === "quick-name" ? app.querySelector('[data-input="quick-ing"][data-id="0"]')
      : app.querySelector(`[data-input="quick-ing"][data-id="${Number(ev.target.dataset.id) + 1}"]`);
    next?.focus();
  }
});

document.addEventListener("focusout", () => { if (ui.deferRender) setTimeout(() => { if (ui.deferRender) render(); }, 0); });

document.addEventListener("change", async (ev) => {
  const t = ev.target;
  const kind = t.dataset?.input;
  if (kind === "rec-meal" || kind === "rec-cuisine" || kind === "rec-origin") {
    ui[{ "rec-meal": "recMeal", "rec-cuisine": "recCuisine", "rec-origin": "recOrigin" }[kind]] = t.value;
    render();
    return;
  }
  if (kind === "add-tomenu" || kind === "draft-tomenu") { ui.addToMenu = t.checked; return; }
  if (kind === "sites-wide") { state.sites = { ...(state.sites || {}), wide: t.checked }; save(); render(); return; }
  if (kind === "add-photo" && t.files?.length) {
    for (const f of [...t.files].slice(0, MAX_PHOTOS - ui.photos.length)) {
      try { ui.photos.push(await fileToJpegBase64(f)); } catch { toast("Een foto kon niet worden gelezen"); }
    }
    render();
  }
  if (kind === "import" && t.files?.[0]) {
    try {
      const data = JSON.parse(await t.files[0].text());
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error();
      state = { ...defaultState(), ...data, apiKey: state.apiKey, theme: state.theme, onboarded: true };
      save(); toast("Reservekopie teruggezet"); render();
    } catch { toast("Dit bestand kon niet worden gelezen"); }
  }
});

// Gedeeld vanuit een andere app (Delen → Mulchelin), bijvoorbeeld een recept van Allerhande: ?link=...&tekst=...
(() => {
  const params = new URLSearchParams(location.search);
  if (!["link", "tekst", "titel"].some((k) => params.has(k))) return;
  const url = findUrl(params.get("link")) || findUrl(params.get("tekst")) || findUrl(params.get("titel"));
  for (const k of ["link", "tekst", "titel"]) params.delete(k);
  const qs = params.toString();
  history.replaceState(history.state, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  if (!url) return;
  state.onboarded = true;
  Object.assign(ui, { view: "add", addKind: "link", addUrl: url, addToMenu: true, addError: "" });
  if (state.apiKey) setTimeout(runAdd, 0); // meteen ophalen: je deelde het zelf
})();

render();
initSync({ onChange: renderSoon, onRemote, onAuth: onAuthChange });
photosSoon();
migrating?.catch(() => {});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => { /* zonder offline-modus werkt de app gewoon */ });
}
