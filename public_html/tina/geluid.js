'use strict';
// Geluid: achtergrond en effecten worden ter plekke gemaakt met WebAudio.
// Stemmen komen uit je eigen opnames; is er voor een zin geen opname, dan klinkt
// de stem uit stemmen-ai.js, en anders die van de browser (als die er is).

// G.711 mu-law: opnames zijn zo klein genoeg om te bewaren en spelen overal af.
function mulawMaak(monster) {
  let x = Math.round(Math.max(-1, Math.min(1, monster)) * 32767);
  const teken = x < 0 ? 0x80 : 0;
  x = Math.min(Math.abs(x), 32635) + 132;
  let macht = 7;
  for (let masker = 0x4000; (x & masker) === 0 && macht > 0; masker >>= 1) macht--;
  return ~(teken | (macht << 4) | ((x >> (macht + 3)) & 0x0f)) & 0xff;
}

function mulawLees(byte) {
  const u = ~byte & 0xff;
  const x = ((((u & 15) << 3) + 132) << ((u >> 4) & 7)) - 132;
  return (u & 0x80 ? -x : x) / 32768;
}

const Geluid = (() => {
  let ac = null, hoofd, muziekBus, fxBus, stemBus, galm, ruisBuffer;
  let aan = true;
  let stand = 'heuvel';
  let inFilm = false;
  let volgendeTel = 0, tel = 0;
  let band = null;
  let computerStem = null;
  let stemBron = null, stemTot = 0;
  let beurt = 0;                 // telt op zodra een zin wordt afgebroken
  const uitgepakt = new Map();   // zin → uitgepakt geluid
  let muziekStil = false;
  let deuntje = null;            // het wijsje van de trailer, zolang die loopt
  let liedje = true;    // de natuurgeluiden kunnen apart uit; stemmen en geluidjes blijven dan
  try { liedje = localStorage.getItem('tina-liedje') !== 'uit'; } catch { /* mag */ }

  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);

  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    hoofd = ac.createGain();
    hoofd.gain.value = aan ? 0.9 : 0;
    const rem = ac.createDynamicsCompressor();
    hoofd.connect(rem);
    rem.connect(ac.destination);
    muziekBus = ac.createGain(); muziekBus.gain.value = 0.5; muziekBus.connect(hoofd);
    fxBus = ac.createGain(); fxBus.gain.value = 0.65; fxBus.connect(hoofd);
    stemBus = ac.createGain(); stemBus.gain.value = 1.15; stemBus.connect(hoofd);
    galm = ac.createDelay(1); galm.delayTime.value = 0.29;
    const terug = ac.createGain(); terug.gain.value = 0.32;
    const zacht = ac.createBiquadFilter(); zacht.type = 'lowpass'; zacht.frequency.value = 2600;
    galm.connect(zacht); zacht.connect(terug); terug.connect(galm);
    zacht.connect(hoofd);
    ruisBuffer = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = ruisBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    volgendeTel = ac.currentTime + 0.1;
    band = maakBand(ac, muziekBus);
    setInterval(plan, 90);
  }

  function toon(freq, wanneer, duur, o = {}) {
    if (!ac) return;
    const t = ac.currentTime + wanneer;
    const osc = ac.createOscillator();
    const vol = ac.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (o.naar) osc.frequency.exponentialRampToValueAtTime(o.naar, t + duur);
    vol.gain.setValueAtTime(0.0001, t);
    vol.gain.exponentialRampToValueAtTime(o.vol || 0.2, t + (o.aanzet || 0.012));
    vol.gain.exponentialRampToValueAtTime(0.0001, t + duur);
    osc.connect(vol);
    vol.connect(o.bus || fxBus);
    if (o.galm) {
      const stuur = ac.createGain(); stuur.gain.value = o.galm;
      vol.connect(stuur); stuur.connect(galm);
    }
    osc.start(t);
    osc.stop(t + duur + 0.05);
  }

  function ruis(wanneer, duur, van, naar, volume, bus, top = 0.2) {
    if (!ac) return;
    const t = ac.currentTime + wanneer;
    const bron = ac.createBufferSource(); bron.buffer = ruisBuffer;
    const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(van, t);
    filter.frequency.exponentialRampToValueAtTime(naar, t + duur);
    const vol = ac.createGain();
    vol.gain.setValueAtTime(0.0001, t);
    vol.gain.exponentialRampToValueAtTime(volume, t + duur * top);
    vol.gain.exponentialRampToValueAtTime(0.0001, t + duur);
    bron.connect(filter); filter.connect(vol); vol.connect(bus || fxBus);
    bron.start(t); bron.stop(t + duur + 0.05);
  }

  // Een speeldoosjesklank: grondtoon plus een zachte boventoon.
  function bel(n, wanneer, duur, volume, bus, echo) {
    toon(hz(n), wanneer, duur, { vol: volume, bus, galm: echo });
    toon(hz(n) * 3, wanneer, duur * 0.35, { vol: volume * 0.18, bus });
  }

  function praat() {
    return (ac && ac.currentTime < stemTot) || !!(window.speechSynthesis && speechSynthesis.speaking);
  }

  // Het trailerdeuntje heeft een eigen volume: het hoort bij de film, ook als
  // de natuurgeluiden in het spel uit staan.
  function planDeuntje() {
    const d = deuntje;
    d.bus.gain.setTargetAtTime(praat() ? 0.3 : 0.6, ac.currentTime, 0.12);
    if (d.t < ac.currentTime) d.t = ac.currentTime + 0.05;
    while (d.t < ac.currentTime + 0.35) {
      d.maker.speel(d.deel, d.n++, d.t);
      d.t += d.maker.tel;
    }
  }

  function stopDeuntje() {
    if (!deuntje) return;
    const { bus } = deuntje;
    deuntje = null;
    bus.gain.cancelScheduledValues(ac.currentTime);
    bus.gain.setTargetAtTime(0, ac.currentTime, 0.12);
    setTimeout(() => bus.disconnect(), 1500);
  }

  function plan() {
    if (!ac || ac.state !== 'running') return;
    if (deuntje) planDeuntje();
    const stilte = muziekStil || !liedje;
    // Onder een stem zakt de achtergrond weg; in de trailer minder, want daar praat die bijna steeds.
    const onderStem = inFilm ? 0.34 : 0.2;
    // Onder het deuntje zijn de natuurgeluiden maar half zo hard.
    muziekBus.gain.setTargetAtTime(stilte ? 0 : (praat() ? onderStem : 0.5) * (deuntje ? 0.5 : 1), ac.currentTime, 0.2);
    if (volgendeTel < ac.currentTime) volgendeTel = ac.currentTime + 0.05;
    if (stilte) return;
    while (volgendeTel < ac.currentTime + 0.35) {
      band.stap(stand, tel, volgendeTel);
      volgendeTel += band.duur(stand);
      tel++;
    }
  }

  const PENTA = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93];
  const willekeurig = () => PENTA[Math.floor(Math.random() * PENTA.length)];

  const fx = {
    spring() { toon(330, 0, 0.2, { type: 'triangle', naar: 700, vol: 0.14 }); },
    land() { toon(170, 0, 0.09, { naar: 90, vol: 0.12 }); },
    // Het muziekdoosje tingelt even.
    speeldoos() { [84, 88, 91, 86, 89, 93, 96].forEach((n, i) => bel(n, 0.2 + i * 0.17, 0.6, 0.08, null, 0.5)); },
    hap() { bel(81, 0, 0.18, 0.2); bel(88, 0.08, 0.3, 0.2, null, 0.4); },
    ster() { [84, 88, 91, 96].forEach((n, i) => bel(n, i * 0.055, 0.45, 0.14, null, 0.5)); },
    draai() { PENTA.slice(0, 8).forEach((n, i) => bel(n, i * 0.055, 0.4, 0.09, null, 0.45)); },
    tover() { for (let i = 0; i < 14; i++) bel(willekeurig() + 12, i * 0.07, 0.5, 0.07, null, 0.6); },
    gevonden() {
      [72, 76, 79, 84].forEach((n, i) => bel(n, i * 0.13, 0.5, 0.2, null, 0.4));
      [72, 76, 79, 84].forEach((n) => toon(hz(n), 0.58, 1.3, { type: 'triangle', vol: 0.07, galm: 0.3 }));
    },
    vuurwerk() {
      ruis(0, 0.5, 2500, 300, 0.18);
      for (let i = 0; i < 6; i++) bel(willekeurig() + 12, 0.1 + i * 0.06, 0.3, 0.05);
    },
    kwaak() { [0, 0.2].forEach((w) => toon(210, w, 0.14, { type: 'square', naar: 130, vol: 0.08 })); },
    koor() {
      [60, 64, 67, 64, 60, 67, 72].forEach((n, i) => toon(hz(n - 12), i * 0.28, 0.2, { type: 'square', naar: hz(n - 17), vol: 0.07 }));
    },
    paddenstoel(i) { toon(200, 0, 0.18, { naar: 480, vol: 0.14 }); bel(PENTA[i % PENTA.length], 0.02, 0.6, 0.18, null, 0.5); },
    giechel() { [76, 81, 79, 84].forEach((n, i) => toon(hz(n), i * 0.09, 0.08, { type: 'triangle', vol: 0.11 })); },
    gaap() { toon(420, 0, 0.9, { type: 'triangle', naar: 190, vol: 0.12, aanzet: 0.25 }); },
    wolk() { ruis(0, 0.35, 900, 2400, 0.09); bel(91, 0.05, 0.5, 0.09, null, 0.6); },
    reis() { ruis(0, 1.0, 300, 3500, 0.15); [60, 67, 72, 76, 79].forEach((n, i) => bel(n + 12, 0.15 + i * 0.1, 0.5, 0.07, null, 0.6)); },
    plons() { ruis(0, 0.25, 1600, 500, 0.14); },
    bubbel() { for (let i = 0; i < 7; i++) toon(280 + Math.random() * 280, i * 0.06, 0.09, { naar: 1000, vol: 0.07 }); },
    zoem() { for (let i = 0; i < 3; i++) toon(170 + i * 18, i * 0.1, 0.6, { type: 'sawtooth', naar: 230, vol: 0.03, aanzet: 0.1 }); },
    sneeuw() { ruis(0, 0.12, 3000, 1800, 0.07); },
    blaas() { ruis(0, 0.7, 600, 1800, 0.16); },
    roer() { [0, 0.18, 0.36].forEach((w) => toon(240, w, 0.14, { naar: 420, vol: 0.1 })); },
    wieg() { [81, 77, 72, 77].forEach((n, i) => bel(n, i * 0.4, 1.1, 0.12, null, 0.6)); },
    blad() { bel(willekeurig(), 0, 0.3, 0.1, null, 0.5); },
    // Balthazars knoppen: samen een klein xylofoontje.
    noot(i) { bel(PENTA[(i * 3) % PENTA.length], 0, 0.45, 0.15, null, 0.4); },
    // Voor de trailer: een zwiep bij een nieuw beeld, een aanzwellende ruis en
    // de dreun waarmee de titel binnenkomt.
    zwiep() { ruis(0, 0.35, 400, 4200, 0.12); },
    aanloop() {
      ruis(0, 1.5, 200, 5000, 0.16, null, 0.92);
      toon(110, 0, 1.5, { type: 'sawtooth', naar: 440, vol: 0.05, aanzet: 1.3 });
    },
    dreun() {
      toon(95, 0, 1.4, { naar: 32, vol: 0.5, aanzet: 0.005 });
      ruis(0, 0.9, 900, 90, 0.35, null, 0.02);
      [48, 60, 64, 67, 72].forEach((n) => toon(hz(n), 0.02, 2.4, { type: 'triangle', vol: 0.07, galm: 0.4 }));
    },
  };

  function kiesStem() {
    if (!window.speechSynthesis) return;
    const nl = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith('nl'));
    computerStem = nl.find((v) => v.lang.toLowerCase().replace('_', '-') === 'nl-nl') || nl[0] || null;
  }
  if (window.speechSynthesis) {
    kiesStem();
    speechSynthesis.addEventListener?.('voiceschanged', kiesStem);
  }

  function stil() {
    beurt++;
    window.speechSynthesis?.cancel();
    if (stemBron) { try { stemBron.stop(); } catch { /* al klaar */ } stemBron = null; }
    stemTot = 0;
  }

  // Speelt een opname af en geeft terug hoe lang die duurt.
  function speelOpname(opname) {
    start();
    if (!ac) return 0;
    stil();
    const bytes = atob(opname.d);
    const buffer = ac.createBuffer(1, Math.max(1, bytes.length), opname.r);
    const kanaal = buffer.getChannelData(0);
    for (let i = 0; i < bytes.length; i++) kanaal[i] = mulawLees(bytes.charCodeAt(i));
    stemBron = ac.createBufferSource();
    stemBron.buffer = buffer;
    stemBron.connect(stemBus);
    stemBron.start();
    stemTot = ac.currentTime + buffer.duration;
    return buffer.duration;
  }

  // De stemmen die bij het spel horen (stemmen-ai.js). Uitpakken kost even,
  // dus praat() rekent meteen met de lengte uit het bestand.
  function speelVast(id, [duur, , mp3]) {
    start();
    if (!ac) return false;
    stil();
    const mijn = beurt;
    stemTot = ac.currentTime + duur;
    let klank = uitgepakt.get(id);
    if (!klank) {
      klank = ac.decodeAudioData(Uint8Array.from(atob(mp3), (c) => c.charCodeAt(0)).buffer);
      uitgepakt.set(id, klank);
    }
    klank.then((buffer) => {
      if (mijn !== beurt) return;   // intussen is er al iets anders gezegd
      stemBron = ac.createBufferSource();
      stemBron.buffer = buffer;
      stemBron.connect(stemBus);
      stemBron.start();
      stemTot = ac.currentTime + buffer.duration;
    }).catch(() => { uitgepakt.delete(id); if (mijn === beurt) stemTot = 0; });
    return true;
  }

  // Zegt een zin uit TEKSTEN: met jouw opname als die er is, anders met de
  // stem die bij het spel hoort.
  function zeg(id) {
    if (!aan) return;
    const opname = window.Stemmen?.haal(id);
    if (opname) { speelOpname(opname); return; }
    const vast = window.AI_STEMMEN?.[id];
    if (vast && speelVast(id, vast)) return;
    // Zonder Nederlandse stem blijft het stil: een Engelse stem is onverstaanbaar.
    if (!window.speechSynthesis || !computerStem || !TEKSTEN[id]) return;
    stil();
    const u = new SpeechSynthesisUtterance(TEKSTEN[id].tekst);
    u.voice = computerStem;
    u.lang = computerStem.lang;
    u.pitch = SPREKERS[TEKSTEN[id].wie].hoogte;
    u.rate = 0.95;
    speechSynthesis.speak(u);
  }

  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) { ac.suspend(); window.speechSynthesis?.cancel(); }
    else ac.resume();
  });

  return {
    start,
    fx,
    zeg,
    stil,
    praat,
    speelOpname,
    // Laat de browser al geluid door?
    get klinkt() { return !!ac && ac.state === 'running'; },
    context() { start(); return ac; },
    // Uit tijdens het inspreken, anders neemt de microfoon de achtergrond mee.
    muziekAan(waarde) {
      muziekStil = !waarde;
      if (muziekBus) muziekBus.gain.value = muziekStil || !liedje ? 0 : 0.5;
    },
    zetLiedje(waarde) {
      liedje = waarde;
      try { localStorage.setItem('tina-liedje', waarde ? 'aan' : 'uit'); } catch { /* dan niet */ }
      if (muziekBus) {
        muziekBus.gain.cancelScheduledValues(ac.currentTime);
        muziekBus.gain.value = muziekStil || !liedje ? 0 : 0.5;
      }
    },
    get liedje() { return liedje; },
    // Het wijsje van de trailer (zie maakDeuntje in muziek.js); null stopt het.
    deun(deel) {
      if (!ac) return;
      // Het slotje begint altijd bij het begin.
      if (!deel || (deel === 'slot' && deuntje?.deel !== 'slot')) stopDeuntje();
      if (!deel) return;
      if (!deuntje) {
        const bus = ac.createGain();
        bus.gain.value = 0.6;
        bus.connect(hoofd);
        deuntje = { bus, maker: maakDeuntje(ac, bus), n: 0, t: ac.currentTime + 0.05, deel };
      }
      deuntje.deel = deel;
    },
    // Welke plek je hoort (zie PLEKKEN in muziek.js).
    muziek(welke, film = false) {
      if (welke !== stand) tel = 0;
      stand = welke;
      inFilm = film;
    },
    zetAan(waarde) {
      aan = waarde;
      if (hoofd) hoofd.gain.value = aan ? 0.9 : 0;
      if (!aan) stil();
    },
    get aan() { return aan; },
  };
})();
