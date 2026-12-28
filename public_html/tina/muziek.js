'use strict';
// De achtergrond in het spel is geen muziek maar vrolijke, een beetje digitale
// natuurgeluiden: vogeltjes op de heuvel, druppels in de grot, wind en twinkels
// in de lucht. Niets komt op een vaste maat of vormt een wijsje. Alles wordt ter
// plekke gemaakt met WebAudio; maakBand() werkt ook in een OfflineAudioContext.
// Onderaan staat het deuntje van de trailer.

// bed: het doorlopende geluid [filter, laagste Hz, hoogste Hz, sterkte, scherpte]
// geluiden: [naam, gemiddeld om de hoeveel seconden]; de eerste twee hoor je
// meteen als je ergens binnenkomt.
const PLEKKEN = {
  heuvel: {
    bed: [['lowpass', 350, 800, 0.025], ['bandpass', 2500, 4000, 0.004]],
    geluiden: [['tjilp', 1.8], ['fluitje', 4.5], ['triller', 7], ['ritsel', 9], ['koekoek', 18], ['specht', 20], ['bij', 16], ['kikker', 24]],
  },
  onder: {
    bed: [['lowpass', 90, 200, 0.055], ['bandpass', 500, 900, 0.003]],
    geluiden: [['druppel', 1.1], ['kristal', 4.5], ['steentje', 12], ['woep', 11], ['vleermuis', 12]],
  },
  lucht: {
    bed: [['bandpass', 350, 900, 0.035, 0.8], ['bandpass', 1200, 2200, 0.005, 3]],
    geluiden: [['twinkel', 2.5], ['meeuw', 8], ['zoef', 8], ['vallendeSter', 10], ['fluitje', 9]],
  },
  water: {
    bed: [['lowpass', 250, 600, 0.045, 1.5]],
    geluiden: [['bubbels', 1.5], ['walvis', 15], ['druppel', 5], ['joepie', 13]],
  },
  sneeuw: {
    bed: [['bandpass', 500, 1400, 0.025, 3]],
    geluiden: [['ijs', 2.2], ['kraak', 8], ['tjilp', 6], ['twinkel', 7]],
  },
  feest: {
    bed: [['lowpass', 300, 700, 0.015]],
    geluiden: [['joepie', 4], ['vuurpijl', 5], ['tjilp', 3], ['confetti', 7], ['twinkel', 4], ['krekel', 7]],
  },
  mode: {
    bed: [['lowpass', 300, 600, 0.018]],
    geluiden: [['klik', 2.5], ['twinkel', 4], ['ooh', 9], ['applaus', 12], ['tjilp', 4]],
  },
  slaap: {
    sterkte: 0.6,
    bed: [['lowpass', 250, 500, 0.022]],
    geluiden: [['krekel', 2.2], ['uil', 11], ['kikker', 19], ['twinkel', 14]],
  },
  // Het bos bij nacht, aan het begin van de trailer.
  nacht: {
    bed: [['lowpass', 250, 600, 0.025]],
    geluiden: [['krekel', 1.5], ['uil', 4], ['twinkel', 4]],
  },
};

const TEL = 0.25;   // om de zoveel seconden kijken we of er iets te horen is
const tussenin = (van, tot) => van + Math.random() * (tot - van);
const aantal = (van, tot) => Math.floor(tussenin(van, tot + 1));

function maakBand(ac, uit) {
  const gain = (v, naar) => { const g = ac.createGain(); g.gain.value = v; if (naar) g.connect(naar); return g; };
  const meester = gain(3, uit);
  let sterkte = 1;

  const ruisBuffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  {
    const d = ruisBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  // Ruimte: galm voor de grot en de verte, en een echo.
  const galmIn = gain(1);
  {
    const lang = Math.floor(ac.sampleRate * 2);
    const stoot = ac.createBuffer(2, lang, ac.sampleRate);
    for (let k = 0; k < 2; k++) {
      const d = stoot.getChannelData(k);
      for (let i = 0; i < lang; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / lang, 3) * 0.5;
    }
    const galm = ac.createConvolver();
    galm.buffer = stoot;
    galmIn.connect(galm);
    galm.connect(gain(0.5, meester));
  }
  const echoIn = gain(1);
  {
    const echo = ac.createDelay(1);
    echo.delayTime.value = 0.27;
    const terug = gain(0.35);
    echoIn.connect(echo);
    echo.connect(meester);
    echo.connect(terug);
    terug.connect(echo);
  }

  // De uitgang voor één geluidje: ergens links of rechts, met galm en echo.
  function hoek(galm = 0.2, echo = 0, kant = tussenin(-0.7, 0.7)) {
    const g = gain(sterkte);
    let naar = meester;
    if (ac.createStereoPanner) {
      naar = ac.createStereoPanner();
      naar.pan.value = kant;
      naar.connect(meester);
    }
    g.connect(naar);
    if (galm) g.connect(gain(galm, galmIn));
    if (echo) g.connect(gain(echo, echoIn));
    return g;
  }

  // Eén piepje: een toon die van hoogte verschuift en wegsterft.
  function piep(naarUit, t, van, naar, duur, volume, soort = 'sine', aanzet = 0.008) {
    const o = ac.createOscillator();
    o.type = soort;
    o.frequency.setValueAtTime(van, t);
    o.frequency.exponentialRampToValueAtTime(naar, t + duur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(volume, t + aanzet);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
    o.connect(g);
    g.connect(naarUit);
    o.start(t);
    o.stop(t + duur + 0.02);
  }

  // Trapjes in de toonhoogte: dat klinkt lekker als een spelcomputer.
  function trapjes(naarUit, t, hoogtes, stap, volume, soort = 'square') {
    const o = ac.createOscillator();
    o.type = soort;
    hoogtes.forEach((f, i) => o.frequency.setValueAtTime(f, t + i * stap));
    const eind = t + hoogtes.length * stap;
    const dof = ac.createBiquadFilter();
    dof.type = 'lowpass';
    dof.frequency.value = 3500;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.006);
    g.gain.setValueAtTime(volume, eind - 0.015);
    g.gain.linearRampToValueAtTime(0.0001, eind);
    o.connect(dof);
    dof.connect(g);
    g.connect(naarUit);
    o.start(t);
    o.stop(eind + 0.02);
  }

  // Ruis door een filter dat van hoogte verschuift.
  function ruis(naarUit, t, duur, van, naar, volume, scherpte = 1, aanzet = duur * 0.3, soort = 'bandpass') {
    const bron = ac.createBufferSource();
    bron.buffer = ruisBuffer;
    bron.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = soort;
    filter.Q.value = scherpte;
    filter.frequency.setValueAtTime(van, t);
    filter.frequency.linearRampToValueAtTime(naar, t + duur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume, t + aanzet);
    g.gain.linearRampToValueAtTime(0, t + duur);
    bron.connect(filter);
    filter.connect(g);
    g.connect(naarUit);
    bron.start(t, Math.random() * 2);
    bron.stop(t + duur + 0.02);
  }

  const GELUIDEN = {
    // ── het bos ──
    tjilp(t) {
      const u = hoek(0.25), f = tussenin(2300, 3500);
      for (let i = aantal(2, 5) - 1; i >= 0; i--) piep(u, t + i * 0.09, f, f * tussenin(1.2, 1.5), 0.065, 0.085);
    },
    fluitje(t) {
      const u = hoek(0.35), f = tussenin(1500, 2100);
      piep(u, t, f, f * 1.5, 0.16, 0.08);
      piep(u, t + 0.2, f * 1.5, f * 1.1, 0.3, 0.08);
    },
    triller(t) {
      const f = tussenin(1900, 2700);
      trapjes(hoek(0.2), t, Array.from({ length: 12 }, (_, i) => (i % 2 ? f * 1.19 : f)), 0.035, 0.022);
    },
    koekoek(t) {
      const u = hoek(0.6, 0.2);
      piep(u, t, 700, 690, 0.22, 0.1, 'triangle', 0.03);
      piep(u, t + 0.32, 560, 545, 0.36, 0.1, 'triangle', 0.03);
    },
    specht(t) {
      const u = hoek(0.4);
      for (let i = 0; i < 9; i++) ruis(u, t + i * 0.055, 0.035, 1100, 900, 0.3 * (1 - i * 0.08), 5, 0.002);
    },
    bij(t) {
      const u = hoek(0.1);
      for (const f of [182, 189]) piep(u, t, f, f * 1.12, 1.6, 0.012, 'sawtooth', 0.7);
    },
    kikker(t) {
      const u = hoek(0.25);
      for (const d of [0, 0.18]) trapjes(u, t + d, [190, 250, 180, 240, 170, 220], 0.02, 0.04);
    },
    ritsel(t) { ruis(hoek(0.1), t, tussenin(0.5, 1), tussenin(2800, 4200), tussenin(1500, 2500), 0.07, 0.7); },
    krekel(t) {
      const u = hoek(0.1), f = tussenin(4100, 4700);
      for (let k = 0; k < 3; k++) {
        for (let i = 0; i < 4; i++) piep(u, t + k * 0.21 + i * 0.028, f, f, 0.022, 0.028, 'sine', 0.004);
      }
    },
    uil(t) {
      const u = hoek(0.7, 0.2), f = tussenin(390, 430);
      piep(u, t, f, f * 0.95, 0.38, 0.13, 'sine', 0.08);
      piep(u, t + 0.55, f * 0.98, f * 0.9, 0.7, 0.13, 'sine', 0.1);
    },

    // ── de grot ──
    druppel(t) {
      const f = tussenin(700, 1600);
      piep(hoek(0.7, 0.4), t, f, f * 1.9, 0.08, 0.14, 'sine', 0.003);
    },
    kristal(t) {
      const u = hoek(0.9, 0.3), f = tussenin(1300, 2600);
      piep(u, t, f, f, 1.5, 0.05, 'sine', 0.004);
      piep(u, t, f * 2.76, f * 2.76, 0.8, 0.016, 'sine', 0.004);
    },
    steentje(t) {
      const u = hoek(0.8, 0.3);
      for (let i = 0, d = 0; i < 4; i++) {
        ruis(u, t + d, 0.035, tussenin(900, 2200), 800, 0.3, 4, 0.002);
        d += 0.13 * Math.pow(0.7, i);
      }
    },
    woep(t) {
      const f = tussenin(120, 170);
      piep(hoek(0.8, 0.35), t, f, f * 2.2, 0.55, 0.08, 'sine', 0.12);
    },
    vleermuis(t) {
      const u = hoek(0.5), f = tussenin(3600, 5000);
      for (let i = 0; i < 3; i++) piep(u, t + i * 0.075, f, f * 0.6, 0.05, 0.04, 'triangle');
    },

    // ── de lucht ──
    twinkel(t) {
      const u = hoek(0.6, 0.35);
      for (let i = aantal(3, 6) - 1; i >= 0; i--) {
        const f = tussenin(2200, 4600);
        piep(u, t + i * tussenin(0.06, 0.09), f, f, 0.14, 0.035, 'sine', 0.003);
      }
    },
    meeuw(t) {
      const u = hoek(0.6, 0.35), f = tussenin(1100, 1500);
      piep(u, t, f * 1.15, f * 0.8, 0.32, 0.06, 'triangle', 0.05);
      piep(u, t + 0.38, f * 1.1, f * 0.75, 0.26, 0.04, 'triangle', 0.04);
    },
    zoef(t) { ruis(hoek(0.3), t, 1.5, tussenin(300, 600), tussenin(1800, 2800), 0.09, 1.6, 0.8); },
    vallendeSter(t) { piep(hoek(0.6, 0.4), t, tussenin(2600, 3400), tussenin(500, 800), 0.75, 0.04, 'triangle', 0.05); },

    // ── onder water ──
    bubbels(t) {
      const u = hoek(0.4, 0.2);
      for (let i = 0, n = aantal(3, 8), d = 0; i < n; i++) {
        const f = tussenin(250, 550) + i * 40;
        piep(u, t + d, f, f * 2.2, 0.075, 0.09);
        d += tussenin(0.05, 0.12);
      }
    },
    walvis(t) {
      const u = hoek(0.9, 0.3);
      piep(u, t, tussenin(170, 210), tussenin(300, 360), 1.3, 0.09, 'sine', 0.5);
      piep(u, t + 1.35, 320, 140, 1.6, 0.075, 'sine', 0.4);
    },

    // ── de sneeuw ──
    ijs(t) {
      const u = hoek(0.8, 0.4), f = tussenin(3000, 4800);
      piep(u, t, f, f, 0.55, 0.03, 'sine', 0.002);
      piep(u, t + 0.09, f * 1.31, f * 1.31, 0.65, 0.022, 'sine', 0.002);
    },
    kraak(t) {
      const u = hoek(0.05);
      for (let i = 0; i < 3; i++) ruis(u, t + i * 0.26, 0.13, tussenin(1400, 2200), 700, 0.09, 0.8, 0.02);
    },

    // ── feest en modeshow ──
    joepie(t) {
      const f = tussenin(480, 680);
      trapjes(hoek(0.3, 0.25), t, [f, f * 1.26, f * 1.5, f * 2, f * 2.4], 0.045, 0.028);
    },
    vuurpijl(t) {
      const u = hoek(0.6, 0.2);
      piep(u, t, 600, 2200, 0.7, 0.035, 'sine', 0.2);
      ruis(u, t + 0.75, 0.55, 1800, 300, 0.22, 0.7, 0.005);
      for (let i = 0; i < 10; i++) ruis(u, t + tussenin(0.9, 1.5), 0.025, tussenin(3000, 7000), 2000, 0.12, 3, 0.002);
    },
    confetti(t) {
      const u = hoek(0.2);
      for (let i = 0; i < 14; i++) ruis(u, t + tussenin(0, 0.7), 0.022, tussenin(2500, 6000), 2000, 0.1, 3, 0.002);
    },
    klik(t) {
      const u = hoek(0.2);
      ruis(u, t, 0.022, 3500, 3000, 0.28, 2, 0.001);
      ruis(u, t + 0.075, 0.035, 2000, 1500, 0.2, 2, 0.001);
    },
    applaus(t) {
      const u = hoek(0.4, 0, 0);
      for (let i = 0; i < 60; i++) {
        const w = Math.random();
        ruis(u, t + w * 1.7, 0.022, tussenin(900, 2600), 900, 0.09 * Math.sin(Math.PI * (0.1 + w * 0.8)), 1.5, 0.002);
      }
    },
    ooh(t) {
      const u = hoek(0.6);
      const klinker = ac.createBiquadFilter();
      klinker.type = 'bandpass';
      klinker.frequency.value = 550;
      klinker.Q.value = 4;
      klinker.connect(u);
      for (const f of [230, 292]) {
        piep(klinker, t, f, f * 1.25, 0.45, 0.07, 'sawtooth', 0.15);
        piep(klinker, t + 0.4, f * 1.25, f * 0.95, 0.5, 0.06, 'sawtooth', 0.08);
      }
    },
  };

  const plaats = (naam) => PLEKKEN[naam] || PLEKKEN.heuvel;

  return {
    duur: () => TEL,

    // Kijk op tijdstip t wat er op deze plek klinkt; n telt vanaf binnenkomst.
    stap(naam, n, t) {
      const p = plaats(naam);
      sterkte = p.sterkte ?? 1;
      // Elke twee seconden een nieuwe vlaag van vier: zo vloeien ze in elkaar over.
      if (n % 8 === 0) {
        for (const [soort, laag, hoog, volume, scherpte = 0.7] of p.bed) {
          ruis(meester, t, 16 * TEL, tussenin(laag, hoog), tussenin(laag, hoog), volume * sterkte, scherpte, 8 * TEL, soort);
        }
      }
      p.geluiden.forEach(([geluid, om], i) => {
        if (n === 0 && i < 2) GELUIDEN[geluid](t + 0.15 + i * 0.6);
        else if (n > 4 && Math.random() < TEL / om) GELUIDEN[geluid](t + tussenin(0, TEL));
      });
    },
  };
}

// ───────────────────────── Het trailerdeuntje ─────────────────────────
// Alleen in de trailer zit een echt wijsje: een huppelend speelgoedliedje in C,
// dat doorloopt en per beeld voller wordt, met een slotje bij de titel.
// Per maat acht noten (MIDI): 0 is rust, -1 houdt de vorige noot aan.

const DEUN_WIJS = [
  [76, 79, 84, -1, 83, 79, 81, -1], [76, -1, 72, 76, 81, -1, 79, -1],
  [77, 81, 84, -1, 81, 77, 81, -1], [79, -1, 74, 79, 83, -1, 86, -1],
  [88, -1, 86, 84, 79, -1, 84, -1], [84, -1, 83, 81, 76, -1, 81, -1],
  [81, 79, 77, 81, 84, -1, 86, -1], [83, -1, 79, 83, 86, -1, -1, 0],
];
const DEUN_C = [48, 52, 55], DEUN_AM = [45, 48, 52], DEUN_F = [41, 45, 48], DEUN_G = [43, 47, 50];
const DEUN_AKKOORD = [DEUN_C, DEUN_AM, DEUN_F, DEUN_G];
const DEUN_SLOT = [
  [72, 76, 79, 84, -1, -1, -1, -1], [88, -1, 86, 84, 86, -1, 88, -1],
  [89, -1, 88, 86, 83, -1, 86, -1], [84, -1, -1, -1, -1, -1, -1, -1],
];
const DEUN_SLOT_AKKOORD = [DEUN_C, DEUN_C, DEUN_F, DEUN_C];
const DEUN_TEL = 60 / 126 / 2;   // een achtste bij 126 tellen per minuut

function maakDeuntje(ac, uit) {
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const ruisBuffer = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  {
    const d = ruisBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function omhulsel(t, duur, volume, aanzet, hou) {
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(volume, t + aanzet);
    g.gain.linearRampToValueAtTime(volume * hou, t + Math.max(aanzet + 0.01, duur * 0.6));
    g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
    g.connect(uit);
    return g;
  }

  function toon(t, noot, duur, volume, soort = 'square', { aanzet = 0.008, hou = 0.7, dof = 3200, naar } = {}) {
    const o = ac.createOscillator();
    o.type = soort;
    o.frequency.setValueAtTime(typeof noot === 'number' ? hz(noot) : noot.hz, t);
    if (naar) o.frequency.exponentialRampToValueAtTime(naar, t + duur);
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = dof;
    o.connect(f);
    f.connect(omhulsel(t, duur, volume, aanzet, hou));
    o.start(t);
    o.stop(t + duur + 0.02);
  }

  function ruis(t, duur, hoogte, soort, volume) {
    const bron = ac.createBufferSource();
    bron.buffer = ruisBuffer;
    const f = ac.createBiquadFilter();
    f.type = soort;
    f.frequency.value = hoogte;
    bron.connect(f);
    f.connect(omhulsel(t, duur, volume, 0.002, 0.4));
    bron.start(t, Math.random() * 0.5);
    bron.stop(t + duur + 0.02);
  }

  // Een speeldoosbelletje.
  const bel = (t, noot, volume) => {
    toon(t, noot, 0.9, volume, 'sine', { aanzet: 0.004, hou: 0.25, dof: 9000 });
    toon(t, noot + 12, 0.45, volume * 0.3, 'sine', { aanzet: 0.004, hou: 0.2, dof: 9000 });
  };
  const bas = (t, noot, tellen) => toon(t, noot, DEUN_TEL * tellen * 0.95, 0.3, 'triangle', { dof: 900 });
  const trom = (t) => toon(t, { hz: 150 }, 0.16, 0.45, 'sine', { naar: 45, aanzet: 0.003, hou: 0.6 });
  const klap = (t) => ruis(t, 0.1, 1700, 'bandpass', 0.22);
  const tik = (t, volume = 0.07) => ruis(t, 0.035, 7500, 'highpass', volume);
  const zacht = (t, akkoord) => {
    for (const n of akkoord) toon(t, n + 12, DEUN_TEL * 8, 0.045, 'triangle', { aanzet: 0.25, hou: 0.8, dof: 1800 });
  };

  // Hoe lang klinkt de noot op plek i? Tel de streepjes erna mee.
  const lengte = (maat, i) => {
    let n = 1;
    while (maat[i + n] === -1) n++;
    return n * DEUN_TEL;
  };

  return {
    tel: DEUN_TEL,

    // deel: welk beeld (droom, op, thema, mode, reis, slot); n: de hoeveelste achtste.
    speel(deel, n, t) {
      const slot = deel === 'slot';
      if (slot && n >= DEUN_SLOT.length * 8) return;
      const m = Math.floor(n / 8), i = n % 8;
      const maat = slot ? DEUN_SLOT[m] : DEUN_WIJS[m % DEUN_WIJS.length];
      const akkoord = slot ? DEUN_SLOT_AKKOORD[m] : DEUN_AKKOORD[m % DEUN_AKKOORD.length];
      const noot = maat[i];
      const duur = noot > 0 ? lengte(maat, i) : 0;

      if (slot) {
        if (noot > 0) {
          toon(t, noot, m === 3 ? 2.6 : duur * 0.95, 0.13, 'square');
          bel(t, noot + (m === 3 ? 12 : 0), 0.12);
        }
        if (i === 0) {
          zacht(t, akkoord);
          bas(t, akkoord[0], m === 3 ? 8 : 4);
          trom(t);
          klap(t);
        }
        if (m === 3) { if (i < 6) bel(t, [72, 76, 79, 84, 88, 91][i] + 12, 0.07); return; }
        if (i === 4) { bas(t, akkoord[2], 4); trom(t); }
        if (m > 0 && i % 2 === 1) tik(t);
        return;
      }

      if (i === 0 && (deel === 'droom' || deel === 'op')) zacht(t, akkoord);
      if (noot > 0) {
        if (deel === 'droom') bel(t, noot, 0.13);
        else if (deel === 'op') { bel(t, noot, 0.12); toon(t, noot - 12, duur * 0.95, 0.11, 'triangle'); }
        else if (deel === 'mode') toon(t, noot - 12, duur * 0.7, 0.14, 'sawtooth', { dof: 2200 });
        else toon(t, noot, duur * 0.9, 0.11, 'square');
        if (deel === 'reis') bel(t, noot + 12, 0.05);
      }
      if (deel === 'op' && i === 0) bas(t, akkoord[0], 8);
      if (deel === 'thema' || deel === 'reis') {
        if (i === 0) { bas(t, akkoord[0], 3); trom(t); }
        if (i === 4) { bas(t, akkoord[2], 3); trom(t); }
        if (i === 2 || i === 6) klap(t);
        if (i % 2 === 1) {
          tik(t);
          for (const k of akkoord) toon(t, k + 12, 0.11, 0.035, 'triangle', { hou: 0.4 });
        }
        if (deel === 'reis') toon(t, akkoord[i % 3] + 24, DEUN_TEL * 0.8, 0.035, 'square', { hou: 0.5 });
      }
      if (deel === 'mode') {
        if (i % 2 === 0) bas(t, [akkoord[0], akkoord[1], akkoord[2], akkoord[2] + 2][i / 2], 1.8);
        if (i === 2 || i === 6) klap(t);
        tik(t, i % 2 ? 0.05 : 0.025);
      }
    },
  };
}
