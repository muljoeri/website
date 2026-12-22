'use strict';
// Eigen stemmen: opnemen, bewaren en terughalen.
//
// Opnames staan in de browser (IndexedDB). In de gedeelde Claude-pagina gaan ze
// ook naar een privéplek in de database, zodat ze op een ander apparaat met
// hetzelfde account weer terug zijn. Met "Bewaar in bestand" neem je ze mee;
// een bestand stemmen.json naast index.html wordt vanzelf geladen.

const MAX_SECONDEN = 10.5;   // zo blijft een opname kleiner dan de databasegrens
const MONSTERS_PER_SEC = 16000;

const Stemmen = (() => {
  const opnames = new Map();
  let lokaal = null;   // IndexedDB
  let wolk = null;     // database van de Claude-pagina
  const luisteraars = [];

  const meld = () => luisteraars.forEach((f) => f());

  const isOpname = (o) => !!o && typeof o.d === 'string' && o.r >= 8000 && o.r <= 48000 && o.d.length < 400000;

  // De nieuwste opname wint.
  function voegToe(id, opname) {
    if (!TEKSTEN[id] || !isOpname(opname)) return false;
    const bestaand = opnames.get(id);
    if (bestaand && (bestaand.t || 0) >= (opname.t || 0)) return false;
    opnames.set(id, { r: opname.r, d: opname.d, t: opname.t || 0 });
    return true;
  }

  const vraag = (verzoek) => new Promise((goed, fout) => {
    verzoek.onsuccess = () => goed(verzoek.result);
    verzoek.onerror = () => fout(verzoek.error);
  });

  async function openLokaal() {
    const open = indexedDB.open('tina-stemmen', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('stemmen');
    return vraag(open);
  }

  const winkel = (soort) => lokaal.transaction('stemmen', soort).objectStore('stemmen');

  async function laad() {
    // 1. Vaste stemmen die bij het spel zijn gezet.
    if (location.protocol.startsWith('http')) {
      try {
        const antwoord = await fetch('stemmen.json');
        if (antwoord.ok) {
          const data = await antwoord.json();
          for (const [id, o] of Object.entries(data.stemmen || {})) voegToe(id, o);
          meld();
        }
      } catch { /* geen bestand: prima */ }
    }
    // 2. Deze browser.
    try {
      lokaal = await openLokaal();
      const [sleutels, waarden] = await Promise.all([vraag(winkel('readonly').getAllKeys()), vraag(winkel('readonly').getAll())]);
      sleutels.forEach((id, i) => voegToe(id, waarden[i]));
      meld();
    } catch { lokaal = null; }
    // 3. De database van de Claude-pagina (alleen daar beschikbaar).
    try {
      if (!window.claude?.use) return;
      const [db, gebruiker] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      const ik = await gebruiker?.id();
      if (!db || !ik) return;
      wolk = db.collection('data/users/' + ik);
      const stand = await wolk.get();
      const inWolk = new Map();
      for (const doc of stand.docs) {
        if (!doc.id.startsWith('stem.')) continue;
        const id = doc.id.slice(5);
        inWolk.set(id, doc.data());
        voegToe(id, doc.data());
      }
      meld();
      // Wat hier wel staat en daar nog niet, alsnog opsturen.
      for (const [id, opname] of opnames) {
        if ((inWolk.get(id)?.t || -1) < opname.t) await wolk.doc('stem.' + id).set({ ...opname });
      }
    } catch { /* zonder database werkt alles ook */ }
  }

  async function bewaar(id, opname) {
    opnames.set(id, opname);
    meld();
    let gelukt = false;
    try { if (lokaal) { await vraag(winkel('readwrite').put(opname, id)); gelukt = true; } } catch { /* zie hieronder */ }
    try { if (wolk) { await wolk.doc('stem.' + id).set({ ...opname }); gelukt = true; } } catch { /* zie hieronder */ }
    return gelukt;
  }

  async function wis(id) {
    opnames.delete(id);
    meld();
    try { if (lokaal) await vraag(winkel('readwrite').delete(id)); } catch { /* niets aan te doen */ }
    try { if (wolk) await wolk.doc('stem.' + id).delete(); } catch { /* niets aan te doen */ }
  }

  return {
    laad,
    bewaar,
    wis,
    haal: (id) => opnames.get(id),
    aantal: () => opnames.size,
    bijWijziging: (f) => luisteraars.push(f),
    bestand: () => JSON.stringify({ spel: 'tina-ballarina', versie: 1, stemmen: Object.fromEntries(opnames) }),
    async lees(tekst) {
      const data = JSON.parse(tekst);
      let n = 0;
      for (const [id, o] of Object.entries(data.stemmen || {})) {
        if (!TEKSTEN[id] || !isOpname(o)) continue;
        await bewaar(id, { r: o.r, d: o.d, t: Date.now() });
        n++;
      }
      return n;
    },
    get inWolk() { return !!wolk; },
    get blijvend() { return !!(wolk || lokaal); },
  };
})();
window.Stemmen = Stemmen;

// ───────────────────────── Opnemen ─────────────────────────

// Maakt van een ruwe opname een nette: mono, stilte eraf en even hard.
async function verwerkOpname(blob) {
  const ac = Geluid.context();
  const ruw = await ac.decodeAudioData(await blob.arrayBuffer());
  const lengte = Math.max(1, Math.ceil(Math.min(ruw.duration, MAX_SECONDEN) * MONSTERS_PER_SEC));
  const buiten = new OfflineAudioContext(1, lengte, MONSTERS_PER_SEC);
  const bron = buiten.createBufferSource();
  bron.buffer = ruw;
  bron.connect(buiten.destination);
  bron.start();
  const monsters = (await buiten.startRendering()).getChannelData(0);
  let piek = 0;
  for (let i = 0; i < monsters.length; i++) piek = Math.max(piek, Math.abs(monsters[i]));
  if (piek < 0.01) throw new Error('stil');
  const drempel = Math.max(0.008, piek * 0.05);
  let van = 0;
  let tot = monsters.length - 1;
  while (van < tot && Math.abs(monsters[van]) < drempel) van++;
  while (tot > van && Math.abs(monsters[tot]) < drempel) tot--;
  van = Math.max(0, van - MONSTERS_PER_SEC * 0.1);
  tot = Math.min(monsters.length, tot + MONSTERS_PER_SEC * 0.25);
  const hard = Math.min(6, 0.9 / piek);
  let tekst = '';
  for (let i = Math.floor(van); i < tot; i++) tekst += String.fromCharCode(mulawMaak(monsters[i] * hard));
  return { r: MONSTERS_PER_SEC, d: btoa(tekst), t: Date.now() };
}

const Studio = (() => {
  const $id = (id) => document.getElementById(id);
  const alle = GROEPEN.flatMap((g) => g.regels.map((r) => r[0]));
  let open = false;
  let huidig = alle[0];
  let stroom = null;
  let opnemer = null;
  let bezig = false;
  let klok = null;
  let wisVraag = false;
  const rijen = new Map();
  let bijSluiten = () => {};

  function status(tekst, fout = false) {
    $id('kaart-status').textContent = tekst;
    $id('kaart-status').classList.toggle('fout', fout);
  }

  function ververs() {
    const zin = TEKSTEN[huidig];
    const wie = SPREKERS[zin.wie];
    const groep = GROEPEN.find((g) => g.regels.some((r) => r[0] === huidig));
    const opname = Stemmen.haal(huidig);
    $id('kaart-wie').textContent = `${wie.naam} zegt · ${groep.titel}`;
    $id('kaart-wie').style.color = wie.kleur;
    $id('kaart-tekst').textContent = zin.tekst;
    $id('kaart-opnemen').textContent = opnemer ? '■ Stop' : opname ? '● Opnieuw opnemen' : '● Opnemen';
    $id('kaart-opnemen').classList.toggle('neemt-op', !!opnemer);
    $id('kaart-luister').disabled = !opname || !!opnemer;
    $id('kaart-wis').disabled = !opname || !!opnemer;
    $id('kaart-wis').textContent = wisVraag ? 'Echt wissen?' : 'Wissen';
    $id('studio-telling').textContent = `${Stemmen.aantal()} van ${alle.length} ingesproken`;
    $id('studio-bewaar').disabled = !Stemmen.aantal();
    for (const [id, knop] of rijen) {
      knop.classList.toggle('klaar', !!Stemmen.haal(id));
      knop.classList.toggle('nu', id === huidig);
    }
  }

  function kies(id, scroll = false) {
    if (opnemer || bezig) return;
    huidig = id;
    wisVraag = false;
    status('');
    ververs();
    if (scroll) rijen.get(id)?.scrollIntoView({ block: 'nearest' });
  }

  function volgende() {
    const i = alle.indexOf(huidig);
    const rest = [...alle.slice(i + 1), ...alle.slice(0, i)];
    kies(rest.find((id) => !Stemmen.haal(id)) || alle[(i + 1) % alle.length], true);
  }

  function microfoonFout(e) {
    if (e && e.name === 'NotFoundError') return 'Ik vind geen microfoon op dit apparaat.';
    return 'De microfoon mag nog niet. Geef toestemming als daarom gevraagd wordt. '
      + 'Laadt de pagina opnieuw, klik dan nog eens op Opnemen. In de Claude-app op je telefoon werkt opnemen niet: gebruik dan een browser.';
  }

  async function opnemenOfStoppen() {
    if (opnemer) { opnemer.stop(); return; }
    if (bezig) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      status('Deze browser kan niet opnemen. Probeer Chrome, Edge of Safari.', true);
      return;
    }
    bezig = true;
    wisVraag = false;
    Geluid.stil();
    try {
      // Na het geven van toestemming kan de pagina herladen: dan komen we hier terug.
      try { history.replaceState(null, '', '#stemmen'); } catch { /* niet nodig */ }
      if (!stroom) stroom = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      bezig = false;
      status(microfoonFout(e), true);
      return;
    }
    const id = huidig;
    const stukken = [];
    try {
      opnemer = new MediaRecorder(stroom);
    } catch {
      bezig = false;
      status('Opnemen lukt niet in deze browser.', true);
      return;
    }
    opnemer.ondataavailable = (e) => { if (e.data.size) stukken.push(e.data); };
    opnemer.onstop = async () => {
      clearTimeout(klok);
      const soort = opnemer.mimeType;
      opnemer = null;
      $id('kaart-balk').classList.remove('loopt');
      status('Even verwerken…');
      ververs();
      try {
        const opname = await verwerkOpname(new Blob(stukken, { type: soort }));
        const bewaard = await Stemmen.bewaar(id, opname);
        status(bewaard ? 'Gelukt! Zo klinkt het.' : 'Opgenomen, maar bewaren lukt niet in deze browser. Gebruik "Bewaar in bestand".', !bewaard);
        if (open) Geluid.speelOpname(opname);
      } catch (e) {
        status(e.message === 'stil' ? 'Ik hoorde niets. Staat de goede microfoon aan?' : 'Er ging iets mis, probeer het nog eens.', true);
      }
      bezig = false;
      ververs();
    };
    opnemer.start();
    status('Aan het opnemen… spreek maar. Druk op Stop als je klaar bent.');
    const balk = $id('kaart-balk');
    balk.classList.remove('loopt');
    void balk.offsetWidth;   // animatie opnieuw starten
    balk.classList.add('loopt');
    klok = setTimeout(() => opnemer?.stop(), MAX_SECONDEN * 1000);
    ververs();
  }

  async function bewaarBestand() {
    const tekst = Stemmen.bestand();
    try {
      if (window.claude?.use) {
        // Op de Claude-pagina kan alleen de pagina zelf een bestand aanbieden.
        const downloads = await window.claude.use('downloads');
        if (!downloads) { status('Een bestand bewaren kan hier niet. Probeer het in een browser op de computer.', true); return; }
        await downloads.save({ filename: 'stemmen.json', data: tekst });
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([tekst], { type: 'application/json' }));
        a.download = 'stemmen.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }
      status('Bestand stemmen.json bewaard.');
    } catch {
      status('Bewaren is niet gelukt.', true);
    }
  }

  function bouw() {
    const lijst = $id('studio-lijst');
    for (const groep of GROEPEN) {
      const kop = document.createElement('h3');
      kop.textContent = groep.titel;
      lijst.append(kop);
      for (const [id, wie, tekst] of groep.regels) {
        const knop = document.createElement('button');
        knop.type = 'button';
        knop.className = 'rij';
        const naam = document.createElement('span');
        naam.textContent = SPREKERS[wie].naam;
        naam.style.color = SPREKERS[wie].kleur;
        const zin = document.createElement('span');
        zin.textContent = tekst;
        knop.append(naam, zin);
        knop.addEventListener('click', () => { kies(id); $id('studio-kaart').scrollIntoView({ block: 'nearest' }); });
        rijen.set(id, knop);
        lijst.append(knop);
      }
    }
    $id('kaart-opnemen').addEventListener('click', (e) => { e.currentTarget.blur(); opnemenOfStoppen(); });
    $id('kaart-luister').addEventListener('click', (e) => {
      e.currentTarget.blur();
      const o = Stemmen.haal(huidig);
      if (o) Geluid.speelOpname(o);
    });
    $id('kaart-wis').addEventListener('click', (e) => {
      e.currentTarget.blur();
      if (!wisVraag) { wisVraag = true; ververs(); return; }
      wisVraag = false;
      Stemmen.wis(huidig);
      status('Gewist.');
    });
    $id('kaart-volgende').addEventListener('click', (e) => { e.currentTarget.blur(); volgende(); });
    $id('studio-bewaar').addEventListener('click', bewaarBestand);
    $id('studio-open').addEventListener('change', async (e) => {
      const bestand = e.target.files[0];
      if (!bestand) return;
      try {
        const n = await Stemmen.lees(await bestand.text());
        status(`${n} opnames uit het bestand geladen.`);
      } catch {
        status('Dit bestand kan ik niet lezen.', true);
      }
      e.target.value = '';
      ververs();
    });
    $id('studio-sluit').addEventListener('click', () => sluit());
    // Na herladen mag geluid pas na een tik weer aan.
    $id('studio').addEventListener('click', () => Geluid.start(), true);
    Stemmen.bijWijziging(() => { if (open) ververs(); });
  }

  function sluit() {
    if (opnemer) opnemer.stop();
    open = false;
    stroom?.getTracks().forEach((s) => s.stop());
    stroom = null;
    Geluid.stil();
    $id('studio').hidden = true;
    try { history.replaceState(null, '', location.pathname); } catch { /* niet nodig */ }
    bijSluiten();
  }

  bouw();

  return {
    toon(klaar) {
      open = true;
      bijSluiten = klaar || (() => {});
      Geluid.start();
      Geluid.stil();
      $id('studio').hidden = false;
      const eerste = alle.find((id) => !Stemmen.haal(id)) || alle[0];
      kies(eerste, true);
    },
    // Toetsen: spatie = opnemen/stoppen, Enter = volgende.
    toets(e) {
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) opnemenOfStoppen(); }
      else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { e.preventDefault(); volgende(); }
      else if (e.key === 'Escape') sluit();
    },
    get open() { return open; },
  };
})();
