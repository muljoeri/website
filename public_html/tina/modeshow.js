'use strict';
// Het zevende avontuur: de modeshow van Balthazar. Spelenderwijs kleuren,
// vormen en tellen. Een verkeerde keuze is nooit erg: je hoort wat het wel is.

const MODE_REKKEN = [[1030, 1150, 1270], [2240, 2360, 2480], [520, 640, 760]];
const MODE_KNOPEN = [300, 1000, 1750, 2750, 3200];
const MODE_KLEUR = { rood: '#df5f66', geel: '#f0c244', blauw: '#4f8fd6', groen: '#5cab78', paars: '#9274cc', oranje: '#f0903f' };

const schud3 = (lijst) => {
  const uit = [...lijst];
  for (let i = uit.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [uit[i], uit[j]] = [uit[j], uit[i]];
  }
  return uit.slice(0, 3);
};

function tekenBrilIcoon(c, soort, x, y, r = 15, kleur = '#2aa5a0') {
  c.lineWidth = r * 0.3;
  c.lineJoin = 'round';
  c.strokeStyle = kleur;
  for (const dx of [-r * 1.3, r * 1.3]) {
    vormPad(c, soort, x + dx, y, r);
    c.fillStyle = 'rgba(255,214,110,.45)';
    c.fill();
    c.stroke();
  }
  c.beginPath();
  c.moveTo(x - r * 0.4, y - 2);
  c.quadraticCurveTo(x, y - r * 0.5, x + r * 0.4, y - 2);
  c.stroke();
}

function tekenSjaalKleur(c, x, y, s, kleur) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  vlak(c, [-26, -10, -8, -4, 8, -4, 26, -10, 24, 4, 0, 10, -24, 4], kleur, null);
  vlak(c, [4, 2, 18, 0, 24, 36, 10, 38], kleur, null);
  vlak(c, [-6, 4, 6, 6, -2, 34, -16, 30], mengKleur(kleur, '#fff1d6', 0.25), null);
  c.restore();
}

// Eén kledingstuk om uit te kiezen. soort: hoed | bril | sjaal
function tekenKeuze(c, soort, keuze, x, y, s = 1) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  if (soort === 'hoed') tekenHoed(c, 'rand', MODE_KLEUR[keuze], 0, 6);
  else if (soort === 'bril') tekenBrilIcoon(c, keuze, 0, 0, 14);
  else tekenSjaalKleur(c, 0, -8, 0.95, MODE_KLEUR[keuze]);
  c.restore();
}

function tekenKnoop(c, x, y, r, t = 0) {
  ovaal(c, x, y, r, r, KLEUR.mosterd);
  ovaal(c, x, y, r * 0.66, r * 0.66, KLEUR.boter);
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ovaal(c, x + dx * r * 0.22, y + dy * r * 0.22, r * 0.11, r * 0.11, '#b4772c');
  if (t) fonkel(c, x + r * 0.9, y - r * 0.8, 5 + Math.sin(t * 5) * 3, KLEUR.wit, t);
}

AVONTUREN.mode = {
  titel: 'De modeshow',
  duiken: false,
  metVos: true,
  nagenieten: 16,

  icoon(c) {
    for (const [x, y] of [[34, 34], [184, 28], [192, 96], [30, 96]]) fonkel(c, x, y, 10, KLEUR.boter);
    tekenBalthazar(c, 108, 134, { t: 0.5, richting: 1, schaal: 0.86, stijl: { jas: '#2f9f98', hoed: 'rand', hoedKleur: '#df5f66', bril: 'ster', sjaal: '#f0c244', schoen: '#8f55a0' } });
  },

  begin() {
    const hoeden = schud3(['rood', 'blauw', 'geel']);
    const brillen = schud3(['rond', 'vierkant', 'ster', 'hart']);
    const sjaals = schud3(['groen', 'paars', 'oranje']);
    const ronde = (soort, keuzes) => ({ soort, keuzes, doel: keuzes[Math.floor(Math.random() * 3)] });
    s.a = {
      rondes: [ronde('hoed', hoeden), ronde('bril', brillen), ronde('sjaal', sjaals)],
      ronde: 0, bezig: false, wiebel: [0, 0, 0],
      weg: [false, false, false, false, false], n: 0,
      show: null,
      outfit: { jas: '#2f9f98', hoed: null, hoedKleur: null, bril: null, sjaal: null, schoen: '#8f55a0' },
    };
    zeg('mode.start');
    zeg(this.opdracht());
    this.toonDoel();
  },

  dag: () => (s.a.show != null ? 1.5 : 0),
  startDag: 0,

  // Laat over het hele scherm zien welke kleur of vorm er gezocht wordt.
  toonDoel() {
    const r = s.a.rondes[s.a.ronde];
    if (!r) return;
    if (r.soort === 'bril') leerVorm(r.doel);
    else leerKleur(MODE_KLEUR[r.doel], r.doel);
  },

  opdracht() {
    const a = s.a;
    if (s.klaar != null) return null;
    if (s.wereld === 'onder') return 'alg.klim';
    if (s.wereld === 'lucht') return 'alg.land';
    if (s.wereld === 'water') return 'alg.zwem';
    const r = a.rondes[a.ronde];
    if (r) return `mode.${r.soort}_${r.doel}`;
    return a.n < 5 ? 'mode.knopen' : 'mode.naar';
  },

  volgende() {
    const a = s.a;
    if (s.klaar != null) return null;
    if (a.rondes[a.ronde]) {
      const x = MODE_REKKEN[a.ronde][1];
      return opHeuvel(x, 160, { toets: a.bezig ? null : 'spatie', bereik: 190, toetsY: vloerOp(x) - 180 });
    }
    if (a.n < 5) {
      let beste = null;
      MODE_KNOPEN.forEach((x, i) => {
        if (!a.weg[i] && (beste == null || Math.abs(x - s.tina.x) < Math.abs(beste - s.tina.x))) beste = x;
      });
      return opHeuvel(beste, 130);
    }
    return opHeuvel(PLEK.podium);
  },

  draai() {
    const a = s.a;
    const r = a.rondes[a.ronde];
    if (s.wereld !== 'heuvel' || !r || a.bezig) return false;
    const plekken = MODE_REKKEN[a.ronde];
    const i = plekken.findIndex((x) => bij(x, 60));
    if (i < 0) return false;
    const x = plekken[i];
    const keuze = r.keuzes[i];
    if (keuze === r.doel) {
      a.bezig = true;
      haal((c, px, py) => tekenKeuze(c, r.soort, keuze, px, py, 1.5), x, vloerOp(x) - 90, () => {
        const o = a.outfit;
        if (r.soort === 'hoed') { o.hoed = 'rand'; o.hoedKleur = MODE_KLEUR[keuze]; }
        if (r.soort === 'bril') o.bril = keuze;
        if (r.soort === 'sjaal') o.sjaal = MODE_KLEUR[keuze];
        a.ronde++;
        a.bezig = false;
        spat(balt().x, balt().y - 80, 30, 'fonkel', 260);
        zegNu('mode.goed');
        // Na de laatste keuze nog een letter; anders volgt meteen de volgende kleur of vorm.
        if (!a.rondes[a.ronde]) leerLetter(r.soort);
        zeg(this.opdracht());
        this.toonDoel();
      });
    } else {
      // Niet de goede: vertel wat dit wel is, en nog eens wat we zoeken.
      a.wiebel[i] = 1;
      Geluid.fx.giechel();
      zegNu(r.soort === 'bril' ? `vorm.${keuze}` : `kleur.${keuze}`);
      zeg(this.opdracht());
    }
    return true;
  },

  stap(_, dt) {
    const a = s.a;
    const t = s.tina;
    a.wiebel = a.wiebel.map((w) => Math.max(0, w - dt * 1.5));
    if (a.show != null) {
      s.feest += dt;
      a.show += dt;
      if (a.show < 14) {
        // De catwalk: heen en weer, met af en toe een draai en flitsende camera's.
        const v = balt();
        const vorige = v.x;
        v.x = PLEK.podium + Math.sin(a.show * 0.8) * 105;
        v.y = vloerOp(PLEK.podium) - 5;
        v.richting = Math.sign(v.x - vorige) || v.richting;
        v.loop += dt * 9;
        v.opGrond = true;
        v.vx = v.vy = 0;
        if (v.draai == null && Math.abs(a.show % 3.9 - 2) < dt) v.draai = 0;
        // De draai van de meeloper loopt hier; die van speler één doet de spelmotor.
        if (v === Vos && v.draai != null) { v.draai += dt / 0.95; if (v.draai >= 1) v.draai = null; }
        if (Math.random() < dt * 3) spat(v.x + tussen(-200, 200), v.y - tussen(40, 220), 6, 'fonkel', 90, { g: 0, kleur: '#ffffff', leven: 0.35, r: 12 });
      }
      return;
    }
    if (s.wereld !== 'heuvel' || s.vliegend.length || a.rondes[a.ronde]) return;
    MODE_KNOPEN.forEach((x, i) => {
      if (a.weg[i] || !dichtbij(x, vloerOp(x) - 58, 74)) return;
      a.weg[i] = true;
      a.n++;
      raap(x, vloerOp(x) - 58, a.n, (g) => tekenKnoop(g, 0, 0, 30));
      if (a.n === 1) leerLetter('knoop');
      if (a.n === 5) zeg(this.opdracht());
    });
    if (a.n >= 5 && t.opGrond && bij(PLEK.podium, 190)) {
      a.show = 0;
      s.feest = 0;
      s.vrolijk = true;
      for (const wie of ['egel', 'kikker', 'mol', 'uil']) s.vriend[wie] = 'weg';
      // Speelt Tina, dan stapt ze opzij; speelt Balthazar, dan loopt hij zelf de show.
      s.schuif = held === 'tina' ? PLEK.podium - 200 : null;
      balt().draai = null;
      speelMuziek();
      Geluid.fx.gevonden();
      zegNu('mode.einde');
      einde();
    }
  },

  teken(_, laag) {
    const a = s.a;
    if (s.wereld !== 'heuvel') return;
    if (laag === 'midden' && a.show != null) feestGasten();
    if (laag !== 'midden') return;
    const r = a.rondes[a.ronde];
    if (r) {
      MODE_REKKEN[a.ronde].forEach((x, i) => {
        const y = vloerOp(x);
        const w = Math.sin(s.t * 30) * a.wiebel[i] * 7;
        ovaal(ctx, x, y + 2, 28, 7, 'rgba(70,30,100,.22)');
        lijn(ctx, [x, y, x, y - 66], '#c99a6b', 7);
        ovaal(ctx, x, y - 2, 20, 6, '#c99a6b');
        if (a.bezig && r.keuzes[i] === r.doel) return;
        ovaal(ctx, x + w, y - 90, 40, 36, '#fdf1dc');
        tekenKeuze(ctx, r.soort, r.keuzes[i], x + w, y - 90, r.soort === 'sjaal' ? 0.95 : 1.05);
      });
    } else if (a.show == null) {
      MODE_KNOPEN.forEach((x, i) => {
        if (a.weg[i]) return;
        const y = vloerOp(x) - 58 + Math.sin(s.t * 3 + i) * 6;
        gloed(ctx, x, y, 46, '255,238,160', 0.7);
        tekenKnoop(ctx, x, y, 19, s.t + i);
      });
    }
  },

  hud: () => {
    const a = s.a;
    const vakjes = a.rondes.map((r, i) => ({
      heeft: a.ronde > i,
      nu: a.ronde === i,
      teken: () => tekenKeuze(ctx, r.soort, r.doel, 0, 0, 0.95),
    }));
    vakjes.push({ heeft: a.n >= 5, woord: `${a.n}/5`, teken: () => tekenKnoop(ctx, 0, 0, 20) });
    return vakjes;
  },
};
