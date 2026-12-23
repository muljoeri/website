'use strict';
// Rustige muziek in de geest van instrumentale dub- en funkbandjes: een schone
// gitaar met veel galm en glijers, een diepe ronde bas, droge zachte drums en
// veel ruimte. De gitaar is een nagebootste snaar. Alles wordt ter plekke
// gemaakt met WebAudio en de wijsjes zijn van onszelf. maakBand() werkt ook in
// een OfflineAudioContext.

// naam: [basnoot, akkoordnoten]
const AKKOORDEN = {
  Dmaj7: [38, [57, 61, 66]], Bm7: [47, [57, 62, 66]], Em7: [40, [55, 59, 62]], A7: [45, [55, 61, 64]],
  Am7: [45, [55, 60, 64]], D9: [38, [60, 64, 66]], G9: [43, [59, 65, 69]], Cmaj7: [36, [55, 59, 64]],
  Dm7: [38, [57, 60, 65]], Fmaj7: [41, [57, 60, 64]], Bbmaj7: [46, [57, 62, 65]], Gmaj7: [43, [59, 62, 66]],
};

// Een wijsje telt acht tikken per maat; 0 is stil. [noot, -2] glijdt van twee
// halve tonen lager naar de noot toe. Een toon klinkt tot de volgende.
// spel: hoe de gitaar de akkoorden speelt. swing: hoe lui de tussentellen zijn.
const LIEDJES = {
  // Op de heuvel: een lome, zonnige wandeling.
  heuvel: {
    bpm: 84, maten: ['Dmaj7', 'Bm7', 'Em7', 'A7'], drums: 'lui', bas: 'wandel', spel: 'tokkel', swing: 0.3,
    wijs: [[69, -2],0,0,0,66,0,69,0, 71,0,0,0,0,0,0,0, 71,0,74,0,[76, -2],0,0,74, 73,0,0,69,0,0,0,0,
      [74, -2],0,0,0,73,0,69,0, 66,0,0,0,0,0,62,64, 67,0,0,64,0,0,67,0, [69, -2],0,0,0,0,0,0,0],
  },
  // Onder de grond: een diepe dub met veel echo en druppels.
  onder: {
    bpm: 70, maten: ['Em7', 'Em7', 'Cmaj7', 'Bm7'], drums: 'dub', bas: 'dub', spel: 'skank', druppels: true,
    wijs: [0,0,0,0,[71, -2],0,0,0, 0,0,74,0,71,0,69,0, [67, -2],0,0,0,0,0,0,0, 66,0,0,0,0,0,0,0,
      0,0,0,0,[76, -2],0,0,74, 0,0,71,0,0,0,0,0, 72,0,0,71,0,0,67,0, [64, -2],0,0,0,0,0,0,0],
  },
  // In de lucht: zweven, met lange glijers en een zacht orgel.
  lucht: {
    bpm: 72, maten: ['Fmaj7', 'Em7', 'Dm7', 'Cmaj7'], drums: 'zweef', bas: 'golf', spel: 'arp', orgel: true,
    wijs: [[76, -4],0,0,0,0,0,81,0, 79,0,0,0,0,0,0,0, [77, -2],0,0,0,0,0,74,76, 72,0,0,0,0,0,0,0,
      [76, -2],0,0,0,81,0,84,0, 83,0,0,0,79,0,0,0, [81, -2],0,0,77,0,0,74,0, 76,0,0,0,0,0,0,0],
  },
  water: {
    bpm: 66, maten: ['Cmaj7', 'Fmaj7'], drums: 'zacht', bas: 'lang', spel: 'traag', orgel: true, sterkte: 0.9,
    wijs: [[67, -2],0,0,0,0,0,71,0, 72,0,0,0,0,0,69,0, 71,0,0,0,0,0,67,0, [69, -2],0,0,0,0,0,0,0,
      0,0,76,0,0,0,74,0, 72,0,0,0,0,0,0,0, [71, -2],0,0,0,67,0,64,0, 65,0,0,0,0,0,0,0],
  },
  sneeuw: {
    bpm: 76, maten: ['Gmaj7', 'Cmaj7', 'Am7', 'D9'], drums: 'sneeuw', bas: 'golf', spel: 'arp',
    wijs: [79,0,0,0,74,0,78,0, [76, -2],0,0,0,0,0,0,0, 72,0,76,0,0,0,79,0, [78, -2],0,0,0,74,0,0,0,
      83,0,0,0,81,0,79,0, 76,0,0,0,0,0,0,0, 81,0,79,0,76,0,72,0, [74, -2],0,0,0,0,0,0,0],
  },
  // Het feest: nog steeds relaxed, maar je wilt wel dansen.
  feest: {
    bpm: 98, maten: ['Am7', 'D9'], drums: 'feest', bas: 'feest', spel: 'funk', swing: 0.15,
    wijs: [76,0,76,79,0,76,74,0, [78, -2],0,0,0,76,0,74,0, 72,0,74,76,0,0,69,0, 71,0,0,0,0,0,0,0,
      81,0,81,79,0,76,79,0, [78, -2],0,0,0,81,0,0,0, 79,0,76,0,74,0,72,74, [69, -2],0,0,0,0,0,0,0],
  },
  mode: {
    bpm: 92, maten: ['Dm7', 'G9', 'Cmaj7', 'Am7'], drums: 'mode', bas: 'funk', spel: 'funk', swing: 0.25,
    wijs: [[69, -2],0,72,0,0,74,0,0, 71,0,0,0,0,0,69,67, 64,0,67,0,0,0,71,0, [69, -2],0,0,0,0,0,0,0,
      74,0,77,0,0,76,74,0, [79, -2],0,0,0,77,0,74,0, 76,0,0,0,72,0,71,0, 69,0,0,0,0,0,0,0],
  },
  // Bedtijd: alleen gitaar, orgel en een zachte bas.
  slaap: {
    bpm: 58, maten: ['Fmaj7', 'Bbmaj7', 'Dm7', 'Cmaj7'], drums: null, bas: 'lang', spel: 'traag', orgel: true, sterkte: 0.7, geenRust: true,
    wijs: [[69, -2],0,0,0,72,0,0,0, 74,0,0,0,0,0,0,0, 77,0,0,0,76,0,74,0, [76, -2],0,0,0,0,0,0,0,
      72,0,0,0,69,0,0,0, 70,0,0,0,0,0,0,0, 69,0,0,0,65,0,0,0, [67, -2],0,0,0,0,0,0,0],
  },
  // De trailer: eerst alleen gitaar en orgel, dan komt de band erbij.
  film1: {
    bpm: 80, maten: ['Am7', 'Fmaj7', 'Cmaj7', 'G9'], drums: null, bas: 'lang', spel: 'arp', orgel: true, geenRust: true,
    wijs: [[69, -5],0,0,0,0,0,0,0, 72,0,0,0,0,0,0,0, [76, -2],0,0,0,74,0,72,0, 71,0,0,0,0,0,0,0],
  },
  film2: {
    bpm: 86, maten: ['Am7', 'Fmaj7', 'Cmaj7', 'G9'], drums: 'lui', bas: 'wandel', spel: 'tokkel', swing: 0.25, geenRust: true,
    wijs: [76,0,0,81,0,0,84,0, [81, -2],0,0,0,76,0,0,0, 79,0,0,84,0,0,83,0, [81, -2],0,0,0,0,0,79,0],
  },
  film3: {
    bpm: 92, maten: ['Fmaj7', 'G9', 'Cmaj7', 'Am7'], drums: 'mode', bas: 'feest', spel: 'funk', orgel: true, swing: 0.15, geenRust: true,
    wijs: [81,0,0,84,0,0,81,0, [83, -2],0,0,0,86,0,83,0, 84,0,0,0,88,0,0,86, [81, -2],0,0,0,0,0,0,0],
  },
};

// Per tel van zestien: waar de trommels vallen.
const DRUMS = {
  lui: { boem: [0, 10], rand: [4, 12], tik: [0, 2, 4, 6, 8, 10, 12, 14] },
  dub: { boem: [0, 11], rand: [8], tik: [2, 6, 10, 14] },
  zweef: { boem: [0], veeg: [8], schud: [2, 6, 10, 14] },
  zacht: { boem: [0], schud: [8] },
  sneeuw: { boem: [0, 8], rand: [4, 12], schud: [0, 2, 4, 6, 8, 10, 12, 14] },
  feest: { boem: [0, 4, 8, 12], veeg: [4, 12], tik: [2, 6, 10, 14], conga: [3, 11, 14] },
  mode: { boem: [0, 7, 10], rand: [4, 12], tik: [0, 2, 4, 6, 8, 10, 12, 14] },
};
// [tel, halve tonen boven de basnoot, lengte in tellen]
const BASSEN = {
  wandel: [[0, 0, 5], [6, 0, 2], [8, 7, 3], [11, 12, 1], [12, 7, 3]],
  dub: [[0, 0, 6], [6, 0, 2], [10, 7, 2], [12, 12, 3]],
  golf: [[0, 0, 6], [8, 7, 6]],
  feest: [[0, 0, 2], [3, 12, 2], [6, 10, 2], [8, 0, 2], [11, 7, 2], [14, 10, 2]],
  funk: [[0, 0, 2], [3, 12, 1], [6, 10, 1], [7, 12, 2], [10, 0, 2], [13, 7, 3]],
  lang: [[0, 0, 13]],
};

const snaarKluis = new WeakMap();

// Een aangeslagen snaar (Karplus-Strong): een plukje ruis dat blijft
// rondzingen en steeds doffer en zachter wordt.
function snaarToon(ac, n) {
  let kluis = snaarKluis.get(ac);
  if (!kluis) snaarKluis.set(ac, kluis = new Map());
  let buffer = kluis.get(n);
  if (buffer) return buffer;
  const sr = ac.sampleRate;
  const f = 440 * Math.pow(2, (n - 69) / 12);
  buffer = ac.createBuffer(1, Math.floor(sr * 2.6), sr);
  const d = buffer.getChannelData(0);
  const demp = 0.4;
  const vertraging = sr / f - demp / (1 - demp);
  const ring = new Float32Array(Math.ceil(vertraging) + 2);
  const L = ring.length;
  let z = 12345 + n * 71, vorig = 0, som = 0;
  for (let i = 0; i < L; i++) {
    z = (z * 48271) % 2147483647;
    vorig = vorig * 0.55 + (z / 1073741823.5 - 1) * 0.45;   // zachte aanslag
    ring[i] = vorig;
    som += vorig;
  }
  for (let i = 0; i < L; i++) ring[i] -= som / L;
  const verval = Math.pow(0.001, 1 / (f * 3.2));
  let w = 0, dof = 0, top = 0;
  for (let i = 0; i < d.length; i++) {
    let r = w - vertraging;
    if (r < 0) r += L;
    const i0 = r | 0;
    const deel = r - i0;
    const s = ring[i0 % L] * (1 - deel) + ring[(i0 + 1) % L] * deel;
    d[i] = s;
    top = Math.max(top, Math.abs(s));
    dof = s * (1 - demp) + dof * demp;
    ring[w] = dof * verval;
    w = (w + 1) % L;
  }
  for (let i = 0; i < d.length; i++) d[i] *= 0.9 / top;
  kluis.set(n, buffer);
  return buffer;
}

function maakBand(ac, uit) {
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const gain = (v, naar) => { const g = ac.createGain(); g.gain.value = v; if (naar) g.connect(naar); return g; };
  const filter = (soort, f, q, naar) => {
    const x = ac.createBiquadFilter();
    x.type = soort; x.frequency.value = f; x.Q.value = q;
    if (naar) x.connect(naar);
    return x;
  };
  const lfo = (snelheid) => {
    const o = ac.createOscillator();
    o.frequency.value = snelheid;
    o.start(0);
    return o;
  };

  const meester = gain(0.8, uit);
  let sterkte = 1;   // rustige liedjes spelen zachter

  // Ruis voor de trommels.
  const ruisBuffer = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  {
    const d = ruisBuffer.getChannelData(0);
    let z = 7;
    for (let i = 0; i < d.length; i++) { z = (z * 48271) % 2147483647; d[i] = (z / 2147483647) * 2 - 1; }
  }

  // Galm als van een veer in een oude versterker: donker en lang.
  const galmIn = gain(1);
  {
    const lang = Math.floor(ac.sampleRate * 2.2);
    const stoot = ac.createBuffer(2, lang, ac.sampleRate);
    for (let k = 0; k < 2; k++) {
      const d = stoot.getChannelData(k);
      let z = 11 + k * 101, dof = 0;
      for (let i = 0; i < lang; i++) {
        z = (z * 48271) % 2147483647;
        dof = dof * 0.6 + ((z / 2147483647) * 2 - 1) * 0.4;
        d[i] = dof * Math.pow(1 - i / lang, 2.6);
      }
    }
    const galm = ac.createConvolver();
    galm.buffer = stoot;
    galmIn.connect(galm);
    galm.connect(gain(0.7, meester));
  }
  // Een echo als van een bandje, op de maat.
  const echoIn = gain(1);
  const echo = ac.createDelay(1.5);
  echo.delayTime.value = 0.42;
  {
    const terug = gain(0.32);
    const dof = filter('lowpass', 2000, 0.5, meester);
    echoIn.connect(echo);
    echo.connect(dof);
    echo.connect(terug);
    terug.connect(echo);
  }
  let echoTijd = 0;

  // De gitaarversterker: niet te scherp, met een heel licht golvend volume.
  const gitaarIn = filter('highpass', 130, 0.7);
  {
    const warm = filter('peaking', 1100, 0.8);
    warm.gain.value = 3;
    const rol = filter('lowpass', 3400, 0.6);
    const golf = gain(1, meester);
    const diep = gain(0.11);
    lfo(4.1).connect(diep);
    diep.connect(golf.gain);
    gitaarIn.connect(warm);
    warm.connect(rol);
    rol.connect(golf);
    golf.connect(gain(0.32, galmIn));
    golf.connect(gain(0.22, echoIn));
  }
  const tril = lfo(5.2);
  const draai = lfo(5.8);   // het ronddraaiende geluid van het orgeltje

  // o.glij: van hoeveel halve tonen ernaast; o.tril: vibrato op lange tonen.
  function gitaar(n, t, duur, volume, o = {}) {
    const bron = ac.createBufferSource();
    bron.buffer = snaarToon(ac, n);
    const g = ac.createGain();
    g.gain.setValueAtTime(volume * sterkte, t);
    g.gain.setValueAtTime(volume * sterkte, t + duur);
    g.gain.linearRampToValueAtTime(0.0001, t + duur + 0.12);
    bron.connect(g);
    g.connect(gitaarIn);
    if (o.echo) g.connect(gain(o.echo, echoIn));
    if (o.glij) {
      bron.playbackRate.setValueAtTime(Math.pow(2, o.glij / 12), t);
      bron.playbackRate.linearRampToValueAtTime(1, t + 0.16);
    }
    if (o.tril) {
      const diep = gain(0);
      diep.gain.setValueAtTime(0.007, t + 0.35);
      tril.connect(diep);
      diep.connect(bron.playbackRate);
      bron.onended = () => { tril.disconnect(diep); diep.disconnect(); };
    }
    bron.start(t);
    bron.stop(t + duur + 0.15);
  }

  // Een diepe, ronde bas. De driehoek erbij houdt hem hoorbaar op een klein luidsprekertje.
  const basDof = filter('lowpass', 800, 0.7, meester);
  function bas(n, t, duur) {
    const g = ac.createGain();
    const v = 0.125 * sterkte;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.016);
    g.gain.linearRampToValueAtTime(v * 0.65, t + 0.2);
    g.gain.setValueAtTime(v * 0.65, t + Math.max(0.2, duur));
    g.gain.linearRampToValueAtTime(0.0001, t + Math.max(0.2, duur) + 0.1);
    g.connect(basDof);
    for (const [soort, mate] of [['sine', 1], ['triangle', 0.75]]) {
      const o = ac.createOscillator();
      o.type = soort;
      o.frequency.value = hz(n);
      const m = gain(mate, g);
      o.connect(m);
      o.start(t);
      o.stop(t + Math.max(0.2, duur) + 0.12);
    }
  }

  // Een heel zacht orgeltje dat onder de gitaar blijft liggen.
  function orgel(noten, t, duur, volume) {
    for (const n of noten) {
      const o = ac.createOscillator();
      o.frequency.value = hz(n);
      const diep = gain(5);
      draai.connect(diep);
      diep.connect(o.detune);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(volume * sterkte, t + duur * 0.3);
      g.gain.setValueAtTime(volume * sterkte, t + duur * 0.7);
      g.gain.linearRampToValueAtTime(0.0001, t + duur);
      o.connect(g);
      g.connect(meester);
      g.connect(gain(0.5, galmIn));
      o.onended = () => { draai.disconnect(diep); diep.disconnect(); };
      o.start(t);
      o.stop(t + duur + 0.02);
    }
  }

  function ruis(t, duur, soort, f, volume, q = 0.8, aanzet = 0.002) {
    const bron = ac.createBufferSource();
    bron.buffer = ruisBuffer;
    const fil = filter(soort, f, q);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(volume * sterkte, t + aanzet);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
    bron.connect(fil);
    fil.connect(g);
    g.connect(meester);
    bron.start(t, (t * 0.37) % 0.6);
    bron.stop(t + duur + 0.02);
  }

  // Een korte toon die snel zakt: voor de grote trom, de rand en de conga.
  function klop(t, van, naar, duur, volume, soort = 'sine', doel = meester) {
    const o = ac.createOscillator();
    o.type = soort;
    o.frequency.setValueAtTime(van, t);
    o.frequency.exponentialRampToValueAtTime(naar, t + duur * 0.7);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(volume * sterkte, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
    o.connect(g);
    g.connect(doel);
    o.start(t);
    o.stop(t + duur + 0.02);
  }

  const boem = (t, hard) => klop(t, 110, 45, 0.26, 0.3 * hard);
  function rand(t, inEcho) {
    ruis(t, 0.045, 'bandpass', 1800, 0.1, 2.5);
    klop(t, 440, 380, 0.04, 0.05, 'triangle');
    if (inEcho) klop(t, 440, 380, 0.05, 0.05, 'triangle', echoIn);
  }
  const veeg = (t) => ruis(t, 0.2, 'bandpass', 2600, 0.05, 0.6, 0.015);
  const tik = (t, volume) => ruis(t, 0.04, 'highpass', 8000, volume);
  const schud = (t, volume) => ruis(t, 0.1, 'bandpass', 6000, volume, 1.2, 0.028);

  // Een druppel in een grote ruimte.
  const druppel = (t, f) => klop(t, f, f * 2, 0.09, 0.03, 'sine', echoIn);

  // De akkoorden van de gitaar, tel voor tel.
  function begeleid(spel, inMaat, t, tel, noten) {
    if (spel === 'tokkel') {
      // Even de drie snaren na elkaar, kort gedempt.
      if (inMaat === 4 || inMaat === 12) noten.forEach((n, i) => gitaar(n, t + i * 0.022, tel * 2.2, 0.11));
      if (inMaat === 14) gitaar(noten[1], t, tel * 1.4, 0.08);
    } else if (spel === 'skank') {
      if (inMaat === 4 || inMaat === 12) noten.forEach((n, i) => gitaar(n, t + i * 0.012, tel * 0.9, 0.12, { echo: 0.6 }));
    } else if (spel === 'arp') {
      if (inMaat % 2 === 0) gitaar(noten[[0, 1, 2, 1][(inMaat / 2) % 4]], t, tel * 6, 0.11);
    } else if (spel === 'traag') {
      if (inMaat % 4 === 0) gitaar(noten[[0, 1, 2, 1][inMaat / 4]], t, tel * 7, 0.13);
    } else if (spel === 'funk') {
      if (inMaat === 2 || inMaat === 6 || inMaat === 10 || inMaat === 14) noten.forEach((n, i) => gitaar(n, t + i * 0.008, tel * 0.8, 0.09));
      if (inMaat === 7) gitaar(noten[2], t, tel * 0.5, 0.06);
    }
  }

  const lied = (naam) => LIEDJES[naam] || LIEDJES.heuvel;

  return {
    // Hoe lang één tel (een zestiende) duurt.
    duur: (naam) => 60 / lied(naam).bpm / 4,

    // Speel tel n van het liedje op tijdstip t.
    stap(naam, n, t, melodie = true) {
      const l = lied(naam);
      const tel = 60 / l.bpm / 4;
      const inMaat = n % 16;
      const maat = Math.floor(n / 16);
      const [grond, noten] = AKKOORDEN[l.maten[maat % l.maten.length]];
      sterkte = l.sterkte ?? 1;
      if (echoTijd !== tel * 3) {
        echoTijd = tel * 3;
        echo.delayTime.setValueAtTime(echoTijd, t);
      }
      // De tussentellen komen een fractie later: dat speelt lekker lui.
      const lui = inMaat % 4 === 2 ? tel * (l.swing || 0) : inMaat % 2 === 1 ? tel * (l.swing || 0) * 0.6 : 0;
      const w = t + lui;

      if (l.orgel && inMaat === 0) orgel(noten, t, tel * 16.5, 0.022);
      begeleid(l.spel, inMaat, w, tel, noten);

      const d = DRUMS[l.drums];
      if (d) {
        if (d.boem.includes(inMaat)) boem(w, inMaat === 0 ? 1 : 0.75);
        if (d.rand?.includes(inMaat)) rand(w + 0.012, l.drums === 'dub');
        if (d.veeg?.includes(inMaat)) veeg(w + 0.012);
        if (d.tik?.includes(inMaat)) tik(w, inMaat % 4 === 2 ? 0.035 : 0.018);
        if (d.schud?.includes(inMaat)) schud(w, inMaat % 4 === 2 ? 0.028 : 0.016);
        if (d.conga?.includes(inMaat)) klop(w, 290, 215, 0.16, inMaat === 14 ? 0.07 : 0.05);
      }
      for (const [wanneer, hoger, lang] of BASSEN[l.bas] || []) {
        if (wanneer === inMaat) bas(grond + hoger, w, tel * lang * 0.92);
      }
      if (l.druppels && (n * 7) % 37 === 5) druppel(t, 700 + ((n * 131) % 600));

      // Het wijsje: eerst op de gitaar, dan nog eens met een lage tweede stem,
      // dan even alleen de band.
      if (melodie && n % 2 === 0) {
        const i = (n / 2) % l.wijs.length;
        const ronde = Math.floor(n / 2 / l.wijs.length) % (l.geenRust ? 1 : 3);
        const noot = l.wijs[i];
        if (noot && ronde < 2) {
          const [hoogte, glij] = Array.isArray(noot) ? noot : [noot, 0];
          let vrij = 1;
          while (vrij < 8 && !l.wijs[(i + vrij) % l.wijs.length]) vrij++;
          const duur = tel * 2 * vrij * 0.96;
          gitaar(hoogte, w, duur, 0.3, { glij, tril: vrij >= 3 });
          if (ronde === 1) gitaar(hoogte - 12, w + 0.01, duur, 0.12, { glij });
        }
      }
    },
  };
}
