// Foto's bij recepten: de hoofdfoto van het Wikipedia-artikel over het gerecht (vrij te gebruiken,
// met bronvermelding). Je telefoon haalt die zelf op bij Wikipedia; het adres wordt onthouden.
// Lukt het niet, dan toont de app een gekleurde kaart met een icoontje.

const KEY = "mulschappen-fotos";
const RETRY_MS = 3 * 24 * 3600 * 1000;
const WIDTH = 640;

let cache = {};
try { cache = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { cache = {}; }
const waiting = new Map(); // sleutel -> Promise
const queue = [];
let running = 0;

const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* opslag vol: niet erg */ } };

// "en:Lasagna" of een receptnaam (dan op de Nederlandse Wikipedia).
function keyFor(recipe) {
  if (recipe.wiki) return recipe.wiki;
  return recipe.name ? "nl:" + recipe.name : "";
}

// Wat al bekend is: { src, page } of null (nog niet geladen of geen foto).
export function knownPhoto(recipe) {
  // Recepten van een receptensite hebben hun eigen foto.
  if (recipe.image?.src) return { src: recipe.image.src, page: recipe.url || "", credit: recipe.source || "" };
  const hit = cache[keyFor(recipe)];
  return hit && hit.src ? hit : null;
}

// Haal de foto op (hooguit drie tegelijk). Geeft { src, page } of null.
export function loadPhoto(recipe) {
  if (recipe.image?.src) return Promise.resolve(knownPhoto(recipe));
  const key = keyFor(recipe);
  if (!key) return Promise.resolve(null);
  const hit = cache[key];
  if (hit && (hit.src || Date.now() - hit.at < RETRY_MS)) return Promise.resolve(hit.src ? hit : null);
  if (waiting.has(key)) return waiting.get(key);
  const p = new Promise((resolve) => { queue.push({ key, resolve }); pump(); });
  waiting.set(key, p);
  return p;
}

function pump() {
  while (running < 3 && queue.length) {
    const { key, resolve } = queue.shift();
    running++;
    fetchSummary(key)
      .then((res) => { cache[key] = { ...res, at: Date.now() }; persist(); resolve(res.src ? cache[key] : null); })
      .catch(() => resolve(null)) // offline: later opnieuw proberen
      .finally(() => { running--; waiting.delete(key); pump(); });
  }
}

async function fetchSummary(key) {
  const m = /^([a-z]{2}):(.+)$/.exec(key);
  if (!m) return { src: "" };
  const [, lang, title] = m;
  const res = await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`, { credentials: "omit" });
  if (res.status === 404) return { src: "" };
  if (!res.ok) throw new Error(String(res.status));
  const j = await res.json();
  const thumb = j.thumbnail?.source || "";
  if (!thumb || j.type === "disambiguation") return { src: "" };
  // Grotere versie van dezelfde foto, maar niet groter dan het origineel.
  const max = Math.min(WIDTH, j.originalimage?.width || WIDTH);
  const src = /\/\d+px-/.test(thumb) && max > (j.thumbnail.width || 0) ? thumb.replace(/\/\d+px-/, `/${max}px-`) : thumb;
  return { src, page: j.content_urls?.mobile?.page || j.content_urls?.desktop?.page || "" };
}

// Vul alle <img data-photo="..."> in die nog leeg zijn (zonder de rest opnieuw te tekenen).
export function fillPhotos(root, recipesById) {
  for (const img of root.querySelectorAll("img[data-photo]:not([src])")) {
    const r = recipesById(img.dataset.photo);
    if (!r) continue;
    const known = knownPhoto(r);
    if (known) { show(img, known); continue; }
    loadPhoto(r).then((ph) => { if (ph) show(img, ph); });
  }
}

function show(img, ph) {
  img.src = ph.src;
  img.closest(".photo")?.classList.add("has-photo");
  const credit = img.closest(".photo")?.querySelector(".photo-credit");
  if (credit && ph.page) { credit.href = ph.page; credit.hidden = false; }
  if (credit && ph.credit) credit.textContent = `Foto: ${ph.credit}`;
}

// Een foto die niet laadt (verhuisd, of de site staat het niet toe): terug naar de gekleurde kaart.
document.addEventListener("error", (e) => {
  const img = e.target;
  if (img?.matches?.("img[data-photo]")) img.closest(".photo")?.classList.remove("has-photo");
}, true);
