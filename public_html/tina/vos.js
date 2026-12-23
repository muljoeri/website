'use strict';
// Tina en Balthazar zijn allebei altijd in beeld. Speler één bestuurt er een
// (met L1/R1 wissel je), de ander loopt mee tot speler twee die overneemt.
// Speler twee is gemaakt voor een kind van twee: elke knop doet iets leuks, er
// kan niets fout gaan en wie kwijt is komt vanzelf terug.

const VOS_KLEUREN = [
  ['rood', '#df5f66'], ['geel', '#f0c244'], ['blauw', '#4f8fd6'], ['groen', '#5cab78'],
  ['roze', '#ee86b0'], ['paars', '#9274cc'], ['oranje', '#f0903f'],
];
const VOS_HOEDEN = ['baret', 'rand', 'pet', 'bloem'];
const VOS_BRILLEN = ['rond', 'hart', 'ster', 'vierkant'];
const TINA_TOOIEN = ['bloem', 'strik', 'diadeem', 'krans'];

let held = 'tina';            // wie speler één bestuurt: 'tina' | 'balt'
try { held = localStorage.getItem('tina-held') === 'balt' ? 'balt' : 'tina'; } catch { /* mag */ }
const maatWie = () => (held === 'tina' ? 'balt' : 'tina');
const NAMEN = { tina: 'Tina', balt: 'Balthazar' };

const Vos = {
  mee: false,                 // speelt de tweede speler mee?
  toetsen: { links: false, rechts: false, omhoog: false, omlaag: false },
  stijl: { jas: '#2f9f98', hoed: 'baret', hoedKleur: '#df5f66', bril: 'rond', sjaal: '#f0c244', schoen: '#8f55a0' },
  x: 0, y: 0, vx: 0, vy: 0, richting: 1, opGrond: true, loop: 0, draai: null,
  stil: 99,                   // hoe lang er niet gestuurd is
  noot: 0,
};
// Vos is de plek van degene die meeloopt; dat is niet altijd de vos.

const KLEDING = { tina: { kleurNr: 4, hoedNr: 0 }, balt: { kleurNr: 2, hoedNr: 0 } };

// Waar Balthazar is: bij speler één of bij de meeloper.
const balt = () => (held === 'balt' ? s.tina : Vos);

// Loopt Balthazar op dit moment vanzelf over de catwalk?
const opCatwalk = () => s.a.show != null && s.a.show < 14;

// Welke kleren hij nu aanheeft (de modeshow kleedt hem zelf aan).
const vosKleren = () => (s.a.outfit || Vos.stijl);

function vosLoslaten() {
  for (const k in Vos.toetsen) Vos.toetsen[k] = false;
}

// Zet hem (weer) naast Tina.
function vosBijTina(metGlitter = false) {
  const t = s.tina;
  const w = WERELDEN[s.wereld];
  Vos.x = klem(t.x - t.richting * 105, 70, w.breed - 70);
  Vos.y = w.vrij ? t.y : w.vloer(Vos.x);
  Vos.vx = Vos.vy = 0;
  Vos.opGrond = !w.vrij;
  Vos.richting = t.richting;
  Vos.draai = null;
  if (metGlitter) spat(Vos.x, Vos.y - 70, 22, 'fonkel', 220, { g: 0 });
}

function vosErbij() {
  if (Vos.mee) return false;
  Vos.mee = true;
  Vos.stil = 99;
  if (scherm !== 'spel') return true;
  spat(Vos.x, Vos.y - 70, 22, 'fonkel', 220, { g: 0 });
  Geluid.fx.gevonden();
  zeg(maatWie() === 'balt' ? 'balt.hallo' : 'wissel.tina');
  return true;
}

// Andere kleur of andere hoed, voor wie van de twee dan ook.
function verkleed(wie, wat, x, y) {
  if (wie === 'balt' && s.a.outfit) return;   // in de modeshow kleedt het verhaal hem
  const k = KLEDING[wie];
  if (wat === 'kleren') {
    k.kleurNr = (k.kleurNr + 1) % VOS_KLEUREN.length;
    const [woord, hex] = VOS_KLEUREN[k.kleurNr];
    if (wie === 'tina') TINA_STIJL.tutu = hex;
    else { Vos.stijl.jas = hex; Vos.stijl.hoedKleur = hex; }
    spat(x, y - 70, 22, 'confetti', 260, { g: 400, kleur: hex });
    // Zo nu en dan neemt de kleur het hele scherm over.
    if (s.klaar == null && Leer.kleurMag(s.t)) leerKleur(hex, woord);
    else if (!huidig && !rij.length) zeg(wie === 'balt' ? `balt.${woord}` : `kleur.${woord}`);
  } else {
    k.hoedNr++;
    if (wie === 'tina') TINA_STIJL.hoofd = TINA_TOOIEN[k.hoedNr % TINA_TOOIEN.length];
    else {
      Vos.stijl.hoed = VOS_HOEDEN[k.hoedNr % VOS_HOEDEN.length];
      Vos.stijl.bril = VOS_BRILLEN[k.hoedNr % VOS_BRILLEN.length];
    }
    spat(x, y - 130, 14, 'hart', 140);
  }
}

// Speler één neemt de ander over.
function wissel() {
  if (scherm !== 'spel' || s.reis || s.vast || s.schuif != null || opCatwalk()) return false;
  const t = s.tina;
  const v = Vos;
  for (const k of ['x', 'y', 'vx', 'vy', 'richting', 'opGrond', 'loop']) [t[k], v[k]] = [v[k], t[k]];
  t.draai = v.draai = null;
  t.rust = v.rust = null;
  held = maatWie();
  try { localStorage.setItem('tina-held', held); } catch { /* dan niet */ }
  v.stil = 1;               // even blijven staan, zodat je de wissel ziet
  s.stil = 0;
  s.gewisseld = s.t;
  spat(t.x, t.y - 80, 26, 'fonkel', 260, { g: 0 });
  Geluid.fx.tover();
  if (!huidig && !rij.length) zeg(`wissel.${held}`);
  return true;
}

// Een knop van speler twee.
function vosActie(naam) {
  const nieuw = vosErbij();
  if (scherm !== 'spel' || s.reis || Leer.open) {
    if (!nieuw) Geluid.fx.noot(Vos.noot++);
    return;
  }
  const v = Vos;
  Geluid.fx.noot(v.noot++);
  if (naam === 'spring') {
    if (WERELDEN[s.wereld].vrij) v.vy = -260;
    else if (v.opGrond) {
      v.opGrond = false;
      v.vy = -700;
      Geluid.fx.spring();
    }
    spat(v.x, v.y - 30, 6, 'fonkel', 120);
  } else if (naam === 'kleren' || naam === 'hoed') verkleed(maatWie(), naam, v.x, v.y);
  else if (v.draai == null) {
    v.draai = 0;
    Geluid.fx.draai();
    for (let i = 0; i < 5; i++) deeltje('hart', v.x + tussen(-45, 45), v.y - 100, { vy: tussen(-100, -40), leven: 1.4, r: 9, kleur: '#ee86b0' });
    // Ook deze pirouette laat bloemen en paddenstoelen meedoen.
    if (s.wereld === 'heuvel' && !s.sneeuw) {
      BLOEMEN.forEach((b, i) => { if (Math.abs(b.x - v.x) < 150) s.bloemDoel[i] = true; });
    }
    for (const p of PADDENSTOELEN[s.wereld]) if (Math.abs(p.x - v.x) < 130) p.veer = 1;
  }
}

function vosStap(dt) {
  // Op de catwalk bepaalt de modeshow waar Balthazar loopt.
  if (s.reis || (opCatwalk() && held === 'tina')) return;
  const v = Vos;
  const t = s.tina;
  const w = WERELDEN[s.wereld];
  const k = v.toetsen;
  const dx = (k.rechts ? 1 : 0) - (k.links ? 1 : 0);
  const dy = (k.omlaag ? 1 : 0) - (k.omhoog ? 1 : 0);
  v.stil = dx || dy ? 0 : v.stil + dt;
  // Een tijdje niets gedaan: dan loopt hij met Tina mee.
  const volg = v.stil > 3 || s.vast;
  // Tijdens Balthazars catwalk kijkt Tina van opzij toe.
  const doelX = opCatwalk() ? PLEK.podium - 200 : klem(t.x - t.richting * 105, 70, w.breed - 70);

  if (volg) {
    v.vx = Math.abs(doelX - v.x) < 14 ? 0 : klem((doelX - v.x) * 3, -360, 360);
    if (w.vrij) v.vy = klem((t.y + 10 - v.y) * 3, -320, 320);
  } else {
    v.vx += (dx * 300 - v.vx) * Math.min(1, dt * 9);
    if (w.vrij) v.vy += (dy * 280 - v.vy) * Math.min(1, dt * 4);
  }
  if (Math.abs(v.vx) > 30) v.richting = Math.sign(v.vx);
  else if (volg) v.richting = t.richting;
  v.x = klem(v.x + v.vx * dt, 60, w.breed - 60);

  if (w.vrij) {
    v.y = klem(v.y + v.vy * dt, w.boven, w.beneden);
    v.opGrond = false;
  } else {
    const grond = w.vloer(v.x);
    if (v.opGrond) {
      v.y = grond;
      if (!volg && k.omhoog) { v.opGrond = false; v.vy = -700; Geluid.fx.spring(); }
      v.loop = Math.abs(v.vx) > 40 ? v.loop + dt * 13 : 0;
    } else {
      const vorigeY = v.y;
      v.vy += 1800 * dt;
      v.y += v.vy * dt;
      for (const p of PADDENSTOELEN[s.wereld]) {
        const top = w.vloer(p.x) - 72 * p.s;
        if (v.vy > 0 && vorigeY <= top && v.y >= top && Math.abs(v.x - p.x) < 52 * p.s) {
          v.y = top;
          v.vy = -940;
          p.veer = 1;
          Geluid.fx.paddenstoel(Math.round(p.x / 100) + 2);
          return;
        }
      }
      if (v.y >= grond && v.vy >= 0) { v.y = grond; v.vy = 0; v.opGrond = true; }
    }
  }

  if (v.draai != null) {
    v.draai += dt / 0.95;
    if (v.draai >= 1) v.draai = null;
  }

  // Wortels en sterren mag hij ook pakken.
  if (v.stil < 3) {
    for (const ding of s.lekkers[s.wereld]) {
      if (!ding.weg && Math.hypot(ding.x - v.x, ding.y - (v.y - 60)) < 70) pak(ding);
    }
  }

  // Uit beeld gelopen: hij duikt weer naast Tina op.
  const inBeeld = v.x - s.cam.x;
  if (!volg && (inBeeld < -20 || inBeeld > B / s.cam.z + 20)) {
    vosBijTina(true);
    Geluid.fx.tover();
  }
}

// Tekent Tina of Balthazar, met wat hij of zij aanheeft.
function tekenFiguur(c, wie, x, y, o) {
  const water = s.wereld === 'water';
  if (wie === 'tina') tekenTina(c, x, y, { schoenen: s.schoenen, kroon: s.kroon, vleugels: s.wereld === 'lucht', bel: water, ...o });
  else tekenBalthazar(c, x, y, { stijl: vosKleren(), parasol: s.wereld === 'lucht', bel: water, ...o });
}

function vosTeken() {
  const v = Vos;
  const w = WERELDEN[s.wereld];
  let x = v.x, y = v.y, schaal = 1;
  const r = s.reis && !s.reis.gewisseld ? s.reis : null;
  if (r) {
    // De meeloper gaat mee.
    const f = klem(r.t / REISDUUR[r.soort], 0, 1);
    const g = glad(0, 0.8, f);
    x = meng(v.x, s.tina.x - 34, g);
    y = meng(v.y, s.tina.y, g);
    if (r.soort === 'hol' || r.soort === 'duik') {
      if (f >= 1) return;
      schaal = 1 - glad(0.5, 1, f) * 0.85;
    }
  } else if (!w.vrij && !(opCatwalk() && held === 'tina')) {
    const grond = w.vloer(v.x);
    const klein = klem(1 - (grond - v.y) / 400, 0.35, 1);
    ovaal(ctx, v.x, grond + 2, 32 * klein, 8 * klein, 'rgba(70,30,100,.2)');
  }
  tekenFiguur(ctx, maatWie(), x, y, {
    schaal,
    t: s.t + 1.3,
    richting: v.richting,
    loop: v.opGrond ? v.loop : 0,
    lucht: !v.opGrond,
    draai: v.draai,
    rust: v.rust,
  });
}

// ── Als er niets gebeurt, gaan ze zelf iets doen ──

const RUST = {
  tina: { oor: 1.3, kijk: 2.4, plie: 2.2, arabesque: 2.6, sprongetje: 1.1, gaap: 2.2, krab: 2.2 },
  balt: { spiegel: 3, hoed: 1.8, das: 2, kijk: 2.4, staart: 1.8, buig: 2.2, oor: 1.3 },
};

function rustStap(f, stil, wie, dt) {
  if (!stil) { f.rust = null; f.wacht = 1.4; return; }
  if (f.rust) {
    f.rust.t += dt;
    f.rust.f = f.rust.t / f.rust.duur;
    if (f.rust.f >= 1) { f.rust = null; f.wacht = tussen(0.8, 2.4); }
    return;
  }
  f.wacht = (f.wacht ?? 1.4) - dt;
  if (f.wacht > 0) return;
  const namen = Object.keys(RUST[wie]).filter((n) => n !== f.vorige);
  const naam = namen[Math.floor(Math.random() * namen.length)];
  f.vorige = naam;
  f.rust = { naam, t: 0, f: 0, duur: RUST[wie][naam] };
}
