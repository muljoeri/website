// Foto's bij recepten: alleen de echte foto van het recept zelf, van de receptensite waar het
// vandaan komt (de foto die de site bij het recept zet). Geen foto's van Wikipedia en geen
// gegenereerde plaatjes. Zonder foto, of als de site hem niet laat zien, toont de app een
// gekleurde kaart met een icoontje.

import { putPhotoDoc, getPhotoDoc, deletePhotoDoc, photoHousehold } from "./sync.js";

// Vroegere versies bewaarden hier Wikipedia-foto's; die worden opgeruimd.
try { localStorage.removeItem("mulschappen-fotos"); localStorage.removeItem("mulschappen-fotos-2"); } catch { /* niet erg */ }

const failed = new Set(); // foto-adressen die op dit toestel niet laden

// De foto van het recept: { src, page, credit } of null.
export function knownPhoto(recipe) {
  const pid = recipe?.image?.photo;
  if (pid) {
    if (mem.has(pid)) return { src: mem.get(pid), page: "", credit: "" };
    loadPhoto(pid);
    return null;
  }
  const src = recipe?.image?.src;
  if (!src || failed.has(src)) return null;
  return { src, page: recipe.url || "", credit: recipe.source || "" };
}

// Pas als de foto echt binnen is, de bronvermelding laten zien.
document.addEventListener("load", (e) => {
  const img = e.target;
  if (img?.matches?.("img[data-photo]")) img.closest(".photo")?.classList.add("loaded");
}, true);

// Een foto die niet laadt (verhuisd, of de site staat het niet toe): terug naar de gekleurde kaart.
document.addEventListener("error", (e) => {
  const img = e.target;
  if (!img?.matches?.("img[data-photo]")) return;
  if (img.src) failed.add(img.src);
  const box = img.closest(".photo");
  box?.classList.remove("has-photo");
  const credit = box?.querySelector(".photo-credit");
  if (credit) credit.hidden = true;
}, true);

/* ---------- Eigen foto's (uitgesneden uit een kookboekfoto) ----------
   Op elk toestel in IndexedDB, en gedeeld als eigen document onder het huishouden (sync.js).
   Een recept bewaart alleen het nummer: image: { photo: "f..." }. */

const mem = new Map();      // nummer → data-adres, in het geheugen
const loading = new Set();  // nu aan het ophalen
const missing = new Set();  // niet gevonden; opnieuw proberen na de volgende synchronisatie
let dbp = null;

function idb() {
  dbp ||= new Promise((resolve, reject) => {
    const req = indexedDB.open("mulchelin-fotos", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("fotos");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbp;
}
async function tx(mode, fn) {
  const db = await idb();
  return new Promise((resolve, reject) => {
    const t = db.transaction("fotos", mode);
    const out = fn(t.objectStore("fotos"));
    t.oncomplete = () => resolve(out?.result);
    t.onerror = () => reject(t.error);
  });
}
const idbGet = (id) => tx("readonly", (st) => st.get(id)).catch(() => null);
const idbPut = (id, v) => tx("readwrite", (st) => st.put(v, id)).catch(() => {});
const idbDel = (id) => tx("readwrite", (st) => st.delete(id)).catch(() => {});
async function idbAll() {
  try {
    const [keys, vals] = await Promise.all([tx("readonly", (st) => st.getAllKeys()), tx("readonly", (st) => st.getAll())]);
    return keys.map((k, i) => [k, vals[i]]);
  } catch { return []; }
}

// Een nieuwe foto: eerst alleen op dit toestel. Gedeeld wordt hij pas als het recept is opgeslagen (syncPhotos).
export function newPhoto(src) {
  const id = "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  mem.set(id, src);
  idbPut(id, { src, at: Date.now(), up: null });
  return id;
}

// Het plaatje van een eigen foto, voor de export (uit het geheugen, van dit toestel of uit het huishouden).
export async function photoSrc(id) {
  if (mem.has(id)) return mem.get(id);
  const src = (await idbGet(id))?.src || await getPhotoDoc(id);
  if (src) mem.set(id, src);
  return src || null;
}

async function loadPhoto(id) {
  if (loading.has(id) || missing.has(id)) return;
  loading.add(id);
  let src = (await idbGet(id))?.src || null;
  if (!src) {
    src = await getPhotoDoc(id);
    if (src) idbPut(id, { src, at: Date.now(), up: photoHousehold() });
  }
  loading.delete(id);
  if (!src) { missing.add(id); return; }
  mem.set(id, src);
  for (const box of document.querySelectorAll(`.photo[data-pid="${CSS.escape(id)}"]`)) {
    const img = box.querySelector("img[data-photo]");
    if (img) img.src = src;
    box.classList.add("has-photo");
  }
}

// Deel foto's die in een recept staan maar nog niet bij dit huishouden staan, en ruim foto's op die
// nergens meer in staan (na een dag: een recept dat nog in het bewerkscherm staat, blijft zo bewaard).
// mayDelete: alleen als de gedeelde recepten echt binnen zijn, anders zou een nieuw recept van de ander
// er nog niet tussen staan.
let busy = false;
export async function syncPhotos(inUse, { mayDelete = false } = {}) {
  missing.clear();
  if (busy) return;
  busy = true;
  try {
    const hid = photoHousehold();
    for (const [id, v] of await idbAll()) {
      if (inUse.has(id)) {
        if (hid && v.up !== hid && await putPhotoDoc(id, v.src)) idbPut(id, { ...v, up: hid });
      } else if (mayDelete && Date.now() - (v.at || 0) > 864e5) {
        if (hid && v.up === hid) await deletePhotoDoc(id);
        idbDel(id);
        mem.delete(id);
      }
    }
  } finally { busy = false; }
}
