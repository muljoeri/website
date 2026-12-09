// Pushmeldingen zonder eigen server (Web Push, RFC 8291 en 8292).
// - Een telefoon meldt zich aan bij de pushdienst van zijn browser en zet dat adres in de gedeelde lijst.
// - Als Claude klaar is, maakt de computer het versleutelde bericht hier, en de Chrome-extensie
//   verstuurt het (een gewone webpagina mag dat niet rechtstreeks naar een pushdienst).
// De sleutels zijn alleen van dit huishouden: ze staan in de gedeelde lijst, naast de rest.

const enc = new TextEncoder();
const SUBJECT = "https://muljoeri.github.io/website/public_html/boodschappen/";

export const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export function unb64u(s) {
  const b = String(s).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b + "=".repeat((4 - (b.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

function concat(...parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

async function hmac(key, data) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, data));
}

export const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

// Sleutelpaar van het huishouden (VAPID): de publieke sleutel gaat mee bij het aanmelden, de geheime ondertekent.
export async function makeVapidKeys() {
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const jwk = await crypto.subtle.exportKey("jwk", kp.privateKey);
  const pub = new Uint8Array(await crypto.subtle.exportKey("raw", kp.publicKey));
  return { pub: b64u(pub), d: jwk.d, x: jwk.x, y: jwk.y };
}

// Dit toestel aanmelden (of de bestaande aanmelding hergebruiken) met de sleutel van het huishouden.
export async function subscribePush(reg, pub) {
  let s = await reg.pushManager.getSubscription();
  if (s) {
    const cur = s.options?.applicationServerKey ? b64u(s.options.applicationServerKey) : "";
    if (cur !== pub) { await s.unsubscribe().catch(() => {}); s = null; }
  }
  if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: unb64u(pub) });
  const j = s.toJSON();
  return { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, key: pub, at: Date.now() };
}

async function vapidAuth(endpoint, keys) {
  const aud = new URL(endpoint).origin;
  const part = (o) => b64u(enc.encode(JSON.stringify(o)));
  const unsigned = `${part({ typ: "JWT", alg: "ES256" })}.${part({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SUBJECT })}`;
  const key = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", d: keys.d, x: keys.x, y: keys.y, ext: true },
    { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(unsigned));
  return `vapid t=${unsigned}.${b64u(sig)}, k=${keys.pub}`;
}

// Versleutelen voor één toestel (aes128gcm, één blok).
export async function encryptPayload(sub, text) {
  const uaPub = unb64u(sub.p256dh);
  const auth = unb64u(sub.auth);
  const local = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", local.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, local.privateKey, 256));
  const ikm = await hmac(await hmac(auth, shared), concat(enc.encode("WebPush: info\0"), uaPub, asPub, new Uint8Array([1])));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, enc.encode("Content-Encoding: aes128gcm\0\x01"))).slice(0, 16);
  const nonce = (await hmac(prk, enc.encode("Content-Encoding: nonce\0\x01"))).slice(0, 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, concat(enc.encode(text), new Uint8Array([2]))));
  const header = new Uint8Array(21 + asPub.length);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096);
  header[20] = asPub.length;
  header.set(asPub, 21);
  return concat(header, ct);
}

// Alles wat de extensie nodig heeft om één melding te versturen.
export async function buildPushRequest(sub, keys, payload) {
  const body = await encryptPayload(sub, JSON.stringify(payload));
  return {
    endpoint: sub.endpoint,
    headers: {
      TTL: "14400",
      Urgency: "high",
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      Authorization: await vapidAuth(sub.endpoint, keys),
    },
    body: b64u(body),
  };
}
