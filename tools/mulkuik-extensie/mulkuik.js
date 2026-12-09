// Brug tussen de Mulschappen-pagina en de extensie. Mulschappen vraagt via window.postMessage om het
// AH-mandje; het antwoord gaat op dezelfde manier terug. Alleen berichten
// van de pagina zelf tellen.

const VERSION = chrome.runtime.getManifest().version;
const send = (data) => window.postMessage({ source: "mulkuik-ext", version: VERSION, push: true, ...data }, location.origin);

window.addEventListener("message", async (ev) => {
  if (ev.source !== window || ev.origin !== location.origin) return;
  const msg = ev.data;
  if (!msg || msg.source !== "mulkuik-app") return;
  if (msg.type === "ping") send({ type: "hello" });
  if (msg.type === "read-cart" && msg.store === "ah") {
    let result;
    try { result = await chrome.runtime.sendMessage({ type: "read-cart" }); }
    catch (e) { result = { ok: false, error: `Extensie niet bereikbaar: ${e.message || e}` }; }
    send({ type: "cart", id: String(msg.id || ""), ...(result || { ok: false, error: "Geen antwoord van de extensie." }) });
  }
  if (msg.type === "push" && Array.isArray(msg.requests)) {
    let results;
    try { results = await chrome.runtime.sendMessage({ type: "push", requests: msg.requests }); }
    catch (e) { results = [{ status: 0, error: `Extensie niet bereikbaar: ${e.message || e}` }]; }
    send({ type: "push-result", id: String(msg.id || ""), results: results || [] });
  }
});

send({ type: "hello" });
