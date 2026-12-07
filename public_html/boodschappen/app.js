import {
  CATEGORIES, PRODUCTS, PRODUCT_BY_ID, STORES, DIETS, STARTER_IDS,
  estimatePrice, dietConflicts, preferredAlternative,
} from "./catalog.js";
import { fileToJpegBase64, recognizeProducts } from "./vision.js";
import { dueItems, suggestForUsual, adaptUsual, itemStats } from "./learn.js";
import {
  syncConfigured, syncState, initSync, signIn, signOutUser,
  createHousehold, joinHousehold, leaveHousehold, pushFields, inviteLink,
} from "./sync.js";

/* ---------- Opslag ---------- */

const STORAGE_KEY = "boodschappen-v1";

const defaultState = () => ({
  onboarded: false,
  theme: "pastel",
  household: 2,
  diets: [],
  stores: ["picnic", "ah"],
  usual: {},        // id -> gebruikelijke hoeveelheid
  custom: {},       // id -> { name } voor eigen producten buiten de catalogus
  apiKey: "",
  step: "scan",
  scan: { seen: {}, extra: [] }, // seen: id -> "ruim" | "weinig"
  proposals: [],    // [{ id, qty, reason }]
  cart: {},         // id -> aantal
  chosenStore: null,
  checked: {},      // id -> true (tijdens bestellen)
  history: [],      // [{ date, store, items: { id: qty } }]
});

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...defaultState(), ...JSON.parse(raw) };
  } catch (e) { /* kapotte opslag: begin opnieuw */ }
  return defaultState();
}

let state = load();
function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  scheduleSync();
}

/* ---------- Samen gebruiken (Firebase) ---------- */

// Deze velden worden gedeeld binnen het huishouden. Thema, API-sleutel en de huidige stap blijven per apparaat.
const SHARED = ["household", "diets", "stores", "usual", "custom", "cart", "proposals", "scan", "chosenStore", "checked", "history"];
const MAX_HISTORY = 150;
const INVITE_KEY = "boodschappen-uitnodiging";

const sync = { loaded: false, last: {}, dirty: new Set(), timer: null };

// Uitnodigingslink (?huishouden=...) onthouden en uit de adresbalk halen.
(() => {
  const params = new URLSearchParams(location.search);
  const hid = params.get("huishouden");
  if (hid) {
    localStorage.setItem(INVITE_KEY, hid);
    params.delete("huishouden");
    const qs = params.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  }
})();
const pendingInvite = () => localStorage.getItem(INVITE_KEY);

function sharedSnapshot() {
  const out = {};
  for (const f of SHARED) out[f] = f === "history" ? state.history.slice(-MAX_HISTORY) : state[f];
  return out;
}

function scheduleSync() {
  if (!syncState.householdId || !sync.loaded) return;
  const snap = sharedSnapshot();
  for (const f of SHARED) {
    const json = JSON.stringify(snap[f] ?? null);
    if (json !== sync.last[f]) sync.dirty.add(f);
  }
  if (!sync.dirty.size) return;
  clearTimeout(sync.timer);
  sync.timer = setTimeout(flushSync, 500);
}

function flushSync() {
  const snap = sharedSnapshot();
  const fields = {};
  for (const f of sync.dirty) {
    fields[f] = snap[f] ?? null;
    sync.last[f] = JSON.stringify(snap[f] ?? null);
  }
  sync.dirty.clear();
  if (Object.keys(fields).length) pushFields(fields);
}

function resetSyncTracking() {
  clearTimeout(sync.timer);
  sync.dirty.clear();
  sync.last = {};
  sync.loaded = false;
}

function onRemote(data) {
  let changed = false;
  for (const f of SHARED) {
    if (!(f in data) || sync.dirty.has(f)) continue;
    const json = JSON.stringify(data[f] ?? null);
    if (json !== JSON.stringify(state[f] ?? null)) { state[f] = data[f]; changed = true; }
    sync.last[f] = json;
  }
  if (!sync.loaded) {
    sync.loaded = true;
    if (Object.keys(state.usual || {}).length) state.onboarded = true;
  }
  if (state.chosenStore === undefined) state.chosenStore = null;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  if (changed) renderSoon();
}

async function onAuthChange(user) {
  resetSyncTracking();
  const invite = pendingInvite();
  if (!user || !invite) return;
  if (syncState.householdId === invite) { localStorage.removeItem(INVITE_KEY); return; }
  if (syncState.householdId && !confirm("Je hoort al bij een gedeelde lijst. Overstappen naar de lijst uit de uitnodiging?")) {
    localStorage.removeItem(INVITE_KEY);
    return;
  }
  try {
    await joinHousehold(invite);
    toast("Je gebruikt nu de gedeelde lijst");
  } catch (e) {
    syncState.error = e.message;
  }
  localStorage.removeItem(INVITE_KEY);
  render();
}

async function startSharing() {
  resetSyncTracking();
  await createHousehold(sharedSnapshot());
  for (const [f, v] of Object.entries(sharedSnapshot())) sync.last[f] = JSON.stringify(v ?? null);
  sync.loaded = true;
}

// Niet opnieuw tekenen terwijl iemand in een zoekveld typt.
function renderSoon() {
  const active = document.activeElement;
  if (active && active.dataset && active.dataset.search && active.value) { ui.deferRender = true; return; }
  render();
}

// Niet-bewaarde schermstatus
const ui = {
  view: "main",     // main | settings
  obStep: 0,
  photos: [],       // [{ dataUrl, base64 }]
  scanning: false,
  scanError: "",
  refocus: null,
};

/* ---------- Hulpjes ---------- */

const app = document.getElementById("app");
const TINTS = ["mint", "lavender", "peach", "butter", "sky", "rose"];

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const euro = (n) => "€ " + n.toFixed(2).replace(".", ",");
const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

function item(id) {
  if (PRODUCT_BY_ID[id]) return PRODUCT_BY_ID[id];
  const c = state.custom[id];
  return { id, name: c ? c.name : id, cat: "Overig", price: null, unit: "", tags: [] };
}

function addCustom(name) {
  const clean = name.trim();
  const id = "eigen:" + norm(clean).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  state.custom[id] = { name: clean.charAt(0).toUpperCase() + clean.slice(1) };
  return id;
}

function defaultQty(id) {
  const perPerson = ["halfvolle-melk", "volle-melk", "haverdrink", "volkorenbrood", "tarwebrood", "bananen", "appels", "yoghurt"];
  return perPerson.includes(id) ? Math.max(1, Math.round(state.household / 2)) : 1;
}

let toastTimer;
function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  document.querySelector('meta[name="theme-color"]').setAttribute("content", state.theme === "zw" ? "#ffffff" : "#fbf7f2");
}

function groupByCategory(ids) {
  const groups = {};
  for (const id of ids) (groups[item(id).cat] ||= []).push(id);
  const order = [...CATEGORIES, "Overig"];
  return order.filter((c) => groups[c]).map((c) => [c, groups[c].sort((a, b) => item(a).name.localeCompare(item(b).name))]);
}

/* ---------- Zoeken ---------- */

function searchProducts(q) {
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const results = PRODUCTS.filter((p) => {
    const hay = norm(`${p.name} ${p.id} ${p.cat} ${p.tags.join(" ")}`);
    return words.every((w) => hay.includes(w));
  });
  const nq = norm(q);
  return results
    .map((p) => {
      let score = 0;
      if (norm(p.name).startsWith(nq)) score += 3;
      if (dietConflicts(p, state.diets).length) score -= 2;
      if (state.diets.includes("volkoren") && p.tags.includes("volkoren")) score += 1;
      return { p, score };
    })
    .sort((a, b) => b.score - a.score || a.p.name.localeCompare(b.p.name))
    .slice(0, 8)
    .map((r) => r.p);
}

function searchBox(ctx, placeholder) {
  return `
    <div class="search">
      <input type="text" data-search="${ctx}" placeholder="${esc(placeholder)}" autocomplete="off" enterkeyhint="done" aria-label="${esc(placeholder)}">
      <div class="suggest" data-suggest="${ctx}" hidden></div>
    </div>`;
}

function renderSuggestions(ctx, q) {
  const box = app.querySelector(`[data-suggest="${ctx}"]`);
  if (!box) return;
  if (!q.trim()) { box.hidden = true; box.innerHTML = ""; return; }
  const results = searchProducts(q);
  let html = results.map((p) => {
    const issues = dietConflicts(p, state.diets);
    const alt = preferredAlternative(p, state.diets);
    return `
      <button type="button" data-action="pick" data-ctx="${ctx}" data-id="${p.id}">
        <strong>${esc(p.name)}</strong> <span class="muted small">${esc(p.unit)}</span>
        ${issues.map((i) => `<span class="badge warn">${esc(i)}</span>`).join("")}
      </button>
      ${alt ? `<button type="button" data-action="pick" data-ctx="${ctx}" data-id="${alt.id}" class="small">
        <span class="badge good">past bij je wensen</span> ${esc(alt.name)}</button>` : ""}`;
  }).join("");
  html += `<button type="button" data-action="pick-custom" data-ctx="${ctx}" data-q="${esc(q.trim())}">
      <span class="muted">Eigen product toevoegen:</span> <strong>${esc(q.trim())}</strong></button>`;
  box.innerHTML = html;
  box.hidden = false;
}

function pick(ctx, id) {
  if (ctx === "usual") state.usual[id] = (state.usual[id] || 0) + (state.usual[id] ? 1 : defaultQty(id));
  if (ctx === "cart") state.cart[id] = (state.cart[id] || 0) + (state.cart[id] ? 1 : (state.usual[id] || 1));
  save();
  toast(`${item(id).name} toegevoegd`);
  ui.refocus = ctx;
  render();
}

/* ---------- Bouwstenen ---------- */

function qtyCtl(scope, id, qty) {
  return `
    <div class="qty">
      <button type="button" data-action="dec" data-scope="${scope}" data-id="${esc(id)}" aria-label="Minder">−</button>
      <span class="count">${qty}</span>
      <button type="button" class="plus" data-action="inc" data-scope="${scope}" data-id="${esc(id)}" aria-label="Meer">+</button>
    </div>`;
}

function productRow(scope, id, qty, meta = "", extraClass = "") {
  const it = item(id);
  const issues = PRODUCT_BY_ID[id] ? dietConflicts(it, state.diets) : [];
  return `
    <div class="row ${extraClass}">
      <div class="info">
        <div class="name">${esc(it.name)}</div>
        <div class="meta">${esc(it.unit)}${meta ? (it.unit ? " · " : "") + meta : ""}
          ${issues.map((i) => `<span class="badge warn">${esc(i)}</span>`).join("")}</div>
      </div>
      ${qtyCtl(scope, id, qty)}
    </div>`;
}

function groupedRows(scope, map, metaFn = () => "") {
  const ids = Object.keys(map);
  if (!ids.length) return "";
  return groupByCategory(ids).map(([cat, list], i) => `
      <div class="group-title" style="background: var(--${TINTS[i % TINTS.length]})">${esc(cat)}</div>
      <div class="rows">${list.map((id) => productRow(scope, id, map[id], metaFn(id))).join("")}</div>`).join("");
}

function chips(action, options, selected) {
  return `<div class="chips">${options.map((o) => `
      <button type="button" class="chip ${selected.includes(o.id) ? "on" : ""}" data-action="${action}" data-id="${o.id}" aria-pressed="${selected.includes(o.id)}">${esc(o.label)}</button>`).join("")}</div>`;
}

function bottomBar(buttons) {
  return `<div class="bottom-bar"><div class="inner">${buttons}</div></div>`;
}

function starterSuggestions() {
  const seen = new Set(Object.keys(state.usual));
  const out = [];
  for (const id of STARTER_IDS) {
    let p = PRODUCT_BY_ID[id];
    const alt = preferredAlternative(p, state.diets);
    if (alt) p = alt;
    if (dietConflicts(p, state.diets).length) continue;
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    out.push(p);
  }
  return out;
}

function usualEditor() {
  const sugg = starterSuggestions();
  return `
    ${searchBox("usual", "Zoek, bijv. 'volkoren pasta' of 'jonge kaas 35+'")}
    ${sugg.length ? `
      <div class="spacer"></div>
      <p class="small muted">Veelgekozen (aangepast aan je wensen). Tik om toe te voegen.</p>
      <div class="chips">${sugg.map((p) => `<button type="button" class="chip" data-action="pick" data-ctx="usual" data-id="${p.id}">${esc(p.name)}</button>`).join("")}</div>
      <div class="spacer"></div>
      <button type="button" class="btn small" data-action="add-all-starters">Alle suggesties toevoegen</button>` : ""}
    ${Object.keys(state.usual).length
      ? groupedRows("usual", state.usual)
      : `<div class="empty">Nog geen vaste boodschappen. Zoek hierboven of kies een suggestie.</div>`}`;
}

/* ---------- Onboarding ---------- */

function renderOnboarding() {
  const s = ui.obStep;
  const total = 5;
  const bar = `<div class="progress" aria-hidden="true"><div style="width:${((s + 1) / total) * 100}%"></div></div><div class="spacer"></div>`;
  let body = "";
  if (s === 0) {
    body = `
      ${syncConfigured ? `
        <div class="card tint-mint">
          ${pendingInvite()
            ? `<h2>Je bent uitgenodigd</h2><p>Log in met je Google-account om de gedeelde boodschappenlijst te openen.</p>`
            : `<h3>Al een gedeelde lijst?</h3><p class="small muted">Log in met Google. Nieuw? Begin dan hieronder.</p>`}
          ${syncState.user
            ? `<p class="small">Ingelogd als ${esc(syncState.user.email)}${syncState.householdId ? "" : " · nog geen gedeelde lijst"}</p>`
            : `<button type="button" class="btn ${pendingInvite() ? "primary" : ""} block" data-action="sign-in">Inloggen met Google</button>`}
          ${syncState.error ? `<p class="small"><span class="badge rose">Let op</span> ${esc(syncState.error)}</p>` : ""}
        </div>` : ""}
      <div class="card tint-lavender">
        <h1>Welkom</h1>
        <p>Deze app helpt je om sneller boodschappen te doen:</p>
        <div class="rows">
          ${["Maak foto's van koelkast en voorraad", "Vul aan wat je normaal koopt maar niet meer hebt", "Controleer en vul je lijstje aan", "Vergelijk prijzen tussen Picnic, Albert Heijn en anderen", "Zet alles in het winkelmandje van de winkel die jij kiest"]
            .map((t, i) => `<div class="row"><span class="badge">${i + 1}</span><div class="info">${t}</div></div>`).join("")}
        </div>
        <div class="spacer"></div>
        <p class="small muted">Eerst een paar vragen, zodat de app weet wat jullie gebruikelijk in huis halen.</p>
      </div>`;
  } else if (s === 1) {
    body = `
      <div class="card tint-peach">
        <h2>Met hoeveel personen zijn jullie?</h2>
        <p class="muted">Daarmee stelt de app standaardhoeveelheden voor.</p>
        <div class="row"><div class="info"><div class="name">Personen in huis</div></div>${qtyCtl("household", "household", state.household)}</div>
      </div>`;
  } else if (s === 2) {
    body = `
      <div class="card tint-mint">
        <h2>Voedingswensen</h2>
        <p class="muted">Kies wat voor jullie geldt. De app stelt dan passende producten voor en waarschuwt als iets niet past.</p>
        ${chips("toggle-diet", DIETS, state.diets)}
      </div>`;
  } else if (s === 3) {
    body = `
      <div class="card tint-butter">
        <h2>Gebruikelijke boodschappen</h2>
        <p class="muted">Wat halen jullie bijna elke week? Gebruik plus en min voor de normale hoeveelheid.</p>
      </div>
      <div class="card">${usualEditor()}</div>`;
  } else if (s === 4) {
    body = `
      <div class="card tint-sky">
        <h2>Winkels om te vergelijken</h2>
        <p class="muted">Picnic en Albert Heijn staan standaard aan. Je kunt dit later altijd wijzigen.</p>
        ${chips("toggle-store", STORES.map((x) => ({ id: x.id, label: x.name })), state.stores)}
      </div>
      <div class="card">
        <h3>Weergave</h3>
        ${themeSwitch()}
      </div>`;
  }
  return `
    <div class="topbar"><div class="brand">Boodschappen</div><span class="muted small">Stap ${s + 1} van ${total}</span></div>
    ${bar}${body}
    ${bottomBar(`
      ${s > 0 ? `<button type="button" class="btn" data-action="ob-back">Terug</button>` : ""}
      <button type="button" class="btn primary" data-action="ob-next">${s === 0 ? "Beginnen" : s === total - 1 ? "Klaar" : "Volgende"}</button>`)}`;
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

/* ---------- Hoofdscherm ---------- */

const STEPS = [
  ["scan", "Scannen"],
  ["aanvullen", "Aanvullen"],
  ["lijst", "Lijst"],
  ["vergelijk", "Vergelijken"],
  ["bestellen", "Bestellen"],
];

function renderStepper() {
  const idx = STEPS.findIndex(([k]) => k === state.step);
  return `<nav class="stepper" aria-label="Stappen">${STEPS.map(([k, label], i) => `
      <button type="button" class="step-pill ${k === state.step ? "active" : ""} ${i < idx ? "done" : ""}" data-action="goto" data-id="${k}">
        <span class="num">${i + 1}</span>${label}</button>`).join("")}</nav>`;
}

function renderScan() {
  const usualIds = Object.keys(state.usual);
  const seen = state.scan.seen;
  const levelSeg = (id) => {
    const lvl = seen[id] || "none";
    const opt = (v, l) => `<button type="button" class="${lvl === v ? "on" : ""}" data-action="seen" data-id="${esc(id)}" data-level="${v}">${l}</button>`;
    return `<div class="seg">${opt("none", "Niet gezien")}${opt("weinig", "Weinig")}${opt("ruim", "Genoeg")}</div>`;
  };
  const seenCount = Object.keys(seen).length;
  return `
    <div class="card tint-lavender">
      <h2>Foto's van koelkast en voorraad</h2>
      <p class="muted">Maak een paar foto's: koelkast open, voorraadkast, fruitschaal. De app kijkt wat er nog is.</p>
      <label class="photo-drop">
        <input type="file" accept="image/*" capture="environment" multiple data-input="photos">
        <span>Foto maken of kiezen<br><span class="small muted">${ui.photos.length ? ui.photos.length + " foto('s) gekozen" : "Je kunt meerdere foto's kiezen"}</span></span>
      </label>
      ${ui.photos.length ? `<div class="thumbs">${ui.photos.map((p, i) => `
        <div class="thumb"><img src="${p.dataUrl}" alt="Foto ${i + 1}"><button type="button" data-action="remove-photo" data-id="${i}" aria-label="Verwijder foto">×</button></div>`).join("")}</div>` : ""}
      <div class="spacer"></div>
      ${state.apiKey
        ? `<button type="button" class="btn primary block" data-action="recognize" ${!ui.photos.length || ui.scanning ? "disabled" : ""}>
            ${ui.scanning ? `<span class="spinner"></span> Bezig met herkennen...` : "Herken producten op de foto's"}</button>`
        : `<p class="small">Automatische herkenning staat nog uit. Zet hem aan bij <button type="button" class="btn small" data-action="open-settings">Instellingen</button>, of geef hieronder zelf aan wat je ziet.</p>`}
      ${ui.scanError ? `<p class="small"><span class="badge rose">Let op</span> ${esc(ui.scanError)}</p>` : ""}
    </div>

    <div class="card">
      <h3>Wat is er nog van je vaste boodschappen?</h3>
      <p class="small muted">${state.apiKey ? "Na het herkennen staat dit al ingevuld. Klopt iets niet? Pas het aan." : "Tik per product aan wat je ziet."}</p>
      ${usualIds.length ? `<div class="rows">${usualIds.sort((a, b) => item(a).name.localeCompare(item(b).name)).map((id) => `
          <div class="row ${seen[id] === "ruim" ? "off" : ""}" style="flex-wrap: wrap">
            <div class="info"><div class="name">${esc(item(id).name)}</div></div>
            ${levelSeg(id)}
          </div>`).join("")}</div>`
        : `<div class="empty">Je hebt nog geen vaste boodschappen. <button type="button" class="btn small" data-action="open-settings">Toevoegen</button></div>`}
      ${state.scan.extra.length ? `
        <div class="spacer"></div>
        <p class="small muted">Ook gezien op de foto's:</p>
        <div class="chips">${state.scan.extra.map((n) => `<span class="chip">${esc(n)}</span>`).join("")}</div>` : ""}
      ${seenCount ? `<div class="spacer"></div><button type="button" class="btn small ghost" data-action="reset-scan">Alles op 'niet gezien' zetten</button>` : ""}
    </div>
    ${bottomBar(`<button type="button" class="btn primary" data-action="to-aanvullen">Volgende: aanvullen</button>`)}`;
}

function computeProposals() {
  const out = [];
  const seen = state.scan.seen;
  for (const [id, qty] of Object.entries(state.usual)) {
    const lvl = seen[id];
    if (lvl === "ruim") continue;
    out.push({ id, qty, reason: lvl === "weinig" ? "Bijna op" : "Niet gezien" });
  }
  for (const d of dueItems(state.history)) {
    if (d.id in state.usual || seen[d.id] === "ruim") continue;
    out.push({ id: d.id, qty: d.qty, reason: d.reason });
  }
  state.proposals = out;
}

function renderAanvullen() {
  const props = state.proposals;
  const forUsual = suggestForUsual(state.history, state.usual);
  return `
    <div class="card tint-peach">
      <h2>Aanvullen</h2>
      <p class="muted">Deze producten koop je normaal, maar ze zijn (bijna) op of niet gezien. Hoeveel wil je bestellen? Zet op 0 als het niet nodig is.</p>
    </div>
    <div class="card">
      ${props.length ? `<div class="rows">${props.map((p) => `
          <div class="row ${p.qty === 0 ? "off" : ""}">
            <div class="info">
              <div class="name">${esc(item(p.id).name)}</div>
              <div class="meta"><span class="badge ${p.reason === "Bijna op" ? "warn" : ""}">${esc(p.reason)}</span> ${esc(item(p.id).unit)}</div>
            </div>
            ${qtyCtl("prop", p.id, p.qty)}
          </div>`).join("")}</div>
          <div class="spacer"></div>
          <div class="btn-row">
            <button type="button" class="btn small" data-action="props-all">Alles normale hoeveelheid</button>
            <button type="button" class="btn small ghost" data-action="props-none">Alles op 0</button>
          </div>`
        : `<div class="empty">Alles lijkt nog in huis te zijn. Je kunt in de volgende stap zelf producten toevoegen.</div>`}
    </div>
    ${forUsual.length ? `
      <div class="card tint-butter">
        <h3>Vaak gekocht</h3>
        <p class="small muted">Deze producten zaten in bijna elke bestelling. Wil je ze bij je vaste boodschappen zetten?</p>
        <div class="chips">${forUsual.map((id) => `<button type="button" class="chip" data-action="make-usual" data-id="${esc(id)}">${esc(item(id).name)}</button>`).join("")}</div>
      </div>` : ""}
    ${bottomBar(`<button type="button" class="btn" data-action="goto" data-id="scan">Terug</button>
      <button type="button" class="btn primary" data-action="props-to-cart">Zet op boodschappenlijst</button>`)}`;
}

function storeTotals() {
  const ids = Object.keys(state.cart).filter((id) => state.cart[id] > 0);
  return STORES.filter((s) => state.stores.includes(s.id)).map((s) => {
    let subtotal = 0;
    const lines = {};
    const missing = [];
    for (const id of ids) {
      const p = PRODUCT_BY_ID[id];
      if (!p) { missing.push(id); continue; }
      const price = estimatePrice(id, s.id, p.price) * state.cart[id];
      lines[id] = price;
      subtotal += price;
    }
    const belowMin = subtotal < s.minOrder;
    const fee = s.fee;
    return { store: s, subtotal, fee, total: subtotal + fee, lines, missing, belowMin };
  }).sort((a, b) => a.total - b.total);
}

function renderLijst() {
  const ids = Object.keys(state.cart);
  const count = Object.values(state.cart).reduce((a, b) => a + b, 0);
  const totals = ids.length && state.stores.length ? storeTotals() : [];
  return `
    <div class="card tint-mint">
      <h2>Boodschappenlijst</h2>
      <p class="muted">Controleer je lijst en voeg toe wat je nog mist.</p>
      ${searchBox("cart", "Product toevoegen, bijv. 'volkoren pasta'")}
    </div>
    <div class="card">
      ${ids.length ? groupedRows("cart", state.cart, (id) => (state.usual[id] ? "vast" : ""))
        : `<div class="empty">Je lijst is nog leeg.</div>`}
      ${ids.length ? `
        <hr>
        <div class="toggle-row"><span><strong>${count}</strong> stuks, ${ids.length} producten</span>
          ${totals.length ? `<span class="muted">vanaf ca. <strong>${euro(totals[0].subtotal)}</strong></span>` : ""}</div>
        <button type="button" class="btn small ghost" data-action="clear-cart">Lijst leegmaken</button>` : ""}
    </div>
    ${bottomBar(`<button type="button" class="btn primary" data-action="goto" data-id="vergelijk" ${ids.length ? "" : "disabled"}>Akkoord, vergelijk prijzen</button>`)}`;
}

function renderVergelijk() {
  if (!state.stores.length) {
    return `<div class="card"><p>Kies eerst minstens één winkel.</p>${chips("toggle-store", STORES.map((x) => ({ id: x.id, label: x.name })), state.stores)}</div>`;
  }
  const totals = storeTotals();
  const ids = Object.keys(state.cart).filter((id) => PRODUCT_BY_ID[id]);
  const missing = totals[0]?.missing || [];
  return `
    <div class="card tint-sky">
      <h2>Prijzen vergelijken</h2>
      <p class="small muted">Let op: dit zijn <strong>geschatte</strong> prijzen op basis van gemiddelde prijsniveaus, geen live prijzen. Aanbiedingen en bezorgkosten per tijdvak kunnen verschillen.</p>
      ${chips("toggle-store", STORES.map((x) => ({ id: x.id, label: x.name })), state.stores)}
    </div>
    ${totals.map((t, i) => `
      <div class="card store-card ${i === 0 ? "best" : ""}">
        <div class="toggle-row">
          <h3 style="margin:0">${esc(t.store.name)}</h3>
          ${i === 0 ? `<span class="badge good">Goedkoopst</span>` : `<span class="badge">+ ${euro(t.total - totals[0].total)}</span>`}
        </div>
        <div class="price-big">${euro(t.total)}</div>
        <div class="price-lines">
          <span class="muted">Producten</span><span>${euro(t.subtotal)}</span>
          <span class="muted">Bezorging</span><span>${t.fee ? euro(t.fee) : "gratis"}</span>
        </div>
        <p class="small muted">${esc(t.store.feeNote)}${t.belowMin ? ` · <span class="badge warn">onder minimum van ${euro(t.store.minOrder)}</span>` : ""}</p>
        <button type="button" class="btn ${i === 0 ? "primary" : ""} block" data-action="choose-store" data-id="${t.store.id}">Bestel bij ${esc(t.store.name)}</button>
      </div>`).join("")}
    ${missing.length ? `<p class="small muted">Geen prijs bekend voor eigen producten: ${missing.map((id) => esc(item(id).name)).join(", ")}.</p>` : ""}
    <div class="card">
      <details>
        <summary>Prijs per product</summary>
        <table class="compare">
          <tr><th>Product</th>${totals.map((t) => `<th>${esc(t.store.name)}</th>`).join("")}</tr>
          ${ids.map((id) => {
            const prices = totals.map((t) => t.lines[id]);
            const min = Math.min(...prices);
            return `<tr><td>${state.cart[id]}x ${esc(item(id).name)}</td>${prices.map((p) => `<td class="${p === min && totals.length > 1 ? "cheapest-cell" : ""}">${euro(p)}</td>`).join("")}</tr>`;
          }).join("")}
        </table>
      </details>
    </div>
    ${bottomBar(`<button type="button" class="btn" data-action="goto" data-id="lijst">Terug naar lijst</button>`)}`;
}

function listText() {
  const store = STORES.find((s) => s.id === state.chosenStore);
  const lines = groupByCategory(Object.keys(state.cart)).flatMap(([, ids]) =>
    ids.map((id) => `- ${state.cart[id]}x ${item(id).name}${item(id).unit ? ` (${item(id).unit})` : ""}`));
  return `Boodschappen${store ? ` (${store.name})` : ""}\n${lines.join("\n")}`;
}

function renderBestellen() {
  const store = STORES.find((s) => s.id === state.chosenStore);
  if (!store) {
    return `<div class="card"><p>Kies eerst een winkel bij Vergelijken.</p><button type="button" class="btn primary" data-action="goto" data-id="vergelijk">Naar vergelijken</button></div>`;
  }
  const ids = groupByCategory(Object.keys(state.cart)).flatMap(([, list]) => list);
  const done = ids.filter((id) => state.checked[id]).length;
  return `
    <div class="card tint-rose">
      <h2>Bestellen bij ${esc(store.name)}</h2>
      <p class="small muted">${store.search
        ? `Tik op "Zoek" om het product bij ${esc(store.name)} te openen en in je winkelmandje te leggen. Vink daarna af.`
        : esc(store.appNote)}</p>
      <div class="progress"><div style="width:${ids.length ? (done / ids.length) * 100 : 0}%"></div></div>
      <p class="small muted" style="margin-top:6px">${done} van ${ids.length} in je winkelmandje</p>
      <div class="btn-row">
        <button type="button" class="btn small" data-action="copy-list">Kopieer lijst</button>
        ${navigator.share ? `<button type="button" class="btn small" data-action="share-list">Delen</button>` : ""}
      </div>
    </div>
    <div class="card">
      <div class="rows">${ids.map((id) => `
        <div class="row ${state.checked[id] ? "checked off" : ""}">
          <button type="button" class="check ${state.checked[id] ? "on" : ""}" data-action="check" data-id="${esc(id)}" aria-label="Afvinken">${state.checked[id] ? "✓" : ""}</button>
          <div class="info">
            <div class="name">${state.cart[id]}x ${esc(item(id).name)}</div>
            <div class="meta">${esc(item(id).unit)}</div>
          </div>
          ${store.search ? `<a class="btn small" href="${store.search(item(id).name)}" target="_blank" rel="noopener">Zoek</a>` : ""}
        </div>`).join("")}</div>
    </div>
    ${bottomBar(`<button type="button" class="btn" data-action="goto" data-id="vergelijk">Terug</button>
      <button type="button" class="btn primary" data-action="finish-order">Bestelling geplaatst</button>`)}`;
}

/* ---------- Instellingen ---------- */

function renderSettings() {
  const stats = itemStats(state.history);
  const learned = Object.entries(stats).sort((a, b) => b[1].count - a[1].count).slice(0, 12);
  return `
    <div class="topbar">
      <button type="button" class="btn small" data-action="close-settings">Terug</button>
      <div class="brand">Instellingen</div>
      <span></span>
    </div>
    ${sharingCard()}
    <div class="card">${themeSwitch()}</div>
    <div class="card tint-peach">
      <h3>Huishouden</h3>
      <div class="row"><div class="info"><div class="name">Personen in huis</div></div>${qtyCtl("household", "household", state.household)}</div>
    </div>
    <div class="card tint-mint">
      <h3>Voedingswensen</h3>
      ${chips("toggle-diet", DIETS, state.diets)}
    </div>
    <div class="card tint-sky">
      <h3>Winkels</h3>
      ${chips("toggle-store", STORES.map((x) => ({ id: x.id, label: x.name })), state.stores)}
    </div>
    <div class="card">
      <h3>Vaste boodschappen</h3>
      ${usualEditor()}
    </div>
    <div class="card tint-lavender">
      <h3>Fotoherkenning</h3>
      <p class="small">Voor het herkennen van producten op foto's gebruikt de app Claude (Anthropic). Daarvoor is een eigen API-sleutel nodig
        (aan te maken op console.anthropic.com). De sleutel blijft alleen op dit apparaat en wordt niet meegenomen bij exporteren.</p>
      <input type="password" data-input="apikey" placeholder="sk-ant-..." value="${esc(state.apiKey)}" autocomplete="off">
      <div class="spacer"></div>
      <div class="btn-row">
        <button type="button" class="btn small primary" data-action="save-key">Opslaan</button>
        ${state.apiKey ? `<button type="button" class="btn small ghost" data-action="clear-key">Verwijderen</button>` : ""}
      </div>
    </div>
    <div class="card tint-butter">
      <h3>Wat de app heeft geleerd</h3>
      ${learned.length ? `<div class="rows">${learned.map(([id, s]) => `
        <div class="row"><div class="info"><div class="name">${esc(item(id).name)}</div>
          <div class="meta">${s.count}x gekocht${s.intervalDays ? `, ongeveer elke ${Math.round(s.intervalDays)} dagen` : ""}, meestal ${s.typicalQty} stuks</div></div></div>`).join("")}</div>`
        : `<p class="small muted">Na een paar bestellingen ziet de app hier jullie ritme, en stelt ze producten voor die weer aan de beurt zijn.</p>`}
    </div>
    <div class="card">
      <h3>Gegevens bewaren</h3>
      <p class="small muted">Maak een reservekopie, of zet gegevens over naar een ander apparaat zonder in te loggen.</p>
      <div class="btn-row">
        <button type="button" class="btn small" data-action="export">Exporteren</button>
        <label class="btn small" style="display:inline-grid;place-items:center">Importeren<input type="file" accept="application/json,.json" data-input="import" hidden></label>
      </div>
      <hr>
      <button type="button" class="btn small ghost" data-action="reset-all">Alles wissen en opnieuw beginnen</button>
    </div>`;
}

function sharingCard() {
  let body;
  if (!syncConfigured) {
    body = `<p class="small muted">Nog niet ingesteld. Volg de stappen "Firebase instellen" in LEESMIJ.md. Tot die tijd staat alles alleen op dit apparaat.</p>`;
  } else if (!syncState.ready) {
    body = `<p class="small"><span class="spinner"></span> Verbinden...</p>`;
  } else if (!syncState.user) {
    body = `
      <p class="small muted">Log in met Google om de lijst te delen met je partner. Jullie zien dan op beide telefoons dezelfde lijst, vaste boodschappen en geschiedenis.</p>
      <button type="button" class="btn primary block" data-action="sign-in">Inloggen met Google</button>`;
  } else if (!syncState.householdId) {
    body = `
      <p class="small">Ingelogd als <strong>${esc(syncState.user.email)}</strong></p>
      <p class="small muted">Zet je lijst online. Daarna krijg je een uitnodigingslink voor je partner.</p>
      <div class="btn-row">
        <button type="button" class="btn primary" data-action="start-sharing">Lijst online zetten</button>
        <button type="button" class="btn ghost" data-action="sign-out">Uitloggen</button>
      </div>`;
  } else {
    body = `
      <p class="small">Ingelogd als <strong>${esc(syncState.user.email)}</strong> <span class="badge good">Gedeeld</span></p>
      <p class="small muted">${syncState.members === 1 ? "Alleen jij gebruikt deze lijst. Stuur de uitnodigingslink naar je partner." : `${syncState.members} personen gebruiken deze lijst.`}</p>
      <div class="btn-row">
        <button type="button" class="btn primary" data-action="share-invite">Uitnodigingslink ${navigator.share ? "delen" : "kopiëren"}</button>
        <button type="button" class="btn ghost" data-action="sign-out">Uitloggen</button>
      </div>
      <div class="spacer"></div>
      <button type="button" class="btn small ghost" data-action="leave-household">Gedeelde lijst verlaten</button>`;
  }
  return `
    <div class="card tint-rose">
      <h3>Samen gebruiken</h3>
      ${body}
      ${syncState.error ? `<p class="small"><span class="badge rose">Let op</span> ${esc(syncState.error)}</p>` : ""}
    </div>`;
}

/* ---------- Render ---------- */

function render() {
  ui.deferRender = false;
  applyTheme();
  let html;
  if (!state.onboarded) html = renderOnboarding();
  else if (ui.view === "settings") html = renderSettings();
  else {
    const views = { scan: renderScan, aanvullen: renderAanvullen, lijst: renderLijst, vergelijk: renderVergelijk, bestellen: renderBestellen };
    html = `
      <div class="topbar">
        <div class="brand">Boodschappen ${syncState.householdId ? `<span class="badge good">Gedeeld</span>` : ""}</div>
        <button type="button" class="btn small" data-action="open-settings">Instellingen</button>
      </div>
      ${renderStepper()}
      ${(views[state.step] || renderScan)()}`;
  }
  app.innerHTML = html;
  if (ui.refocus) {
    const input = app.querySelector(`[data-search="${ui.refocus}"]`);
    if (input) input.focus({ preventScroll: true });
    ui.refocus = null;
  }
}

/* ---------- Acties ---------- */

function changeQty(scope, id, delta) {
  if (scope === "household") {
    state.household = Math.max(1, Math.min(12, state.household + delta));
  } else if (scope === "usual") {
    const n = (state.usual[id] || 0) + delta;
    if (n <= 0) delete state.usual[id]; else state.usual[id] = n;
  } else if (scope === "cart") {
    const n = (state.cart[id] || 0) + delta;
    if (n <= 0) { delete state.cart[id]; delete state.checked[id]; } else state.cart[id] = n;
  } else if (scope === "prop") {
    const p = state.proposals.find((x) => x.id === id);
    if (p) p.qty = Math.max(0, p.qty + delta);
  }
}

async function handlePhotos(files) {
  for (const f of files) {
    try { ui.photos.push(await fileToJpegBase64(f)); } catch (e) { toast(e.message); }
  }
  ui.scanError = "";
  render();
}

async function recognize() {
  ui.scanning = true; ui.scanError = ""; render();
  try {
    const seen = await recognizeProducts(state.apiKey, ui.photos);
    const newSeen = {};
    const extra = [];
    for (const s of seen) {
      const lvl = s.level === "ruim" ? "ruim" : "weinig";
      if (s.product_id && (s.product_id in state.usual)) newSeen[s.product_id] = lvl;
      else extra.push(s.product_id && PRODUCT_BY_ID[s.product_id] ? PRODUCT_BY_ID[s.product_id].name : s.name);
      // Herkend product dat een alternatief is van een vast product (bijv. andere melksoort)
      if (s.product_id && PRODUCT_BY_ID[s.product_id]) {
        for (const uid of Object.keys(state.usual)) {
          const up = PRODUCT_BY_ID[uid];
          if (up && Object.values(up.alt || {}).includes(s.product_id) && !newSeen[uid]) newSeen[uid] = lvl;
        }
      }
    }
    state.scan = { seen: newSeen, extra: [...new Set(extra)] };
    save();
    toast(`${seen.length} producten herkend`);
  } catch (e) {
    ui.scanError = e?.status === 401 ? "De API-sleutel klopt niet. Controleer hem bij Instellingen." : (e?.message || "Herkennen mislukt.");
  }
  ui.scanning = false;
  render();
}

function download(name, text) {
  const blob = new Blob([text], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

document.addEventListener("click", async (ev) => {
  const el = ev.target.closest("[data-action]");
  if (!el) {
    // Klik buiten zoekresultaten: sluit ze
    if (!ev.target.closest(".search")) app.querySelectorAll(".suggest").forEach((b) => (b.hidden = true));
    return;
  }
  const { action, id, scope, ctx } = el.dataset;
  switch (action) {
    case "inc": changeQty(scope, id, 1); break;
    case "dec": changeQty(scope, id, -1); break;
    case "pick": pick(ctx, id); return;
    case "pick-custom": pick(ctx, addCustom(el.dataset.q)); return;
    case "toggle-diet": {
      const d = state.diets;
      state.diets = d.includes(id) ? d.filter((x) => x !== id) : [...d, id];
      // vegan omvat vegetarisch
      if (id === "vegan" && state.diets.includes("vegan") && !state.diets.includes("vega")) state.diets.push("vega");
      break;
    }
    case "toggle-store": {
      const s = state.stores;
      state.stores = s.includes(id) ? s.filter((x) => x !== id) : [...s, id];
      break;
    }
    case "theme": state.theme = id; break;
    case "add-all-starters":
      for (const p of starterSuggestions()) state.usual[p.id] = defaultQty(p.id);
      break;
    case "ob-next":
      if (ui.obStep === 3 && !Object.keys(state.usual).length) { toast("Voeg minstens één product toe"); return; }
      if (ui.obStep >= 4) {
        state.onboarded = true; state.step = "scan"; toast("Klaar. Maak je eerste foto's.");
        if (syncState.user && !syncState.householdId) startSharing().then(render).catch((e) => toast(e.message));
      }
      else ui.obStep++;
      window.scrollTo(0, 0);
      break;
    case "ob-back": ui.obStep = Math.max(0, ui.obStep - 1); break;
    case "open-settings": ui.view = "settings"; window.scrollTo(0, 0); break;
    case "close-settings": ui.view = "main"; window.scrollTo(0, 0); break;
    case "goto":
      if (id === "aanvullen" && !state.proposals.length) computeProposals();
      state.step = id; window.scrollTo(0, 0); break;
    case "remove-photo": ui.photos.splice(Number(id), 1); break;
    case "recognize": recognize(); return;
    case "seen":
      if (el.dataset.level === "none") delete state.scan.seen[id]; else state.scan.seen[id] = el.dataset.level;
      break;
    case "reset-scan": state.scan = { seen: {}, extra: [] }; break;
    case "to-aanvullen": computeProposals(); state.step = "aanvullen"; window.scrollTo(0, 0); break;
    case "props-all":
      for (const p of state.proposals) p.qty = state.usual[p.id] || 1;
      break;
    case "props-none": for (const p of state.proposals) p.qty = 0; break;
    case "make-usual":
      state.usual[id] = itemStats(state.history)[id]?.typicalQty || 1;
      toast(`${item(id).name} staat nu bij je vaste boodschappen`);
      break;
    case "props-to-cart":
      for (const p of state.proposals) if (p.qty > 0) state.cart[p.id] = Math.max(state.cart[p.id] || 0, p.qty);
      state.step = "lijst"; window.scrollTo(0, 0);
      break;
    case "clear-cart":
      if (confirm("Hele lijst leegmaken?")) { state.cart = {}; state.checked = {}; }
      break;
    case "choose-store": state.chosenStore = id; state.checked = {}; state.step = "bestellen"; window.scrollTo(0, 0); break;
    case "check":
      if (state.checked[id]) delete state.checked[id]; else state.checked[id] = true;
      break;
    case "copy-list":
      try { await navigator.clipboard.writeText(listText()); toast("Lijst gekopieerd"); }
      catch { toast("Kopiëren lukte niet"); }
      return;
    case "share-list":
      try { await navigator.share({ title: "Boodschappen", text: listText() }); } catch { /* geannuleerd */ }
      return;
    case "finish-order": {
      const items = Object.fromEntries(Object.entries(state.cart).filter(([, q]) => q > 0));
      if (!Object.keys(items).length) { toast("Je lijst is leeg"); return; }
      state.history.push({ date: Date.now(), store: state.chosenStore, items });
      state.usual = adaptUsual(state.usual, items);
      state.cart = {}; state.checked = {}; state.proposals = []; state.scan = { seen: {}, extra: [] };
      state.step = "scan"; ui.photos = [];
      toast("Opgeslagen. De app leert van deze bestelling.");
      window.scrollTo(0, 0);
      break;
    }
    case "save-key": {
      const v = app.querySelector('[data-input="apikey"]').value.trim();
      state.apiKey = v; toast(v ? "Sleutel opgeslagen" : "Sleutel verwijderd");
      break;
    }
    case "clear-key": state.apiKey = ""; toast("Sleutel verwijderd"); break;
    case "export": {
      const { apiKey, ...rest } = state;
      download("boodschappen-gegevens.json", JSON.stringify(rest, null, 2));
      return;
    }
    case "sign-in": syncState.error = ""; signIn(); return;
    case "sign-out":
      resetSyncTracking();
      await signOutUser();
      toast("Uitgelogd. Je lijst blijft op dit apparaat staan.");
      break;
    case "start-sharing":
      try { await startSharing(); toast("Je lijst staat online"); }
      catch (e) { syncState.error = e.message; }
      break;
    case "share-invite": {
      const link = inviteLink();
      const text = "Doe je mee met onze boodschappenlijst? Open deze link en log in met Google:";
      if (navigator.share) {
        try { await navigator.share({ title: "Boodschappenlijst", text, url: link }); } catch { /* geannuleerd */ }
      } else {
        try { await navigator.clipboard.writeText(`${text} ${link}`); toast("Link gekopieerd"); }
        catch { prompt("Kopieer deze link:", link); }
      }
      return;
    }
    case "leave-household":
      if (confirm("Stoppen met delen? Je lijst blijft op dit apparaat staan, maar wordt niet meer gesynchroniseerd.")) {
        resetSyncTracking();
        await leaveHousehold();
      }
      break;
    case "reset-all":
      if (confirm(syncState.householdId
        ? "Alles wissen op dit apparaat? Je wordt uitgelogd; de gedeelde lijst online blijft bestaan."
        : "Weet je het zeker? Alle vaste boodschappen, lijsten en geschiedenis worden gewist.")) {
        resetSyncTracking();
        if (syncState.user) await signOutUser();
        localStorage.removeItem(STORAGE_KEY);
        state = defaultState(); ui.obStep = 0; ui.view = "main"; ui.photos = [];
      }
      break;
    default: return;
  }
  save();
  render();
});

document.addEventListener("input", (ev) => {
  const ctx = ev.target.dataset.search;
  if (ctx) renderSuggestions(ctx, ev.target.value);
});

document.addEventListener("keydown", (ev) => {
  const ctx = ev.target.dataset?.search;
  if (!ctx) return;
  if (ev.key === "Enter") {
    ev.preventDefault();
    const first = app.querySelector(`[data-suggest="${ctx}"] button`);
    if (first && ev.target.value.trim()) first.click();
  } else if (ev.key === "Escape") {
    ev.target.value = "";
    renderSuggestions(ctx, "");
  }
});

document.addEventListener("change", async (ev) => {
  const kind = ev.target.dataset.input;
  if (kind === "photos" && ev.target.files?.length) handlePhotos([...ev.target.files]);
  if (kind === "import" && ev.target.files?.[0]) {
    try {
      const data = JSON.parse(await ev.target.files[0].text());
      state = { ...defaultState(), ...data, apiKey: state.apiKey, theme: state.theme, onboarded: true };
      save(); toast("Gegevens geïmporteerd"); render();
    } catch { toast("Dit bestand kon niet worden gelezen"); }
  }
});

render();
initSync({ onChange: renderSoon, onRemote, onAuth: onAuthChange });

// Offline gebruik en installeren als app
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => { /* geen offline-modus, app werkt verder gewoon */ });
}
