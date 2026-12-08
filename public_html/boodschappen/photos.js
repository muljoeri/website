// Foto's bij recepten: de hoofdfoto van het Wikipedia-artikel over het gerecht (vrij te gebruiken,
// met bronvermelding). Je telefoon haalt die zelf op bij Wikipedia; het adres wordt onthouden.
// Lukt het niet, dan toont de app een gekleurde kaart met een icoontje.

// Versie 2: oude adressen vroegen 640 pixels breed, wat Wikimedia niet meer levert.
const KEY = "mulschappen-fotos-2";
const RETRY_MS = 3 * 24 * 3600 * 1000;
// Wikimedia maakt alleen foto's in vaste breedtes (20, 40, 60, 120, 250, 330, 500, 960, ...);
// een andere breedte wordt geweigerd. 500 is scherp genoeg voor een kaart.
const WIDTH = 500;

let cache = {};
try { cache = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { cache = {}; }
try { localStorage.removeItem("mulschappen-fotos"); } catch { /* niet erg */ }
const waiting = new Map(); // sleutel -> Promise
const failed = new Set(); // foto-adressen die op dit toestel niet laden

// Een foto die niet laadt, valt af; dan de andere maat, of niets.
function usable(ph) {
  if (!ph?.src) return null;
  if (!failed.has(ph.src)) return ph;
  return ph.alt && !failed.has(ph.alt) ? { ...ph, src: ph.alt, alt: "" } : null;
}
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
  if (recipe.image?.src) return usable({ src: recipe.image.src, page: recipe.url || "", credit: recipe.source || "" });
  return usable(cache[keyFor(recipe)]);
}

// Haal de foto op (hooguit drie tegelijk). Geeft { src, page } of null.
export function loadPhoto(recipe) {
  if (recipe.image?.src) return Promise.resolve(knownPhoto(recipe));
  const key = keyFor(recipe);
  if (!key) return Promise.resolve(null);
  const hit = cache[key];
  if (hit && (hit.src || Date.now() - hit.at < RETRY_MS)) return Promise.resolve(usable(hit));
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
      .then((res) => { cache[key] = { ...res, at: Date.now() }; persist(); resolve(usable(cache[key])); })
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
  // Een scherpere versie van dezelfde foto (500 pixels) als het origineel zo groot is;
  // lukt die niet, dan de foto precies zoals Wikipedia hem aangeeft.
  const big = /\/\d+px-/.test(thumb) && (j.originalimage?.width || 0) >= WIDTH && (j.thumbnail.width || 0) < WIDTH
    ? thumb.replace(/\/\d+px-/, `/${WIDTH}px-`) : "";
  const page = j.content_urls?.mobile?.page || j.content_urls?.desktop?.page || "";
  return big ? { src: big, alt: thumb, page } : { src: thumb, page };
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
  if (ph.alt) img.dataset.alt = ph.alt;
  img.src = ph.src;
  img.closest(".photo")?.classList.add("has-photo");
  const credit = img.closest(".photo")?.querySelector(".photo-credit");
  if (credit && ph.page) { credit.href = ph.page; credit.hidden = false; }
  if (credit && ph.credit) credit.textContent = `Foto: ${ph.credit}`;
}

// Een foto die niet laadt (verhuisd, of de site staat het niet toe): terug naar de gekleurde kaart.
document.addEventListener("error", (e) => {
  const img = e.target;
  if (!img?.matches?.("img[data-photo]")) return;
  if (img.src) failed.add(img.src);
  // Eerst de andere maat proberen, daarna terug naar de gekleurde kaart (zonder bronvermelding).
  if (img.dataset.alt && img.src !== img.dataset.alt) { img.src = img.dataset.alt; return; }
  const box = img.closest(".photo");
  box?.classList.remove("has-photo");
  const credit = box?.querySelector(".photo-credit");
  if (credit) credit.hidden = true;
}, true);
