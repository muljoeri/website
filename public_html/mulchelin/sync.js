// Samen gebruiken: inloggen met Google en een gedeeld huishouden in Firebase (Firestore).
// Zonder ingevulde firebase-config.js doet dit bestand niets en werkt de app lokaal.

import { firebaseConfig } from "./firebase-config.js";

const SDK = "https://www.gstatic.com/firebasejs/13.4.0/";

export const syncConfigured = Boolean(firebaseConfig && firebaseConfig.apiKey);

// Alleen voor testen op je eigen computer: ?emulator=1 op localhost gebruikt de Firebase-emulators.
const useEmulator = ["localhost", "127.0.0.1"].includes(location.hostname)
  && new URLSearchParams(location.search).has("emulator");

let fa, fs, auth, db;
let unsubscribe = null;
let householdId = null;
let callbacks = {};

export const syncState = {
  ready: false,
  user: null,          // { uid, name, email }
  householdId: null,
  members: 0,
  error: "",
};

function emit() { callbacks.onChange?.(); }

export async function initSync(cb) {
  callbacks = cb;
  if (!syncConfigured) return;
  try {
    const [app, authMod, fsMod] = await Promise.all([
      import(SDK + "firebase-app.js"),
      import(SDK + "firebase-auth.js"),
      import(SDK + "firebase-firestore.js"),
    ]);
    fa = authMod; fs = fsMod;
    const fbApp = app.initializeApp(firebaseConfig);
    auth = fa.getAuth(fbApp);
    try {
      db = fs.initializeFirestore(fbApp, { localCache: fs.persistentLocalCache() });
    } catch {
      db = fs.getFirestore(fbApp);
    }
    if (useEmulator) {
      fa.connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
      fs.connectFirestoreEmulator(db, "127.0.0.1", 8080);
      window.__testSignIn = (sub, email) => fa.signInWithCredential(auth,
        fa.GoogleAuthProvider.credential(JSON.stringify({ sub, email, email_verified: true, name: email.split("@")[0] })));
    }
    fa.onAuthStateChanged(auth, onAuth);
  } catch (e) {
    syncState.error = "Kon Firebase niet laden: " + (e.message || e);
    emit();
  }
}

async function onAuth(user) {
  stopListening();
  syncState.user = user ? { uid: user.uid, name: user.displayName || "", email: user.email || "" } : null;
  syncState.householdId = null;
  syncState.ready = true;
  if (user) {
    try {
      const snap = await fs.getDoc(fs.doc(db, "users", user.uid));
      const hid = snap.exists() ? snap.data().householdId : null;
      if (hid) listen(hid);
    } catch (e) {
      syncState.error = foutmelding(e);
    }
  }
  emit();
  callbacks.onAuth?.(syncState.user);
}

function listen(hid) {
  stopListening();
  householdId = hid;
  syncState.householdId = hid;
  unsubscribe = fs.onSnapshot(fs.doc(db, "households", hid), (snap) => {
    if (!snap.exists()) return;
    const data = snap.data();
    syncState.members = (data.members || []).length;
    syncState.error = "";
    if (!snap.metadata.hasPendingWrites) callbacks.onRemote?.(data);
    emit();
  }, (e) => {
    syncState.error = foutmelding(e);
    emit();
  });
}

function stopListening() {
  if (unsubscribe) unsubscribe();
  unsubscribe = null;
  householdId = null;
}

function foutmelding(e) {
  const code = e?.code || "";
  if (code.includes("permission-denied")) return "Geen toegang. Controleer de Firestore-regels of de uitnodigingslink.";
  if (code.includes("unavailable")) return "Geen verbinding. Wijzigingen worden later gesynchroniseerd.";
  if (code.includes("popup-closed")) return "Inloggen afgebroken.";
  if (code.includes("unauthorized-domain")) return "Dit webadres staat nog niet bij 'Geautoriseerde domeinen' in Firebase Authentication.";
  return e?.message || String(e);
}

export async function signIn() {
  const provider = new fa.GoogleAuthProvider();
  try {
    await fa.signInWithPopup(auth, provider);
  } catch (e) {
    if (["auth/popup-blocked", "auth/operation-not-supported-in-this-environment"].includes(e.code)) {
      await fa.signInWithRedirect(auth, provider);
    } else {
      syncState.error = foutmelding(e);
      emit();
    }
  }
}

export async function signOutUser() {
  stopListening();
  await fa.signOut(auth);
}

// Maak een nieuw huishouden met de huidige gegevens van dit apparaat.
export async function createHousehold(shared) {
  const uid = syncState.user.uid;
  const ref = fs.doc(fs.collection(db, "households"));
  await fs.setDoc(ref, { ...clean(shared), members: [uid], createdAt: fs.serverTimestamp(), updatedBy: uid });
  await fs.setDoc(fs.doc(db, "users", uid), { householdId: ref.id });
  listen(ref.id);
  emit();
  return ref.id;
}

// Sluit aan bij een huishouden via de uitnodigingslink.
export async function joinHousehold(hid) {
  const uid = syncState.user.uid;
  try {
    await fs.updateDoc(fs.doc(db, "households", hid), { members: fs.arrayUnion(uid) });
  } catch (e) {
    // Al lid? Dan faalt de "alleen jezelf toevoegen"-regel niet, maar arrayUnion verandert niets. Andere fouten doorgeven.
    if (!String(e.code).includes("permission-denied")) throw e;
    const check = await fs.getDoc(fs.doc(db, "households", hid)).catch(() => null);
    if (!check || !check.exists()) throw new Error("Deze uitnodiging werkt niet (meer).");
  }
  await fs.setDoc(fs.doc(db, "users", uid), { householdId: hid });
  listen(hid);
  emit();
}

export async function leaveHousehold() {
  const uid = syncState.user.uid;
  const hid = householdId;
  stopListening();
  syncState.householdId = null;
  await fs.setDoc(fs.doc(db, "users", uid), { householdId: null });
  if (hid) await fs.updateDoc(fs.doc(db, "households", hid), { members: fs.arrayRemove(uid) }).catch(() => {});
  emit();
}

// Stuur gewijzigde velden naar het gedeelde huishouden.
export async function pushFields(fields) {
  if (!householdId || !syncState.user) return;
  try {
    await fs.updateDoc(fs.doc(db, "households", householdId), {
      ...clean(fields), updatedAt: fs.serverTimestamp(), updatedBy: syncState.user.uid,
    });
  } catch (e) {
    syncState.error = foutmelding(e);
    emit();
  }
}

export function inviteLink() {
  const url = new URL(location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set("huishouden", householdId);
  return url.toString();
}

// Firestore accepteert geen undefined; JSON-kopie haalt die weg.
function clean(obj) { return JSON.parse(JSON.stringify(obj)); }

/* ---------- Foto's van gerechten: elk in een eigen document onder het huishouden ---------- */
// Zo telt een foto niet mee voor de grens van 1 MB van het huishouden zelf.
// Nodig in de Firestore-regels: households/{id}/photos/{photoId} (zie firestore.rules in deze map).

export const photoSync = { error: "" };

const photoDoc = (id) => fs.doc(db, "households", householdId, "photos", id);

// Het huishouden waar foto's nu naartoe gaan, of null (niet ingelogd, of nog geen huishouden).
export const photoHousehold = () => (db && householdId && syncState.user ? householdId : null);

export async function putPhotoDoc(id, src) {
  const hid = photoHousehold();
  if (!hid) return null;
  try {
    await fs.setDoc(photoDoc(id), { src, by: syncState.user.uid, at: Date.now() });
    if (photoSync.error) { photoSync.error = ""; emit(); }
    return hid;
  } catch (e) {
    photoSync.error = String(e?.code || "").includes("permission-denied")
      ? "Foto's worden nog niet gedeeld: zet de nieuwe Firestore-regels in de Firebase-console (zie LEESMIJ)."
      : foutmelding(e);
    emit();
    return null;
  }
}

export async function getPhotoDoc(id) {
  if (!photoHousehold()) return null;
  try {
    const snap = await fs.getDoc(photoDoc(id));
    return snap.exists() ? String(snap.data().src || "") : null;
  } catch {
    return null;
  }
}

export async function deletePhotoDoc(id) {
  if (!photoHousehold()) return;
  try { await fs.deleteDoc(photoDoc(id)); } catch { /* later nog eens */ }
}
