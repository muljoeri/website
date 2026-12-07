// Brug tussen de Mulschappen-pagina en de extensie. Mulschappen vraagt via window.postMessage om het
// AH-mandje; het antwoord gaat op dezelfde manier terug. Alleen berichten van de pagina zelf tellen.

const VERSION = chrome.runtime.getManifest().version;
const send = (data) => window.postMessage({ source: "mulkuik-ext", version: VERSION, ...data }, location.origin);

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
});

send({ type: "hello" });
