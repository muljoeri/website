// Mulschappen koppeling: opent op verzoek je AH-winkelmandje in een tabblad, laat ah.js het uitlezen
// en sluit het tabblad weer. Doet niets anders op ah.nl: geen klikken, geen bestellen.

// Adres van het winkelmandje. Opent je het mandje zelf een keer op ah.nl, dan onthoudt de extensie
// het echte adres (zie ah.js), voor als AH het ooit verandert.
const DEFAULT_CART_URL = "https://www.ah.nl/mijnlijst";
const TIMEOUT_MS = 60000;

const pending = new Map(); // tabId -> { mode, resolve }
let busy = null;

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  switch (msg?.type) {
    case "read-cart":
    case "diagnose":
      run(msg.type === "diagnose" ? "diagnose" : "read").then(sendResponse);
      return true;
    case "ah-ready": {
      // Een ah.nl-pagina vraagt of hij iets moet doen: alleen in een tabblad dat wij openden.
      const p = pending.get(sender.tab?.id);
      sendResponse({ mode: p ? p.mode : null });
      return false;
    }
    case "ah-result": {
      const p = pending.get(sender.tab?.id);
      if (p) { pending.delete(sender.tab.id); p.resolve(msg.result); }
      return false;
    }
    case "push":
      sendPush(msg.requests).then(sendResponse);
      return true;
    case "cart-url":
      chrome.storage.local.set({ cartUrl: msg.url });
      return false;
  }
  return false;
});

async function run(mode) {
  if (busy) return { ok: false, error: "De extensie is al bezig met je mandje. Probeer het zo nog eens." };
  busy = mode;
  let tab = null;
  try {
    const { cartUrl = DEFAULT_CART_URL, foreground = false } = await chrome.storage.local.get(["cartUrl", "foreground"]);
    tab = await chrome.tabs.create({ url: cartUrl, active: !!foreground });
    const result = await new Promise((resolve) => {
      const timer = setTimeout(() => {
        pending.delete(tab.id);
        resolve({ ok: false, error: "AH reageerde niet op tijd. Staat Chrome aan en ben je ingelogd bij ah.nl?" });
      }, TIMEOUT_MS);
      pending.set(tab.id, { mode, resolve: (r) => { clearTimeout(timer); resolve(r); } });
    });
    if (mode === "read") {
      await chrome.storage.local.set({ last: { at: Date.now(), ok: !!result.ok, count: result.items?.length || 0, error: result.error || "" } });
    }
    return result;
  } catch (e) {
    return { ok: false, error: `De extensie kon je mandje niet openen: ${e.message || e}` };
  } finally {
    if (tab) chrome.tabs.remove(tab.id).catch(() => {});
    busy = null;
  }
}

// Melding "Claude is klaar" naar de telefoons van het huishouden. Mulschappen maakt het versleutelde
// bericht; de extensie verstuurt het alleen, en alleen naar de pushdiensten van browsers.
const PUSH_HOSTS = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/;
const PUSH_HEADERS = ["TTL", "Urgency", "Content-Encoding", "Content-Type", "Authorization"];

async function sendPush(requests) {
  const list = Array.isArray(requests) ? requests.slice(0, 10) : [];
  return Promise.all(list.map(async (r) => {
    let url;
    try { url = new URL(r.endpoint); } catch { return { endpoint: r?.endpoint, status: 0, error: "Ongeldig adres" }; }
    if (url.protocol !== "https:" || !PUSH_HOSTS.test(url.hostname)) return { endpoint: r.endpoint, status: 0, error: "Geen pushdienst" };
    const headers = {};
    for (const h of PUSH_HEADERS) if (typeof r.headers?.[h] === "string") headers[h] = r.headers[h];
    try {
      const body = Uint8Array.from(atob(String(r.body || "").replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
      const res = await fetch(url.href, { method: "POST", headers, body, credentials: "omit" });
      return { endpoint: r.endpoint, status: res.status };
    } catch (e) {
      return { endpoint: r.endpoint, status: 0, error: String(e.message || e) };
    }
  }));
}
