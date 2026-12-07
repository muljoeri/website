const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

async function showStatus() {
  const { last, cartUrl, foreground } = await chrome.storage.local.get(["last", "cartUrl", "foreground"]);
  $("fg").checked = !!foreground;
  const when = last ? new Date(last.at).toLocaleString("nl-NL", { weekday: "short", hour: "2-digit", minute: "2-digit" }) : null;
  $("status").innerHTML = [
    when ? (last.ok ? `Laatst gelezen: ${when}, ${last.count} producten.` : `<span class="err">Laatste poging (${when}) mislukt: ${esc(last.error)}</span>`) : "Nog niet gebruikt.",
    `Mandje-adres: ${esc(cartUrl || "https://www.ah.nl/mijnlijst (standaard)")}`,
  ].join("<br>");
}

$("fg").addEventListener("change", (e) => chrome.storage.local.set({ foreground: e.target.checked }));

$("test").addEventListener("click", async () => {
  $("test").disabled = true;
  $("out").innerHTML = `<p class="muted">Bezig met lezen...</p>`;
  const r = await chrome.runtime.sendMessage({ type: "read-cart" });
  $("test").disabled = false;
  if (!r?.ok) { $("out").innerHTML = `<p class="err">${esc(r?.error || "Mislukt")}</p>`; }
  else {
    const check = r.total != null && r.total !== r.counted ? `<p class="err">AH toont ${r.total} stuks, gelezen: ${r.counted}. Mogelijk is niet alles gelezen.</p>` : "";
    $("out").innerHTML = `<p>${r.items.length} producten gelezen:</p>${check}<ul>${r.items.map((i) => `<li>${i.qty}x ${esc(i.name)}${i.unit ? ` (${esc(i.unit)})` : ""}</li>`).join("")}</ul>`;
  }
  showStatus();
});

$("diag").addEventListener("click", async () => {
  $("diag").disabled = true;
  const r = await chrome.runtime.sendMessage({ type: "diagnose" });
  $("diag").disabled = false;
  try {
    await navigator.clipboard.writeText(JSON.stringify(r, null, 1));
    $("out").innerHTML = `<p>Diagnose gekopieerd. Plak hem in je gesprek met Claude.</p>`;
  } catch {
    $("out").innerHTML = `<p class="err">Kopiëren lukte niet.</p>`;
  }
});

showStatus();
