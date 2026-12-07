#!/usr/bin/env node
// Mulkuik AH-bot: legt de producten uit een Mulkuik-lijst in je winkelmandje op ah.nl.
// Hij bestelt, betaalt en kiest geen bezorgmoment. Draait in een zichtbaar browservenster
// op je eigen computer; je logt de eerste keer zelf in en de sessie blijft bewaard in ./profiel.
//
// Gebruik: node bot.mjs [mulkuik-ah.json] [--zoek] [--chrome]
//   zonder bestand pakt de bot de nieuwste mulkuik-ah*.json uit je map Downloads
//   --zoek    producten zonder gekoppelde AH-link zoeken en het eerste zoekresultaat nemen
//   --chrome  je geïnstalleerde Google Chrome gebruiken in plaats van de meegeleverde browser

import { chromium } from "playwright";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
let file = args.find((a) => !a.startsWith("--"));
const opts = { zoek: args.includes("--zoek"), chrome: args.includes("--chrome") };
// Alleen voor testen tegen een nagebootste site; normaal altijd ah.nl.
const BASE = (process.env.MULKUIK_AH_BASE || "https://www.ah.nl").replace(/\/$/, "");
const HEADLESS = process.env.MULKUIK_HEADLESS === "1";
const PROFILE = path.join(HERE, "profiel");
const ERRORS = path.join(HERE, "fouten");

// Vragen in de terminal. Regels worden gebufferd, zodat ook vooraf ingevoerde Enters tellen.
const rl = readline.createInterface({ input: process.stdin });
const lines = [];
const waiting = [];
let closed = false;
rl.on("line", (l) => (waiting.length ? waiting.shift()(l) : lines.push(l)));
rl.on("close", () => { closed = true; while (waiting.length) waiting.shift()(""); });
const ask = (q) => {
  process.stdout.write(q);
  if (lines.length) { process.stdout.write("\n"); return Promise.resolve(lines.shift()); }
  if (closed) { process.stdout.write("\n"); return Promise.resolve(""); }
  return new Promise((r) => waiting.push(r));
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Rustig tempo, zoals een mens: 1,2 tot 2,5 seconde tussen acties.
const pause = () => sleep(HEADLESS ? 50 : 1200 + Math.random() * 1300);

function fail(msg) {
  console.error(`\n${msg}`);
  process.exit(1);
}

// ---------- Lijst inlezen ----------

// Nieuwste mulkuik-ah*.json in Downloads (de browser maakt er "mulkuik-ah (1).json" e.d. van).
function newestList() {
  const home = os.homedir();
  const dirs = [process.env.MULKUIK_DOWNLOADS, path.join(home, "Downloads"), path.join(home, "OneDrive", "Downloads")].filter(Boolean);
  let best = null;
  for (const dir of new Set(dirs)) {
    let names;
    try { names = fs.readdirSync(dir); } catch { continue; }
    for (const n of names) {
      if (!/^mulkuik-ah.*\.json$/i.test(n)) continue;
      const f = path.join(dir, n);
      const t = fs.statSync(f).mtimeMs;
      if (!best || t > best.t) best = { f, t };
    }
  }
  return best;
}

if (!file) {
  const found = newestList();
  if (!found) fail("Geen lijst gevonden in je map Downloads. Tik in Mulkuik bij Bestellen (Albert Heijn) op 'Download lijst voor de bot' en start de bot opnieuw.");
  file = found.f;
  const when = new Date(found.t).toLocaleString("nl-NL", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  console.log(`Lijst: ${file}\nGedownload: ${when}`);
  if (Date.now() - found.t > 24 * 3600 * 1000) console.log("Let op: deze lijst is ouder dan een dag. Download hem opnieuw als je lijst is veranderd.");
}
let list;
try { list = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { fail(`Kan ${file} niet lezen: ${e.message}`); }
if (list?.store !== "ah" || !Array.isArray(list.items)) fail("Dit is geen AH-lijst uit Mulkuik. Kies bij Bestellen Albert Heijn en download de lijst opnieuw.");

const onSite = (url) => { try { const u = new URL(url); return `${u.protocol}//${u.host}` === new URL(BASE).origin; } catch { return false; } };
const items = list.items
  .map((it) => ({ name: String(it.name || "").slice(0, 120), qty: Math.max(1, Math.min(20, Number(it.qty) || 1)), url: it.url && onSite(it.url) ? it.url : null }))
  .filter((it) => it.name);
if (!items.length) fail("De lijst is leeg.");

// ---------- Hulpjes voor de pagina ----------

const ADD = /toevoegen aan (je |de )?(winkel)?(mand|mandje|lijst)|in (je |de )?(winkel)?mand(je)?|leg in (je )?mand|^(product )?toevoegen$|^voeg toe$/i;
const MORE = /verhoog|aantal verhogen|meer|^\+$|plus|één meer|1 meer/i;
// Een controle die jij kunt oplossen (captcha) en een harde blokkade door AH.
const CHALLENGE = /captcha|ben je een robot|bent u een robot|unusual traffic|verify you are human/i;
const HARD_BLOCK = /verzoek is geblokkeerd|toegang geblokkeerd|toegang (is )?geweigerd|access denied/i;
class Blocked extends Error {}

// Wacht tot de site het mandje heeft bijgewerkt, en dan nog even rustig aan.
async function settle(page) {
  await page.waitForLoadState("networkidle", { timeout: 4000 }).catch(() => {});
  await pause();
}

async function firstVisible(locator) {
  const n = await locator.count();
  for (let i = 0; i < n; i++) {
    const el = locator.nth(i);
    if (await el.isVisible().catch(() => false)) return el;
  }
  return null;
}

async function acceptCookies(page) {
  const btn = await firstVisible(page.getByRole("button", { name: /accepteren|alles toestaan|akkoord|accept all/i }));
  if (btn) { await btn.click().catch(() => {}); await pause(); }
}

// Stopt bij een controle (captcha e.d.): die los je zelf op in het venster. De bot omzeilt niets.
async function checkBlocked(page) {
  const text = `${await page.title().catch(() => "")}\n${await page.locator("body").innerText({ timeout: 5000 }).catch(() => "")}`;
  // Bij een blokkade stopt de bot helemaal: doorgaan of het omzeilen is niet de bedoeling.
  if (HARD_BLOCK.test(text)) throw new Blocked("AH heeft de bot geblokkeerd");
  if (!CHALLENGE.test(text)) return false;
  console.log("\n  AH vraagt om een controle (bijvoorbeeld een captcha). Los die zelf op in het browservenster.");
  await ask("  Druk daarna hier op Enter om verder te gaan...");
  return true;
}

// Opent een pagina; na een controle door AH wordt hij nog één keer geladen.
async function open(page, url) {
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await pause();
  await acceptCookies(page);
  if (await checkBlocked(page)) {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await pause();
  }
}

async function shot(page, name) {
  fs.mkdirSync(ERRORS, { recursive: true });
  const f = path.join(ERRORS, `${Date.now()}-${name.replace(/[^a-z0-9]+/gi, "-").slice(0, 40)}.png`);
  await page.screenshot({ path: f, fullPage: false }).catch(() => {});
  return f;
}

// Klikt qty keer: eerst de toevoegknop, daarna de plus die AH na het toevoegen toont.
// Ligt het product al in het mandje, dan laat de bot het staan (geen dubbele aantallen).
async function addQty(page, scope, qty) {
  const add = await firstVisible(scope.getByRole("button", { name: ADD }));
  if (!add) return (await firstVisible(scope.getByRole("button", { name: MORE }))) ? -1 : 0;
  await add.click();
  let added = 1;
  await settle(page);
  for (; added < qty; added++) {
    const more = (await firstVisible(scope.getByRole("button", { name: MORE }))) || (await firstVisible(scope.getByRole("button", { name: ADD })));
    if (!more) break;
    await more.click();
    await settle(page);
  }
  return added;
}

async function addFromProductPage(page, item) {
  await open(page, item.url);
  return { added: await addQty(page, page, item.qty), via: "gekoppeld product" };
}

async function addFromSearch(page, item) {
  await open(page, `${BASE}/zoeken?query=${encodeURIComponent(item.name)}`);
  // Het eerste productblok met een toevoeg- of plusknop. Vastgezet op positie, want na het
  // toevoegen verandert de knop en zou een filter naar het volgende product verschuiven.
  const cards = page.locator("article, [data-testhook*='product-card' i], [class*='product-card' i]");
  let card = null;
  const n = Math.min(await cards.count(), 30);
  for (let i = 0; i < n && !card; i++) {
    const c = cards.nth(i);
    if (!(await c.isVisible().catch(() => false))) continue;
    if ((await firstVisible(c.getByRole("button", { name: ADD }))) || (await firstVisible(c.getByRole("button", { name: MORE })))) card = c;
  }
  if (!card) return { added: 0, via: "zoeken" };
  const title = (await card.innerText().catch(() => "")).split("\n").map((s) => s.trim()).find((s) => s.length > 3) || "eerste zoekresultaat";
  return { added: await addQty(page, card, item.qty), via: `zoeken: ${title.slice(0, 60)}` };
}

// ---------- Uitvoeren ----------

const linked = items.filter((i) => i.url).length;
if (!opts.zoek && linked < items.length) {
  const a = (await ask(`\n${items.length - linked} van de ${items.length} producten zijn niet aan AH gekoppeld. Zal ik die opzoeken en het eerste zoekresultaat nemen? (j/n, Enter = nee): `)).trim().toLowerCase();
  opts.zoek = a === "j" || a === "ja";
}
console.log(`\nMulkuik AH-bot: ${items.length} producten (${linked} gekoppeld${opts.zoek ? ", de rest via zoeken" : ", de rest sla ik over"}).`);
console.log("De bot legt alleen producten in je mandje. Bestellen en betalen doe je zelf.\n");

const context = await chromium.launchPersistentContext(PROFILE, {
  headless: HEADLESS,
  ...(opts.chrome ? { channel: "chrome" } : {}),
  viewport: { width: 1280, height: 900 },
  locale: "nl-NL",
});
const page = context.pages()[0] || (await context.newPage());

try {
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  await acceptCookies(page);
  await checkBlocked(page);
  console.log("Controleer in het browservenster of je bent ingelogd bij Albert Heijn. Zo niet: log nu in.");
  console.log("Tip: begin met een leeg winkelmandje; de bot telt producten op bij wat er al in ligt.");
  const go = (await ask("Druk op Enter om te beginnen, of typ 'stop': ")).trim().toLowerCase();
  if (go === "stop") throw new Error("gestopt");

  const report = [];
  for (const [i, item] of items.entries()) {
    const label = `${i + 1}/${items.length} ${item.qty}x ${item.name}`;
    if (!item.url && !opts.zoek) { report.push({ item, status: "overgeslagen", note: "geen gekoppeld AH-product" }); console.log(`- ${label}: overgeslagen (niet gekoppeld)`); continue; }
    try {
      const r = item.url ? await addFromProductPage(page, item) : await addFromSearch(page, item);
      if (r.added === -1) { report.push({ item, status: "lag al in mandje", note: "aantal niet aangepast, controleer het zelf" }); console.log(`= ${label}: lag al in je mandje, niet aangepast`); }
      else if (r.added >= item.qty) { report.push({ item, status: "toegevoegd", note: r.via }); console.log(`+ ${label}: toegevoegd (${r.via})`); }
      else if (r.added > 0) { report.push({ item, status: "deels", note: `${r.added} van ${item.qty}, ${r.via}` }); console.log(`~ ${label}: ${r.added} van ${item.qty} toegevoegd`); }
      else { const f = await shot(page, item.name); report.push({ item, status: "mislukt", note: `geen toevoegknop gevonden (schermafdruk: ${f})` }); console.log(`! ${label}: geen toevoegknop gevonden`); }
    } catch (e) {
      if (e instanceof Blocked) { report.push({ item, status: "geblokkeerd", note: "AH blokkeerde de bot" }); throw Object.assign(e, { report }); }
      const f = await shot(page, item.name);
      report.push({ item, status: "mislukt", note: `${e.message.split("\n")[0]} (schermafdruk: ${f})` });
      console.log(`! ${label}: mislukt (${e.message.split("\n")[0]})`);
    }
  }

  const count = (s) => report.filter((r) => r.status === s).length;
  console.log(`\nKlaar: ${count("toegevoegd")} toegevoegd, ${count("lag al in mandje")} lag al in mandje, ${count("deels")} deels, ${count("overgeslagen")} overgeslagen, ${count("mislukt")} mislukt.`);
  for (const r of report.filter((x) => x.status !== "toegevoegd")) console.log(`  ${r.status}: ${r.item.qty}x ${r.item.name} - ${r.note}`);
  console.log("\nControleer je winkelmandje in het venster en rond de bestelling zelf af op ah.nl of in de AH-app.");
  if (!HEADLESS) await ask("Druk op Enter om de browser te sluiten (je blijft ingelogd voor de volgende keer)...");
} catch (e) {
  if (e instanceof Blocked) {
    const done = (e.report || []).filter((r) => r.status === "toegevoegd");
    console.log("\nAH heeft de bot geblokkeerd. De bot is gestopt en probeert het niet opnieuw.");
    if (done.length) console.log(`Wel gelukt voor de blokkade: ${done.map((r) => r.item.name).join(", ")}.`);
    console.log("Wacht een tijdje voordat je ah.nl weer gewoon bezoekt, en start de bot niet steeds opnieuw:");
    console.log("herhaald proberen kan een langere blokkade opleveren. Vul de rest van je mandje zelf");
    console.log("(in Mulkuik met de knop 'Volgende product') of met Claude in Chrome.");
    if (!HEADLESS) await ask("\nDruk op Enter om de browser te sluiten...");
  } else if (e.message !== "gestopt") console.error(`\nEr ging iets mis: ${e.message}`);
} finally {
  await context.close();
  rl.close();
}
