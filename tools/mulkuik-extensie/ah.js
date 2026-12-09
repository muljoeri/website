// Leest het winkelmandje op ah.nl uit, alleen in een tabblad dat de extensie zelf opende.
// Klikt nergens op en verandert niets: het leest wat er op de pagina staat.

(() => {
  const PRODUCT_LINK = 'a[href*="/producten/product/"]';
  const POLL_MS = 700;
  const MAX_MS = 30000;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();
  const pageText = () => `${document.title}\n${document.body ? document.body.innerText : ""}`;

  function keyOf(href) {
    try {
      const u = new URL(href, location.href);
      const wi = u.pathname.match(/\/producten\/product\/(wi\d+)/i);
      return (wi ? wi[1] : u.pathname).toLowerCase();
    } catch { return null; }
  }

  function isCartPage() {
    if (/winkelmandje/i.test(document.title)) return true;
    return [...document.querySelectorAll("h1, h2")].some((h) => /^\s*winkelmandje\s*$/i.test(h.textContent));
  }
  const isBlocked = () => /verzoek is geblokkeerd|toegang geblokkeerd|toegang (is )?geweigerd|access denied/i.test(pageText());
  const isChallenge = () => /captcha|ben je een robot|verify you are human/i.test(pageText());
  const isLogin = () => /\/(login|inloggen)/i.test(location.pathname) || !!document.querySelector('input[type="password"]');
  const isEmpty = () => /(je )?winkelmandje is (nog )?leeg|nog niets in je winkelmandje/i.test(pageText());

  // Aantal in een productregel: een invoerveld, iets met "aantal", of een los getal tussen de knoppen.
  function quantityIn(row) {
    for (const el of row.querySelectorAll("input, select")) {
      const v = clean(el.value);
      if (/^\d{1,3}$/.test(v) && +v > 0) return +v;
    }
    for (const el of row.querySelectorAll('[aria-label*="aantal" i], [data-testhook*="quantity" i], [class*="quantity" i]')) {
      const m = clean(el.getAttribute("aria-label") || el.textContent).match(/\b(\d{1,3})\b/);
      if (m && +m[1] > 0 && !/verhoog|verlaag|meer|minder/i.test(el.getAttribute("aria-label") || "")) return +m[1];
    }
    const leaves = [...row.querySelectorAll("*")].filter((el) => !el.children.length && /^\d{1,3}$/.test(clean(el.textContent)));
    const last = leaves.at(-1);
    return last ? +clean(last.textContent) : 0;
  }

  // De productfoto zoals AH hem in het mandje toont (alleen een gewoon https-adres).
  function imageOf(row) {
    const img = row.querySelector("img");
    const src = img && (img.currentSrc || img.src || "");
    return /^https:\/\//.test(src) && src.length < 500 ? src : undefined;
  }

  // Een bonuslabel bij het product, zoals "1+1 gratis", "2e halve prijs" of "25% korting".
  const BONUS = /^(bonus\b.*|\d+\s*\+\s*\d+\s*gratis|\d+e\s+(gratis|halve prijs)|\d+\s*%\s*korting|\d+\s+voor\s+(€\s*)?\d+[.,]?\d*|.*\bvoor\s+(€\s*)?\d+[.,]\d{2}$)/i;
  function bonusOf(leaves) {
    const hit = leaves.find((t) => t.length <= 40 && BONUS.test(t));
    return hit || undefined;
  }

  const UNIT = /^(ca\.?\s*)?\d+([.,]\d+)?\s*(x\s*\d+\s*)?(g|gr|gram|kg|ml|cl|l|liter|stuks?|st|rollen|tabletten|wasbeurten)\b|^per (stuk|kilo|bos)$/i;

  function readRows() {
    const groups = new Map(); // key -> { row, anchors }
    for (const a of document.querySelectorAll(PRODUCT_LINK)) {
      const key = keyOf(a.getAttribute("href"));
      if (!key) continue;
      // Klim naar het grootste blok waarin alleen dit product staat: dat is de productregel.
      let row = a;
      while (row.parentElement && row.parentElement !== document.body) {
        const keys = new Set([...row.parentElement.querySelectorAll(PRODUCT_LINK)].map((x) => keyOf(x.getAttribute("href"))));
        if (keys.size > 1) break;
        row = row.parentElement;
      }
      const g = groups.get(key) || { row, anchors: [] };
      g.anchors.push(a);
      groups.set(key, g);
    }
    const items = [];
    for (const [key, { row, anchors }] of groups) {
      const qty = quantityIn(row);
      if (!qty) continue; // aanbevelingen ("Vergeet je niets?") hebben geen aantal
      const texts = anchors.map((a) => clean(a.textContent)).filter(Boolean).sort((a, b) => b.length - a.length);
      const img = row.querySelector("img[alt]");
      const name = texts[0] || clean(img && img.alt) || clean(row.innerText.split("\n")[0]);
      const leaves = [...row.querySelectorAll("*")].filter((el) => !el.children.length).map((el) => clean(el.textContent));
      const unit = leaves.find((t) => UNIT.test(t)) || "";
      const url = new URL(anchors[0].getAttribute("href"), location.href);
      url.search = ""; url.hash = "";
      items.push({
        key,
        url: url.href,
        name: name.slice(0, 120),
        qty: Math.min(qty, 99),
        unit: unit.slice(0, 40),
        unavailable: /niet (meer )?leverbaar|uitverkocht/i.test(row.innerText) || undefined,
        image: imageOf(row),
        bonus: bonusOf(leaves),
      });
    }
    return items;
  }

  // Het totaal dat AH zelf toont ("Boodschappen 58"), om te controleren of alles is gelezen.
  function shownTotal() {
    const m = pageText().match(/Boodschappen\s*\(?\s*(\d{1,3})\s*\)?/);
    return m ? +m[1] : null;
  }

  async function read() {
    const start = Date.now();
    let prev = -1, stable = 0, items = [];
    while (Date.now() - start < MAX_MS) {
      if (isBlocked()) return { ok: false, blocked: true, error: "AH blokkeerde het openen van je mandje. Probeer het later zelf, de extensie probeert het niet opnieuw." };
      if (isChallenge()) return { ok: false, error: "AH vraagt om een controle. Open ah.nl in Chrome en los die zelf op." };
      if (isLogin()) return { ok: false, error: "Je bent in Chrome niet ingelogd bij ah.nl. Log daar in en probeer het opnieuw." };
      if (isCartPage()) {
        window.scrollTo(0, document.documentElement.scrollHeight); // laat lui geladen producten verschijnen
        items = readRows();
        if (!items.length && isEmpty()) { stable++; if (stable >= 3) return { ok: true, items: [], url: location.href }; }
        else if (items.length && items.length === prev) { stable++; if (stable >= 3) break; }
        else stable = 0;
        prev = items.length;
      }
      await sleep(POLL_MS);
    }
    window.scrollTo(0, 0);
    if (!isCartPage()) return { ok: false, error: `Kon je winkelmandje niet vinden op ${location.href}. Open je mandje een keer zelf op ah.nl, dan onthoudt de extensie het adres.` };
    if (!items.length) return { ok: false, error: "Je winkelmandje is gevonden, maar de producten konden niet worden gelezen. Stuur een diagnose (via het extensie-icoon)." };
    const total = shownTotal();
    const counted = items.reduce((s, i) => s + i.qty, 0);
    return { ok: true, items, url: location.href, total, counted };
  }

  // Voor het verbeteren van de extensie: de opbouw van de pagina, zonder scripts en plaatjes.
  function diagnose() {
    const rows = readRows();
    const first = document.querySelector(PRODUCT_LINK);
    let block = first;
    for (let i = 0; block && i < 8; i++) block = block.parentElement;
    const html = (block || document.body).outerHTML
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<svg[\s\S]*?<\/svg>/gi, "<svg/>")
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/\s(src|srcset)="[^"]*"/gi, "")
      .slice(0, 40000);
    return {
      ok: true,
      url: location.href,
      title: document.title,
      cartPage: isCartPage(),
      productLinks: document.querySelectorAll(PRODUCT_LINK).length,
      rows: rows.slice(0, 10),
      html,
    };
  }

  async function main() {
    let mode = null;
    try { mode = (await chrome.runtime.sendMessage({ type: "ah-ready" }))?.mode; } catch { return; }
    if (mode === "read") {
      const result = await read();
      chrome.runtime.sendMessage({ type: "ah-result", result });
    } else if (mode === "diagnose") {
      for (let i = 0; i < 20 && !document.querySelector(PRODUCT_LINK) && !isBlocked() && !isLogin(); i++) await sleep(POLL_MS);
      await sleep(1500);
      chrome.runtime.sendMessage({ type: "ah-result", result: diagnose() });
    } else {
      // Gewoon bezoek: als dit je winkelmandje is, onthoud dan het adres.
      for (let i = 0; i < 10; i++) {
        if (isCartPage()) { chrome.runtime.sendMessage({ type: "cart-url", url: location.origin + location.pathname }); return; }
        await sleep(1000);
      }
    }
  }

  main();
})();
