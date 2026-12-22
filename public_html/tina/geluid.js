'use strict';
// Geluid: muziek en effecten worden ter plekke gemaakt met WebAudio. Stemmen
// komen uit je eigen opnames; is er voor een zin geen opname, dan leest de
// Nederlandse computerstem hem voor (als de browser die heeft).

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
  let metMelodie = true;
  let volgendeTel = 0, tel = 0;
  let computerStem = null;
  let stemBron = null, stemTot = 0;
  let muziekStil = false;
  let liedje = true;    // het liedje kan apart uit; stemmen en geluidjes blijven dan
  try { liedje = localStorage.getItem('tina-liedje') !== 'uit'; } catch { /* mag */ }

  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);

  // Eigen walsjes: drie tellen per maat, acht maten. 0 = rust of aanhouden.
  const LIEDJES = {
    heuvel: {
      duur: 0.46,
      melodie: [76,79,84, 83,0,79, 81,77,81, 79,0,0, 77,81,86, 84,0,81, 79,76,74, 72,0,0],
      akkoorden: [[48,64,67],[43,62,67],[41,65,69],[48,64,67],[50,65,69],[41,65,69],[43,62,65],[48,64,67]],
    },
    onder: {
      duur: 0.62,
      melodie: [69,0,72, 76,0,74, 72,0,69, 67,0,0, 69,72,76, 79,0,76, 74,0,72, 69,0,0],
      akkoorden: [[45,60,64],[40,59,64],[41,60,65],[43,59,62],[45,60,64],[48,60,64],[43,59,62],[45,60,64]],
    },
    lucht: {
      duur: 0.42,
      melodie: [81,84,88, 86,84,81, 83,86,89, 88,0,84, 81,84,89, 88,84,81, 79,83,86, 84,0,0],
      akkoorden: [[53,69,72],[53,69,72],[55,71,74],[48,67,72],[53,69,72],[45,69,72],[43,67,71],[48,67,72]],
    },
    water: {
      duur: 0.66,
      melodie: [76,0,79, 83,0,0, 81,78,74, 76,0,0, 79,0,83, 86,0,84, 81,0,78, 79,0,0],
      akkoorden: [[52,64,71],[55,67,71],[50,66,69],[52,64,71],[48,64,67],[55,67,71],[50,66,69],[55,67,71]],
    },
    sneeuw: {
      duur: 0.5,
      melodie: [84,0,79, 81,0,76, 77,79,81, 79,0,0, 84,0,88, 86,0,83, 84,81,79, 84,0,0],
      akkoorden: [[48,64,67],[45,64,69],[41,65,69],[43,62,67],[48,64,67],[43,62,67],[41,65,69],[48,64,67]],
    },
    slaap: {
      duur: 0.72,
      melodie: [69,0,72, 72,0,0, 70,0,69, 67,0,0, 69,0,70, 72,0,74, 72,70,69, 65,0,0],
      akkoorden: [[41,57,60],[41,57,60],[46,58,62],[48,58,64],[41,57,60],[46,58,62],[48,58,64],[41,57,60]],
    },
  };
  LIEDJES.feest = { duur: 0.33, melodie: LIEDJES.heuvel.melodie, akkoorden: LIEDJES.heuvel.akkoorden };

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
    muziekBus = ac.createGain(); muziekBus.gain.value = 0.42; muziekBus.connect(hoofd);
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

  function ruis(wanneer, duur, van, naar, volume, bus) {
    if (!ac) return;
    const t = ac.currentTime + wanneer;
    const bron = ac.createBufferSource(); bron.buffer = ruisBuffer;
    const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(van, t);
    filter.frequency.exponentialRampToValueAtTime(naar, t + duur);
    const vol = ac.createGain();
    vol.gain.setValueAtTime(0.0001, t);
    vol.gain.exponentialRampToValueAtTime(volume, t + duur * 0.2);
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

  function plan() {
    if (!ac || ac.state !== 'running') return;
    const geenLiedje = muziekStil || !liedje;
    muziekBus.gain.setTargetAtTime(geenLiedje ? 0 : praat() ? 0.12 : 0.42, ac.currentTime, 0.2);
    if (volgendeTel < ac.currentTime) volgendeTel = ac.currentTime + 0.05;
    if (geenLiedje) return;
    while (volgendeTel < ac.currentTime + 0.3) {
      const lied = LIEDJES[stand] || LIEDJES.heuvel;
      const i = tel % lied.melodie.length;
      const maat = lied.akkoorden[Math.floor(i / 3)];
      const w = volgendeTel - ac.currentTime;
      if (i % 3 === 0) toon(hz(maat[0]), w, lied.duur * 2.2, { type: 'triangle', vol: 0.16, bus: muziekBus });
      else {
        toon(hz(maat[1]), w, lied.duur * 0.8, { vol: 0.055, bus: muziekBus });
        toon(hz(maat[2]), w, lied.duur * 0.8, { vol: 0.055, bus: muziekBus });
      }
      const noot = lied.melodie[i];
      if (noot && (metMelodie || stand === 'feest')) {
        const echo = stand === 'onder' || stand === 'water' ? 0.7 : 0.35;
        bel(noot, w, lied.duur * 2.4, stand === 'slaap' ? 0.12 : 0.16, muziekBus, echo);
        if (stand === 'feest') bel(noot - 12, w, lied.duur * 1.5, 0.09, muziekBus, 0);
      }
      if (stand === 'feest') ruis(w, 0.07, 7000, 5000, i % 3 === 0 ? 0.11 : 0.055, muziekBus);
      if (stand === 'water' && Math.random() < 0.12) toon(300 + Math.random() * 300, w, 0.12, { naar: 900, vol: 0.03, bus: muziekBus });
      if (stand === 'heuvel' && Math.random() < 0.05) {
        const f = 2200 + Math.random() * 900;
        toon(f, w, 0.09, { naar: f * 1.35, vol: 0.03, bus: muziekBus });
        toon(f * 1.1, w + 0.12, 0.09, { naar: f * 0.9, vol: 0.025, bus: muziekBus });
      }
      volgendeTel += lied.duur;
      tel++;
    }
  }

  const PENTA = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93];
  const willekeurig = () => PENTA[Math.floor(Math.random() * PENTA.length)];

  const fx = {
    spring() { toon(330, 0, 0.2, { type: 'triangle', naar: 700, vol: 0.14 }); },
    land() { toon(170, 0, 0.09, { naar: 90, vol: 0.12 }); },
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

  // Zegt een zin uit TEKSTEN: met jouw opname als die er is.
  function zeg(id) {
    if (!aan) return;
    const opname = window.Stemmen?.haal(id);
    if (opname) { speelOpname(opname); return; }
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
    context() { start(); return ac; },
    // Uit tijdens het inspreken, anders neemt de microfoon het liedje mee.
    muziekAan(waarde) {
      muziekStil = !waarde;
      if (muziekBus) muziekBus.gain.value = muziekStil || !liedje ? 0 : 0.42;
    },
    zetLiedje(waarde) {
      liedje = waarde;
      try { localStorage.setItem('tina-liedje', waarde ? 'aan' : 'uit'); } catch { /* dan niet */ }
      if (muziekBus) {
        muziekBus.gain.cancelScheduledValues(ac.currentTime);
        muziekBus.gain.value = muziekStil || !liedje ? 0 : 0.42;
      }
    },
    get liedje() { return liedje; },
    muziek(welke, melodie = true) {
      if (welke !== stand) tel = 0;
      stand = welke;
      metMelodie = melodie;
    },
    zetAan(waarde) {
      aan = waarde;
      if (hoofd) hoofd.gain.value = aan ? 0.9 : 0;
      if (!aan) stil();
    },
    get aan() { return aan; },
  };
})();
