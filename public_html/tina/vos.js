'use strict';
// Speler twee: Balthazar Frederiks, een vos met een goed gevoel voor mode.
// Gemaakt voor een kind van twee: elke knop doet iets leuks, hij kan niets fout
// doen, houdt niemand tegen en komt vanzelf terug als hij kwijt is.

const VOS_KLEUREN = [
  ['rood', '#df5f66'], ['geel', '#f0c244'], ['blauw', '#4f8fd6'], ['groen', '#5cab78'],
  ['roze', '#ee86b0'], ['paars', '#9274cc'], ['oranje', '#f0903f'],
];
const VOS_HOEDEN = ['baret', 'rand', 'pet', 'bloem'];
const VOS_BRILLEN = ['rond', 'hart', 'ster', 'vierkant'];

const Vos = {
  mee: false,                 // speelt de tweede speler mee?
  toetsen: { links: false, rechts: false, omhoog: false, omlaag: false },
  stijl: { jas: '#2f9f98', hoed: 'baret', hoedKleur: '#df5f66', bril: 'rond', sjaal: '#f0c244', schoen: '#8f55a0' },
  x: 0, y: 0, vx: 0, vy: 0, richting: 1, opGrond: true, loop: 0, draai: null,
  stil: 99,                   // hoe lang er niet gestuurd is
  kleurNr: 2, hoedNr: 0, noot: 0,
};

// Is hij in beeld? Met een tweede speler altijd, en in zijn eigen modeshow ook.
const vosActief = () => Vos.mee || !!AV().metVos;

// Loopt hij op dit moment vanzelf over de catwalk?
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
  vosBijTina(true);
  Geluid.fx.gevonden();
  zeg('balt.hallo');
  return true;
}

// Een knop van speler twee.
function vosActie(naam) {
  const nieuw = vosErbij();
  if (scherm !== 'spel' || s.reis) {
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
  } else if (naam === 'kleren' && !s.a.outfit) {
    v.kleurNr = (v.kleurNr + 1) % VOS_KLEUREN.length;
    const [woord, hex] = VOS_KLEUREN[v.kleurNr];
    v.stijl.jas = hex;
    v.stijl.hoedKleur = hex;
    spat(v.x, v.y - 60, 22, 'confetti', 260, { g: 400, kleur: hex });
    toonKleur(hex, woord);
    if (!huidig && !rij.length) zeg('balt.' + woord);
  } else if (naam === 'hoed' && !s.a.outfit) {
    v.hoedNr++;
    v.stijl.hoed = VOS_HOEDEN[v.hoedNr % VOS_HOEDEN.length];
    v.stijl.bril = VOS_BRILLEN[v.hoedNr % VOS_BRILLEN.length];
    spat(v.x, v.y - 120, 14, 'hart', 140);
  } else if (v.draai == null) {
    v.draai = 0;
    Geluid.fx.draai();
    for (let i = 0; i < 5; i++) deeltje('hart', v.x + tussen(-45, 45), v.y - 100, { vy: tussen(-100, -40), leven: 1.4, r: 9, kleur: '#ee86b0' });
    // Ook zijn pirouette laat bloemen en paddenstoelen meedoen.
    if (s.wereld === 'heuvel' && !s.sneeuw) {
      BLOEMEN.forEach((b, i) => { if (Math.abs(b.x - v.x) < 150) s.bloemDoel[i] = true; });
    }
    for (const p of PADDENSTOELEN[s.wereld]) if (Math.abs(p.x - v.x) < 130) p.veer = 1;
  }
}

function vosStap(dt) {
  // Op de catwalk bepaalt de modeshow waar hij loopt.
  if (!vosActief() || s.reis || opCatwalk()) return;
  const v = Vos;
  const t = s.tina;
  const w = WERELDEN[s.wereld];
  const k = v.toetsen;
  const dx = (k.rechts ? 1 : 0) - (k.links ? 1 : 0);
  const dy = (k.omlaag ? 1 : 0) - (k.omhoog ? 1 : 0);
  v.stil = dx || dy ? 0 : v.stil + dt;
  // Een tijdje niets gedaan: dan loopt hij met Tina mee.
  const volg = v.stil > 3 || s.vast;
  const doelX = klem(t.x - t.richting * 105, 70, w.breed - 70);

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
  const opScherm = v.x - s.cam.x;
  if (opScherm < -20 || opScherm > B + 20) {
    vosBijTina(true);
    Geluid.fx.tover();
  }
}

function vosTeken() {
  if (!vosActief()) return;
  const v = Vos;
  const w = WERELDEN[s.wereld];
  let x = v.x, y = v.y, schaal = 1;
  const r = s.reis && !s.reis.gewisseld ? s.reis : null;
  if (r) {
    // Hij gaat met Tina mee.
    const f = klem(r.t / REISDUUR[r.soort], 0, 1);
    const g = glad(0, 0.8, f);
    x = meng(v.x, s.tina.x - 34, g);
    y = meng(v.y, s.tina.y, g);
    if (r.soort === 'hol' || r.soort === 'duik') {
      if (f >= 1) return;
      schaal = 1 - glad(0.5, 1, f) * 0.85;
    }
  } else if (!w.vrij && !opCatwalk()) {
    const grond = w.vloer(v.x);
    const klein = klem(1 - (grond - v.y) / 400, 0.35, 1);
    ovaal(ctx, v.x, grond + 2, 32 * klein, 8 * klein, 'rgba(70,30,100,.2)');
  }
  tekenBalthazar(ctx, x, y, {
    schaal,
    t: s.t,
    richting: v.richting,
    loop: v.opGrond ? v.loop : 0,
    lucht: !v.opGrond,
    draai: v.draai,
    stijl: vosKleren(),
    parasol: s.wereld === 'lucht',
    bel: s.wereld === 'water',
  });
}
