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
