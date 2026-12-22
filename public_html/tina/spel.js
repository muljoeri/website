'use strict';
// Het spel zelf: besturing, verhaal en wat er gebeurt.
// Gemaakt voor een kind van vier: niets kan misgaan, er is geen tijdsdruk,
// en elke knop doet iets leuks.

const $ = (id) => document.getElementById(id);
const doek = $('doek');
const ctx = doek.getContext('2d');

let B = 1280;                 // zichtbare breedte in spelpunten
let schaal = 1, randX = 0, randY = 0;

function pasAan() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth || 1280;
  const h = window.innerHeight || 720;
  doek.width = Math.round(w * dpr);
  doek.height = Math.round(h * dpr);
  B = klem(HOOG * (w / h), 960, 1680);
  schaal = Math.min(doek.width / B, doek.height / HOOG);
  randX = (doek.width - B * schaal) / 2;
  randY = (doek.height - HOOG * schaal) / 2;
}
window.addEventListener('resize', pasAan);
pasAan();

// ───────────────────────── Toestand ─────────────────────────

const toetsen = { links: false, rechts: false, omhoog: false, omlaag: false };
let s;

function nieuweToestand() {
  const x = 1800;
  return {
    t: 0,
    gestart: false,
    wereld: 'heuvel',
    tina: { x, y: WERELDEN.heuvel.vloer(x), vx: 0, vy: 0, richting: -1, opGrond: true, draai: null, loop: 0, zwaai: 0 },
    items: { doos: false, schoen: false, kroon: false },
    flits: { doos: 0, schoen: 0, kroon: 0 },
    wortels: 0,
    sterren: 0,
    lekkers: maakLekkers(),
    bloemen: [],
    bloemDoel: [],
    bloemOpen: 0,
    bloemOpenDoel: 0,
    wolken: {},
    wormBlij: 0,
    molWakker: false,
    maanWakker: false,
    kikkerSprong: 0,
    egelSprong: 0,
    vliegend: null,
    deeltjes: [],
    vlinders: [],
    timers: [],
    reis: null,
    ballonLift: 0,
    feest: null,
    dag: 0,
    cam: { x: klem(x - B / 2, 0, WERELDEN.heuvel.breed - B), y: -160 },
    stil: 0,
    laag: 0,
    gezegd: {},
    gelopen: 0,
    wegGeweest: false,
  };
}

const straks = (sec, doe) => s.timers.push({ sec, doe });
const alles = () => s.items.doos && s.items.schoen && s.items.kroon;
const bij = (x, marge) => Math.abs(s.tina.x - x) < marge;

// ───────────────────────── Vertellen ─────────────────────────

const SPREKERS = {
  tina: { naam: 'Tina', hoogte: 1.35 },
  mol: { naam: 'Mol', hoogte: 0.7 },
  maan: { naam: 'Meneer Maan', hoogte: 0.55 },
  egel: { naam: 'Egel', hoogte: 1.05 },
};

const wolkje = $('wolkje');
let rij = [];
let huidig = null;

function zeg(tekst, wie = 'tina') { rij.push({ tekst, wie }); }

// Iets belangrijks: kap af wat er nog stond.
function zegNu(tekst, wie = 'tina') {
  rij = [{ tekst, wie }];
  huidig = null;
  Geluid.stil();
}

function wisVerhaal() {
  rij = [];
  huidig = null;
  wolkje.classList.remove('zichtbaar');
  Geluid.stil();
}

function vertel(dt) {
  if (huidig) {
    huidig.t += dt;
    const lang = 1.6 + huidig.tekst.length * 0.055;
    const klaar = huidig.t > lang && !Geluid.praat();
    if (klaar || huidig.t > lang + 5) huidig = null;
    if (!huidig && !rij.length) wolkje.classList.remove('zichtbaar');
  }
  if (!huidig && rij.length) {
    huidig = { ...rij.shift(), t: 0 };
    const wie = SPREKERS[huidig.wie];
    $('spreker').textContent = wie.naam;
    $('tekst').textContent = huidig.tekst;
    wolkje.dataset.wie = huidig.wie;
    wolkje.classList.add('zichtbaar');
    Geluid.spreek(huidig.tekst, wie.hoogte);
  }
}

function opdracht() {
  const i = s.items;
  if (s.feest != null && s.wereld === 'heuvel') return 'Dans maar mee! Druk op de spatiebalk.';
  if (s.wereld === 'onder') {
    return i.schoen ? 'Klim bij de trap weer naar boven. Die is helemaal links.' : 'Loop naar rechts. Daar woont Mol.';
  }
  if (s.wereld === 'lucht') {
    return i.kroon ? 'Vlieg terug naar de luchtballon en druk op het pijltje naar beneden.' : 'Vlieg naar rechts, naar Meneer Maan.';
  }
  if (!i.doos) return 'Loop met het pijltje naar links, naar de grote toverbloem.';
  if (!i.schoen) return 'Mijn balletschoentjes liggen onder de grond. Loop naar rechts, naar het konijnenhol!';
  if (!i.kroon) return 'Mijn kroontje is hoog in de lucht. Ga naar de luchtballon!';
  return 'We hebben alles! Nu naar het dansfeest, bovenop de heuvel!';
}

function doel() {
  const i = s.items;
  if (s.feest != null) return null;
  if (s.wereld === 'onder') {
    if (s.molWakker && !i.schoen) return null;
    return i.schoen ? { x: PLEK.schacht, y: 450 } : { x: PLEK.mol + 40, y: 440 };
  }
  if (s.wereld === 'lucht') {
    if (s.maanWakker && !i.kroon) return null;
    return i.kroon ? { x: PLEK.luchtBallon, y: 480 } : { x: PLEK.maan.x, y: PLEK.maan.y };
  }
  const x = !i.doos ? PLEK.bloem : !i.schoen ? PLEK.hol : !i.kroon ? PLEK.ballon : PLEK.podium;
  return { x, y: WERELDEN.heuvel.vloer(x) - 210 };
}

// Een tip als Tina voor het eerst ergens in de buurt komt.
function tip(sleutel, voorwaarde, tekst) {
  if (voorwaarde && !s.gezegd[sleutel]) {
    s.gezegd[sleutel] = true;
    zegNu(tekst);
  }
}

// ───────────────────────── Deeltjes ─────────────────────────

const KLEUREN = ['#ff6fae', '#ffd23f', '#7fd8ff', '#b98cff', '#8ce67a', '#ff9a5c'];
const kies = (lijst) => lijst[Math.floor(Math.random() * lijst.length)];
const tussen = (a, b) => a + Math.random() * (b - a);

function deeltje(soort, x, y, o = {}) {
  if (s.deeltjes.length > 700) return;
  s.deeltjes.push({
    soort, x, y,
    vx: o.vx ?? tussen(-60, 60),
    vy: o.vy ?? tussen(-90, 20),
    g: o.g ?? 0,
    leven: o.leven ?? tussen(0.6, 1.2),
    oud: 0,
    r: o.r ?? tussen(4, 9),
    kleur: o.kleur || kies(KLEUREN),
    hoek: tussen(0, TAU),
    tekst: o.tekst,
    scherm: !!o.scherm,
  });
}

function spat(x, y, n, soort = 'fonkel', kracht = 200, o = {}) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU;
    const v = Math.random() * kracht;
    deeltje(soort, x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 120, ...o });
  }
}

function tekenDeeltjes(scherm) {
  for (const d of s.deeltjes) {
    if (d.scherm !== scherm) continue;
    const f = d.oud / d.leven;
    ctx.globalAlpha = klem((1 - f) * 2, 0, 1);
    if (d.soort === 'fonkel') fonkel(ctx, d.x, d.y, d.r * (1 - f * 0.4), d.kleur, d.hoek + d.oud * 3);
    else if (d.soort === 'hart') hart(ctx, d.x, d.y, d.r, d.kleur);
    else if (d.soort === 'noot') tekenNootje(ctx, d.x, d.y, d.r / 7, d.kleur);
    else if (d.soort === 'confetti') {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.hoek + d.oud * 5);
      ctx.fillStyle = d.kleur;
      ctx.fillRect(-d.r * 0.7, -d.r * 0.35 * Math.abs(Math.sin(d.oud * 7 + d.hoek)), d.r * 1.4, d.r * 0.7 * Math.abs(Math.sin(d.oud * 7 + d.hoek)));
      ctx.restore();
    } else if (d.soort === 'vuur') {
      gloed(ctx, d.x, d.y, d.r * 3, '255,255,255', 0.35);
      ovaal(ctx, d.x, d.y, d.r * 0.55, d.r * 0.55, d.kleur);
    } else if (d.soort === 'stof') {
      ovaal(ctx, d.x, d.y, d.r * (1 + f), d.r * (0.7 + f), 'rgba(255,255,255,.55)');
    } else if (d.soort === 'getal') {
      ctx.font = "800 46px 'Baloo 2', sans-serif";
      ctx.textAlign = 'center';
      ctx.lineWidth = 7;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#5a3178';
      ctx.strokeText(d.tekst, d.x, d.y);
      ctx.fillStyle = '#fff';
      ctx.fillText(d.tekst, d.x, d.y);
    }
  }
  ctx.globalAlpha = 1;
}

// ───────────────────────── Gebeurtenissen ─────────────────────────

const TELWOORDEN = ['nul', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf',
  'dertien', 'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien', 'twintig', 'eenentwintig',
  'tweeëntwintig', 'drieëntwintig', 'vierentwintig', 'vijfentwintig', 'zesentwintig', 'zevenentwintig'];

function pak(ding) {
  ding.weg = true;
  const ster_ = ding.soort === 'ster';
  const n = ster_ ? ++s.sterren : ++s.wortels;
  if (ster_) Geluid.fx.ster(); else Geluid.fx.hap();
  spat(ding.x, ding.y, 12, 'fonkel', 170, { kleur: ster_ ? '#ffe566' : '#ffa645' });
  deeltje('getal', ding.x, ding.y - 30, { vx: 0, vy: -70, leven: 1.1, tekst: String(n) });
  // Samen hardop tellen, zolang er niemand anders aan het praten is.
  if (!huidig && !rij.length && TELWOORDEN[n]) Geluid.spreek(TELWOORDEN[n] + '!', 1.35);
}

function vind(item, x, y) {
  if (s.items[item] || s.vliegend) return;
  s.vliegend = { item, vanX: x, vanY: y, x, y, t: 0 };
  Geluid.fx.tover();
}

function gevonden(item) {
  s.items[item] = true;
  s.vliegend = null;
  s.flits[item] = 1;
  s.stil = 0;
  const t = s.tina;
  Geluid.fx.gevonden();
  spat(t.x, t.y - 80, 45, 'confetti', 420, { g: 500, leven: 1.8 });
  spat(t.x, t.y - 80, 20, 'fonkel', 260);
  for (let i = 0; i < 6; i++) deeltje('hart', t.x + tussen(-50, 50), t.y - 110, { vy: tussen(-110, -50), leven: 1.6, r: 10, kleur: '#ff5c9d' });
  t.draai = 0;
  Geluid.muziek(s.wereld, s.items.doos);
  zegNu({
    doos: 'Mijn muziekdoosje! Hoor je dat mooie liedje?',
    schoen: 'Mijn balletschoentjes! Nu kan ik weer dansen!',
    kroon: 'Mijn kroontje! Wat glimt het mooi!',
  }[item]);
  zeg(opdracht());
}

function reis(soort, naar) {
  const t = s.tina;
  s.reis = { soort, naar, t: 0, gewisseld: false, vanX: t.x, vanY: t.y };
  t.vx = t.vy = 0;
  t.draai = null;
  wisVerhaal();
  Geluid.fx.reis();
}

const REISDUUR = { hol: 0.8, ballon: 1.5, trap: 0.9, terug: 0.5 };

function wisselWereld(naar, soort) {
  const t = s.tina;
  s.wereld = naar;
  s.deeltjes = [];
  s.vlinders = [];
  s.gezegd = {};
  s.wegGeweest = false;
  s.laag = 0;
  s.stil = 0;
  t.vx = t.vy = 0;
  t.opGrond = true;
  if (naar === 'onder') { t.x = PLEK.schacht + 130; t.y = WERELDEN.onder.vloer(t.x); t.richting = 1; }
  else if (naar === 'lucht') { t.x = PLEK.luchtBallon + 190; t.y = 430; t.richting = 1; t.opGrond = false; }
  else {
    t.x = soort === 'trap' ? PLEK.hol - 160 : PLEK.ballon + 160;
    t.y = WERELDEN.heuvel.vloer(t.x);
    t.richting = -1;
  }
  const c = camDoel();
  s.cam.x = c.x;
  s.cam.y = c.y;
  Geluid.muziek(naar === 'heuvel' && s.feest != null ? 'feest' : naar, s.items.doos);
}

function naAankomst() {
  if (s.wereld === 'onder' && !s.items.schoen) {
    zegNu('Wat mooi onder de grond! Spring eens op een paddenstoel.');
    zeg(opdracht());
  } else if (s.wereld === 'lucht' && !s.items.kroon) {
    zegNu('Wij vliegen! Gebruik alle pijltjes. Pak de sterren!');
    zeg(opdracht());
  } else zegNu(opdracht());
}

// Pirouette: de spatiebalk. Alles in de buurt reageert.
function pirouette() {
  const t = s.tina;
  if (s.reis || (t.draai != null && t.draai < 0.75)) return;
  t.draai = 0;
  if (!t.opGrond && s.wereld !== 'lucht') t.vy = Math.min(t.vy, -240);
  Geluid.fx.draai();
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    deeltje('fonkel', t.x + Math.cos(a) * 40, t.y - 60 + Math.sin(a) * 30, { vx: Math.cos(a) * 190, vy: Math.sin(a) * 140, leven: 0.8 });
  }
  deeltje('noot', t.x + 30, t.y - 120, { vx: 40, vy: -80, leven: 1.2, r: 9, kleur: '#ffe566' });

  if (s.wereld === 'heuvel') draaiOpHeuvel(t);
  else if (s.wereld === 'onder') draaiOnder(t);
  else draaiInLucht(t);
}

function draaiOpHeuvel(t) {
  const vloer = WERELDEN.heuvel.vloer;
  let geopend = 0;
  BLOEMEN.forEach((b, i) => {
    if (Math.abs(b.x - t.x) < 190 && !s.bloemDoel[i]) {
      s.bloemDoel[i] = true;
      geopend++;
      spat(b.x, vloer(b.x) + b.dy - 30, 4, 'fonkel', 80);
    }
  });
  if (geopend) {
    for (let i = 0; i < Math.min(2, geopend) && s.vlinders.length < 14; i++) {
      s.vlinders.push({ x: t.x + tussen(-90, 90), y: t.y - 30, thuisX: t.x + tussen(-220, 220), hoogte: tussen(90, 230), f: tussen(0, 9), kleur: kies(KLEUREN) });
    }
  }
  if (bij(PLEK.bloem, 190)) {
    s.bloemOpenDoel = 1;
    s.stil = 0;
    if (!s.items.doos && !s.vliegend) {
      Geluid.fx.tover();
      straks(0.9, () => vind('doos', PLEK.bloem, vloer(PLEK.bloem) - 130));
    } else spat(PLEK.bloem, vloer(PLEK.bloem) - 130, 20, 'hart', 160);
  }
  if (bij(PLEK.egel, 160) && s.feest == null) {
    s.egelSprong = 1;
    Geluid.fx.giechel();
    zegNu('Wat dans jij mooi, Tina! ' + opdracht(), 'egel');
  }
  if (bij(PLEK.kikker, 220)) { s.kikkerSprong = 1; Geluid.fx.kwaak(); }
  PADDENSTOELEN.heuvel.forEach((p, i) => {
    if (bij(p.x, 150)) { p.veer = 1; Geluid.fx.paddenstoel(i + 3); }
  });
}

function draaiOnder(t) {
  PADDENSTOELEN.onder.forEach((p, i) => {
    if (!bij(p.x, 240)) return;
    straks(0.15 * i, () => {
      p.veer = 1;
      Geluid.fx.paddenstoel(i * 2);
      spat(p.x, WERELDEN.onder.vloer(p.x) - 75 * p.s, 8, 'noot', 130, { g: -60 });
    });
  });
  if (bij(720, 220) || bij(1920, 220)) { s.wormBlij = 2; straks(0.3, () => Geluid.fx.giechel()); }
  if (bij(1120, 190) || bij(2540, 190)) {
    Geluid.fx.tover();
    spat(bij(1120, 190) ? 1120 : 2540, WERELDEN.onder.vloer(t.x) - 70, 30, 'fonkel', 240, { g: 0 });
  }
  if (bij(PLEK.mol + 20, 250)) {
    s.stil = 0;
    if (!s.molWakker) {
      s.molWakker = true;
      s.gezegd.mol = true;
      Geluid.fx.gaap();
      wisVerhaal();
      straks(0.9, () => {
        zegNu('Oooh, wat een mooie dans! Hier zijn je schoentjes, Tina.', 'mol');
        straks(1.8, () => vind('schoen', PLEK.mol + 150, WERELDEN.onder.vloer(PLEK.mol) - 40));
      });
    } else {
      Geluid.fx.giechel();
      spat(PLEK.mol - 6, WERELDEN.onder.vloer(PLEK.mol) - 110, 8, 'hart', 100);
    }
  }
}

function draaiInLucht(t) {
  WOLKEN.forEach((w, i) => {
    if (Math.hypot(w.x - t.x, w.y - (t.y - 60)) < 220) {
      s.wolken[i] = 4;
      Geluid.fx.wolk();
      for (let k = 0; k < 16; k++) deeltje('fonkel', w.x + tussen(-80, 80) * w.s, w.y + 20, { vx: 0, vy: tussen(60, 160), leven: tussen(0.8, 1.5) });
    }
  });
  const uil = uilPlek(s);
  if (Math.hypot(uil.x - t.x, uil.y - t.y) < 200) {
    Geluid.fx.giechel();
    spat(uil.x, uil.y - 60, 8, 'hart', 100);
  }
  const m = PLEK.maan;
  if (Math.hypot(m.x - t.x, m.y - (t.y - 60)) < 320) {
    s.stil = 0;
    if (!s.maanWakker) {
      s.maanWakker = true;
      s.gezegd.maan = true;
      Geluid.fx.gaap();
      wisVerhaal();
      straks(1, () => {
        zegNu('Gaaap! Is dit jouw kroontje, Tina? Alsjeblieft!', 'maan');
        straks(1.6, () => vind('kroon', m.x + 20, m.y - m.r));
      });
    } else {
      Geluid.fx.ster();
      spat(m.x, m.y, 25, 'fonkel', 280, { g: 0 });
    }
  }
}

// Pijltje omhoog of omlaag op een bijzondere plek.
function richtingDruk(welke) {
  const t = s.tina;
  if (s.reis) return false;
  if (s.wereld === 'heuvel' && t.opGrond) {
    if (welke === 'omlaag' && bij(PLEK.hol, 120)) { reis('hol', 'onder'); return true; }
    if (welke === 'omhoog' && bij(PLEK.ballon, 110)) { reis('ballon', 'lucht'); return true; }
  } else if (s.wereld === 'onder') {
    if (welke === 'omhoog' && bij(PLEK.schacht, 100)) { reis('trap', 'heuvel'); return true; }
  } else if (s.wereld === 'lucht') {
    if (welke === 'omlaag' && bij(PLEK.luchtBallon, 140) && t.y > 420) { reis('terug', 'heuvel'); return true; }
  }
  return false;
}

// ───────────────────────── Het dansfeest ─────────────────────────

function startFeest() {
  s.feest = 0;
  s.vuurwerk = 0.4;
  Geluid.muziek('feest', true);
  Geluid.fx.gevonden();
  zegNu('Hoera! Het dansfeest begint!');
  zeg('Dankjewel voor het helpen! Dans je mee?');
  straks(16, () => { if (s.feest != null) $('opnieuw').hidden = false; });
}

function feestStap(dt) {
  s.feest += dt;
  s.vuurwerk -= dt;
  if (s.vuurwerk <= 0) {
    s.vuurwerk = tussen(0.5, 1.2);
    const x = tussen(B * 0.12, B * 0.88);
    const y = tussen(90, 300);
    const kleur = kies(KLEUREN);
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * TAU;
      const v = i % 2 ? tussen(190, 220) : tussen(90, 130);
      deeltje('vuur', x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 90, leven: tussen(1, 1.5), r: 6, kleur, scherm: true });
    }
    Geluid.fx.vuurwerk();
  }
  if (Math.random() < dt * 14) {
    deeltje('confetti', tussen(0, B), -10, { vx: tussen(-30, 30), vy: tussen(60, 140), leven: 5, r: 8, scherm: true });
  }
}

function tekenFeestVrienden() {
  const vloer = WERELDEN.heuvel.vloer;
  const kom = glad(0, 3, s.feest);
  const draai = s.tina.draai != null ? Math.cos(s.tina.draai * TAU * 2) : 1;
  const gasten = [
    { van: 1100, naar: PLEK.podium - 135, f: 0, teken: (x, y) => tekenEgel(ctx, x, y, s.t, 1, 1) },
    { van: 1020, naar: PLEK.podium - 68, f: 1.3, teken: (x, y) => tekenMol(ctx, x, y, s.t, false, 0.9) },
    { van: 2900, naar: PLEK.podium + 80, f: 2.1, teken: (x, y) => tekenKikker(ctx, x, y, s.t) },
    { van: 2980, naar: PLEK.podium + 140, f: 0.7, teken: (x, y) => tekenUil(ctx, x, y - 8, s.t, true, 0.8) },
  ];
  for (const g of gasten) {
    const x = meng(g.van, g.naar, kom);
    const y = vloer(x) - Math.abs(Math.sin(s.t * 5 + g.f)) * (kom < 1 ? 40 : 18);
    ctx.save();
    ctx.translate(x, 0);
    ctx.scale(Math.sign(draai) * Math.max(0.3, Math.abs(draai)), 1);
    g.teken(0, y);
    ctx.restore();
    if (Math.random() < 0.012) deeltje(Math.random() < 0.5 ? 'noot' : 'hart', x, y - 80, { vx: tussen(-20, 20), vy: -70, leven: 1.6, r: 9 });
  }
}

// ───────────────────────── Elke tel ─────────────────────────

function camDoel() {
  const w = WERELDEN[s.wereld];
  const x = klem(s.tina.x - B / 2, 0, w.breed - B);
  const y = s.wereld === 'heuvel' ? klem(w.vloer(s.tina.x) - 500, -220, 0) : 0;
  return { x, y };
}

function beweeg(dt) {
  const t = s.tina;
  const w = WERELDEN[s.wereld];
  const dx = (toetsen.rechts ? 1 : 0) - (toetsen.links ? 1 : 0);
  if (dx) { t.richting = dx; s.stil = Math.min(s.stil, 12); s.gelopen += dt; }

  if (s.wereld === 'lucht') {
    const dy = (toetsen.omlaag ? 1 : 0) - (toetsen.omhoog ? 1 : 0);
    t.vx += (dx * 360 - t.vx) * Math.min(1, dt * 5);
    t.vy += (dy * 320 - t.vy) * Math.min(1, dt * 5);
    t.x = klem(t.x + t.vx * dt, 60, w.breed - 60);
    t.y = klem(t.y + (t.vy + Math.sin(s.t * 3) * 14) * dt, 165, 690);
    t.opGrond = false;
    if (Math.random() < dt * (dx || dy ? 30 : 8)) deeltje('fonkel', t.x - t.richting * 20 + tussen(-12, 12), t.y - 30, { vx: -t.vx * 0.2, vy: tussen(20, 60), leven: 0.9, r: 5 });
    // Onderaan blijven duwen brengt je ook thuis.
    s.laag = toetsen.omlaag && t.y > 685 ? s.laag + dt : 0;
    if (s.laag > 1.8) reis('terug', 'heuvel');
    return;
  }

  t.vx += (dx * 340 - t.vx) * Math.min(1, dt * 10);
  t.x = klem(t.x + t.vx * dt, 60, w.breed - 60);
  const grond = w.vloer(t.x);

  if (t.opGrond) {
    t.y = grond;
    if (toetsen.omhoog) {
      t.opGrond = false;
      t.vy = -780;
      Geluid.fx.spring();
    }
    if (Math.abs(t.vx) > 40) {
      const vorig = t.loop;
      t.loop += dt * 13;
      if (Math.floor(t.loop / Math.PI) !== Math.floor(vorig / Math.PI)) {
        deeltje('stof', t.x - t.richting * 14, t.y - 2, { vx: -t.richting * 30, vy: -15, leven: 0.35, r: 4 });
        if (s.wereld === 'onder' && Math.abs(t.x - 1510) < 165) {
          Geluid.fx.plons();
          spat(t.x, t.y + 6, 8, 'fonkel', 130, { kleur: '#9fe8ff', g: 400 });
        }
      }
    } else t.loop = 0;
    return;
  }

  // In de lucht: houd pijltje omhoog vast om op je tutu te zweven.
  const vorigeY = t.y;
  t.vy += (toetsen.omlaag ? 3000 : 1900) * dt;
  if (toetsen.omhoog && t.vy > 210) t.vy = 210;
  t.y += t.vy * dt;

  for (const p of PADDENSTOELEN[s.wereld]) {
    const top = w.vloer(p.x) - 72 * p.s;
    if (t.vy > 0 && vorigeY <= top && t.y >= top && Math.abs(t.x - p.x) < 48 * p.s) {
      t.y = top;
      t.vy = -1020;
      p.veer = 1;
      Geluid.fx.paddenstoel(Math.round(p.x / 100));
      spat(p.x, top, 14, 'fonkel', 200);
      return;
    }
  }

  if (t.y >= grond && t.vy >= 0) {
    t.y = grond;
    t.vy = 0;
    t.opGrond = true;
    Geluid.fx.land();
    for (const k of [-1, 1]) deeltje('stof', t.x + k * 16, t.y - 2, { vx: k * 60, vy: -10, leven: 0.4, r: 5 });
  }
}

function reisStap(dt) {
  const r = s.reis;
  const t = s.tina;
  r.t += dt;
  const voor = REISDUUR[r.soort];
  if (!r.gewisseld) {
    const f = klem(r.t / voor, 0, 1);
    if (r.soort === 'hol') {
      t.x = meng(r.vanX, PLEK.hol, glad(0, 0.6, f));
      t.y = r.vanY - Math.sin(f * Math.PI) * 80 - f * 10;
    } else if (r.soort === 'ballon') {
      t.x = meng(r.vanX, PLEK.ballon, glad(0, 0.3, f));
      t.y = r.vanY - 6 - Math.pow(f, 2) * 300;
    } else if (r.soort === 'trap') {
      t.x = meng(r.vanX, PLEK.schacht, glad(0, 0.3, f));
      t.y = r.vanY - f * 340;
      t.loop += dt * 14;
    }
    if (r.t > voor + 0.5) {
      r.gewisseld = true;
      r.t = 0;
      wisselWereld(r.naar, r.soort);
    }
  } else if (r.t > 0.6) {
    s.reis = null;
    naAankomst();
  }
}

function stap(dt) {
  s.t += dt;
  const t = s.tina;

  // Geplande gebeurtenissen.
  for (const k of [...s.timers]) {
    k.sec -= dt;
    if (k.sec <= 0) {
      s.timers.splice(s.timers.indexOf(k), 1);
      k.doe();
    }
  }

  // Alles wat rustig naar zijn nieuwe stand beweegt.
  const aantal = Object.values(s.items).filter(Boolean).length;
  s.dag += klem(aantal - s.dag, -dt * 0.35, dt * 0.35);
  s.bloemOpen += klem(s.bloemOpenDoel - s.bloemOpen, -dt, dt * 0.9);
  s.bloemDoel.forEach((aan, i) => { if (aan) s.bloemen[i] = Math.min(1, (s.bloemen[i] || 0) + dt * 2); });
  for (const i in s.wolken) s.wolken[i] = Math.max(0, s.wolken[i] - dt);
  for (const p of [...PADDENSTOELEN.heuvel, ...PADDENSTOELEN.onder]) p.veer = Math.max(0, (p.veer || 0) - dt * 3);
  for (const i in s.flits) s.flits[i] = Math.max(0, s.flits[i] - dt * 0.6);
  s.wormBlij = Math.max(0, s.wormBlij - dt);
  s.kikkerSprong = Math.max(0, s.kikkerSprong - dt * 1.4);
  s.egelSprong = Math.max(0, s.egelSprong - dt * 1.6);

  for (const d of s.deeltjes) {
    d.oud += dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vy += d.g * dt;
  }
  s.deeltjes = s.deeltjes.filter((d) => d.oud < d.leven);

  for (const v of s.vlinders) {
    v.x += (v.thuisX + Math.sin(s.t * 0.8 + v.f) * 90 - v.x) * dt * 0.8;
    v.y += (WERELDEN.heuvel.vloer(v.x) - v.hoogte + Math.sin(s.t * 2.3 + v.f) * 30 - v.y) * dt * 1.2;
  }

  if (!s.gestart) return;

  if (s.reis) reisStap(dt);
  else {
    beweeg(dt);
    if (t.draai != null) {
      t.draai += dt / 0.95;
      if (t.draai >= 1) t.draai = null;
      else if (Math.random() < dt * 30) deeltje('fonkel', t.x + tussen(-55, 55), t.y - tussen(10, 140), { vy: -40, leven: 0.7 });
    }
  }
  t.zwaai += (klem(Math.abs(t.vx) / 1500 + (t.opGrond ? 0 : t.vy / 2500), -0.3, 0.3) - t.zwaai) * Math.min(1, dt * 7);

  if (s.wereld !== 'heuvel' && t.x > 700) s.wegGeweest = true;

  // Wortels en sterren. Tijdens een pirouette komen ze naar Tina toe.
  if (!s.reis) {
    for (const ding of s.lekkers[s.wereld]) {
      if (ding.weg) continue;
      const afstand = Math.hypot(ding.x - t.x, ding.y - (t.y - 58));
      if (t.draai != null && afstand < 190) {
        ding.x += (t.x - ding.x) * dt * 5;
        ding.y += (t.y - 58 - ding.y) * dt * 5;
      }
      if (afstand < 62) pak(ding);
    }
  }

  const v = s.vliegend;
  if (v) {
    v.t += dt;
    const f = glad(0, 1.1, v.t);
    v.x = meng(v.vanX, t.x, f);
    v.y = meng(v.vanY, t.y - 90, f) - Math.sin(f * Math.PI) * 130;
    if (Math.random() < dt * 40) deeltje('fonkel', v.x, v.y, { leven: 0.7 });
    if (v.t >= 1.15) gevonden(v.item);
  }

  // Tips in de buurt van bijzondere plekken.
  if (!s.reis && !v) {
    if (s.wereld === 'heuvel') {
      tip('bloem', !s.items.doos && bij(PLEK.bloem, 150), 'Een toverbloem! Druk op de spatiebalk, dan draai ik een pirouette.');
      tip('hol', !s.items.schoen && bij(PLEK.hol, 120), 'Het konijnenhol! Druk op het pijltje naar beneden.');
      tip('ballon', !s.items.kroon && s.items.schoen && bij(PLEK.ballon, 110), 'De luchtballon! Druk op het pijltje omhoog.');
      if (alles() && s.feest == null && t.opGrond && bij(PLEK.podium, 150)) startFeest();
    } else if (s.wereld === 'onder') {
      tip('mol', !s.molWakker && bij(PLEK.mol, 230), 'Sst, Mol slaapt. Draai een pirouette om hem wakker te maken!');
      tip('trap', s.items.schoen && bij(PLEK.schacht, 100), 'Druk op het pijltje omhoog om te klimmen.');
    } else {
      const m = PLEK.maan;
      tip('maan', !s.maanWakker && Math.hypot(m.x - t.x, m.y - (t.y - 60)) < 270, 'Meneer Maan slaapt met mijn kroontje op! Draai een pirouette.');
    }
  }

  if (s.feest != null) { if (s.wereld === 'heuvel') feestStap(dt); }
  else if (!huidig && !rij.length && !s.reis) {
    // Al een poosje niets gebeurd: nog eens zeggen wat de bedoeling is.
    s.stil += dt;
    if (s.stil > 20) { s.stil = 0; zeg(opdracht()); }
  }

  vertel(dt);

  const c = camDoel();
  s.cam.x += (c.x - s.cam.x) * Math.min(1, dt * 6);
  s.cam.x = klem(s.cam.x, 0, WERELDEN[s.wereld].breed - B);
  s.cam.y += (c.y - s.cam.y) * Math.min(1, dt * 4);
}

// ───────────────────────── Tekenen ─────────────────────────

function uiterlijk(extra) {
  const t = s.tina;
  return {
    t: s.t,
    richting: t.richting,
    loop: t.opGrond ? t.loop : 0,
    lucht: !t.opGrond,
    draai: t.draai,
    schoenen: s.items.schoen,
    kroon: s.items.kroon,
    vleugels: s.wereld === 'lucht',
    zwaai: t.zwaai,
    ...extra,
  };
}

function tekenTinaInWereld() {
  const t = s.tina;
  const r = s.reis && !s.reis.gewisseld ? s.reis : null;
  if (s.wereld !== 'lucht' && !r) {
    const grond = WERELDEN[s.wereld].vloer(t.x);
    const klein = klem(1 - (grond - t.y) / 400, 0.35, 1);
    ovaal(ctx, t.x, grond + 2, 30 * klein, 7 * klein, 'rgba(20,10,40,.22)');
  }
  const extra = {};
  if (r) {
    const f = klem(r.t / REISDUUR[r.soort], 0, 1);
    if (r.soort === 'hol') {
      if (f >= 1) return;
      extra.schaal = 1 - glad(0.4, 1, f) * 0.85;
      extra.draai = (f * 2) % 1;
    }
    if (r.soort === 'trap') { extra.lucht = false; extra.loop = t.loop; }
    if (r.soort === 'ballon') extra.lucht = false;
  }
  tekenTina(ctx, t.x, t.y, uiterlijk(extra));
  if (r && r.soort === 'ballon' && r.t > REISDUUR.ballon * 0.25) {
    // Tina staat in het mandje: teken de voorkant er nog eens overheen.
    const y = t.y + 6 + Math.sin(s.t * 1.3) * 5;
    ctx.fillStyle = '#c98d52';
    ctx.fillRect(t.x - 30, y - 40, 60, 40);
    for (let i = 0; i < 4; i++) lijn(ctx, [t.x - 30, y - 33 + i * 10, t.x + 30, y - 33 + i * 10], '#a86f3a', 2.5);
    ctx.fillStyle = '#8a5a3b';
    ctx.fillRect(t.x - 34, y - 45, 68, 9);
  }
}

function tekenLekkers() {
  for (const ding of s.lekkers[s.wereld]) {
    if (ding.weg || ding.x < s.cam.x - 60 || ding.x > s.cam.x + B + 60) continue;
    const y = ding.y + Math.sin(s.t * 3 + ding.x) * 5;
    gloed(ctx, ding.x, y, 40, '255,240,160', 0.6);
    if (ding.soort === 'ster') ster(ctx, ding.x, y, 19, Math.sin(s.t * 2 + ding.x) * 0.3);
    else tekenWortel(ctx, ding.x, y, 1.05, 0.5 + Math.sin(s.t * 2 + ding.x) * 0.15);
  }
}

function tekenHints() {
  if (s.reis || s.vliegend || !s.gestart) return;
  const t = s.tina;
  const vloer = WERELDEN[s.wereld].vloer;
  let toets = false;
  const laat = (x, y, soort) => { tekenToets(ctx, x, y, soort, s.t); toets = true; };

  if (s.wereld === 'heuvel') {
    if (!s.items.doos && bij(PLEK.bloem, 170)) laat(PLEK.bloem, vloer(PLEK.bloem) - 240, 'spatie');
    if (!s.items.schoen && bij(PLEK.hol, 120)) laat(PLEK.hol, vloer(PLEK.hol) - 165, 'omlaag');
    if (s.items.doos && !s.items.kroon && bij(PLEK.ballon, 110)) laat(PLEK.ballon + 105, vloer(PLEK.ballon) - 150, 'omhoog');
  } else if (s.wereld === 'onder') {
    if (!s.molWakker && bij(PLEK.mol, 230)) laat(PLEK.mol + 10, vloer(PLEK.mol) - 210, 'spatie');
    if ((s.items.schoen || s.wegGeweest) && bij(PLEK.schacht, 100)) laat(PLEK.schacht + 95, vloer(PLEK.schacht) - 170, 'omhoog');
  } else {
    const m = PLEK.maan;
    if (!s.maanWakker && Math.hypot(m.x - t.x, m.y - (t.y - 60)) < 320) laat(m.x, m.y + 150, 'spatie');
    if ((s.items.kroon || s.wegGeweest) && bij(PLEK.luchtBallon, 140) && t.y > 420) laat(PLEK.luchtBallon + 130, 560, 'omlaag');
  }

  // Helemaal aan het begin: laat zien waarmee je loopt.
  if (s.wereld === 'heuvel' && s.gelopen < 0.5 && !toets) {
    tekenToets(ctx, t.x - 75, t.y - 190, 'links', s.t);
    tekenToets(ctx, t.x + 75, t.y - 190, 'rechts', s.t);
    return;
  }

  const d = doel();
  if (!d || toets) return;
  if (s.wereld === 'lucht') {
    const hoek = Math.atan2(d.y - (t.y - 60), d.x - t.x);
    if (Math.hypot(d.x - t.x, d.y - (t.y - 60)) > 330) tekenWijspijl(ctx, t.x + Math.cos(hoek) * 115, t.y - 65 + Math.sin(hoek) * 115, hoek, s.t);
  } else if (Math.abs(d.x - t.x) > 300) {
    const kant = Math.sign(d.x - t.x);
    tekenWijspijl(ctx, t.x + kant * 95, t.y - 195, kant > 0 ? 0 : Math.PI, s.t);
  } else tekenWijspijl(ctx, d.x, d.y - 40, Math.PI / 2, s.t);
}

function tekenScorebord() {
  ['doos', 'schoen', 'kroon'].forEach((item, i) => {
    const x = 58 + i * 84;
    const y = 58;
    const heeft = s.items[item];
    const r = 36 * (1 + s.flits[item] * 0.35 * Math.abs(Math.sin(s.flits[item] * 14)));
    if (heeft) gloed(ctx, x, y, 62, '255,230,120', 0.9);
    ovaal(ctx, x, y, r, r, heeft ? '#fff8dc' : 'rgba(30,18,60,.42)', heeft ? '#ffc53d' : 'rgba(255,255,255,.75)', 0, 4);
    ctx.save();
    if (!heeft) ctx.globalAlpha = 0.38;
    tekenSpul(ctx, item, x - (item === 'doos' ? 3 : 0), y + (item === 'doos' ? 4 : 0), item === 'kroon' ? 1.1 : 1, heeft ? s.t : 0);
    ctx.restore();
  });
  const teller = (x, soort, n) => {
    ctx.beginPath();
    ctx.roundRect(x, 108, 108, 46, 23);
    ctx.fillStyle = 'rgba(30,18,60,.45)';
    ctx.fill();
    if (soort === 'ster') ster(ctx, x + 27, 131, 16);
    else tekenWortel(ctx, x + 27, 131, 0.82);
    ctx.fillStyle = '#fff';
    ctx.font = "800 30px 'Baloo 2', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(n), x + 72, 133);
    ctx.textBaseline = 'alphabetic';
  };
  teller(22, 'wortel', s.wortels);
  teller(142, 'ster', s.sterren);
}

function teken() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#140c2c';
  ctx.fillRect(0, 0, doek.width, doek.height);
  ctx.setTransform(schaal, 0, 0, schaal, randX, randY);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, B, HOOG);
  ctx.clip();

  const cam = s.cam;
  const t = s.tina;

  if (s.wereld === 'heuvel') {
    tekenHeuvelLucht(ctx, B, cam, s);
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    // De ballon stijgt op als Tina erin zit.
    const lift = s.reis && s.reis.soort === 'ballon' && !s.reis.gewisseld ? Math.pow(klem(s.reis.t / REISDUUR.ballon, 0, 1), 2) * 300 : 0;
    s.ballonLift = lift;
    tekenHeuvelGrond(ctx, B, cam, s);
    const vloer = WERELDEN.heuvel.vloer;
    if (s.feest == null) tekenEgel(ctx, PLEK.egel, vloer(PLEK.egel) - Math.sin(s.egelSprong * Math.PI) * 45 + 3, s.t, t.x < PLEK.egel ? -1 : 1);
    if (s.feest == null) {
      tekenKikker(ctx, PLEK.kikker + 78, vloer(PLEK.kikker + 78) + 40 - Math.sin(s.kikkerSprong * Math.PI) * 90, s.t, 0.9);
    }
    tekenLekkers();
    if (s.feest != null) tekenFeestVrienden();
    for (const v of s.vlinders) tekenVlinder(ctx, v.x, v.y, s.t + v.f, v.kleur);
    if (s.gestart) tekenTinaInWereld();
  } else if (s.wereld === 'onder') {
    tekenOnderAchter(ctx, B, cam, s);
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    tekenOnderGrond(ctx, B, cam, s);
    tekenLekkers();
    tekenTinaInWereld();
    ctx.restore();
    // Knus schemerlicht met een lichtkring om Tina heen.
    const v = ctx.createRadialGradient(t.x - cam.x, t.y - 60, 90, t.x - cam.x, t.y - 60, 640);
    v.addColorStop(0, 'rgba(15,5,35,0)');
    v.addColorStop(1, 'rgba(15,5,35,.44)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, B, HOOG);
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    gloed(ctx, t.x, t.y - 60, 130, '255,220,170', 0.14);
  } else {
    tekenLuchtAchter(ctx, B, cam, s);
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    tekenLuchtVoor(ctx, B, cam, s);
    tekenLekkers();
    tekenTinaInWereld();
  }

  tekenDeeltjes(false);
  if (s.vliegend) {
    gloed(ctx, s.vliegend.x, s.vliegend.y, 75, '255,240,150', 1);
    tekenSpul(ctx, s.vliegend.item, s.vliegend.x, s.vliegend.y, 1.4, s.t);
  }
  tekenHints();
  ctx.restore();

  tekenDeeltjes(true);
  if (s.gestart) tekenScorebord();

  // Rond gordijn bij het reizen tussen de werelden.
  const r = s.reis;
  if (r) {
    const voor = REISDUUR[r.soort];
    const dicht = r.gewisseld ? 1 - klem(r.t / 0.6, 0, 1) : klem((r.t - voor) / 0.5, 0, 1);
    if (dicht > 0) {
      const cx = klem(t.x - cam.x, 0, B);
      const cy = klem(t.y - 60 - cam.y, 0, HOOG);
      const straal = Math.hypot(B, HOOG) * Math.pow(1 - dicht, 1.6);
      ctx.beginPath();
      ctx.rect(0, 0, B, HOOG);
      ctx.arc(cx, cy, straal, 0, TAU, true);
      ctx.fillStyle = '#24124a';
      ctx.fill('evenodd');
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + s.t * 3;
        fonkel(ctx, cx + Math.cos(a) * straal, cy + Math.sin(a) * straal, 13 * dicht, '#ffe566', s.t * 4);
      }
    }
  }
  ctx.restore();
}

// ───────────────────────── Besturing ─────────────────────────

const TOETSNAMEN = { ArrowLeft: 'links', ArrowRight: 'rechts', ArrowUp: 'omhoog', ArrowDown: 'omlaag' };

function begin() {
  if (s.gestart) return;
  Geluid.start();
  s.gestart = true;
  $('start').hidden = true;
  $('knoppen').hidden = false;
  document.body.classList.add('speelt');
  window.focus();
  Geluid.muziek(s.wereld, s.items.doos);
  if (!s.items.doos && !s.items.schoen && !s.items.kroon) {
    zeg('Hoi! Ik ben Tina Balarina. Vanavond geef ik een dansfeest op de heuvel!');
    zeg('Maar ik ben mijn spulletjes kwijt. Help je mij zoeken?');
  }
  zeg(opdracht());
}

function indrukken(naam) {
  if (naam === 'spatie') { pirouette(); return; }
  // Een pijltje dat een reis start, laat Tina niet ook nog springen.
  if (!richtingDruk(naam)) toetsen[naam] = true;
}

function loslaten() {
  for (const k in toetsen) toetsen[k] = false;
}

window.addEventListener('keydown', (e) => {
  const naam = e.code === 'Space' ? 'spatie' : TOETSNAMEN[e.key];
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (!s.gestart) {
    if (naam || e.key === 'Enter') { e.preventDefault(); begin(); }
    return;
  }
  if (e.key === 'Enter' && !$('opnieuw').hidden) { e.preventDefault(); opnieuw(); return; }
  if (!naam) return;
  e.preventDefault();
  if (!e.repeat) indrukken(naam);
});

window.addEventListener('keyup', (e) => {
  const naam = TOETSNAMEN[e.key];
  if (naam) toetsen[naam] = false;
  if (naam || e.code === 'Space') e.preventDefault();
});

window.addEventListener('blur', loslaten);

// Knoppen voor op een tablet of telefoon.
for (const knop of document.querySelectorAll('[data-toets]')) {
  const naam = knop.dataset.toets;
  knop.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    knop.setPointerCapture?.(e.pointerId);
    Geluid.start();
    indrukken(naam);
  });
  for (const soort of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    knop.addEventListener(soort, () => { if (naam !== 'spatie') toetsen[naam] = false; });
  }
  knop.addEventListener('contextmenu', (e) => e.preventDefault());
}

function opnieuw() {
  wisVerhaal();
  loslaten();
  for (const p of [...PADDENSTOELEN.heuvel, ...PADDENSTOELEN.onder]) p.veer = 0;
  s = nieuweToestand();
  $('opnieuw').hidden = true;
  begin();
}

$('speel').addEventListener('click', (e) => { e.currentTarget.blur(); begin(); });
$('opnieuw').addEventListener('click', (e) => { e.currentTarget.blur(); opnieuw(); });
$('geluid').addEventListener('click', (e) => {
  const knop = e.currentTarget;
  Geluid.zetAan(!Geluid.aan);
  knop.classList.toggle('uit', !Geluid.aan);
  knop.setAttribute('aria-pressed', String(!Geluid.aan));
  knop.blur();
});
if (!document.fullscreenEnabled) $('scherm').hidden = true;
$('scherm').addEventListener('click', (e) => {
  e.currentTarget.blur();
  const actie = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  actie?.catch(() => {});
});

// ───────────────────────── Starten ─────────────────────────

const held = $('held').getContext('2d');

function tekenHeld() {
  held.clearRect(0, 0, 440, 440);
  held.save();
  held.scale(2, 2);
  gloed(held, 110, 120, 108, '255,215,245', 0.95);
  const f = s.t % 4;
  tekenTina(held, 110, 205, { t: s.t, richting: 1, draai: f < 1 ? f : null, schoenen: true, kroon: true, schaal: 1.12 });
  for (let i = 0; i < 7; i++) {
    const a = s.t * 0.6 + (i / 7) * TAU;
    fonkel(held, 110 + Math.cos(a) * 92, 115 + Math.sin(a) * 88, 5 + Math.sin(s.t * 4 + i) * 3, '#ffe566', s.t);
  }
  held.restore();
}

let vorige = null;
function lus(nu) {
  const dt = vorige == null ? 0 : Math.min(0.05, (nu - vorige) / 1000);
  vorige = nu;
  stap(dt);
  teken();
  if (!s.gestart) tekenHeld();
  requestAnimationFrame(lus);
}

// Bij een nieuwe versie van de pagina onthoudt het spel waar je was.
function bewaar() {
  return {
    items: s.items,
    wortels: s.wortels,
    sterren: s.sterren,
    weg: Object.fromEntries(Object.entries(s.lekkers).map(([w, l]) => [w, l.map((d) => d.weg)])),
  };
}

function herstel(data) {
  s = nieuweToestand();
  if (data && data.items) {
    Object.assign(s.items, data.items);
    s.wortels = data.wortels || 0;
    s.sterren = data.sterren || 0;
    for (const w in data.weg || {}) data.weg[w].forEach((weg, i) => { if (s.lekkers[w]?.[i]) s.lekkers[w][i].weg = weg; });
    s.molWakker = s.items.schoen;
    s.maanWakker = s.items.kroon;
    s.bloemOpen = s.bloemOpenDoel = s.items.doos ? 1 : 0;
    s.dag = Object.values(s.items).filter(Boolean).length;
  }
  requestAnimationFrame(lus);
}

window.claude?.hot?.snapshot(bewaar);
if (window.claude?.hot?.ready) window.claude.hot.ready(herstel);
else herstel(window.claude?.hot?.data ?? {});
