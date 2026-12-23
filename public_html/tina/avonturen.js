'use strict';
// De avonturen (de modeshow staat in modeshow.js). Elk avontuur vertelt de spelmotor:
//   begin     wat er klaargezet en gezegd wordt
//   opdracht  welke zin zegt wat de bedoeling is
//   volgende  waar de wijspijl heen wijst { wereld, x, y, toets, bereik }
//   draai     wat er gebeurt bij een pirouette
//   stap      wat er elke tel gebeurt (oprapen, aankomen, klaar zijn)
//   teken     de spullen van dit avontuur ('achter', 'midden' of 'voor' Tina)
//   hud       de vakjes linksboven
//   icoon     het plaatje in het boek

const vloerOp = (x, wereld = 'heuvel') => WERELDEN[wereld].vloer(x);
// Afstand tot het midden van Tina.
const dichtbij = (x, y, straal) => Math.hypot(x - s.tina.x, y - (s.tina.y - 60)) < straal;
const opHeuvel = (x, hoog = 210, extra = {}) => ({ wereld: 'heuvel', x, y: vloerOp(x) - hoog, ...extra });

// Iets kleins oprapen: een hapgeluid en samen tellen. Praat er al iemand, dan
// verschijnt alleen het cijfer, zodat de uitleg niet wegvalt.
function raap(x, y, n, teken) {
  if (teken) toonTel(n, teken);
  Geluid.fx.hap();
  spat(x, y, 16, 'fonkel', 190);
  deeltje('getal', x, y - 40, { vx: 0, vy: -70, leven: 1.3, woord: String(n) });
  telMee(n);
}

const AVONTUREN = {};

// ═════════════════════════ 1. Het dansfeest ═════════════════════════

function feestGasten() {
  const kom = glad(0, 3, s.feest);
  const draai = s.tina.draai != null ? Math.cos(s.tina.draai * TAU * 2) : 1;
  const gasten = [
    { van: 1100, naar: PLEK.podium - 135, f: 0, teken: (y) => tekenEgel(ctx, 0, y, s.t, 1, { hoed: true }) },
    { van: 1020, naar: PLEK.podium - 70, f: 1.3, teken: (y) => tekenMol(ctx, 0, y, s.t, false, 0.9, true) },
    { van: 2900, naar: PLEK.podium + 80, f: 2.1, teken: (y) => tekenKikker(ctx, 0, y, s.t, { hoed: true }) },
    { van: 2980, naar: PLEK.podium + 142, f: 0.7, teken: (y) => tekenUil(ctx, 0, y - 6, s.t, { vliegt: true, schaal: 0.8 }) },
  ];
  for (const g of gasten) {
    const x = meng(g.van, g.naar, kom);
    const y = vloerOp(x) - Math.abs(Math.sin(s.t * 5 + g.f)) * (kom < 1 ? 40 : 18);
    ctx.save();
    ctx.translate(x, 0);
    ctx.scale(Math.sign(draai) * Math.max(0.3, Math.abs(draai)), 1);
    g.teken(y);
    ctx.restore();
    if (Math.random() < 0.012) deeltje(Math.random() < 0.5 ? 'noot' : 'hart', x, y - 80, { vx: tussen(-20, 20), vy: -70, leven: 1.6, r: 9 });
  }
}

AVONTUREN.feest = {
  titel: 'Het dansfeest',
  duiken: true,

  icoon(c) {
    tekenMuziekdoos(c, 54, 92, 1.5, 0);
    tekenSchoentjes(c, 170, 98, 1.6);
    tekenKroon(c, 112, 56, 2);
  },

  begin() {
    s.a = { doos: false, schoen: false, kroon: false };
    s.schoenen = false;
    s.melodie = false;
    s.vriend.maan = 'slaapt';
    s.maanKroon = true;
    zeg('feest.start');
    zeg('feest.doos');
  },

  dag: () => [s.a.doos, s.a.schoen, s.a.kroon].filter(Boolean).length,

  opdracht() {
    const a = s.a;
    if (s.klaar != null) return null;
    if (s.wereld === 'onder') return a.schoen ? 'alg.klim' : 'feest.mol_slaapt';
    if (s.wereld === 'lucht') return a.kroon ? 'alg.land' : 'feest.maan_slaapt';
    if (s.wereld === 'water') return 'alg.zwem';
    return !a.doos ? 'feest.doos' : !a.schoen ? 'feest.schoen' : !a.kroon ? 'feest.kroon' : 'feest.naar';
  },

  volgende() {
    const a = s.a;
    if (s.klaar != null) return null;
    if (!a.doos) return opHeuvel(PLEK.bloem, 210, { toets: 'spatie', bereik: 170, toetsY: vloerOp(PLEK.bloem) - 245 });
    if (!a.schoen) return { wereld: 'onder', x: PLEK.mol + 20, y: 440, toets: s.vriend.mol === 'slaapt' ? 'spatie' : null, bereik: 230, toetsY: 400 };
    if (!a.kroon) return { wereld: 'lucht', x: PLEK.maan.x, y: PLEK.maan.y, toets: s.vriend.maan === 'slaapt' ? 'spatie' : null, bereik: 320, toetsY: PLEK.maan.y + 150 };
    return opHeuvel(PLEK.podium);
  },

  vind(ding) {
    const a = s.a;
    a[ding] = true;
    if (ding === 'schoen') s.schoenen = true;
    if (ding === 'kroon') s.kroon = true;
    if (ding === 'doos') { s.melodie = true; speelMuziek(); }
    zegNu(`feest.${ding}_ja`);
    leerLetter(ding);
    zeg(this.opdracht());
  },

  draai() {
    const a = s.a;
    if (s.wereld === 'heuvel' && !a.doos && !a.bezig && bij(PLEK.bloem, 190)) {
      a.bezig = true;
      Geluid.fx.tover();
      straks(0.9, () => haal((c, x, y) => tekenMuziekdoos(c, x, y, 1.4, s.t), PLEK.bloem, vloerOp(PLEK.bloem) - 130, () => this.vind('doos')));
    }
    if (s.wereld === 'onder' && !a.schoen && s.vriend.mol === 'slaapt' && bij(PLEK.mol + 20, 250)) {
      if (!a.molBezig) {
        a.molBezig = true;
        if (bij(PLEK.mol, 110)) s.schuif = PLEK.mol - 140;
        Geluid.fx.gaap();
        wisVerhaal();
        straks(0.9, () => {
          s.vriend.mol = 'wakker';
          zegNu('feest.mol');
          straks(1.8, () => haal((c, x, y) => tekenSchoentjes(c, x, y, 1.4), PLEK.mol + 150, vloerOp(PLEK.mol, 'onder') - 40, () => this.vind('schoen')));
        });
      }
      return true;
    }
    const m = PLEK.maan;
    if (s.wereld === 'lucht' && s.vriend.maan === 'slaapt' && dichtbij(m.x, m.y, 320)) {
      if (!a.maanBezig) {
        a.maanBezig = true;
        Geluid.fx.gaap();
        wisVerhaal();
        straks(1, () => {
          s.vriend.maan = 'wakker';
          zegNu('feest.maan');
          straks(1.6, () => {
            s.maanKroon = false;
            haal((c, x, y) => tekenKroon(c, x, y, 1.5), m.x + 20, m.y - m.r, () => this.vind('kroon'));
          });
        });
      }
      return true;
    }
    return false;
  },

  stap(_, dt) {
    const a = s.a;
    const t = s.tina;
    if (s.feest != null) {
      s.feest += dt;
      return;
    }
    if (s.vliegend.length) return;
    if (s.wereld === 'heuvel') {
      tip('bloem', !a.doos && !a.bezig && bij(PLEK.bloem, 150), 'feest.bloem');
      if (a.doos && a.schoen && a.kroon && t.opGrond && bij(PLEK.podium, 150)) {
        s.feest = 0;
        s.vrolijk = true;
        for (const wie of ['egel', 'kikker', 'mol', 'uil']) s.vriend[wie] = 'weg';
        s.schuif = PLEK.podium + 5;
        speelMuziek();
        Geluid.fx.gevonden();
        zegNu('feest.einde');
        einde();
      }
    } else if (s.wereld === 'onder') {
      tip('mol', !a.schoen && s.vriend.mol === 'slaapt' && !a.molBezig && bij(PLEK.mol, 230), 'feest.mol_slaapt');
    } else if (s.wereld === 'lucht') {
      tip('maan', s.vriend.maan === 'slaapt' && !a.maanBezig && dichtbij(PLEK.maan.x, PLEK.maan.y, 270), 'feest.maan_slaapt');
    }
  },

  teken(_, laag) {
    if (laag === 'midden' && s.wereld === 'heuvel' && s.feest != null) feestGasten();
  },

  hud: () => [
    { heeft: s.a.doos, teken: () => tekenMuziekdoos(ctx, -3, 4, 1, s.a.doos ? s.t : 0) },
    { heeft: s.a.schoen, teken: () => tekenSchoentjes(ctx, 0, 0, 1) },
    { heeft: s.a.kroon, teken: () => tekenKroon(ctx, 0, 6, 1.1) },
  ],
};

// ═════════════════════════ 2. De taart voor Mol ═════════════════════════

const STRUIKEN = [560, 1100, 2200];
const aardbeiHoogte = (x) => vloerOp(x) - 68;

AVONTUREN.taart = {
  titel: 'De taart voor Mol',
  duiken: true,
  nagenieten: 16,

  icoon(c) {
    tekenTaart(c, 110, 118, 1.5, 0.3);
    tekenAardbei(c, 30, 104, 1.4);
    tekenHoning(c, 190, 104, 1.2);
  },

  begin() {
    s.a = { struik: [true, true, true], n: 0, honing: false, room: false, inPan: false, roeren: 0, taart: false, op: false };
    s.vriend.mol = 'wakker';
    zeg('taart.start');
    zeg('taart.aardbei');
  },

  dag: () => (s.klaar != null ? 1 : 0),

  alles: () => s.a.n >= 3 && s.a.honing && s.a.room,

  opdracht() {
    const a = s.a;
    if (s.klaar != null) return null;
    if (s.wereld === 'onder') return a.taart ? 'taart.klaar' : 'alg.klim';
    if (s.wereld === 'lucht') return a.room ? 'alg.land' : 'taart.room';
    if (s.wereld === 'water') return 'alg.zwem';
    if (a.taart) return 'taart.klaar';
    if (a.inPan) return 'taart.roeren';
    if (a.n < 3) return 'taart.aardbei';
    if (!a.honing) return 'taart.honing';
    if (!a.room) return 'taart.room';
    return 'taart.bakken';
  },

  volgende() {
    const a = s.a;
    if (s.klaar != null) return null;
    if (a.taart) return { wereld: 'onder', x: PLEK.mol, y: 440 };
    if (a.inPan) return opHeuvel(PLEK.pan, 180, { toets: 'spatie', bereik: 200, toetsY: vloerOp(PLEK.pan) - 190 });
    if (a.n < 3) {
      const x = STRUIKEN[a.struik.indexOf(true)];
      return opHeuvel(x, 130);
    }
    if (!a.honing) return opHeuvel(PLEK.bijen - 24, 240, { toets: 'spatie', bereik: 200, toetsY: vloerOp(PLEK.bijen) - 270 });
    if (!a.room) return { wereld: 'lucht', x: PLEK.room.x, y: PLEK.room.y, toets: 'spatie', bereik: 260, toetsY: PLEK.room.y + 150 };
    return opHeuvel(PLEK.pan, 180);
  },

  klaarMet() {
    zeg(this.opdracht());
  },

  draai() {
    const a = s.a;
    if (s.wereld === 'heuvel' && !a.honing && !a.bijBezig && bij(PLEK.bijen - 24, 210)) {
      a.bijBezig = true;
      Geluid.fx.zoem();
      zegNu('taart.bijen');
      straks(1.6, () => haal((c, x, y) => tekenHoning(c, x, y, 1.6), PLEK.bijen - 24, vloerOp(PLEK.bijen) - 110, () => {
        a.honing = true;
        zegNu(this.opdracht());
        leerLetter('honing');
      }));
      return true;
    }
    if (s.wereld === 'lucht' && !a.room && !a.roomBezig && dichtbij(PLEK.room.x, PLEK.room.y, 250)) {
      a.roomBezig = true;
      haal((c, x, y) => tekenRoom(c, x, y, 1.6), PLEK.room.x, PLEK.room.y - 20, () => {
        a.room = true;
        zegNu('taart.room_ja');
        leerLetter('room');
        this.klaarMet();
      });
      return true;
    }
    if (s.wereld === 'heuvel' && a.inPan && !a.taart && a.roeren < 3 && bij(PLEK.pan, 210)) {
      a.roeren++;
      Geluid.fx.roer();
      const py = vloerOp(PLEK.pan) - 80;
      spat(PLEK.pan, py, 14, 'hart', 170);
      if (a.roeren < 3) zegNu('taart.nog');
      else {
        wisVerhaal();
        straks(1, () => haal((c, x, y) => tekenTaart(c, x, y, 1.1, s.t), PLEK.pan, py, () => {
          a.taart = true;
          zegNu('taart.klaar');
          leerLetter('taart');
        }));
      }
      return true;
    }
    return false;
  },

  stap() {
    const a = s.a;
    const t = s.tina;
    if (s.wereld === 'heuvel') {
      STRUIKEN.forEach((x, i) => {
        if (!a.struik[i] || !dichtbij(x, aardbeiHoogte(x), 72)) return;
        a.struik[i] = false;
        a.n++;
        raap(x, aardbeiHoogte(x), a.n, (g) => tekenAardbei(g, 0, 0, 1.8));
        if (a.n === 1) leerLetter('aardbei');
        if (a.n === 3) {
          leerTel(3, (g) => tekenAardbei(g, 0, 0, 1.8));
          zeg('taart.aardbei_ja');
          zeg(this.opdracht());
        }
      });
      if (this.alles() && !a.inPan && !s.vliegend.length && t.opGrond && bij(PLEK.pan, 130)) {
        a.inPan = true;
        Geluid.fx.plons();
        spat(PLEK.pan, vloerOp(PLEK.pan) - 80, 30, 'confetti', 300, { g: 500 });
        zegNu('taart.roeren');
      }
    } else if (s.wereld === 'onder' && a.taart && !a.op && bij(PLEK.mol + 40, 210)) {
      a.op = true;
      s.schuif = PLEK.mol - 150;
      s.hoedjes = true;
      s.vrolijk = true;
      speelMuziek();
      Geluid.fx.gevonden();
      spat(PLEK.mol, vloerOp(PLEK.mol, 'onder') - 100, 30, 'hart', 220);
      zegNu('taart.mol');
      zeg('taart.einde');
      einde();
    }
  },

  teken(_, laag) {
    const a = s.a;
    const t = s.tina;
    if (laag === 'achter' && s.wereld === 'heuvel') {
      tekenBijenboom(ctx, PLEK.bijen, vloerOp(PLEK.bijen) + 4, s.t);
      STRUIKEN.forEach((x, i) => tekenStruik(ctx, x, vloerOp(x) + 4, s.t, a.struik[i]));
      tekenPan(ctx, PLEK.pan, vloerOp(PLEK.pan) + 2, s.t, a.inPan && !a.taart);
    }
    if (laag === 'achter' && s.wereld === 'lucht') {
      const r = PLEK.room;
      tekenWolk(ctx, r.x, r.y + 44, 1.25, '#fdf4e6', true, s.t);
      if (!a.room) {
        gloed(ctx, r.x, r.y - 16, 90, '255,235,190', 0.8);
        tekenRoom(ctx, r.x, r.y - 14 + Math.sin(s.t * 3) * 5, 1.7);
      }
    }
    if (laag === 'achter' && s.wereld === 'onder' && a.op) {
      const x = PLEK.mol + 180;
      const y = vloerOp(x, 'onder') + 4;
      tekenTafel(ctx, x, y);
      tekenTaart(ctx, x, y - 48, 1.15, s.t);
    }
    if (laag === 'voor' && a.taart && !a.op) tekenTaart(ctx, t.x + t.richting * 38, t.y - 48, 0.62, s.t);
  },

  hud: () => {
    const a = s.a;
    return [
      { heeft: a.n >= 3, woord: `${a.n}/3`, teken: () => tekenAardbei(ctx, 0, 0, 1.3) },
      { heeft: a.honing, teken: () => tekenHoning(ctx, 0, 1, 1.15) },
      { heeft: a.room, teken: () => tekenRoom(ctx, 0, 1, 1) },
      { heeft: a.taart, teken: () => tekenTaart(ctx, 0, 18, 0.6, 0, false) },
    ];
  },
};

// ═════════════════════ 3. De kleuren van de regenboog ═════════════════════

// rood, oranje, geel, groen, blauw, paars (zie REGENBOOG)
const KLEUR_WERELD = ['heuvel', 'onder', 'heuvel', 'heuvel', 'onder', 'lucht'];
const KLEUR_VOLGORDE = [0, 2, 3, 1, 4, 5];
const GLIJ = { x: 1500, y: 800, r: 533 };

function kleurPlek(i) {
  if (i === 0) return { x: PADDENSTOELEN.heuvel[0].x, y: vloerOp(PADDENSTOELEN.heuvel[0].x) - 140 };
  if (i === 1) return { x: 1270, y: vloerOp(1270, 'onder') - 62 };
  if (i === 2) return { x: PLEK.zonnebloem, y: vloerOp(PLEK.zonnebloem) - 140 };
  if (i === 3) return { x: PLEK.kikker + 78, y: vloerOp(PLEK.kikker + 78) - 40 };
  if (i === 4) return { x: 1510, y: 558 };
  return { x: 1400, y: 300 };
}

AVONTUREN.regenboog = {
  titel: 'De regenboog',
  duiken: true,

  icoon(c) {
    tekenRegenboog(c, 110, 122, 92, 12, null, 1);
    tekenDruppel(c, 78, 100, 1.2, REGENBOOG[0]);
    tekenDruppel(c, 112, 90, 1.4, REGENBOOG[2]);
    tekenDruppel(c, 146, 102, 1.2, REGENBOOG[4]);
  },

  begin() {
    s.a = { kleuren: [false, false, false, false, false, false], los: [], zon: 0, glij: null };
    s.boog = s.a.kleuren;
    zeg('regenboog.start');
    zeg('regenboog.rood');
  },

  dag: () => 0,

  alles: () => s.a.kleuren.every(Boolean),
  eerste: () => KLEUR_VOLGORDE.find((i) => !s.a.kleuren[i]),

  opdracht() {
    if (s.klaar != null || s.a.glij != null) return null;
    if (this.alles()) return 'regenboog.klaar';
    const i = this.eerste();
    if (s.wereld === 'onder' && KLEUR_WERELD[i] !== 'onder') return 'alg.klim';
    if (s.wereld === 'lucht' && KLEUR_WERELD[i] !== 'lucht') return 'alg.land';
    if (s.wereld === 'water') return 'alg.zwem';
    return `regenboog.${KLEURNAMEN[i]}`;
  },

  volgende() {
    const a = s.a;
    if (s.klaar != null || a.glij != null) return null;
    if (this.alles()) return { wereld: 'lucht', x: GLIJ.x, y: 230 };
    const i = this.eerste();
    const p = kleurPlek(i);
    const draaien = i === 2 || i === 3;
    return { wereld: KLEUR_WERELD[i], x: p.x, y: p.y - 40, toets: draaien ? 'spatie' : null, bereik: 220, toetsY: p.y - 100 };
  },

  laatLos(i, x, y) {
    const a = s.a;
    if (a.los[i]) return;
    a.los[i] = true;
    haal((c, px, py) => tekenDruppel(c, px, py, 1.7, REGENBOOG[i]), x, y, () => {
      a.kleuren[i] = true;
      zegNu(`kleur.${KLEURNAMEN[i]}`);
      leerKleur(REGENBOOG[i], KLEURNAMEN[i]);
      if (this.alles()) { s.glijbaan = true; a.compleet = s.t; }
      zeg(this.opdracht());
    });
  },

  draai() {
    const a = s.a;
    if (s.wereld !== 'heuvel') return false;
    if (!a.zonOpen && bij(PLEK.zonnebloem, 210)) {
      a.zonOpen = true;
      Geluid.fx.tover();
      const p = kleurPlek(2);
      straks(0.9, () => this.laatLos(2, p.x, p.y));
    }
    if (!a.kikkerOp && bij(PLEK.kikker + 78, 230)) {
      a.kikkerOp = true;
      s.kikkerSprong = 1;
      Geluid.fx.kwaak();
      zegNu('regenboog.groen_kikker');
      const p = kleurPlek(3);
      straks(1.2, () => this.laatLos(3, p.x, p.y));
      return true;
    }
    return false;
  },

  stap(_, dt) {
    const a = s.a;
    const t = s.tina;
    a.zon = klem(a.zon + (a.zonOpen ? dt : -dt), 0, 1);

    if (a.glij != null && a.glij < 1) {
      a.glij = Math.min(1, a.glij + dt / 4);
      const f = a.glij * a.glij;
      const hoek = (Math.PI / 2) * (1 - f) + 0.16 * f;
      const op = glad(0, 0.3, a.glij);   // eerst soepel op de boog gaan zitten
      t.x = meng(a.van.x, GLIJ.x + Math.cos(hoek) * GLIJ.r, op);
      t.y = meng(a.van.y, GLIJ.y - Math.sin(hoek) * GLIJ.r, op);
      t.richting = 1;
      t.vx = t.vy = 0;
      if (Math.random() < dt * 40) deeltje('fonkel', t.x - 20, t.y - 20, { vx: tussen(-80, 0), vy: tussen(-60, 30), leven: 1, r: 8, kleur: kies(REGENBOOG) });
      if (a.glij >= 1) {
        s.vast = false;
        Geluid.fx.gevonden();
        einde();
      }
      return;
    }

    if (s.wereld === 'heuvel') {
      if (!a.los[0] && PADDENSTOELEN.heuvel[0].veer > 0.6) {
        const x = PADDENSTOELEN.heuvel[0].x;
        this.laatLos(0, x, vloerOp(x) - 90);
      }
    } else if (s.wereld === 'onder') {
      for (const i of [1, 4]) {
        const p = kleurPlek(i);
        if (!a.los[i] && dichtbij(p.x, p.y, 75)) this.laatLos(i, p.x, p.y);
      }
    } else if (s.wereld === 'lucht') {
      const p = kleurPlek(5);
      if (!a.los[5] && dichtbij(p.x, p.y, 85)) this.laatLos(5, p.x, p.y);
      // Even wachten, zodat de laatste kleur eerst genoemd wordt.
      if (s.glijbaan && a.glij == null && !s.vliegend.length && s.t - a.compleet > 2.5 && dichtbij(GLIJ.x, 220, 130)) {
        a.glij = 0;
        a.van = { x: t.x, y: t.y };
        s.vast = true;
        t.draai = null;
        Geluid.fx.reis();
        zegNu('regenboog.glij');
      }
    }
  },

  teken(_, laag) {
    const a = s.a;
    // Een druppel die je ziet liggen, of een glinstering waar er een verstopt zit.
    const druppel = (i) => {
      if (a.los[i]) return;
      const p = kleurPlek(i);
      const y = p.y + Math.sin(s.t * 3 + i) * 6;
      gloed(ctx, p.x, y, 60, '255,245,200', 0.8);
      tekenDruppel(ctx, p.x, y, 1.45, REGENBOOG[i]);
    };
    const glinster = (i, x, y) => {
      if (a.los[i]) return;
      for (let k = 0; k < 3; k++) {
        const hoek = s.t * 1.8 + (k / 3) * TAU;
        fonkel(ctx, x + Math.cos(hoek) * 46, y + Math.sin(hoek) * 22, 8 + Math.sin(s.t * 6 + k) * 3, REGENBOOG[i], s.t);
      }
    };
    if (s.wereld === 'heuvel') {
      if (laag === 'achter') tekenZonnebloem(ctx, PLEK.zonnebloem, vloerOp(PLEK.zonnebloem) + 4, a.zon, s.t);
      if (laag === 'midden') {
        const p0 = kleurPlek(0);
        glinster(0, p0.x, p0.y + 70);
        glinster(2, PLEK.zonnebloem, vloerOp(PLEK.zonnebloem) - 140);
        glinster(3, PLEK.kikker + 78, vloerOp(PLEK.kikker + 78) - 20);
      }
    } else if (s.wereld === 'onder' && laag === 'midden') {
      druppel(1);
      druppel(4);
    } else if (s.wereld === 'lucht') {
      if (laag === 'achter' && s.glijbaan) {
        tekenRegenboog(ctx, GLIJ.x, GLIJ.y, 520, 26, null, 0.96);
        if (a.glij == null) {
          gloed(ctx, GLIJ.x, 230, 90, '255,245,180', 0.9);
          ster(ctx, GLIJ.x, 225 + Math.sin(s.t * 3) * 8, 30, Math.sin(s.t * 2) * 0.3);
        }
      }
      if (laag === 'midden') druppel(5);
    }
  },

  hud: () => s.a.kleuren.map((heeft, i) => ({
    heeft,
    teken: () => tekenDruppel(ctx, 0, 2, 1.15, heeft ? REGENBOOG[i] : mengKleur(REGENBOOG[i], '#f8ecd4', 0.55)),
  })),
};

// ═════════════════════════ 4. De kikkervisjes ═════════════════════════

const VISJES = [
  { x: 620, vrij: false },
  { x: 1050, y: 330, vrij: true },
  { x: 1500, vrij: false },
  { x: 1900, y: 420, vrij: true },
  { x: 2250, vrij: false },
];

function visPlek(i) {
  const v = VISJES[i];
  if (v.vrij) return { x: v.x + Math.sin(s.t * 0.45 + i) * 110, y: v.y + Math.sin(s.t * 0.8 + i * 2) * 46 };
  return { x: v.x + Math.sin(s.t * 2 + i) * 16, y: vloerOp(v.x, 'water') - 84 + Math.sin(s.t * 3 + i) * 6 };
}

AVONTUREN.water = {
  titel: 'De kikkervisjes',
  duiken: true,

  icoon(c) {
    ovaal(c, 110, 116, 96, 22, KLEUR.water, INKT);
    tekenKikker(c, 110, 112, 0, { schaal: 1.45 });
    tekenVisje(c, 38, 80, 0.4, 1, 1.1);
    tekenVisje(c, 186, 62, 1.1, -1, 1.1);
  },

  begin() {
    s.a = { weg: [false, false, false, false, false], n: 0, thuis: null };
    s.tina.x = 2900;
    s.tina.richting = 1;
    zeg('water.start');
    zeg('water.duik');
  },

  dag: () => 0,

  opdracht() {
    const n = s.a.n;
    if (s.klaar != null) return null;
    if (s.wereld === 'water') return n < 5 ? 'water.zoek' : 'water.alle';
    if (s.wereld === 'onder') return 'alg.klim';
    if (s.wereld === 'lucht') return 'alg.land';
    return n < 5 ? 'water.duik' : 'water.alle';
  },

  volgende() {
    const a = s.a;
    if (s.klaar != null) return null;
    if (a.n >= 5) return opHeuvel(PLEK.kikker, 150);
    // Het dichtstbijzijnde visje dat nog rondzwemt.
    let beste = null;
    VISJES.forEach((_, i) => {
      if (a.weg[i]) return;
      const p = s.wereld === 'water' ? visPlek(i) : { x: VISJES[i].x, y: 400 };
      const afstand = Math.abs(p.x - s.tina.x);
      if (!beste || afstand < beste.afstand) beste = { ...p, afstand };
    });
    return { wereld: 'water', x: beste.x, y: beste.y };
  },

  draai: () => false,

  stap(_, dt) {
    const a = s.a;
    const t = s.tina;
    if (s.wereld === 'water') {
      VISJES.forEach((_, i) => {
        if (a.weg[i]) return;
        const p = visPlek(i);
        if (!dichtbij(p.x, p.y, t.draai != null ? 210 : 74)) return;
        a.weg[i] = true;
        a.n++;
        s.volgers.push({ soort: 'vis', x: p.x, y: p.y, richting: 1 });
        Geluid.fx.bubbel();
        spat(p.x, p.y, 14, 'bubbel', 160, { g: -80 });
        deeltje('getal', p.x, p.y - 40, { vx: 0, vy: -70, leven: 1.3, woord: String(a.n) });
        telMee(a.n);
        toonTel(a.n, (g) => tekenVisje(g, 2, 0, 0, 1, 1.4));
        if (a.n === 1) { zeg('water.ja'); leerLetter('vis'); }
        if (a.n === 5) {
          leerTel(5, (g) => tekenVisje(g, 2, 0, 0, 1, 1.4));
          zeg('water.alle');
        }
      });
    } else if (s.wereld === 'heuvel' && a.n >= 5) {
      if (a.thuis == null) {
        a.thuis = 0;
        s.volgers.forEach((v, i) => { v.naar = { x: PLEK.kikker - 70 + i * 36, y: vloerOp(PLEK.kikker) + 34 }; });
        zegNu('water.einde');
        leerLetter('kikker');
        einde();
      }
      const was = a.thuis;
      a.thuis += dt;
      if (was < 1.6 && a.thuis >= 1.6) {
        s.volgers = [];
        Geluid.fx.plons();
        spat(PLEK.kikker + 10, vloerOp(PLEK.kikker) + 30, 36, 'bubbel', 260, { g: 400 });
      }
      if (was < 3 && a.thuis >= 3) Geluid.fx.koor();
      if (a.thuis > 7 && Math.floor(was / 4) !== Math.floor(a.thuis / 4)) Geluid.fx.koor();
    }
  },

  teken(_, laag) {
    const a = s.a;
    if (s.wereld === 'water' && laag === 'midden') {
      VISJES.forEach((v, i) => {
        if (a.weg[i]) return;
        const p = visPlek(i);
        gloed(ctx, p.x, p.y, 46, '220,250,200', 0.55);
        const richting = v.vrij ? (Math.cos(s.t * 0.45 + i) > 0 ? 1 : -1) : (i % 2 ? -1 : 1);
        tekenVisje(ctx, p.x, p.y, s.t + i, richting, 1.05);
      });
    }
    // Het kikkerkoor op de lelieblaadjes.
    if (s.wereld === 'heuvel' && laag === 'voor' && a.thuis != null && a.thuis > 1.6) {
      for (let i = 0; i < 5; i++) {
        const x = PLEK.kikker - 100 + i * 36 + (i > 2 ? 30 : 0);
        const y = vloerOp(PLEK.kikker) + 46 - Math.abs(Math.sin(s.t * 4 + i * 1.3)) * 26;
        tekenKikker(ctx, x, y, s.t + i, { schaal: 0.48 });
        if (Math.random() < 0.008) deeltje('noot', x, y - 40, { vx: tussen(-20, 20), vy: -70, leven: 1.4, r: 9 });
      }
    }
  },

  hud: () => [0, 1, 2, 3, 4].map((i) => ({
    heeft: s.a.n > i,
    teken: () => tekenVisje(ctx, 4, 0, s.a.n > i ? s.t + i : 0, 1, 0.95),
  })),
};

// ═════════════════════════ 5. Het sneeuwkonijn ═════════════════════════

const KONIJNPLEK = PLEK.sneeuwplek;
const NEUS = { x: 960 };
const neusY = () => vloerOp(NEUS.x, 'onder') - 85;

AVONTUREN.sneeuw = {
  titel: 'Het sneeuwkonijn',
  duiken: false,

  icoon(c) {
    c.save();
    c.translate(110, 134);
    c.scale(0.68, 0.68);
    tekenSneeuwkonijn(c, 0, 0, 0, { hoofd: true, neus: true, sjaal: true, muts: true });
    c.restore();
    for (const [x, y, r] of [[30, 30, 5], [52, 92, 4], [178, 44, 6], [196, 100, 4], [160, 14, 4]]) ovaal(c, x, y, r, r, KLEUR.wit, KLEUR.petrol, 0, 1.6);
  },

  begin() {
    s.a = {
      ballen: [{ x: 1040, r: 30, max: 46 }, { x: 330, r: 22, max: 30 }].map((b) => ({ ...b, rol: 0, mee: false, op: false })),
      neus: false, sjaal: false, muts: false, aan: false, leeft: false,
    };
    s.sneeuw = true;
    s.tina.x = 1180;
    s.egelSjaal = true;
    s.uilZit = true;
    s.uilMuts = true;
    s.vriend.kikker = 'weg';   // die houdt een winterslaap
    for (const d of s.lekkers.heuvel) if (Math.abs(d.x - KONIJNPLEK) < 160) d.weg = true;
    zeg('sneeuw.start');
    zeg('sneeuw.bal1');
  },

  dag: () => (s.a.leeft ? 2.5 : 0),
  startDag: 0,

  // Wat er nog moet gebeuren.
  nu() {
    const a = s.a;
    if (!a.ballen[0].op) return 'bal1';
    if (!a.ballen[1].op) return 'bal2';
    if (!a.neus) return 'wortel';
    if (!a.sjaal) return 'sjaal';
    if (!a.muts) return 'muts';
    if (!a.aan) return 'breng';
    return 'tover';
  },

  opdracht() {
    if (s.klaar != null) return null;
    const nu = this.nu();
    if (s.wereld === 'onder') return nu === 'wortel' ? 'sneeuw.wortel' : 'alg.klim';
    if (s.wereld === 'lucht') return nu === 'muts' ? 'sneeuw.muts' : 'alg.land';
    if (s.wereld === 'water') return 'alg.zwem';
    return 'sneeuw.' + nu;
  },

  volgende() {
    const a = s.a;
    if (s.klaar != null) return null;
    const nu = this.nu();
    if (nu === 'bal1' || nu === 'bal2') {
      const bal = a.ballen[nu === 'bal1' ? 0 : 1];
      return opHeuvel(bal.mee ? KONIJNPLEK : bal.x, 130);
    }
    if (nu === 'wortel') return { wereld: 'onder', x: NEUS.x, y: neusY() - 40 };
    if (nu === 'sjaal') return opHeuvel(PLEK.egel, 160, { toets: 'spatie', bereik: 170, toetsY: vloerOp(PLEK.egel) - 150 });
    if (nu === 'muts') return { wereld: 'lucht', x: PLEK.uilZit.x, y: PLEK.uilZit.y - 40, toets: 'spatie', bereik: 240, toetsY: PLEK.uilZit.y - 140 };
    return opHeuvel(KONIJNPLEK, 250, nu === 'tover' ? { toets: 'spatie', bereik: 220, toetsY: vloerOp(KONIJNPLEK) - 260 } : {});
  },

  draai() {
    const a = s.a;
    if (s.wereld === 'heuvel' && !a.sjaal && !a.sjaalBezig && bij(PLEK.egel, 180)) {
      a.sjaalBezig = true;
      s.egelSprong = 1;
      zegNu('sneeuw.egel');
      straks(1.5, () => {
        s.egelSjaal = false;
        haal((c, x, y) => tekenSjaal(c, x, y, 1.5), PLEK.egel, vloerOp(PLEK.egel) - 40, () => {
          a.sjaal = true;
          zegNu(this.opdracht());
          leerLetter('sjaal');
        });
      });
      return true;
    }
    if (s.wereld === 'lucht' && !a.muts && !a.mutsBezig && dichtbij(PLEK.uilZit.x, PLEK.uilZit.y - 40, 240)) {
      a.mutsBezig = true;
      zegNu('sneeuw.uil');
      straks(1.5, () => {
        s.uilMuts = false;
        haal((c, x, y) => tekenMuts(c, x, y, 1.6), PLEK.uilZit.x, PLEK.uilZit.y - 80, () => {
          a.muts = true;
          zegNu(this.opdracht());
          leerLetter('muts');
        });
      });
      return true;
    }
    if (s.wereld === 'heuvel' && a.aan && !a.leeft && bij(KONIJNPLEK, 230)) {
      a.leeft = true;
      s.noorderDoel = 1;
      s.vrolijk = true;
      speelMuziek();
      Geluid.fx.gevonden();
      spat(KONIJNPLEK, vloerOp(KONIJNPLEK) - 120, 50, 'fonkel', 340, { g: 0, leven: 1.6 });
      zegNu('sneeuw.einde');
      einde();
    }
    return false;
  },

  stap(_, dt) {
    const a = s.a;
    const t = s.tina;
    if (s.wereld === 'onder') {
      if (!a.neus && !a.neusBezig && dichtbij(NEUS.x, neusY(), 80)) {
        a.neusBezig = true;
        haal((c, x, y) => tekenWortel(c, x, y, 1.8), NEUS.x, neusY(), () => {
          a.neus = true;
          zegNu(this.opdracht());
          leerLetter('wortel');
        });
      }
      return;
    }
    if (s.wereld !== 'heuvel') return;

    a.ballen.forEach((bal, i) => {
      if (bal.op || (i === 1 && !a.ballen[0].op)) return;
      if (!bal.mee && t.opGrond && bij(bal.x, bal.r + 44)) {
        bal.mee = true;
        Geluid.fx.sneeuw();
      }
      if (!bal.mee) return;
      // De bal rolt voor Tina uit, waar ze ook heen loopt.
      const doel = klem(t.x + t.richting * (bal.r + 30), 120, 1150);
      const dx = (doel - bal.x) * Math.min(1, dt * 9);
      bal.x += dx;
      bal.rol += dx / bal.r;
      bal.r = Math.min(bal.max, bal.r + Math.abs(dx) * 0.03);
      if (Math.abs(dx) > 1.5 && Math.random() < dt * 14) {
        deeltje('stof', bal.x - Math.sign(dx) * bal.r, vloerOp(bal.x) - 4, { vx: -dx * 6, vy: -30, leven: 0.5, r: 5 });
        Geluid.fx.sneeuw();
      }
      if (Math.abs(bal.x - KONIJNPLEK) < 44) {
        bal.op = true;
        Geluid.fx.gevonden();
        spat(KONIJNPLEK, vloerOp(KONIJNPLEK) - 80, 34, 'fonkel', 260);
        t.draai = 0;
        zegNu(this.opdracht());
      }
    });

    if (this.nu() === 'breng' && !s.vliegend.length && bij(KONIJNPLEK, 150)) {
      a.aan = true;
      Geluid.fx.gevonden();
      spat(KONIJNPLEK, vloerOp(KONIJNPLEK) - 110, 40, 'confetti', 320, { g: 500, leven: 1.8 });
      zegNu('sneeuw.tover');
    }
  },

  teken(_, laag) {
    const a = s.a;
    const [b1, b2] = a.ballen;
    if (s.wereld === 'heuvel') {
      const y = vloerOp(KONIJNPLEK) + 8;
      if (laag === 'achter') {
        if (!b1.op || !b2.op) tekenRondje(ctx, KONIJNPLEK, y, s.t);
        if (b1.op) tekenSneeuwkonijn(ctx, KONIJNPLEK, y, s.t, { hoofd: b2.op, neus: a.aan, sjaal: a.aan, muts: a.aan, leeft: a.leeft });
      }
      if (laag === 'voor') {
        a.ballen.forEach((bal, i) => {
          if (!bal.op && (i === 0 || b1.op)) tekenSneeuwbal(ctx, bal.x, vloerOp(bal.x) + 8, bal.r, bal.rol);
        });
      }
    } else if (s.wereld === 'onder' && laag === 'midden' && !a.neus && !a.neusBezig) {
      gloed(ctx, NEUS.x, neusY(), 80, '255,210,140', 0.8);
      tekenWortel(ctx, NEUS.x, neusY() + Math.sin(s.t * 3) * 6, 1.9);
    }
  },

  hud: () => {
    const a = s.a;
    return [
      { heeft: a.ballen[0].op, teken: () => tekenSneeuwbal(ctx, 0, 21, 21) },
      { heeft: a.ballen[1].op, teken: () => tekenSneeuwbal(ctx, 0, 15, 15) },
      { heeft: a.neus, teken: () => tekenWortel(ctx, 0, 0, 1.05) },
      { heeft: a.sjaal, teken: () => tekenSjaal(ctx, -2, -4, 1.25) },
      { heeft: a.muts, teken: () => tekenMuts(ctx, 0, 6, 1.2) },
    ];
  },
};

// ═════════════════════════ 6. Welterusten, bos ═════════════════════════

const LAMPJES = [520, 1120, 2080, 2420, 2900];
const SLAPERS = ['egel', 'kikker', 'mol', 'uil'];

function lampPlek(i) {
  const x = LAMPJES[i] + Math.sin(s.t * 1.3 + i * 2) * 16;
  return { x, y: vloerOp(LAMPJES[i]) - 82 + Math.sin(s.t * 2.1 + i) * 9 };
}

function slaperPlek(wie) {
  if (wie === 'egel') return { wereld: 'heuvel', x: PLEK.egel, y: vloerOp(PLEK.egel) - 130 };
  if (wie === 'kikker') return { wereld: 'heuvel', x: PLEK.kikker + 78, y: vloerOp(PLEK.kikker + 78) - 90 };
  if (wie === 'mol') return { wereld: 'onder', x: PLEK.mol, y: 440 };
  return { wereld: 'lucht', x: PLEK.uilZit.x, y: PLEK.uilZit.y - 110 };
}

// Het slaapkamertje aan het eind, over het hele scherm.
function tekenBedtijd(f) {
  ctx.save();
  ctx.globalAlpha = glad(0, 1.4, f);
  verloop(ctx, B, '#1d1b42', '#4a3f6e');
  for (const st of STERRENHEMEL) {
    const a = 0.5 + Math.sin(s.t * 2 + st.f) * 0.4;
    fonkel(ctx, st.x * B, st.y * HOOG, st.r * 2.6 * a, '#fbf0cc');
  }
  tekenMaan(ctx, B * 0.8, 170, 74, s.t, f > 4, false);
  const cx = B / 2;
  const cy = 520;
  vorm(ctx, [cx - 330, cy + 200, cx - 300, cy + 130, cx, cy + 116, cx + 300, cy + 130, cx + 330, cy + 200], '#8a5f7c', INKT, 4);
  vorm(ctx, [cx - 250, cy + 110, cx - 258, cy - 110, cx - 200, cy - 190, cx, cy - 214, cx + 200, cy - 190, cx + 258, cy - 110, cx + 250, cy + 110], KLEUR.hout, INKT, 5);
  vorm(ctx, [cx - 190, cy + 10, cx - 196, cy - 80, cx, cy - 106, cx + 196, cy - 80, cx + 190, cy + 10], KLEUR.wit, INKT, 4);
  tekenTina(ctx, cx - 6, cy + 100 + Math.sin(s.t * 1.6) * 3, { t: s.t, richting: 1, slaapt: true, schaal: 1.85 });
  vorm(ctx, [cx - 252, cy + 4, cx - 120, cy - 16, cx, cy - 2, cx + 130, cy - 18, cx + 252, cy + 4, cx + 262, cy + 140, cx, cy + 156, cx - 262, cy + 140], KLEUR.water, INKT, 5, 2);
  vlak(ctx, [cx - 252, cy + 4, cx - 90, cy - 6, cx + 90, cy - 6, cx + 252, cy + 4, cx + 252, cy + 36, cx - 252, cy + 36], KLEUR.papier, INKT, 3);
  for (const [dx, dy] of [[-190, 80], [-90, 112], [10, 76], [110, 108], [196, 72]]) ster(ctx, cx + dx, cy + dy, 17, 0.2, KLEUR.boter, INKT);
  zzz(ctx, cx + 90, cy - 150, s.t);
  for (let i = 0; i < 5; i++) {
    const a = s.t * 0.35 + (i / 5) * TAU;
    tekenVuurvlieg(ctx, cx + Math.cos(a) * 390, 340 + Math.sin(a * 2) * 90, s.t + i, 0.9);
  }
  if (f > 2.5) {
    ctx.globalAlpha = glad(2.5, 4, f);
    tekst(ctx, 'Welterusten!', cx, 120, 76, KLEUR.boter);
  }
  ctx.restore();
}

AVONTUREN.slaap = {
  titel: 'Welterusten, bos',
  duiken: false,
  rustig: true,
  nagenieten: 9,
  startDag: 2,

  icoon(c) {
    vorm(c, [6, 18, 110, 6, 214, 18, 210, 132, 110, 138, 10, 132], '#3a356a', null);
    for (const [x, y] of [[36, 36], [70, 22], [186, 40], [164, 108], [30, 100]]) fonkel(c, x, y, 8, KLEUR.boter);
    tekenMaan(c, 126, 82, 34, 0.5, true, false);
    tekenVuurvlieg(c, 182, 80, 0.3, 1.2);
  },

  begin() {
    s.a = { weg: [false, false, false, false, false], n: 0, slaapt: {}, lamp: {}, bed: null };
    s.uilZit = true;
    zeg('slaap.start');
    zeg('slaap.licht');
  },

  dag: () => 3,

  wakker: () => SLAPERS.find((wie) => !s.a.slaapt[wie]),

  opdracht() {
    const a = s.a;
    if (s.klaar != null || a.bed != null) return null;
    if (a.n < 5) return s.wereld === 'heuvel' ? 'slaap.licht' : s.wereld === 'onder' ? 'alg.klim' : 'alg.land';
    const wie = this.wakker();
    if (s.wereld === 'onder') return a.slaapt.mol ? 'alg.klim' : 'slaap.mol';
    if (s.wereld === 'lucht') return a.slaapt.uil ? 'alg.land' : 'slaap.uil';
    if (wie) return `slaap.${wie}`;
    return bij(PLEK.huis, 190) ? 'slaap.bed' : 'slaap.huis';
  },

  volgende() {
    const a = s.a;
    if (s.klaar != null || a.bed != null) return null;
    if (a.n < 5) {
      let beste = null;
      LAMPJES.forEach((x, i) => {
        if (!a.weg[i] && (beste == null || Math.abs(x - s.tina.x) < Math.abs(beste - s.tina.x))) beste = x;
      });
      return opHeuvel(beste, 150);
    }
    const wie = this.wakker();
    if (!wie) return opHeuvel(PLEK.huis, 250, { toets: 'spatie', bereik: 180, toetsY: vloerOp(PLEK.huis) - 250 });
    const p = slaperPlek(wie);
    return { ...p, toets: 'spatie', bereik: wie === 'uil' ? 240 : 190, toetsY: p.y - 40 };
  },

  welterusten(wie) {
    const a = s.a;
    a.slaapt[wie] = true;
    s.vriend[wie] = wie === 'mol' ? 'nacht' : 'slaapt';
    // Een vuurvliegje blijft als nachtlampje achter.
    const volger = s.volgers.pop();
    const p = slaperPlek(wie);
    a.lamp[wie] = { x: volger ? volger.x : p.x, y: volger ? volger.y : p.y, naar: { x: p.x - 52, y: p.y + 14 } };
    Geluid.fx.wieg();
    spat(p.x, p.y + 40, 10, 'hart', 90, { g: -30, leven: 1.6 });
    zegNu(`slaap.${wie}_dag`);
    leerLetter(wie);
    zeg(this.opdracht());
  },

  draai() {
    const a = s.a;
    if (a.n < 5) return false;
    if (s.wereld === 'heuvel') {
      if (!a.slaapt.egel && bij(PLEK.egel, 190)) { this.welterusten('egel'); return true; }
      if (!a.slaapt.kikker && bij(PLEK.kikker + 78, 240)) { this.welterusten('kikker'); return true; }
      if (!this.wakker() && a.bed == null && bij(PLEK.huis, 190)) {
        a.bed = 0;
        s.vast = true;
        s.vriend.maan = 'slaapt';
        Geluid.fx.wieg();
        zegNu('slaap.einde');
        einde();
        return true;
      }
    } else if (s.wereld === 'onder' && !a.slaapt.mol && bij(PLEK.mol + 20, 260)) {
      if (bij(PLEK.mol, 110)) s.schuif = PLEK.mol - 140;
      this.welterusten('mol');
      return true;
    } else if (s.wereld === 'lucht' && !a.slaapt.uil && dichtbij(PLEK.uilZit.x, PLEK.uilZit.y - 40, 250)) {
      this.welterusten('uil');
      return true;
    }
    return false;
  },

  stap(_, dt) {
    const a = s.a;
    for (const lamp of Object.values(a.lamp)) {
      lamp.x += (lamp.naar.x - lamp.x) * Math.min(1, dt * 2);
      lamp.y += (lamp.naar.y - lamp.y) * Math.min(1, dt * 2);
    }
    if (a.bed != null) {
      const was = a.bed;
      a.bed += dt;
      a.verstopt = a.bed > 1.4;
      if (was < 4.5 && a.bed >= 4.5) Geluid.fx.wieg();
      return;
    }
    if (s.wereld !== 'heuvel') return;
    LAMPJES.forEach((_, i) => {
      if (a.weg[i]) return;
      const p = lampPlek(i);
      if (!dichtbij(p.x, p.y, 78)) return;
      a.weg[i] = true;
      a.n++;
      s.volgers.push({ soort: 'vlieg', x: p.x, y: p.y });
      raap(p.x, p.y, a.n, (g) => tekenVuurvlieg(g, 0, 0, 0.3, 1.7));
      if (a.n === 1) leerLetter('vuurvlieg');
      if (a.n === 5) {
        leerTel(5, (g) => tekenVuurvlieg(g, 0, 0, 0.3, 1.7));
        zeg(this.opdracht());
      }
    });
    tip('bed', a.n >= 5 && !this.wakker() && bij(PLEK.huis, 170), 'slaap.bed');
  },

  teken(_, laag) {
    const a = s.a;
    if (laag !== 'midden') return;
    if (s.wereld === 'heuvel') {
      LAMPJES.forEach((_, i) => {
        if (a.weg[i]) return;
        const p = lampPlek(i);
        tekenVuurvlieg(ctx, p.x, p.y, s.t + i, 1.15);
      });
    }
    for (const [wie, lamp] of Object.entries(a.lamp)) {
      if (slaperPlek(wie).wereld === s.wereld) tekenVuurvlieg(ctx, lamp.x, lamp.y + Math.sin(s.t * 2) * 5, s.t, 0.9);
    }
  },

  voorScherm() {
    if (s.a.bed != null) tekenBedtijd(s.a.bed);
  },

  hud: () => {
    const a = s.a;
    return [
      { heeft: a.n >= 5, woord: `${a.n}/5`, teken: () => tekenVuurvlieg(ctx, 0, 0, 0.3, 1.3) },
      { heeft: !!a.slaapt.egel, teken: () => tekenEgel(ctx, -3, 16, 0, 1, { slaapt: false }) },
      { heeft: !!a.slaapt.kikker, teken: () => tekenKikker(ctx, 0, 20, 0, { schaal: 0.65 }) },
      { heeft: !!a.slaapt.mol, teken: () => tekenMol(ctx, 0, 24, 0, false, 0.56) },
      { heeft: !!a.slaapt.uil, teken: () => tekenUil(ctx, 0, 26, 1, { schaal: 0.6 }) },
    ];
  },
};
