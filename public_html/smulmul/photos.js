// Foto's bij recepten: alleen de echte foto van het recept zelf, van de receptensite waar het
// vandaan komt (de foto die de site bij het recept zet). Geen foto's van Wikipedia en geen
// gegenereerde plaatjes. Zonder foto, of als de site hem niet laat zien, toont de app een
// gekleurde kaart met een icoontje.

// Vroegere versies bewaarden hier Wikipedia-foto's; die worden opgeruimd.
try { localStorage.removeItem("mulschappen-fotos"); localStorage.removeItem("mulschappen-fotos-2"); } catch { /* niet erg */ }

const failed = new Set(); // foto-adressen die op dit toestel niet laden

// De foto van het recept: { src, page, credit } of null.
export function knownPhoto(recipe) {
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

// Productfoto van AH die niet laadt: terug naar het icoontje.
document.addEventListener("error", (e) => {
  const img = e.target;
  if (img?.matches?.("img[data-prod-img]")) img.closest(".prod-thumb")?.classList.remove("has-img");
}, true);
