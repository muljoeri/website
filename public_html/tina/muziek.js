'use strict';
// De muziek klinkt als een oude spelcomputer: blokgolven voor de wijsjes, een
// trapjesdriehoek als bas, ruis als drumstel en akkoorden die razendsnel langs
// hun noten lopen. Alles wordt ter plekke gemaakt met WebAudio en de wijsjes
// zijn van onszelf. maakBand() werkt ook in een OfflineAudioContext.

// naam: [basnoot, akkoordnoten]
const AKKOORDEN = {
  C: [36, [60, 64, 67, 71]], Cadd: [36, [60, 64, 67, 74]], Am: [45, [57, 60, 64, 67]],
  F: [41, [53, 57, 60, 64]], G: [43, [55, 59, 62, 64]], G7: [43, [55, 59, 62, 65]],
  Dm: [38, [57, 60, 62, 65]], Em: [40, [55, 59, 62, 64]], E: [40, [56, 59, 62, 64]], Bb: [46, [58, 62, 65, 69]],
  D: [38, [57, 62, 66, 69]],
};

// Een wijsje telt acht tikken per maat (de wals zes); 0 is stil.
// arp: hoe de akkoorden klinken ('tokkel', 'traag', 'wervel' of 'stoot').
const LIEDJES = {
  heuvel: {
    bpm: 100, maten: ['C', 'Am', 'F', 'G'], drums: 'groove', bas: 'huppel', arp: 'tokkel', stem: 'xylo',
    wijs: [76,0,79,0,81,79,0,76, 72,0,0,0,74,76,0,0, 77,0,81,0,84,81,0,77, 79,0,0,0,0,0,74,76,
      76,0,79,0,81,79,0,84, 81,0,0,0,79,76,0,0, 77,0,76,0,74,0,72,74, 74,0,79,0,0,0,0,0],
  },
  // Onder de grond: een trage grotgroove met holle stammen, druppels en een duimpiano.
  onder: {
    bpm: 76, maten: ['Em', 'C', 'Am', 'D'], sterkte: 0.85, stijl: 'grot', stem: 'kalimba',
    wijs: [76,0,0,71,0,74,0,0, 72,0,0,76,0,0,74,72, 69,0,0,72,0,76,0,0, 74,0,0,0,69,0,71,0,
      76,0,79,0,0,76,0,74, 76,0,0,0,72,0,67,0, 69,0,72,0,76,0,81,0, 78,0,0,74,0,0,0,0],
  },
  // In de lucht: een zwevende wals met harp, wind en een zingende toon.
  lucht: {
    bpm: 102, per: 12, maten: ['F', 'C', 'Dm', 'Bb', 'F', 'C', 'Bb', 'C'], stijl: 'wals', stem: 'zaag',
    wijs: [81,0,0,0,84,0, 79,0,0,0,0,0, 77,0,0,0,81,0, 86,0,0,0,0,0,
      84,0,0,81,0,0, 88,0,0,0,86,84, 82,0,0,0,86,0, 84,0,0,0,0,0],
  },
  water: {
    bpm: 76, maten: ['C', 'Bb', 'C', 'Bb'], sterkte: 0.8, drums: 'hartslag', bas: 'lang', arp: 'traag', stem: 'marimba',
    wijs: [79,0,0,0,83,0,0,0, 77,0,0,0,81,0,74,0, 76,0,0,79,0,0,84,0, 82,0,0,0,0,0,0,0],
  },
  sneeuw: {
    bpm: 90, maten: ['C', 'Am', 'Dm', 'G'], drums: 'schud', bas: 'rustig', arp: 'tokkel', stem: 'klok',
    wijs: [84,0,79,0,76,0,79,0, 81,0,0,0,76,0,0,0, 77,0,81,0,86,0,81,0, 83,0,0,0,79,0,0,0],
  },
  feest: {
    bpm: 114, maten: ['F', 'G', 'Em', 'Am'], drums: 'disco', bas: 'disco', arp: 'wervel', stem: 'xylo', tikjes: true,
    wijs: [81,81,0,84,0,81,0,0, 83,83,0,86,0,83,0,0, 79,0,83,0,88,0,86,83, 84,0,81,0,0,0,0,0,
      81,81,0,84,0,89,0,0, 86,86,0,83,0,86,0,0, 88,0,86,0,83,0,79,0, 81,0,0,0,0,0,0,0],
  },
  mode: {
    bpm: 108, maten: ['Dm', 'G7', 'C', 'Am'], drums: 'groove', bas: 'funk', arp: 'stoot', stem: 'fluit',
    wijs: [74,0,77,0,0,76,74,0, 79,0,0,0,74,0,71,0, 72,0,76,0,0,79,76,0, 81,0,0,0,0,0,0,0,
      81,0,77,0,74,0,77,0, 79,0,83,0,86,0,0,0, 84,0,79,0,76,0,72,0, 69,0,0,0,0,0,0,0],
  },
  // De trailer: eerst een klimmend arpeggio, dan trommels die aanzwellen.
  film1: {
    bpm: 92, maten: ['Am', 'F', 'C', 'G'], stijl: 'film', kracht: 1, stem: 'fluit', geenRust: true,
    wijs: [81,0,0,0,0,0,0,0, 84,0,0,0,0,0,0,0, 88,0,0,0,86,0,84,0, 83,0,0,0,0,0,0,0],
  },
  film2: {
    bpm: 100, maten: ['Am', 'F', 'C', 'G'], stijl: 'film', kracht: 2, stem: 'fluit', geenRust: true,
    wijs: [76,0,81,0,84,0,83,0, 81,0,0,0,84,0,0,0, 79,0,84,0,88,0,86,0, 86,0,0,0,0,0,0,0],
  },
  film3: {
    bpm: 112, maten: ['F', 'G', 'C', 'Am'], stijl: 'film', kracht: 3, stem: 'zaag', geenRust: true,
    wijs: [84,0,84,86,88,0,0,0, 86,0,86,88,91,0,0,0, 88,0,91,0,96,0,0,0, 93,0,0,0,0,0,0,0],
  },
  slaap: {
    bpm: 64, maten: ['F', 'Bb', 'Dm', 'Cadd'], sterkte: 0.55, drums: null, bas: 'lang', arp: 'traag', stem: 'zacht', geenRust: true,
    wijs: [81,0,0,0,84,0,0,0, 82,0,0,0,81,0,77,0, 81,0,0,0,77,0,74,0, 76,0,0,0,0,0,0,0],
  },
};

// Per tel van zestien: waar de trommels en de bas vallen.
const DRUMS = {
  groove: { boem: [0, 7, 10], klap: [4, 12], tik: [0, 2, 4, 6, 8, 10, 12, 14] },
  disco: { boem: [0, 4, 8, 12], klap: [4, 12], tik: [2, 6, 10, 14] },
  hartslag: { boem: [0, 3], schud: [8] },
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

// ── De golfvormen van de spelcomputer ──

const golfKluis = new WeakMap();

// 'p12', 'p25' en 'p50' zijn blokgolven (deel van de tijd aan); 'driehoek'
// loopt in zestien treden op en neer.
function chipGolf(ac, soort) {
  let golven = golfKluis.get(ac);
  if (!golven) golfKluis.set(ac, golven = {});
  if (golven[soort]) return golven[soort];
  const aantal = 40;
  const cos = new Float32Array(aantal);
  const sin = new Float32Array(aantal);
  if (soort === 'driehoek') {
    const punten = 256;
    for (let i = 0; i < punten; i++) {
      const trede = Math.floor((i / punten) * 32);
      const hoog = (trede < 16 ? trede : 31 - trede) / 7.5 - 1;
      for (let n = 1; n < aantal; n++) {
        cos[n] += (hoog * Math.cos((2 * Math.PI * n * i) / punten) * 2) / punten;
        sin[n] += (hoog * Math.sin((2 * Math.PI * n * i) / punten) * 2) / punten;
      }
    }
  } else {
    const deel = { p12: 0.125, p25: 0.25, p50: 0.5 }[soort];
    for (let n = 1; n < aantal; n++) {
      cos[n] = (2 / (n * Math.PI)) * Math.sin(2 * Math.PI * n * deel);
      sin[n] = (2 / (n * Math.PI)) * (1 - Math.cos(2 * Math.PI * n * deel));
    }
  }
  return (golven[soort] = ac.createPeriodicWave(cos, sin));
}

// De ruisgenerator van toen: een schuifregister. 'kort' klinkt metalig.
function chipRuis(ac, kort) {
  const buffer = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = buffer.getChannelData(0);
  const houd = Math.max(1, Math.round(ac.sampleRate / 16000));
  let register = 1;
  let nu = 1;
  for (let i = 0; i < d.length; i++) {
    if (i % houd === 0) {
      const bit = (register ^ (register >> (kort ? 6 : 1))) & 1;
      register = (register >> 1) | (bit << 14);
      nu = register & 1 ? 1 : -1;
    }
    d[i] = nu;
  }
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

  // Alles gaat door een zacht filter, zodat het niet schel wordt voor kleine oren.
  const meester = gain(0.72, uit);
  const chip = filter('lowpass', 6800, 0.5, meester);
  let sterkte = 1;   // rustige liedjes spelen zachter
  // Een korte echo voor de wijsjes.
  const echoIn = gain(1);
  {
    const vertraging = ac.createDelay(1);
    vertraging.delayTime.value = 0.3;
    const terug = gain(0.28);
    const dof = filter('lowpass', 2600, 0.5, meester);
    echoIn.connect(vertraging);
    vertraging.connect(dof);
    vertraging.connect(terug);
    terug.connect(vertraging);
  }
  // Het trillen van lange tonen.
  const trilling = ac.createOscillator();
  trilling.frequency.value = 6;
  trilling.start(0);

  const RUIS = { lang: chipRuis(ac, false), kort: chipRuis(ac, true) };

  // Volume in treden: eerst vasthouden, dan trapsgewijs weg.
  function envelop(g, t, duur, volume, vast, treden = 6) {
    g.gain.setValueAtTime(volume, t);
    const los = duur * vast;
    for (let i = 0; i < treden; i++) g.gain.setValueAtTime(volume * (1 - (i + 1) / (treden + 1)), t + los + ((duur - los) * i) / treden);
    g.gain.setValueAtTime(0, t + duur);
  }

  function osc(golf, f, t, duur, volume, o = {}) {
    const x = ac.createOscillator();
    x.setPeriodicWave(chipGolf(ac, golf));
    x.frequency.setValueAtTime(f, t);
    const g = ac.createGain();
    envelop(g, t, duur, volume * sterkte, o.vast ?? 0.4);
    x.connect(g);
    g.connect(chip);
    if (o.echo) {
      const stuur = gain(o.echo, echoIn);
      g.connect(stuur);
    }
    if (o.trilling) {
      // Pas na een tel begint de toon te trillen.
      const diep = gain(0);
      diep.gain.setValueAtTime(o.trilling, t + 0.18);
      trilling.connect(diep);
      diep.connect(x.detune);
      x.onended = () => { trilling.disconnect(diep); diep.disconnect(); };
    }
    x.start(t);
    x.stop(t + duur + 0.02);
    return x;
  }

  // Een akkoord op een stem: razendsnel langs de noten.
  function wervel(noten, t, duur, volume, golf = 'p12') {
    const x = osc(golf, hz(noten[0]), t, duur, volume, { vast: 0.8 });
    for (let i = 1, w = 0.045; w < duur; i++, w += 0.045) x.frequency.setValueAtTime(hz(noten[i % noten.length]), t + w);
  }

  function ruis(t, duur, tempo, volume, soort = 'lang') {
    const bron = ac.createBufferSource();
    bron.buffer = RUIS[soort];
    bron.loop = true;
    bron.playbackRate.value = tempo;
    const g = ac.createGain();
    envelop(g, t, duur, volume * sterkte, 0.1, 5);
    bron.connect(g);
    g.connect(chip);
    bron.start(t, (t * 0.37) % 0.6);
    bron.stop(t + duur + 0.02);
  }

  function boem(t, hard) {
    const x = osc('driehoek', 210, t, 0.15, 0.34 * hard, { vast: 0.45 });
    x.frequency.exponentialRampToValueAtTime(46, t + 0.12);
    ruis(t, 0.02, 0.5, 0.04 * hard);
  }
  const klap = (t) => ruis(t, 0.13, 0.5, 0.085);
  const tik = (t, volume) => ruis(t, 0.035, 1.7, volume);

  function bas(n, t, duur) {
    osc('driehoek', hz(n + 12), t, duur, 0.19, { vast: 0.75 });
  }

  // Ruiswind die aanzwelt en weer gaat liggen.
  function wind(t, duur) {
    const bron = ac.createBufferSource();
    bron.buffer = RUIS.lang;
    bron.loop = true;
    bron.playbackRate.setValueAtTime(0.12, t);
    bron.playbackRate.linearRampToValueAtTime(0.34, t + duur * 0.5);
    bron.playbackRate.linearRampToValueAtTime(0.1, t + duur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.018 * sterkte, t + duur * 0.45);
    g.gain.linearRampToValueAtTime(0.0001, t + duur);
    bron.connect(g);
    g.connect(chip);
    bron.start(t);
    bron.stop(t + duur + 0.02);
  }

  // Een holle boomstam: een blokje dat snel zakt.
  function stam(n, t, volume) {
    const x = osc('p50', hz(n) * 1.6, t, 0.13, volume, { vast: 0.2, echo: 0.3 });
    x.frequency.exponentialRampToValueAtTime(hz(n), t + 0.05);
  }

  // Een druppel in een grote ruimte.
  function druppel(t, f) {
    const x = osc('p50', f, t, 0.07, 0.035, { vast: 0.5, echo: 1 });
    x.frequency.exponentialRampToValueAtTime(f * 2.1, t + 0.06);
  }

  function grot(n, t, tel, inMaat, maat, grond, noten) {
    // Een diepe brom die twee maten blijft liggen.
    if (inMaat === 0 && maat % 2 === 0) osc('driehoek', hz(grond + 12), t, tel * 31, 0.09, { vast: 0.7 });
    // Het akkoord druppelt langzaam langs.
    if (inMaat % 4 === 2) osc('p12', hz(noten[((inMaat - 2) / 4) % 4]), t, tel * 3, 0.035, { vast: 0.15, echo: 0.8 });
    if (inMaat === 0 || inMaat === 10) boem(t, inMaat ? 0.55 : 0.75);
    const stammen = { 3: 24, 6: 31, 11: 24, 14: 27 };
    if (stammen[inMaat] !== undefined) stam(grond + stammen[inMaat], t, inMaat === 6 ? 0.06 : 0.045);
    if (inMaat === 4 || inMaat === 12) ruis(t, 0.04, 2.2, 0.06, 'kort');
    if (inMaat % 2 === 0 && inMaat % 4 !== 0) tik(t, 0.014);
    if ((n * 7) % 37 === 5) druppel(t, 700 + ((n * 131) % 600));
    if (inMaat === 0 || inMaat === 7) bas(grond + (inMaat ? 7 : 0), t, tel * (inMaat ? 4 : 5));
  }

  function wals(n, t, tel, inMaat, maat, grond, noten) {
    if (inMaat === 0) {
      wervel(noten, t, tel * 11.5, 0.016, 'p50');
      bas(grond, t, tel * 9);
      boem(t, 0.3);
      if (maat % 2 === 0) wind(t, tel * 24);
    }
    // De harp loopt op en neer door het akkoord.
    if (inMaat % 2 === 0) osc('p25', hz(noten[[0, 1, 2, 3, 2, 1][inMaat / 2]] + 12), t, tel * 3, 0.035, { vast: 0.12, echo: 0.5 });
    if (inMaat === 4 || inMaat === 8) tik(t, 0.018);
    if (inMaat === 10 && maat % 4 === 3) for (const [i, h] of [0, 4, 7, 12].entries()) osc('p12', hz(84 + h), t + i * 0.07, 0.2, 0.025, { echo: 0.8 });
  }

  function film(n, t, tel, inMaat, maat, grond, noten, kracht) {
    if (inMaat === 0) {
      osc('driehoek', hz(grond + 12), t, tel * 15.5, 0.16, { vast: 0.8 });
      wervel(noten, t, tel * 15.5, 0.012 + kracht * 0.006);
      if (kracht === 3) ruis(t, 0.8, 0.9, 0.05);   // bekken
    }
    // Een klimmend arpeggio: eerst rustig, dan dubbel zo snel.
    if (kracht > 1 || inMaat % 2 === 0) {
      const i = kracht > 1 ? inMaat : inMaat / 2;
      const nn = noten[i % 4] + (inMaat >= 8 ? 24 : 12);
      osc('p25', hz(nn), t, kracht > 1 ? tel * 1.2 : tel * 2.4, kracht > 1 ? 0.035 : 0.06, { vast: 0.25, echo: 0.4 });
    }
    if (kracht === 1) {
      if (inMaat === 0 || inMaat === 8) boem(t, 0.6);
      return;
    }
    // Grote trommels en een drijvende bas.
    const slagen = kracht === 2 ? [0, 6, 8, 14] : [0, 3, 6, 8, 11, 14];
    if (slagen.includes(inMaat)) boem(t, inMaat === 0 ? 1 : 0.75);
    if (inMaat % 2 === 0) osc('p50', hz(grond + (inMaat % 8 === 6 ? 31 : 24)), t, tel * 1.3, 0.03, { vast: 0.6 });
    if (kracht === 3) {
      if (inMaat === 4 || inMaat === 12) klap(t);
      if (inMaat >= 12 && maat % 2 === 1) ruis(t, 0.05, 0.6, 0.06);   // roffel
      if (inMaat === 0 || inMaat === 6 || inMaat === 10) for (const nn of noten.slice(0, 3)) osc('p50', hz(nn + 12), t, tel * 2.5, 0.022, { vast: 0.5 });   // trompetjes
    }
  }

  // Hoe de wijsjes klinken. lang: vaste lengte voor een kort tikje.
  const STEMMEN = {
    xylo: { golf: 'p25', volume: 0.075, vast: 0.3, lang: 0.3, echo: 0.3 },
    kalimba: { golf: 'p12', volume: 0.09, vast: 0.2, lang: 0.4, echo: 0.6 },
    marimba: { golf: 'p50', volume: 0.055, vast: 0.25, lang: 0.35, echo: 0.3 },
    klok: { golf: 'p12', volume: 0.075, vast: 0.1, lang: 0.9, echo: 0.5 },
    fluit: { golf: 'p25', volume: 0.065, vast: 0.75, trilling: 18, echo: 0.25 },
    zaag: { golf: 'p50', volume: 0.05, vast: 0.8, trilling: 30, glij: true, echo: 0.35 },
    zacht: { golf: 'driehoek', volume: 0.14, vast: 0.6, trilling: 10, echo: 0.3 },
  };
  let vorige = 81;

  function zing(naam, n, t, duur) {
    const st = STEMMEN[naam];
    const x = osc(st.golf, hz(n), t, st.lang || duur, st.volume, st);
    if (st.glij) {
      // Glijdt van de ene toon naar de volgende.
      x.frequency.setValueAtTime(hz(vorige), t);
      x.frequency.exponentialRampToValueAtTime(hz(n), t + 0.12);
      vorige = n;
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
      const per = l.per || 16;
      const inMaat = n % per;
      const maat = Math.floor(n / per);
      const [grond, noten] = AKKOORDEN[l.maten[maat % l.maten.length]];
      sterkte = l.sterkte ?? 1;

      if (l.stijl) ({ grot, wals, film })[l.stijl](n, t, tel, inMaat, maat, grond, noten, l.kracht);
      else if (l.arp === 'tokkel' && inMaat % 2 === 0) osc('p12', hz(noten[(inMaat / 2) % 4]), t, tel * 1.6, 0.032, { vast: 0.25 });
      else if (l.arp === 'traag' && inMaat % 4 === 0) osc('p12', hz(noten[(inMaat / 4) % 4]), t, tel * 3.4, 0.03, { vast: 0.15, echo: 0.7 });
      else if (l.arp === 'wervel' && inMaat % 8 === 0) wervel(noten, t, tel * 7, 0.022);
      else if (l.arp === 'stoot' && inMaat % 4 === 2) wervel(noten, t, tel * 1.2, 0.035, 'p25');
      if (l.tikjes && inMaat % 4 === 2) osc('p50', hz(noten[3] + 12), t, 0.07, 0.016);

      const d = !l.stijl && DRUMS[l.drums];
      if (d) {
        if (d.boem.includes(inMaat)) boem(t, inMaat === 0 ? 1 : 0.75);
        if (d.klap?.includes(inMaat)) klap(t);
        if (d.rand?.includes(inMaat)) ruis(t, 0.05, 2.2, 0.05, 'kort');
        if (d.tik?.includes(inMaat)) tik(t, inMaat % 4 === 2 ? 0.035 : 0.018);
        if (d.schud?.includes(inMaat)) ruis(t, 0.07, 1.2, inMaat % 4 === 2 ? 0.025 : 0.014);
      }
      for (const [wanneer, hoger, lang] of BASSEN[l.bas] || []) {
        if (wanneer === inMaat) bas(grond + hoger, t, tel * lang * 0.9);
      }

      // Het wijsje: eerst gespeeld, dan op een andere stem, dan even alleen de band.
      if (melodie && n % 2 === 0) {
        const i = (n / 2) % l.wijs.length;
        const ronde = Math.floor(n / 2 / l.wijs.length) % (l.geenRust ? 1 : 3);
        const noot = l.wijs[i];
        if (noot && ronde < 2) {
          let vrij = 1;
          while (vrij < 6 && !l.wijs[(i + vrij) % l.wijs.length]) vrij++;
          const stem = ronde === 0 ? l.stem
            : { fluit: 'xylo', klok: 'marimba', kalimba: 'marimba', zaag: 'klok', zacht: 'zacht' }[l.stem] || 'fluit';
          zing(stem, noot, t, tel * 2 * Math.min(vrij, 4) * 0.92);
        }
      }
    },
  };
}
