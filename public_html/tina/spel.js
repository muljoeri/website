'use strict';
// De spelmotor: besturing, reizen, vertellen en tekenen. Wat er in een avontuur
// gebeurt staat in avonturen.js.
// Gemaakt voor een kind van vier: niets kan misgaan, er is geen tijdsdruk,
// en elke knop doet iets leuks.

const $ = (id) => document.getElementById(id);
const doek = $('doek');
const schermCtx = doek.getContext('2d');
let ctx = schermCtx;          // waarop nu getekend wordt: het scherm of de pixellaag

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
let s;                        // de toestand van het huidige avontuur
let scherm = 'start';         // 'start' | 'boek' | 'spel'

const AV = () => AVONTUREN[s.id];

// Wortels en sterren die je kunt verzamelen.
function maakLekkers() {
  const lijst = { heuvel: [], onder: [], lucht: [], water: [] };
  const leg = (w, soort, x, hoogte) => lijst[w].push({ soort, x, y: WERELDEN[w].vloer(x) - hoogte, weg: false });
  for (const [x, h] of [[640, 180], [1250, 45], [1420, 45], [2320, 45], [2470, 190], [2620, 45], [3230, 45]]) leg('heuvel', 'wortel', x, h);
  for (const [x, h] of [[140, 190], [1830, 215], [3500, 190]]) leg('heuvel', 'ster', x, h);
  for (const [x, h] of [[470, 45], [690, 200], [1040, 45], [1180, 190], [1330, 45], [1560, 185], [1880, 45], [2000, 220], [2130, 45]]) leg('onder', 'wortel', x, h);
  for (const [x, y] of [[450, 470], [620, 340], [800, 240], [990, 330], [1120, 470], [1260, 570], [1390, 270], [1540, 190],
    [1700, 300], [1830, 480], [1990, 560], [2090, 360], [2220, 210], [2610, 500], [2680, 640]]) {
    lijst.lucht.push({ soort: 'ster', x, y, weg: false });
  }
  for (const [x, y] of [[760, 260], [900, 540], [1240, 230], [1650, 560], [2140, 300]]) {
    lijst.water.push({ soort: 'ster', x, y, weg: false });
  }
  return lijst;
}

function nieuweToestand(id) {
  const x = 1800;
  return {
    id,
    t: 0,
    wereld: 'heuvel',
    tina: { x, y: WERELDEN.heuvel.vloer(x), vx: 0, vy: 0, richting: -1, opGrond: true, draai: null, loop: 0, zwaai: 0 },
    schoenen: true,
    kroon: false,
    dag: 0,
    sneeuw: false,
    noorderlicht: 0,
    noorderDoel: 0,
    boog: null,
    glijbaan: false,
    maanKroon: false,
    vriend: { egel: 'wakker', kikker: 'wakker', mol: 'slaapt', maan: 'wakker', uil: 'wakker' },
    egelSjaal: false,
    uilZit: false,
    uilMuts: false,
    hoedjes: false,
    melodie: true,
    vrolijk: false,
    bloemen: [],
    bloemDoel: [],
    bloemOpen: 0,
    bloemOpenDoel: 0,
    wolken: {},
    wormBlij: 0,
    egelSprong: 0,
    kikkerSprong: 0,
    lekkers: maakLekkers(),
    wortels: 0,
    sterren: 0,
    vliegend: [],
    volgers: [],
    deeltjes: [],
    vlinders: [],
    timers: [],
    reis: null,
    vast: false,
    schuif: null,             // hier schuift Tina vanzelf naartoe (zodat ze niemand verstopt)
    ballonLift: 0,
    feest: null,
    klaar: null,
    knal: 0.4,
    knopSinds: null,
    cam: { x: klem(x - B / 2, 0, WERELDEN.heuvel.breed - B), y: -160, z: 1 },
    stil: 0,
    laag: 0,
    gezegd: {},
    bezocht: {},
    gelopen: 0,
    wegGeweest: false,
    a: {},
  };
}

const straks = (sec, doe) => s.timers.push({ sec, doe });
const bij = (x, marge) => Math.abs(s.tina.x - x) < marge;

// Welke avonturen al eens gelukt zijn (voor de sterren in het boek).
let gedaan = {};
try { gedaan = JSON.parse(localStorage.getItem('tina-gedaan') || '{}'); } catch { /* mag */ }

// ───────────────────────── Vertellen ─────────────────────────

const wolkje = $('wolkje');
let rij = [];
let huidig = null;

function zeg(id) { if (TEKSTEN[id]) rij.push(id); }

// Een leermoment dat in de rij staat, gaat nooit verloren.
const momenten = () => rij.filter((x) => typeof x !== 'string');

// Iets belangrijks: kap af wat er nog stond.
function zegNu(id) {
  rij = TEKSTEN[id] ? [id, ...momenten()] : momenten();
  huidig = null;
  Geluid.stil();
}

function wisVerhaal() {
  rij = momenten();
  huidig = null;
  wolkje.classList.remove('zichtbaar');
  Geluid.stil();
}

function vertel(dt) {
  if (huidig) {
    huidig.t += dt;
    const lang = 1.6 + TEKSTEN[huidig.id].tekst.length * 0.055;
    // Wacht tot de stem klaar is, maar nooit eindeloos.
    if ((huidig.t > lang && !Geluid.praat()) || huidig.t > lang + 10) huidig = null;
    if (!huidig && !rij.length) wolkje.classList.remove('zichtbaar');
  }
  if (!huidig && rij.length) {
    if (typeof rij[0] !== 'string') {
      // Even wachten tot iedereen is aangekomen.
      if (!s.reis && !s.vliegend.length && !Geluid.praat()) Leer.start(rij.shift().leer);
      return;
    }
    const id = rij.shift();
    huidig = { id, t: 0 };
    const zin = TEKSTEN[id];
    const wie = SPREKERS[zin.wie];
    $('spreker').textContent = wie.naam;
    $('tekst').textContent = zin.tekst;
    wolkje.style.setProperty('--wie', wie.kleur);
    plaatsWolkje();
    wolkje.classList.add('zichtbaar');
    Geluid.zeg(id);
  }
}

// Het wolkje bovenaan, tussen de vakjes en de knoppen in; past dat niet, dan eronder.
function plaatsWolkje() {
  const css = schaal / (doek.width / (window.innerWidth || 1280));   // schermpunten per spelpunt
  const n = scherm === 'spel' ? AV().hud(s).length : 0;
  const vakjes = (n > 3 ? 22 + 58 + (n - 1) * 66 : 268) * HUD_MAAT;
  const vrij = window.innerWidth - 2 * (vakjes * css + 10);
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const past = vrij >= 17 * rem;
  const rand = randY * css / schaal;                  // lege strook boven het spel (telefoon rechtop)
  const boven = rand > 150 ? 68 : past ? 12 : Math.round(166 * css + rand);
  wolkje.style.setProperty('--wolk-boven', `${boven}px`);
  wolkje.style.setProperty('--wolk-breed', `${Math.round(Math.min(32 * rem, past && rand <= 150 ? vrij : window.innerWidth - 24))}px`);
}

// Hardop meetellen, maar nooit door de uitleg heen.
function telMee(n) {
  if (!huidig && !rij.length) zeg('tel.' + n);
  else if (huidig?.id.startsWith('tel.')) zegNu('tel.' + n);
}

// Een tip als Tina voor het eerst ergens in de buurt komt.
function tip(sleutel, voorwaarde, id) {
  if (voorwaarde && !s.gezegd[sleutel]) {
    s.gezegd[sleutel] = true;
    zegNu(id);
  }
}

// ───────────────────────── Deeltjes ─────────────────────────

const KLEUREN = ['#e8869c', '#f4d476', '#7fb6c4', '#9c88c0', '#98b684', '#e8934a'];
const kies = (lijst) => lijst[Math.floor(Math.random() * lijst.length)];
const tussen = (a, b) => a + Math.random() * (b - a);

function deeltje(soort, x, y, o = {}) {
  if (s.deeltjes.length > 600) return;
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
    woord: o.woord,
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

function tekenDeeltjes(opScherm) {
  for (const d of s.deeltjes) {
    if (d.scherm !== opScherm) continue;
    const f = d.oud / d.leven;
    ctx.globalAlpha = klem((1 - f) * 2, 0, 1);
    if (d.soort === 'fonkel') fonkel(ctx, d.x, d.y, d.r * (1 - f * 0.4), d.kleur, d.hoek + d.oud * 3);
    else if (d.soort === 'hart') hart(ctx, d.x, d.y, d.r, d.kleur, INKT);
    else if (d.soort === 'noot') tekenNootje(ctx, d.x, d.y, d.r / 7, d.kleur);
    else if (d.soort === 'confetti') {
      const h = d.r * 0.8 * Math.abs(Math.sin(d.oud * 7 + d.hoek));
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.hoek + d.oud * 5);
      ctx.fillStyle = d.kleur;
      ctx.fillRect(-d.r * 0.7, -h / 2, d.r * 1.4, h);
      ctx.restore();
    } else if (d.soort === 'vuur') {
      gloed(ctx, d.x, d.y, d.r * 3, '255,250,230', 0.35);
      fonkel(ctx, d.x, d.y, d.r * 1.3, d.kleur, d.hoek);
    } else if (d.soort === 'stof') {
      ovaal(ctx, d.x, d.y, d.r * (1 + f), d.r * (0.7 + f), 'rgba(253,248,236,.6)', null);
    } else if (d.soort === 'bubbel') {
      ovaal(ctx, d.x + Math.sin(d.oud * 6 + d.hoek) * 4, d.y, d.r, d.r, 'rgba(225,248,248,.25)', 'rgba(253,248,236,.9)', 0, 1.6);
    } else if (d.soort === 'vlok') {
      ovaal(ctx, d.x + Math.sin(d.oud * 1.5 + d.hoek) * 14, d.y, d.r, d.r, KLEUR.wit);
    } else if (d.soort === 'blad') {
      const x = d.x + Math.sin(d.oud * 2 + d.hoek) * 26;
      ovaal(ctx, x, d.y, d.r, d.r * (0.35 + Math.abs(Math.sin(d.oud * 3 + d.hoek)) * 0.3), d.kleur, null, d.hoek + Math.sin(d.oud * 2));
    } else if (d.soort === 'regen') {
      lijn(ctx, [d.x, d.y, d.x - 4, d.y + 16], '#b8dcf0', 2.6);
    } else if (d.soort === 'getal') {
      tekst(ctx, d.woord, d.x, d.y, 48);
    }
  }
  ctx.globalAlpha = 1;
}

// Vuurwerk en snippers als er iets te vieren valt.
function feestje(dt) {
  if (s.wereld !== 'onder' && s.wereld !== 'water') {
    s.knal -= dt;
    if (s.knal <= 0) {
      s.knal = tussen(0.6, 1.3);
      const x = tussen(B * 0.12, B * 0.88);
      const y = tussen(100, 300);
      const kleur = kies(KLEUREN);
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * TAU;
        const v = i % 2 ? tussen(190, 220) : tussen(90, 130);
        deeltje('vuur', x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 90, leven: tussen(1, 1.5), r: 6, kleur, scherm: true });
      }
      Geluid.fx.vuurwerk();
    }
  }
  if (Math.random() < dt * 13) {
    deeltje('confetti', tussen(0, B), -10, { vx: tussen(-30, 30), vy: tussen(70, 150), leven: 5, r: 8, scherm: true });
  }
}

// ───────────────────────── Vinden en afmaken ─────────────────────────

// Iets moois vliegt naar Tina toe; `daarna` gebeurt als het aankomt.
function haal(teken, vanX, vanY, daarna) {
  s.vliegend.push({ teken, vanX, vanY, x: vanX, y: vanY, t: 0, daarna, wereld: s.wereld });
  Geluid.fx.tover();
}

function aangekomen(v) {
  const t = s.tina;
  Geluid.fx.gevonden();
  spat(t.x, t.y - 80, 34, 'confetti', 400, { g: 500, leven: 1.8 });
  spat(t.x, t.y - 80, 14, 'fonkel', 240);
  for (let i = 0; i < 5; i++) deeltje('hart', t.x + tussen(-50, 50), t.y - 110, { vy: tussen(-110, -50), leven: 1.6, r: 10, kleur: '#e8869c' });
  t.draai = 0;
  s.stil = 0;
  s.punch = 1.8;
  v.daarna();
}

function einde() {
  if (s.klaar != null) return;
  s.klaar = 0;
  gedaan[s.id] = (gedaan[s.id] || 0) + 1;
  try { localStorage.setItem('tina-gedaan', JSON.stringify(gedaan)); } catch { /* dan niet */ }
}

function klaarStap(dt) {
  const av = AV();
  s.klaar += dt;
  if (!av.rustig && s.klaar < 24) feestje(dt);
  if (s.knopSinds == null && s.klaar > (av.nagenieten || 17) && !huidig && !rij.length) {
    s.knopSinds = s.t;
    zegNu('alg.nieuw');
    $('verder').hidden = false;
  }
}

// ───────────────────────── Reizen ─────────────────────────

const REISDUUR = { hol: 0.8, ballon: 1.5, trap: 0.9, terug: 0.5, duik: 0.9, boven: 0.6 };

// De ingangen op de heuvel.
const REISPLEK = {
  onder: { x: PLEK.hol, marge: 120, toets: 'omlaag', dx: 0, hoog: 165, zin: 'alg.hol' },
  lucht: { x: PLEK.ballon, marge: 110, toets: 'omhoog', dx: 105, hoog: 150, zin: 'alg.ballon' },
  water: { x: PLEK.kikker + 20, marge: 115, toets: 'omlaag', dx: -30, hoog: 150, zin: 'alg.vijver' },
};

// Waar de uitweg van deze wereld is.
function uitgang() {
  if (s.wereld === 'onder') return { x: PLEK.schacht, y: 450 };
  if (s.wereld === 'lucht') return { x: PLEK.luchtBallon, y: 480 };
  return { x: s.tina.x, y: 130 };
}

// Waar de wijspijl heen moet als het doel in een andere wereld ligt.
function wijsNaar(doel) {
  if (s.wereld === doel.wereld) return doel;
  if (s.wereld !== 'heuvel') return uitgang();
  const x = REISPLEK[doel.wereld].x;
  return { x, y: WERELDEN.heuvel.vloer(x) - 210 };
}

// Onder de grond, in de lucht en onder water klinkt altijd hun eigen liedje.
function muziekVoor() {
  if (s.vrolijk && s.wereld !== 'lucht') return 'feest';
  if (s.wereld !== 'heuvel') return s.wereld;
  return { mode: 'mode', slaap: 'slaap', sneeuw: 'sneeuw' }[s.id] || 'heuvel';
}
const speelMuziek = () => Geluid.muziek(muziekVoor(), s.melodie);

function reis(soort, naar) {
  const t = s.tina;
  s.reis = { soort, naar, t: 0, gewisseld: false, vanX: t.x, vanY: t.y };
  t.vx = t.vy = 0;
  t.draai = null;
  wisVerhaal();
  if (soort === 'duik') Geluid.fx.plons();
  Geluid.fx.reis();
}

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
  else if (naar === 'water') { t.x = 420; t.y = 290; t.richting = 1; t.opGrond = false; }
  else {
    t.x = soort === 'trap' ? PLEK.hol - 160 : soort === 'boven' ? PLEK.kikker - 150 : PLEK.ballon + 160;
    t.y = WERELDEN.heuvel.vloer(t.x);
    t.richting = soort === 'boven' ? 1 : -1;
  }
  for (const v of s.volgers) { v.x = t.x - 30; v.y = t.y - 70; }
  vosBijTina();
  Camera.spring();
  speelMuziek();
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
      t.y = r.vanY - 6 - f * f * 300;
    } else if (r.soort === 'trap') {
      t.x = meng(r.vanX, PLEK.schacht, glad(0, 0.3, f));
      t.y = r.vanY - f * 340;
      t.loop += dt * 14;
    } else if (r.soort === 'duik') {
      t.x = meng(r.vanX, PLEK.kikker + 10, glad(0, 0.8, f));
      t.y = r.vanY - Math.sin(f * Math.PI) * 130 + f * f * 70;
      if (f > 0.92 && !r.plons) {
        r.plons = true;
        Geluid.fx.plons();
        spat(t.x, t.y - 20, 22, 'bubbel', 230, { g: 300 });
      }
    } else if (r.soort === 'boven') t.y = r.vanY - f * 120;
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

function naAankomst() {
  const eerste = !s.bezocht[s.wereld];
  s.bezocht[s.wereld] = true;
  if (s.klaar != null) return;
  const nu = AV().opdracht(s);
  if (eerste && s.wereld !== 'heuvel') { zegNu('alg.' + s.wereld); zeg(nu); }
  else zegNu(nu);
}

// Pijltje omhoog of omlaag op een bijzondere plek.
function richtingDruk(welke) {
  const t = s.tina;
  if (s.reis || s.vast) return false;
  if (s.wereld === 'heuvel' && t.opGrond) {
    if (welke === 'omlaag' && bij(PLEK.hol, 120)) { reis('hol', 'onder'); return true; }
    if (welke === 'omhoog' && bij(PLEK.ballon, 110)) { reis('ballon', 'lucht'); return true; }
    if (welke === 'omlaag' && AV().duiken && bij(REISPLEK.water.x, REISPLEK.water.marge)) { reis('duik', 'water'); return true; }
  } else if (s.wereld === 'onder') {
    if (welke === 'omhoog' && bij(PLEK.schacht, 100)) { reis('trap', 'heuvel'); return true; }
  } else if (s.wereld === 'lucht') {
    if (welke === 'omlaag' && bij(PLEK.luchtBallon, 140) && t.y > 420) { reis('terug', 'heuvel'); return true; }
  }
  return false;
}

// ───────────────────────── Pirouette ─────────────────────────

// De spatiebalk. Alles in de buurt reageert.
function pirouette() {
  const t = s.tina;
  if (s.reis || s.vast || (t.draai != null && t.draai < 0.75)) return;
  t.draai = 0;
  if (!t.opGrond && !WERELDEN[s.wereld].vrij) t.vy = Math.min(t.vy, -240);
  Geluid.fx.draai();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    deeltje('fonkel', t.x + Math.cos(a) * 40, t.y - 60 + Math.sin(a) * 30, { vx: Math.cos(a) * 190, vy: Math.sin(a) * 140, leven: 0.8 });
  }
  deeltje('noot', t.x + 30, t.y - 120, { vx: 40, vy: -80, leven: 1.2, r: 9, kleur: '#f4d476' });

  // Het avontuur gaat voor; zegt het "true", dan reageert dat vriendje niet nog eens.
  const zelf = !!AV().draai?.(s, t);
  if (s.wereld === 'heuvel') draaiOpHeuvel(t, zelf);
  else if (s.wereld === 'onder') draaiOnder(t, zelf);
  else if (s.wereld === 'lucht') draaiInLucht(t, zelf);
  else spat(t.x, t.y - 60, 24, 'bubbel', 240, { g: -90, leven: 1.4 });
}

function draaiOpHeuvel(t, zelf) {
  const vloer = WERELDEN.heuvel.vloer;
  if (!s.sneeuw) {
    let geopend = 0;
    BLOEMEN.forEach((b, i) => {
      if (Math.abs(b.x - t.x) < 190 && !s.bloemDoel[i]) {
        s.bloemDoel[i] = true;
        geopend++;
        spat(b.x, vloer(b.x) + b.dy - 30, 4, 'fonkel', 80);
      }
    });
    for (let i = 0; i < Math.min(2, geopend) && s.vlinders.length < 12; i++) {
      s.vlinders.push({ x: t.x + tussen(-90, 90), y: t.y - 30, thuisX: t.x + tussen(-220, 220), hoogte: tussen(90, 230), f: tussen(0, 9), kleur: kies(KLEUREN) });
    }
    if (bij(PLEK.bloem, 190)) {
      s.bloemOpenDoel = 1;
      spat(PLEK.bloem, vloer(PLEK.bloem) - 130, 14, 'hart', 160);
    }
  }
  PADDENSTOELEN.heuvel.forEach((p, i) => {
    if (bij(p.x, 150)) { p.veer = 1; Geluid.fx.paddenstoel(i + 3); }
  });
  if (zelf) return;
  if (bij(PLEK.egel, 160) && s.vriend.egel === 'wakker') {
    s.egelSprong = 1;
    Geluid.fx.giechel();
    zegNu('alg.egel');
  }
  if (bij(PLEK.kikker + 78, 220) && s.vriend.kikker === 'wakker') { s.kikkerSprong = 1; Geluid.fx.kwaak(); }
}

function draaiOnder(t, zelf) {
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
    spat(bij(1120, 190) ? 1120 : 2540, WERELDEN.onder.vloer(t.x) - 70, 24, 'fonkel', 240, { g: 0 });
  }
  if (!zelf && bij(PLEK.mol + 20, 250)) {
    if (s.vriend.mol === 'slaapt') {
      s.vriend.mol = 'wakker';
      Geluid.fx.gaap();
    } else if (s.vriend.mol === 'wakker') {
      Geluid.fx.giechel();
      spat(PLEK.mol - 6, WERELDEN.onder.vloer(PLEK.mol) - 110, 8, 'hart', 100);
    }
  }
}

function draaiInLucht(t, zelf) {
  WOLKEN.forEach((w, i) => {
    if (Math.hypot(w.x - t.x, w.y - (t.y - 60)) < 220) {
      s.wolken[i] = 4;
      Geluid.fx.wolk();
      for (let k = 0; k < 14; k++) deeltje('fonkel', w.x + tussen(-80, 80) * w.s, w.y + 20, { vx: 0, vy: tussen(60, 160), leven: tussen(0.8, 1.5) });
    }
  });
  if (zelf) return;
  const uil = uilPlek(s);
  if (s.vriend.uil === 'wakker' && Math.hypot(uil.x - t.x, uil.y - t.y) < 200) {
    Geluid.fx.giechel();
    spat(uil.x, uil.y - 60, 8, 'hart', 100);
  }
  const m = PLEK.maan;
  if (s.vriend.maan === 'wakker' && Math.hypot(m.x - t.x, m.y - (t.y - 60)) < 300) {
    Geluid.fx.ster();
    spat(m.x, m.y, 22, 'fonkel', 280, { g: 0 });
  }
}

// ───────────────────────── Elke tel ─────────────────────────

function beweeg(dt) {
  const t = s.tina;
  const w = WERELDEN[s.wereld];
  const dx = (toetsen.rechts ? 1 : 0) - (toetsen.links ? 1 : 0);
  if (dx) { t.richting = dx; s.stil = Math.min(s.stil, 12); s.gelopen += dt; }

  // Vliegen en zwemmen.
  if (w.vrij) {
    const water = s.wereld === 'water';
    const dy = (toetsen.omlaag ? 1 : 0) - (toetsen.omhoog ? 1 : 0);
    t.vx += (dx * (water ? 290 : 360) - t.vx) * Math.min(1, dt * (water ? 3.5 : 5));
    t.vy += (dy * (water ? 260 : 320) - t.vy) * Math.min(1, dt * (water ? 3.5 : 5));
    t.x = klem(t.x + t.vx * dt, 60, w.breed - 60);
    t.y = klem(t.y + (t.vy + Math.sin(s.t * 3) * 14) * dt, w.boven, w.beneden);
    t.opGrond = false;
    if (Math.random() < dt * (dx || dy ? (water ? 8 : 26) : (water ? 2 : 7))) {
      if (water) deeltje('bubbel', t.x + t.richting * 34, t.y - 90, { vx: tussen(-10, 10), vy: -80, leven: 1.6, r: tussen(3, 7) });
      else deeltje('fonkel', t.x - t.richting * 20 + tussen(-12, 12), t.y - 30, { vx: -t.vx * 0.2, vy: tussen(20, 60), leven: 0.9, r: 5 });
    }
    // Blijven duwen aan de rand brengt je ook thuis.
    const rand = water ? toetsen.omhoog && t.y < w.boven + 6 : toetsen.omlaag && t.y > w.beneden - 6;
    s.laag = rand ? s.laag + dt : 0;
    if (s.laag > (water ? 0.6 : 1.8)) reis(water ? 'boven' : 'terug', 'heuvel');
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
          spat(t.x, t.y + 6, 7, 'bubbel', 130, { g: 400 });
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
      spat(p.x, top, 12, 'fonkel', 200);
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

function pak(ding) {
  ding.weg = true;
  const isSter = ding.soort === 'ster';
  const n = isSter ? ++s.sterren : ++s.wortels;
  if (isSter) Geluid.fx.ster(); else Geluid.fx.hap();
  spat(ding.x, ding.y, 10, 'fonkel', 170, { kleur: isSter ? '#f4d476' : '#e8934a' });
  deeltje('getal', ding.x, ding.y - 30, { vx: 0, vy: -70, leven: 1.1, woord: String(n) });
  const plaatje = isSter ? (g) => ster(g, 0, 0, 26) : (g) => tekenWortel(g, 0, 0, 1.7);
  if (n <= 10) toonTel(n, plaatje);
  // Samen hardop tellen, zolang er niemand anders aan het praten is.
  if (!huidig && !rij.length && n <= 10) Geluid.zeg('tel.' + n);
}

function deeltjesStap(dt) {
  for (const d of s.deeltjes) {
    d.oud += dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vy += d.g * dt;
  }
  s.deeltjes = s.deeltjes.filter((d) => d.oud < d.leven);
}

function stap(dt) {
  // Het menu zet alles stil; een leermoment ook, op de snippers na.
  if (Menu.open) return;
  if (Leer.open) { Leer.stap(dt); return; }
  s.t += dt;
  const t = s.tina;
  const av = AV();

  // Geplande gebeurtenissen.
  for (const k of [...s.timers]) {
    k.sec -= dt;
    if (k.sec <= 0) {
      s.timers.splice(s.timers.indexOf(k), 1);
      k.doe();
    }
  }

  // Alles wat rustig naar zijn nieuwe stand beweegt.
  const dag = scherm === 'spel' && av.dag ? av.dag(s) : 0;
  s.dag += klem(dag - s.dag, -dt * 0.35, dt * 0.35);
  s.noorderlicht += klem(s.noorderDoel - s.noorderlicht, -dt * 0.4, dt * 0.4);
  s.bloemOpen += klem(s.bloemOpenDoel - s.bloemOpen, -dt, dt * 0.9);
  s.bloemDoel.forEach((aan, i) => { if (aan) s.bloemen[i] = Math.min(1, (s.bloemen[i] || 0) + dt * 2); });
  for (const i in s.wolken) s.wolken[i] = Math.max(0, s.wolken[i] - dt);
  for (const p of [...PADDENSTOELEN.heuvel, ...PADDENSTOELEN.onder]) p.veer = Math.max(0, (p.veer || 0) - dt * 3);
  s.wormBlij = Math.max(0, s.wormBlij - dt);
  s.kikkerSprong = Math.max(0, s.kikkerSprong - dt * 1.4);
  s.egelSprong = Math.max(0, s.egelSprong - dt * 1.6);

  deeltjesStap(dt);

  for (const v of s.vlinders) {
    v.x += (v.thuisX + Math.sin(s.t * 0.8 + v.f) * 90 - v.x) * dt * 0.8;
    v.y += (WERELDEN.heuvel.vloer(v.x) - v.hoogte + Math.sin(s.t * 2.3 + v.f) * 30 - v.y) * dt * 1.2;
  }

  if (scherm !== 'spel') return;

  if (s.reis) reisStap(dt);
  else {
    if (s.schuif != null) {
      t.x += (s.schuif - t.x) * Math.min(1, dt * 4);
      t.richting = Math.sign(s.schuif - t.x) || t.richting;
      t.loop += dt * 10;
      t.y = WERELDEN[s.wereld].vloer(t.x);
      t.vx = t.vy = 0;
      t.opGrond = true;
      if (Math.abs(s.schuif - t.x) < 4) { s.schuif = null; t.loop = 0; }
    } else if (!s.vast) beweeg(dt);
    if (t.draai != null) {
      t.draai += dt / 0.95;
      if (t.draai >= 1) t.draai = null;
      else if (Math.random() < dt * 26) deeltje('fonkel', t.x + tussen(-55, 55), t.y - tussen(10, 140), { vy: -40, leven: 0.7 });
    }
  }
  vosStap(dt);
  const vrij = WERELDEN[s.wereld].vrij;
  const stilTina = !s.reis && !s.vast && s.schuif == null && t.draai == null && (t.opGrond || vrij) && Math.abs(t.vx) < 20 && !toetsen.links && !toetsen.rechts;
  rustStap(t, stilTina, held, dt);
  rustStap(Vos, !s.reis && Vos.draai == null && (Vos.opGrond || vrij) && Math.abs(Vos.vx) < 20 && !opCatwalk(), maatWie(), dt);
  t.zwaai += (klem(Math.abs(t.vx) / 1500 + (t.opGrond ? 0 : t.vy / 2500), -0.3, 0.3) - t.zwaai) * Math.min(1, dt * 7);

  if (s.wereld !== 'heuvel' && t.x > 700) s.wegGeweest = true;

  // Vriendjes die achter Tina aan komen.
  s.volgers.forEach((v, i) => {
    const doelX = v.naar ? v.naar.x : t.x - t.richting * (50 + i * 34) + Math.sin(s.t * 2 + i) * 12;
    const doelY = v.naar ? v.naar.y : t.y - 76 + Math.sin(s.t * 3 + i * 1.7) * 18;
    if (Math.abs(doelX - v.x) > 6) v.richting = Math.sign(doelX - v.x);
    v.x += (doelX - v.x) * Math.min(1, dt * 3.5);
    v.y += (doelY - v.y) * Math.min(1, dt * 3.5);
  });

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

  for (const v of [...s.vliegend]) {
    v.t += dt;
    const f = glad(0, 1.1, v.t);
    v.x = meng(v.vanX, t.x, f);
    v.y = meng(v.vanY, t.y - 90, f) - Math.sin(f * Math.PI) * 130;
    if (Math.random() < dt * 40) deeltje('fonkel', v.x, v.y, { leven: 0.7 });
    if (v.t >= 1.15) {
      s.vliegend.splice(s.vliegend.indexOf(v), 1);
      aangekomen(v);
    }
  }

  if (!s.reis) {
    av.stap?.(s, dt);
    // Staat Tina bij de ingang die ze nodig heeft? Dan een tip.
    const doel = s.klaar == null && av.volgende?.(s);
    if (doel && s.wereld === 'heuvel' && doel.wereld !== 'heuvel' && t.opGrond && !s.vliegend.length) {
      const ingang = REISPLEK[doel.wereld];
      tip(doel.wereld, bij(ingang.x, ingang.marge), ingang.zin);
    }
  }

  if (s.klaar != null) klaarStap(dt);
  else if (!huidig && !rij.length && !s.reis && !s.vliegend.length) {
    // Al een poosje niets gebeurd: nog eens zeggen wat de bedoeling is.
    s.stil += dt;
    if (s.stil > 20) { s.stil = 0; zeg(av.opdracht(s)); }
  }

  weerStap(dt);
  if (s.sneeuw && s.wereld !== 'onder' && Math.random() < dt * 22) {
    deeltje('vlok', tussen(0, B), -8, { vx: tussen(-20, 20), vy: tussen(40, 90), leven: 9, r: tussen(2, 5), scherm: true });
  }

  vertel(dt);
  Camera.stap(dt);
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
    rust: t.rust,
    zwaai: t.zwaai,
    ...extra,
  };
}

function tekenTinaInWereld() {
  const t = s.tina;
  const r = s.reis && !s.reis.gewisseld ? s.reis : null;
  if (!WERELDEN[s.wereld].vrij && !r) {
    const grond = WERELDEN[s.wereld].vloer(t.x);
    const klein = klem(1 - (grond - t.y) / 400, 0.35, 1);
    ovaal(ctx, t.x, grond + 2, 32 * klein, 8 * klein, 'rgba(45,25,60,.24)');
  }
  const extra = {};
  if (r) {
    const f = klem(r.t / REISDUUR[r.soort], 0, 1);
    if (r.soort === 'hol' || r.soort === 'duik') {
      if (f >= 1) return;
      const begin = r.soort === 'hol' ? 0.4 : 0.75;
      extra.schaal = 1 - glad(begin, 1, f) * 0.85;
      extra.draai = (f * 2) % 1;
    }
    if (r.soort === 'trap') { extra.lucht = false; extra.loop = t.loop; }
    if (r.soort === 'ballon') extra.lucht = false;
  }
  tekenFiguur(ctx, held, t.x, t.y, uiterlijk(extra));
  if (r && r.soort === 'ballon' && r.t > REISDUUR.ballon * 0.25) {
    // Tina staat in het mandje: teken de voorkant er nog eens overheen.
    const y = t.y + 4 + Math.sin(s.t * 1.3) * 5;
    vlak(ctx, [t.x - 30, y - 42, t.x + 30, y - 42, t.x + 28, y + 2, t.x - 28, y + 2], '#bd8a58', INKT, 3);
    for (let i = 0; i < 3; i++) lijn(ctx, [t.x - 29, y - 30 + i * 11, t.x + 29, y - 30 + i * 11], INKT, 1.6);
    vlak(ctx, [t.x - 35, y - 48, t.x + 35, y - 48, t.x + 35, y - 38, t.x - 35, y - 38], KLEUR.hout, INKT, 2.4);
  }
}

function tekenLekkers() {
  for (const ding of s.lekkers[s.wereld]) {
    if (ding.weg || ding.x < s.cam.x - 60 || ding.x > s.cam.x + B / s.cam.z + 60) continue;
    const y = ding.y + Math.sin(s.t * 3 + ding.x) * 5;
    gloed(ctx, ding.x, y, 40, '255,238,160', 0.65);
    if (ding.soort === 'ster') ster(ctx, ding.x, y, 19, Math.sin(s.t * 2 + ding.x) * 0.3);
    else tekenWortel(ctx, ding.x, y, 1.05, 0.5 + Math.sin(s.t * 2 + ding.x) * 0.15);
  }
}

function tekenVolgers() {
  s.volgers.forEach((v, i) => {
    if (v.soort === 'vlieg') tekenVuurvlieg(ctx, v.x, v.y, s.t + i);
    else tekenVisje(ctx, v.x, v.y, s.t + i, v.richting || 1, 0.85);
  });
}

function tekenVriendjes() {
  const vloer = WERELDEN.heuvel.vloer;
  if (s.vriend.egel !== 'weg') {
    tekenEgel(ctx, PLEK.egel, vloer(PLEK.egel) - Math.sin(s.egelSprong * Math.PI) * 45 + 3, s.t, s.tina.x < PLEK.egel ? -1 : 1,
      { sjaal: s.egelSjaal, slaapt: s.vriend.egel === 'slaapt' });
  }
  if (s.vriend.kikker !== 'weg') {
    const x = PLEK.kikker + 78;
    tekenKikker(ctx, x, vloer(x) + 40 - Math.sin(s.kikkerSprong * Math.PI) * 90, s.t, { schaal: 0.9, slaapt: s.vriend.kikker === 'slaapt' });
  }
}

// Alles wat in een wereld leeft, van achter naar voor.
function tekenBewoners(spelen) {
  const av = AV();
  if (spelen) av.teken?.(s, 'achter');
  if (s.wereld === 'heuvel') tekenVriendjes();
  tekenLekkers();
  if (spelen) av.teken?.(s, 'midden');
  if (s.wereld === 'heuvel') for (const v of s.vlinders) tekenVlinder(ctx, v.x, v.y, s.t + v.f, v.kleur);
  if (spelen) {
    tekenVolgers();
    if (!s.a.verstopt) { vosTeken(); tekenTinaInWereld(); }
    av.teken?.(s, 'voor');
  }
}

// Onderaan even laten zien welke knop wat doet.
let hulpTot = 0;
let hulpWie = '';
function tekenKnoppenhulp(dt) {
  if (s.gewisseld !== undefined && s.gewisseld !== hulpWie) { hulpWie = s.gewisseld; hulpTot = 7; }
  if (s.t < 0.1) { hulpTot = 12; hulpWie = s.gewisseld; }
  hulpTot -= dt;
  if (hulpTot <= 0 || Menu.open || Leer.open || s.reis || matchMedia('(pointer: coarse)').matches) return;
  const rij_ = Pad.actief
    ? [['kruis', 'springen'], ['vierkant', 'toveren'], ['rondje', 'kleur'], ['driehoek', 'hoed'], ['l1', 'wissel'], ['options', 'menu']]
    : [['spatie', 'toveren'], ['C', 'kleur'], ['V', 'hoed'], ['X', 'wissel'], ['Esc', 'menu']];
  ctx.save();
  ctx.globalAlpha = klem(hulpTot, 0, 1) * 0.96;
  ctx.font = `800 25px ${LEES}`;
  const breedtes = rij_.map(([, w]) => 56 + ctx.measureText(w).width + 26);
  const totaal = breedtes.reduce((a, b) => a + b, 0) + 16;
  const krimp = Math.min(1, (B - 40) / totaal);
  ctx.translate(B / 2, HOOG - 42);
  ctx.scale(krimp, krimp);
  ctx.fillStyle = 'rgba(23,17,31,.82)';
  ctx.fillRect(-totaal / 2, -30, totaal, 60);
  let x = -totaal / 2 + 8;
  rij_.forEach(([knop, woord], i) => {
    tekenKnopje(ctx, x + 30, 0, knop, 19);
    ctx.fillStyle = '#fdf8ec';
    ctx.font = `800 25px ${LEES}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(woord, x + 56, 1);
    x += breedtes[i];
  });
  ctx.textBaseline = 'alphabetic';
  ctx.restore();
}

function tekenHints() {
  if (s.reis || s.vast || s.vliegend.length || s.klaar != null) return;
  const t = s.tina;
  const vloer = WERELDEN[s.wereld].vloer;
  const doel = AV().volgende?.(s);
  let toets = false;
  const laat = (x, y, soort) => { tekenToets(ctx, x, y, soort, s.t); toets = true; };
  const weg = (wereld) => s.wegGeweest || doel?.wereld !== wereld;

  // De uitwegen.
  if (s.wereld === 'onder' && weg('onder') && bij(PLEK.schacht, 100)) laat(PLEK.schacht + 95, vloer(PLEK.schacht) - 170, 'omhoog');
  if (s.wereld === 'lucht' && weg('lucht') && bij(PLEK.luchtBallon, 140) && t.y > 420) laat(PLEK.luchtBallon + 130, 560, 'omlaag');
  if (s.wereld === 'water' && weg('water') && t.y < 280) laat(t.x + 100, t.y - 90 < 60 ? 60 : t.y - 90, 'omhoog');

  if (doel) {
    // De ingang die Tina nodig heeft.
    if (s.wereld === 'heuvel' && doel.wereld !== 'heuvel') {
      const r = REISPLEK[doel.wereld];
      if (bij(r.x, r.marge)) laat(r.x + r.dx, vloer(r.x) - r.hoog, r.toets);
    }
    // Iets doen op de plek zelf.
    if (doel.wereld === s.wereld && doel.toets) {
      const afstand = WERELDEN[s.wereld].vrij ? Math.hypot(doel.x - t.x, doel.y - (t.y - 60)) : Math.abs(doel.x - t.x);
      if (afstand < doel.bereik) laat(doel.x + (doel.dx || 0), doel.toetsY ?? doel.y - 60, doel.toets);
    }
  }

  // Helemaal aan het begin: laat zien waarmee je loopt.
  if (s.wereld === 'heuvel' && s.gelopen < 0.5 && !toets) {
    tekenToets(ctx, t.x - 75, t.y - 195, 'links', s.t);
    tekenToets(ctx, t.x + 75, t.y - 195, 'rechts', s.t);
    return;
  }

  // Wie bestuur je? Een wijzertje erboven, ook voor de tweede speler.
  const wijzer = (x, y, kleur) => {
    const d = Math.sin(s.t * 4) * 4;
    vlak(ctx, [x - 20, y - 26 + d, x + 20, y - 26 + d, x, y + d], '#2b2150', null);
    vlak(ctx, [x - 14, y - 22 + d, x + 14, y - 22 + d, x, y - 6 + d], kleur, null);
  };
  if (!s.reis) {
    wijzer(t.x, t.y - 186, '#f4d476');
    if (Vos.mee) wijzer(Vos.x, Vos.y - 186, '#7fb6e4');
  }

  if (!doel || toets) return;
  const d = wijsNaar(doel);
  const ver = Math.hypot(d.x - t.x, d.y - (t.y - 60));
  if (WERELDEN[s.wereld].vrij) {
    const hoek = Math.atan2(d.y - (t.y - 60), d.x - t.x);
    if (ver > 300) tekenWijspijl(ctx, t.x + Math.cos(hoek) * 115, t.y - 65 + Math.sin(hoek) * 115, hoek, s.t);
  } else if (Math.abs(d.x - t.x) > 300) {
    const kant = Math.sign(d.x - t.x);
    tekenWijspijl(ctx, t.x + kant * 95, t.y - 195, kant > 0 ? 0 : Math.PI, s.t);
  } else tekenWijspijl(ctx, d.x, d.y - 40, Math.PI / 2, s.t);
}

const hudHad = [];
const hudFlits = [];

const HUD_MAAT = 1.2;
function tekenScorebord(dt) {
  ctx.save();
  ctx.scale(HUD_MAAT, HUD_MAAT);
  const vakjes = AV().hud(s);
  const klein = vakjes.length > 3;
  const r = klein ? 29 : 36;
  const stap_ = klein ? 66 : 84;
  vakjes.forEach((vak, i) => {
    if (vak.heeft && hudHad[i] === false) hudFlits[i] = 1;
    hudHad[i] = vak.heeft;
    hudFlits[i] = Math.max(0, (hudFlits[i] || 0) - dt * 0.6);
    const x = 22 + r + i * stap_;
    const y = 56;
    const groot = r * (1 + hudFlits[i] * 0.35 * Math.abs(Math.sin(hudFlits[i] * 14)));
    if (vak.heeft) gloed(ctx, x, y, groot * 1.8, '255,225,120', 0.9);
    // Wat er nu gezocht wordt, klopt zachtjes.
    if (vak.nu) gloed(ctx, x, y, groot * (1.7 + Math.sin(s.t * 4) * 0.25), '255,255,255', 0.95);
    ovaal(ctx, x, y, groot, groot, vak.heeft || vak.nu ? KLEUR.papier : 'rgba(90,60,130,.45)', vak.heeft ? null : 'rgba(253,248,236,.8)', 0, 3);
    ctx.save();
    if (!vak.heeft && !vak.woord && !vak.nu) ctx.globalAlpha = 0.45;
    ctx.translate(x, y);
    ctx.scale(r / 36, r / 36);
    vak.teken();
    ctx.restore();
    if (vak.woord && !vak.heeft) tekst(ctx, vak.woord, x + r * 0.55, y + r * 0.7, 22);
  });
  const teller = (x, soort, n) => {
    vorm(ctx, [x, 108, x + 54, 104, x + 108, 108, x + 112, 130, x + 106, 152, x + 54, 155, x + 2, 152, x - 4, 130], 'rgba(56,38,63,.55)', null);
    if (soort === 'ster') ster(ctx, x + 28, 130, 16);
    else tekenWortel(ctx, x + 28, 130, 0.82);
    tekst(ctx, String(n), x + 76, 131, 30, KLEUR.wit, null);
  };
  teller(24, 'wortel', s.wortels);
  teller(146, 'ster', s.sterren);
  ctx.restore();
}

// Plek in de wereld omgerekend naar het scherm (in spelpunten).
const opScherm = (x, y) => [(x - s.cam.x) * s.cam.z, (y - s.cam.y) * s.cam.z];

function tekenWereld(spelen) {
  const t = s.tina;
  const z = s.cam.z;
  // Op hele tekenpunten, zodat de pixels niet kruipen.
  const k = z * ctx.getTransform().a;
  const cam = { x: Math.round(s.cam.x * k) / k, y: Math.round(s.cam.y * k) / k };
  const breed = B / z;

  // De achtergrond zoomt maar een beetje mee: dat geeft diepte.
  const ver = 1 + Math.max(0, z - 0.9) * 0.3;
  ctx.save();
  ctx.translate(B / 2, HOOG / 2);
  ctx.scale(ver, ver);
  ctx.translate(-B / 2, -HOOG / 2);
  const camVer = { x: cam.x, y: klem(cam.y, -220, 0) };
  if (s.wereld === 'heuvel') tekenHemel(ctx, B, camVer, s);
  else if (s.wereld === 'onder') tekenOnderAchter(ctx, B, camVer, s);
  else if (s.wereld === 'lucht') tekenLuchtAchter(ctx, B, camVer, s);
  else tekenWaterAchter(ctx, B, camVer, s);
  ctx.restore();

  ctx.save();
  ctx.scale(z, z);
  ctx.translate(-cam.x, -cam.y);
  if (s.wereld === 'heuvel') {
    // De ballon stijgt op als Tina erin zit.
    s.ballonLift = s.reis && s.reis.soort === 'ballon' && !s.reis.gewisseld ? Math.pow(klem(s.reis.t / REISDUUR.ballon, 0, 1), 2) * 300 : 0;
    tekenHeuvelGrond(ctx, breed, cam, s);
    tekenBewoners(spelen);
  } else if (s.wereld === 'onder') {
    tekenOnderGrond(ctx, breed, cam, s);
    tekenBewoners(spelen);
    // Knus schemerlicht met een lichtkring om Tina heen.
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.restore();
    const straal = 120;
    const v = ctx.createRadialGradient(t.x, t.y - 60, straal, t.x, t.y - 60, 640);
    v.addColorStop(0, 'rgba(25,8,35,0)');
    v.addColorStop(1, 'rgba(25,8,35,.42)');
    ctx.fillStyle = v;
    ctx.fillRect(cam.x - 10, cam.y - 10, breed + 20, HOOG / z + 20);
    gloed(ctx, t.x, t.y - 60, 130, '255,215,170', 0.14);
  } else if (s.wereld === 'lucht') {
    tekenLuchtVoor(ctx, breed, cam, s);
    tekenBewoners(spelen);
  } else {
    tekenWaterGrond(ctx, breed, cam, s);
    tekenBewoners(spelen);
  }
  tekenVoorgrond(ctx, breed, cam, s);

  tekenDeeltjes(false);
  for (const v of s.vliegend) {
    gloed(ctx, v.x, v.y, 75, '255,235,150', 1);
    v.teken(ctx, v.x, v.y);
  }
  if (spelen) tekenHints();
  ctx.restore();
}

function teken(dt) {
  schermCtx.setTransform(1, 0, 0, 1, 0, 0);
  schermCtx.fillStyle = '#17111f';
  schermCtx.fillRect(0, 0, doek.width, doek.height);
  schermCtx.setTransform(schaal, 0, 0, schaal, randX, randY);
  schermCtx.save();
  schermCtx.beginPath();
  schermCtx.rect(0, 0, B, HOOG);
  schermCtx.clip();
  ctx = Pixel.begin(B, HOOG, schaal) || schermCtx;

  const film = scherm === 'trailer';
  const spelen = scherm === 'spel';
  const t = s.tina;
  if (film) Trailer.teken();
  else tekenWereld(spelen);

  if (spelen) AV().voorScherm?.(s);
  if (!film) tekenDeeltjes(true);
  if (spelen && !s.a.verstopt) { tekenScorebord(dt); tekenLeerkaart(dt); }

  // Rond gordijn bij het reizen tussen de werelden.
  const r = s.reis;
  if (r) {
    const voor = REISDUUR[r.soort];
    const dicht = r.gewisseld ? 1 - klem(r.t / 0.6, 0, 1) : klem((r.t - voor) / 0.5, 0, 1);
    if (dicht > 0) {
      const [sx, sy] = opScherm(t.x, t.y - 60);
      const cx = klem(sx, 0, B);
      const cy = klem(sy, 0, HOOG);
      const straal = Math.hypot(B, HOOG) * Math.pow(1 - dicht, 1.6);
      ctx.beginPath();
      ctx.rect(0, 0, B, HOOG);
      ctx.arc(cx, cy, straal, 0, TAU, true);
      ctx.fillStyle = '#2b2150';
      ctx.fill('evenodd');
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU + s.t * 3;
        fonkel(ctx, cx + Math.cos(a) * straal, cy + Math.sin(a) * straal, 14 * dicht, '#f4d476', s.t * 4);
      }
    }
  }

  Pixel.toon(schermCtx, randX, randY);
  ctx = schermCtx;
  if (film) Trailer.bovenop(ctx);
  // Alles om te lezen komt op volle scherpte bovenop.
  if (spelen) {
    tekenKnoppenhulp(dt);
    Leer.teken();
  }
  schermCtx.restore();
}

// ───────────────────────── Het boek met avonturen ─────────────────────────

const kaarten = [];
let gekozen = 0;
let begroet = false;

function tekenKaarten() {
  for (const k of kaarten) {
    Pixel.plaatje(k.plaatje, 220, 140, 0.68, (g) => k.av.icoon(g));
    k.medaille.hidden = !gedaan[k.id];
  }
}

function bouwBoek() {
  Object.entries(AVONTUREN).forEach(([id, av], i) => {
    const knop = document.createElement('button');
    knop.type = 'button';
    knop.className = 'kaart';
    const plaatje = document.createElement('canvas');
    plaatje.width = 440;
    plaatje.height = 280;
    plaatje.setAttribute('aria-hidden', 'true');
    const naam = document.createElement('span');
    naam.textContent = av.titel;
    const medaille = document.createElement('i');
    medaille.className = 'medaille';
    medaille.setAttribute('aria-label', 'gelukt');
    medaille.textContent = '★';
    knop.append(plaatje, naam, medaille);
    knop.addEventListener('click', () => speel(id));
    knop.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && gekozen !== i) kiesKaart(i, true); });
    $('kaarten').append(knop);
    kaarten.push({ id, av, knop, plaatje, medaille });
  });
}

function kiesKaart(i, hardop) {
  gekozen = (i + kaarten.length) % kaarten.length;
  kaarten.forEach((k, n) => k.knop.classList.toggle('gekozen', n === gekozen));
  kaarten[gekozen].knop.focus({ preventScroll: true });
  kaarten[gekozen].knop.scrollIntoView({ block: 'nearest' });
  if (hardop) {
    Geluid.fx.blad();
    Geluid.zeg('boek.' + kaarten[gekozen].id);
  }
}

function boekToets(naam) {
  const kolommen = kaarten.filter((k) => k.knop.offsetTop === kaarten[0].knop.offsetTop).length || 1;
  const stap_ = { links: -1, rechts: 1, omhoog: -kolommen, omlaag: kolommen }[naam];
  if (stap_) kiesKaart(gekozen + stap_, true);
  else speel(kaarten[gekozen].id);
}

function loslaten() {
  for (const k in toetsen) toetsen[k] = false;
}

function opruimen(id) {
  wisVerhaal();
  rij = [];
  loslaten();
  vosLoslaten();
  wisLeerkaarten();
  for (const p of [...PADDENSTOELEN.heuvel, ...PADDENSTOELEN.onder]) p.veer = 0;
  s = nieuweToestand(id);
  hudHad.length = hudFlits.length = 0;
  $('verder').hidden = true;
}

function naarBoek() {
  opruimen('feest');
  scherm = 'boek';
  document.body.classList.remove('speelt');
  $('start').hidden = true;
  $('boek').hidden = false;
  $('knoppen').hidden = false;
  $('naarboek').hidden = true;
  Menu.sluit();
  Geluid.muziek('heuvel', true);
  tekenKaarten();
  kiesKaart(gekozen, false);
  if (!begroet) {
    begroet = true;
    Geluid.zeg('boek.hallo');
  }
}

function speel(id) {
  Geluid.start();
  opruimen(id);
  scherm = 'spel';
  document.body.classList.add('speelt');
  $('boek').hidden = true;
  $('naarboek').hidden = false;
  document.activeElement?.blur?.();
  const av = AV();
  av.begin(s);
  const t = s.tina;
  t.y = WERELDEN[s.wereld].vloer(t.x);
  s.dag = av.startDag ?? (av.dag ? av.dag(s) : 0);
  s.bezocht.heuvel = true;
  Vos.stil = 99;
  vosBijTina();
  Camera.spring();
  speelMuziek();
  window.focus();
}

// ───────────────────────── Besturing ─────────────────────────

const TOETSNAMEN = { ArrowLeft: 'links', ArrowRight: 'rechts', ArrowUp: 'omhoog', ArrowDown: 'omlaag' };
// Speler twee op hetzelfde toetsenbord: WASD lopen, F draaien, Q kleur, E hoed.
const VOSLOOP = { KeyA: 'links', KeyD: 'rechts', KeyW: 'omhoog', KeyS: 'omlaag' };
const VOSKNOP = { KeyF: 'draai', KeyQ: 'kleren', KeyE: 'hoed' };

// Terug naar het boek, maar midden in een avontuur eerst even vragen.
function vraagBoek() {
  if (scherm !== 'spel') return;
  if (s.klaar != null) naarBoek();
  else Menu.vraagStoppen();
}

// Knoppen van speler één die niet om lopen gaan.
function heldActie(naam) {
  if (scherm !== 'spel' || Leer.open || s.reis) return;
  if (naam === 'wissel') wissel();
  else verkleed(held, naam, s.tina.x, s.tina.y);
}

const EIGEN = { KeyC: 'kleren', KeyV: 'hoed', KeyX: 'wissel' };
const MENUTOETS = { ArrowUp: 'omhoog', ArrowDown: 'omlaag', ArrowLeft: 'links', ArrowRight: 'rechts', Enter: 'kies', ' ': 'kies', Escape: 'terug' };

// Na een avontuur brengt de spatiebalk je terug naar het boek (even wachten,
// zodat druk meedansen dat niet per ongeluk doet).
const magVerder = () => s.knopSinds != null && s.t - s.knopSinds > 2;

function indrukken(naam) {
  if (Leer.open) { if (naam === 'spatie' || naam === 'omhoog') Leer.knop(); return; }
  if (naam === 'spatie') {
    if (magVerder()) naarBoek();
    else pirouette();
    return;
  }
  // Een pijltje dat een reis start, laat Tina niet ook nog springen.
  if (!richtingDruk(naam)) toetsen[naam] = true;
}

window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (Studio.open) { Studio.toets(e); return; }
  if (Menu.open) {
    const m = MENUTOETS[e.key];
    if (m) { e.preventDefault(); if (!e.repeat || m !== 'kies') Menu.knop(m); }
    return;
  }
  const naam = e.code === 'Space' ? 'spatie' : TOETSNAMEN[e.key];
  if (scherm === 'weg') {
    // Wie Alt+F4 of Ctrl+W drukt, wil het venster dicht en niet verder spelen.
    if (/^(F\d|Alt|Control|Meta)/.test(e.key) || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    if (!e.repeat) toch();
    return;
  }
  if (scherm === 'trailer') {
    if (/^F\d/.test(e.key)) return;
    e.preventDefault();
    if (e.key === 'Escape') Trailer.sla();
    else if (!e.repeat) {
      Trailer.houd(e.code);
      Trailer.druk();
    }
    return;
  }
  if (scherm === 'start') {
    // Een toets die nog van het overslaan is ingedrukt, start niet meteen het boek.
    if (e.repeat) return;
    if (e.key === 'Escape') { Menu.toon(); return; }
    // Knoppen die zelf de focus hebben, doen hun eigen ding.
    if (e.target.tagName === 'BUTTON' && (e.code === 'Space' || e.key === 'Enter')) return;
    if (naam || e.key === 'Enter') { e.preventDefault(); begin(); }
    return;
  }
  const kies_ = naam || (e.key === 'Enter' ? 'enter' : null);
  if (scherm === 'boek') {
    if (e.key === 'Escape') { Menu.toon(); return; }
    if (e.target.closest?.('#knoppen')) return;
    if (!kies_) return;
    e.preventDefault();
    if (!e.repeat) boekToets(kies_);
    return;
  }
  if (e.key === 'Escape') { if (s.klaar != null) naarBoek(); else Menu.toon(); return; }
  if (Leer.open) {
    if (e.key === 'Enter' || naam) { e.preventDefault(); if (!e.repeat) Leer.knop(); }
    return;
  }
  if (EIGEN[e.code]) { if (!e.repeat) heldActie(EIGEN[e.code]); return; }
  if (VOSLOOP[e.code]) {
    vosErbij();
    Vos.toetsen[VOSLOOP[e.code]] = true;
    return;
  }
  if (VOSKNOP[e.code]) { if (!e.repeat) vosActie(VOSKNOP[e.code]); return; }
  if (e.key === 'Enter' && !$('verder').hidden) { e.preventDefault(); naarBoek(); return; }
  if (!naam) return;
  e.preventDefault();
  if (!e.repeat) indrukken(naam);
});

window.addEventListener('keyup', (e) => {
  if (Studio.open) { if (e.code === 'Space') e.preventDefault(); return; }
  if (Menu.open) { if (e.code === 'Space') e.preventDefault(); }
  Trailer.los(e.code);
  const naam = TOETSNAMEN[e.key];
  if (VOSLOOP[e.code]) Vos.toetsen[VOSLOOP[e.code]] = false;
  if (naam) toetsen[naam] = false;
  if (naam || (e.code === 'Space' && scherm !== 'start')) e.preventDefault();
});

window.addEventListener('blur', () => { loslaten(); vosLoslaten(); });

// Knoppen voor op een tablet of telefoon.
for (const knop of document.querySelectorAll('[data-toets]')) {
  const naam = knop.dataset.toets;
  knop.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    knop.setPointerCapture?.(e.pointerId);
    Geluid.start();
    if (naam === 'wissel') heldActie('wissel');
    else indrukken(naam);
  });
  for (const soort of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    knop.addEventListener(soort, () => { if (naam !== 'spatie') toetsen[naam] = false; });
  }
  knop.addEventListener('contextmenu', (e) => e.preventDefault());
}

function begin() {
  if (scherm !== 'start') return;
  Geluid.start();
  Geluid.muziekAan(true);
  naarBoek();
}

function openStudio() {
  Geluid.start();
  Geluid.muziekAan(false);
  document.body.classList.add('in-studio');
  // Onthouden: de microfoonvraag kan de pagina opnieuw laden.
  try { sessionStorage.setItem('tina-studio', '1'); } catch { /* dan niet */ }
  Studio.toon(() => {
    try { sessionStorage.removeItem('tina-studio'); } catch { /* dan niet */ }
    Geluid.muziekAan(true);
    document.body.classList.remove('in-studio');
  });
}

// Terug naar het beginscherm (na de trailer).
function naarStart() {
  opruimen('feest');
  scherm = 'start';
  $('start').hidden = false;
}

// Een venster dat rechtstreeks op het spel is geopend (zoals via Steam) mag
// zichzelf sluiten. Kan dat niet, dan blijft het welterusten-scherm staan.
let wegSinds = 0;
let sluitStraks = null;
function afsluiten() {
  opruimen('feest');
  scherm = 'weg';
  Menu.sluit();
  document.body.classList.remove('speelt');
  for (const id of ['start', 'boek', 'knoppen', 'weg-hulp']) $(id).hidden = true;
  $('weg').hidden = false;
  tekenWelterusten();
  Geluid.muziekAan(false);
  Geluid.zeg('weg.dag');
  wegSinds = performance.now();
  sluitStraks = setTimeout(() => {
    window.close();
    // Zijn we er dan nog, dan mocht het niet.
    sluitStraks = setTimeout(() => { $('weg-hulp').hidden = false; }, 600);
  }, 2200);
}

// Toch nog niet naar bed.
function toch() {
  if (scherm !== 'weg' || performance.now() - wegSinds < 700) return;
  clearTimeout(sluitStraks);
  $('weg').hidden = true;
  Geluid.stil();
  Geluid.muziekAan(true);
  Geluid.muziek('heuvel', true);
  naarStart();
}

function tekenWelterusten() {
  Pixel.plaatje($('weg-plaatje'), 260, 165, 0.82, (g) => {
    tekenMaan(g, 219, 43, 15, 0, false, false);
    for (const [x, y, r] of [[34, 30, 6], [22, 92, 4], [120, 30, 5], [236, 104, 5], [190, 12, 4]]) fonkel(g, x, y, r, '#fbf0cc');
    ovaal(g, 122, 152, 98, 11, '#3f6b5b');
    tekenTina(g, 82, 152, { t: 0, richting: 1, slaapt: true, schoenen: true, schaal: 0.9 });
    tekenBalthazar(g, 158, 152, { t: 1, richting: -1, stijl: Vos.stijl, slaapt: true, schaal: 0.9 });
  });
}

$('speel').addEventListener('click', (e) => { e.currentTarget.blur(); begin(); });
$('afsluiten').addEventListener('click', (e) => { e.currentTarget.blur(); Geluid.start(); Menu.toon('weg'); });
$('weg').addEventListener('pointerup', toch);
$('trailer').addEventListener('click', (e) => { e.currentTarget.blur(); Geluid.start(); Trailer.begin(naarStart); });
$('stemmen').addEventListener('click', (e) => { e.currentTarget.blur(); openStudio(); });
$('verder').addEventListener('click', (e) => { e.currentTarget.blur(); naarBoek(); });
$('naarboek').addEventListener('click', (e) => { e.currentTarget.blur(); vraagBoek(); });
$('menuknop').addEventListener('click', (e) => { e.currentTarget.blur(); Geluid.start(); Menu.toon(); });
// Ergens op het scherm tikken gaat verder bij een leermoment.
doek.addEventListener('pointerdown', () => {
  if (scherm === 'trailer') Trailer.houd('vinger');
  else if (Leer.open) Leer.knop();
});
// Geluid mag pas na een tik die is afgemaakt, dus de film start bij het loslaten.
for (const soort of ['pointerup', 'pointercancel']) {
  doek.addEventListener(soort, () => {
    if (scherm !== 'trailer') return;
    if (soort === 'pointerup') Trailer.druk();
    Trailer.los('vinger');
  });
}
function toonLiedjeKnop() {
  $('liedje').classList.toggle('uit', !Geluid.liedje);
  $('liedje').setAttribute('aria-pressed', String(!Geluid.liedje));
  $('geluid').classList.toggle('uit', !Geluid.aan);
  $('geluid').setAttribute('aria-pressed', String(!Geluid.aan));
}
$('liedje').addEventListener('click', (e) => {
  e.currentTarget.blur();
  Geluid.zetLiedje(!Geluid.liedje);
  toonLiedjeKnop();
});
toonLiedjeKnop();
$('geluid').addEventListener('click', (e) => {
  e.currentTarget.blur();
  Geluid.zetAan(!Geluid.aan);
  toonLiedjeKnop();
});
if (!document.fullscreenEnabled) $('scherm').hidden = true;
$('scherm').addEventListener('click', (e) => {
  e.currentTarget.blur();
  const actie = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  actie?.catch(() => {});
});

// ───────────────────────── Starten ─────────────────────────


function tekenHeld() {
  Pixel.plaatje($('held'), 220, 220, 0.82, (g) => {
    gloed(g, 110, 120, 108, '255,226,205', 0.8);
    ovaal(g, 110, 205, 80, 13, KLEUR.salie);
    const f = s.t % 4;
    tekenTina(g, 76, 203, { t: s.t, richting: 1, draai: f < 1 ? f : null, schoenen: true, kroon: true, schaal: 1.02 });
    tekenBalthazar(g, 150, 203, { t: s.t + 1, richting: -1, stijl: Vos.stijl, schaal: 1.02, draai: f > 2 && f < 3 ? f - 2 : null });
    for (let i = 0; i < 7; i++) {
      const a = s.t * 0.6 + (i / 7) * TAU;
      fonkel(g, 110 + Math.cos(a) * 98, 108 + Math.sin(a) * 94, 5 + Math.sin(s.t * 4 + i) * 3, '#f4d476', s.t);
    }
  });
}

let vorige = null;
function lus(nu) {
  const dt = vorige == null ? 0 : Math.min(0.05, (nu - vorige) / 1000);
  vorige = nu;
  Pad.peil(dt);
  if (scherm === 'trailer') Trailer.stap(dt);
  else stap(dt);
  if (scherm === 'start' || scherm === 'boek') Camera.rondkijken();
  teken(dt);
  if (scherm === 'start') tekenHeld();
  requestAnimationFrame(lus);
}

s = nieuweToestand('feest');
bouwBoek();
Stemmen.laad();

// Bij een nieuwe versie van de pagina onthoudt het spel dat je al binnen was.
function herstel(data) {
  let inStudio = location.hash === '#stemmen';
  try { inStudio ||= sessionStorage.getItem('tina-studio') === '1'; } catch { /* dan niet */ }
  if (inStudio) openStudio();
  else if (data?.boek) naarBoek();
  else Trailer.begin(naarStart);
  requestAnimationFrame(lus);
}

window.claude?.hot?.snapshot(() => ({ boek: scherm !== 'start' }));
if (window.claude?.hot?.ready) window.claude.hot.ready(herstel);
else herstel(window.claude?.hot?.data ?? {});
