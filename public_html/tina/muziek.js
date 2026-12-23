'use strict';
// Het liedje: dromerige indiepop (wiebelende synths door een phaser, een ronde
// bas en zachte droge drums) met een kindertintje erbovenop: xylofoon, klokjes
// en een fluitje. Alles wordt ter plekke gemaakt met WebAudio en de wijsjes zijn
// van onszelf. maakBand() werkt ook in een OfflineAudioContext.

// naam: [basnoot, akkoordnoten]
const AKKOORDEN = {
  C: [36, [60, 64, 67, 71]], Cadd: [36, [60, 64, 67, 74]], Am: [45, [57, 60, 64, 67]],
  F: [41, [53, 57, 60, 64]], G: [43, [55, 59, 62, 64]], G7: [43, [55, 59, 62, 65]],
  Dm: [38, [57, 60, 62, 65]], Em: [40, [55, 59, 62, 64]], E: [40, [56, 59, 62, 64]], Bb: [46, [58, 62, 65, 69]],
};

// Een wijsje telt acht tikken per maat; 0 is stil.
const LIEDJES = {
  heuvel: {
    bpm: 100, maten: ['C', 'Am', 'F', 'G'], drums: 'groove', bas: 'huppel', klank: 1500, stem: 'xylo',
    wijs: [76,0,79,0,81,79,0,76, 72,0,0,0,74,76,0,0, 77,0,81,0,84,81,0,77, 79,0,0,0,0,0,74,76,
      76,0,79,0,81,79,0,84, 81,0,0,0,79,76,0,0, 77,0,76,0,74,0,72,74, 74,0,79,0,0,0,0,0],
  },
  onder: {
    bpm: 84, maten: ['Am', 'Dm', 'Am', 'E'], drums: 'laag', bas: 'rustig', klank: 750, stem: 'marimba',
    wijs: [69,0,0,72,0,0,76,0, 74,0,72,0,69,0,0,0, 72,0,0,76,0,0,79,0, 76,0,74,0,71,0,0,0],
  },
  lucht: {
    bpm: 92, maten: ['F', 'Em', 'Dm', 'C'], drums: 'licht', bas: 'rustig', klank: 1900, stem: 'klok',
    wijs: [84,0,88,0,91,0,88,0, 86,0,0,0,83,0,0,0, 81,0,84,0,89,0,86,0, 84,0,0,0,0,0,0,0],
  },
  water: {
    bpm: 76, maten: ['C', 'Bb', 'C', 'Bb'], drums: 'hartslag', bas: 'lang', klank: 800, stem: 'marimba',
    wijs: [79,0,0,0,83,0,0,0, 77,0,0,0,81,0,74,0, 76,0,0,79,0,0,84,0, 82,0,0,0,0,0,0,0],
  },
  sneeuw: {
    bpm: 90, maten: ['C', 'Am', 'Dm', 'G'], drums: 'schud', bas: 'rustig', klank: 1700, stem: 'klok',
    wijs: [84,0,79,0,76,0,79,0, 81,0,0,0,76,0,0,0, 77,0,81,0,86,0,81,0, 83,0,0,0,79,0,0,0],
  },
  feest: {
    bpm: 114, maten: ['F', 'G', 'Em', 'Am'], drums: 'disco', bas: 'disco', klank: 2400, stem: 'xylo', tikjes: true,
    wijs: [81,81,0,84,0,81,0,0, 83,83,0,86,0,83,0,0, 79,0,83,0,88,0,86,83, 84,0,81,0,0,0,0,0,
      81,81,0,84,0,89,0,0, 86,86,0,83,0,86,0,0, 88,0,86,0,83,0,79,0, 81,0,0,0,0,0,0,0],
  },
  mode: {
    bpm: 108, maten: ['Dm', 'G7', 'C', 'Am'], drums: 'groove', bas: 'funk', klank: 2000, stem: 'fluit', tikjes: true,
    wijs: [74,0,77,0,0,76,74,0, 79,0,0,0,74,0,71,0, 72,0,76,0,0,79,76,0, 81,0,0,0,0,0,0,0,
      81,0,77,0,74,0,77,0, 79,0,83,0,86,0,0,0, 84,0,79,0,76,0,72,0, 69,0,0,0,0,0,0,0],
  },
  slaap: {
    bpm: 64, maten: ['F', 'Bb', 'Dm', 'Cadd'], drums: null, bas: 'lang', klank: 900, stem: 'klok', geenRust: true,
    wijs: [81,0,0,0,84,0,0,0, 82,0,0,0,81,0,77,0, 81,0,0,0,77,0,74,0, 76,0,0,0,0,0,0,0],
  },
};

// Per tel van zestien: waar de trommels en de bas vallen.
const DRUMS = {
  groove: { boem: [0, 7, 10], klap: [4, 12], tik: [0, 2, 4, 6, 8, 10, 12, 14] },
  disco: { boem: [0, 4, 8, 12], klap: [4, 12], tik: [2, 6, 10, 14] },
  laag: { boem: [0, 10], rand: [4, 12], tik: [6, 14] },
  licht: { boem: [0], rand: [8], schud: [2, 6, 10, 14] },
  hartslag: { boem: [0, 3], rand: [], schud: [8] },
  schud: { boem: [0, 8], rand: [4, 12], schud: [0, 2, 4, 6, 8, 10, 12, 14] },
};
// [tel, halve tonen boven de basnoot, lengte in tellen]
const BASSEN = {
  huppel: [[0, 0, 3], [3, 0, 2], [6, 12, 2], [8, 0, 2], [11, 7, 2], [14, 12, 2]],
  disco: [[0, 0, 2], [2, 12, 2], [4, 0, 2], [6, 12, 2], [8, 0, 2], [10, 12, 2], [12, 0, 2], [14, 12, 2]],
  funk: [[0, 0, 2], [3, 12, 1], [6, 10, 1], [7, 12, 2], [10, 0, 2], [13, 7, 3]],
  rustig: [[0, 0, 6], [8, 7, 3], [12, 0, 4]],
  lang: [[0, 0, 14]],
};

function maakBand(ac, uit) {
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const gain = (v, naar) => { const g = ac.createGain(); g.gain.value = v; if (naar) g.connect(naar); return g; };
  const filter = (soort, f, q, naar) => {
    const x = ac.createBiquadFilter();
    x.type = soort; x.frequency.value = f; x.Q.value = q;
    if (naar) x.connect(naar);
    return x;
  };
  const lfo = (snelheid, diepte, ...doelen) => {
    const o = ac.createOscillator();
    o.frequency.value = snelheid;
    const g = gain(diepte);
    o.connect(g);
    doelen.forEach((d) => g.connect(d));
    o.start(0);
    return g;
  };

  // Ruis voor de trommels.
  const ruisBuffer = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  {
    const d = ruisBuffer.getChannelData(0);
    let z = 7;
    for (let i = 0; i < d.length; i++) { z = (z * 48271) % 2147483647; d[i] = (z / 2147483647) * 2 - 1; }
  }

  // Galm: een wegstervende ruisstaart.
  const galmIn = gain(1);
  {
    const lang = Math.floor(ac.sampleRate * 2.4);
    const stoot = ac.createBuffer(2, lang, ac.sampleRate);
    for (let k = 0; k < 2; k++) {
      const d = stoot.getChannelData(k);
      let z = 11 + k * 101;
      for (let i = 0; i < lang; i++) { z = (z * 48271) % 2147483647; d[i] = ((z / 2147483647) * 2 - 1) * Math.pow(1 - i / lang, 2.8); }
    }
    const galm = ac.createConvolver();
    galm.buffer = stoot;
    galmIn.connect(galm);
    galm.connect(gain(0.55, uit));
  }
  // Echo, voor de melodie.
  const echoIn = gain(1);
  {
    const vertraging = ac.createDelay(1.5);
    vertraging.delayTime.value = 0.42;
    const terug = gain(0.3);
    const dof = filter('lowpass', 2300, 0.5, uit);
    echoIn.connect(vertraging);
    vertraging.connect(dof);
    vertraging.connect(terug);
    terug.connect(vertraging);
  }

  // De synths: door een langzaam bewegende phaser, en even weg bij elke boem.
  const synthDuik = gain(1, uit);
  synthDuik.connect(gain(0.45, galmIn));
  const synthFilter = filter('lowpass', 1500, 2.2);
  lfo(0.09, 420, synthFilter.frequency);
  synthFilter.connect(gain(0.6, synthDuik));
  let fase = synthFilter;
  const trappen = [320, 560, 930, 1500].map((f) => {
    const trap = filter('allpass', f, 0.9);
    fase.connect(trap);
    fase = trap;
    return trap;
  });
  fase.connect(gain(0.6, synthDuik));
  trappen.forEach((trap) => lfo(0.13, trap.frequency.value * 0.55, trap.frequency));
  const wiebel = lfo(0.55, 7);   // als een oud cassettebandje

  function osc(soort, f, t, duur, volume, naar, aanzet = 0.008) {
    const o = ac.createOscillator();
    o.type = soort;
    o.frequency.setValueAtTime(f, t);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + aanzet);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
    o.connect(g);
    g.connect(naar);
    o.start(t);
    o.stop(t + duur + 0.03);
    return o;
  }

  function ruis(t, duur, soort, f, volume, q = 0.8) {
    const bron = ac.createBufferSource();
    bron.buffer = ruisBuffer;
    const fil = filter(soort, f, q);
    const g = ac.createGain();
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
    bron.connect(fil);
    fil.connect(g);
    g.connect(uit);
    bron.start(t, (t * 0.37) % 0.6);
    bron.stop(t + duur + 0.02);
  }

  function boem(t, hard) {
    const o = osc('sine', 130, t, 0.3, 0.42 * hard, uit, 0.004);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.13);
    synthDuik.gain.setValueAtTime(1, t);
    synthDuik.gain.linearRampToValueAtTime(0.42, t + 0.02);
    synthDuik.gain.linearRampToValueAtTime(1, t + 0.26);
  }

  function klap(t) {
    ruis(t, 0.17, 'bandpass', 1700, 0.2);
    osc('triangle', 185, t, 0.11, 0.12, uit, 0.004);
  }

  function bas(n, t, duur) {
    const dof = filter('lowpass', 260, 5, uit);
    dof.frequency.setValueAtTime(260, t);
    dof.frequency.linearRampToValueAtTime(760, t + 0.04);
    dof.frequency.exponentialRampToValueAtTime(280, t + duur);
    osc('sawtooth', hz(n), t, duur, 0.11, dof, 0.012);
    osc('sine', hz(n), t, duur, 0.16, uit, 0.012);
  }

  function akkoord(noten, t, duur) {
    for (const n of noten) {
      for (const cent of [-9, 9]) {
        const o = osc('sawtooth', hz(n), t, duur, 0.017, synthFilter, 0.12);
        o.detune.value = cent;
        wiebel.connect(o.detune);
      }
    }
  }

  const STEMMEN = {
    xylo(n, t) {
      osc('sine', hz(n), t, 0.45, 0.14, uit, 0.004);
      osc('sine', hz(n) * 3, t, 0.12, 0.035, uit, 0.003);
      osc('sine', hz(n), t, 0.4, 0.05, echoIn, 0.004);
    },
    marimba(n, t) {
      osc('sine', hz(n), t, 0.7, 0.15, uit, 0.006);
      osc('sine', hz(n) * 4, t, 0.09, 0.03, uit, 0.003);
      osc('sine', hz(n), t, 0.6, 0.07, galmIn, 0.006);
    },
    klok(n, t) {
      osc('sine', hz(n), t, 1.4, 0.085, uit, 0.006);
      osc('sine', hz(n) * 2.76, t, 0.35, 0.018, uit, 0.004);
      osc('sine', hz(n), t, 1.2, 0.06, galmIn, 0.01);
    },
    fluit(n, t, duur) {
      const o = osc('triangle', hz(n), t, duur, 0.11, uit, 0.05);
      o.frequency.setValueAtTime(hz(n) * 0.97, t);
      o.frequency.exponentialRampToValueAtTime(hz(n), t + 0.08);
      const trilling = gain(16);
      wiebelSnel.connect(trilling);
      trilling.connect(o.detune);
      osc('sine', hz(n), t, duur, 0.04, echoIn, 0.05);
    },
  };
  const wiebelSnel = lfo(5.4, 1);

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

      if (inMaat === 0) {
        synthFilter.frequency.setTargetAtTime(l.klank, t, 0.4);
        akkoord(noten, t, tel * 16.5);
      }
      if (l.tikjes && inMaat % 4 === 2) for (const nn of noten.slice(1)) osc('triangle', hz(nn + 12), t, 0.11, 0.022, uit, 0.004);

      const d = DRUMS[l.drums];
      if (d) {
        if (d.boem.includes(inMaat)) boem(t, inMaat === 0 ? 1 : 0.78);
        if (d.klap?.includes(inMaat)) klap(t);
        if (d.rand?.includes(inMaat)) ruis(t, 0.05, 'bandpass', 2400, 0.13, 3);
        if (d.tik?.includes(inMaat)) ruis(t, 0.045, 'highpass', 7200, inMaat % 4 === 2 ? 0.07 : 0.035);
        if (d.schud?.includes(inMaat)) ruis(t, 0.09, 'highpass', 5200, inMaat % 4 === 2 ? 0.045 : 0.025);
      }
      for (const [wanneer, hoger, lang] of BASSEN[l.bas]) {
        if (wanneer === inMaat) bas(grond + hoger, t, tel * lang * 0.95);
      }

      // Het wijsje: eerst gespeeld, dan gefloten, dan even alleen de band.
      if (melodie && n % 2 === 0) {
        const i = (n / 2) % l.wijs.length;
        const ronde = Math.floor(n / 2 / l.wijs.length) % (l.geenRust ? 1 : 3);
        const noot = l.wijs[i];
        if (noot && ronde < 2) {
          let vrij = 1;
          while (vrij < 6 && !l.wijs[(i + vrij) % l.wijs.length]) vrij++;
          const stem = ronde === 0 ? l.stem : l.stem === 'fluit' ? 'xylo' : l.stem === 'klok' ? 'marimba' : 'fluit';
          STEMMEN[stem](noot, t, tel * 2 * Math.min(vrij, 4) * 0.92);
        }
      }
    },
  };
}
