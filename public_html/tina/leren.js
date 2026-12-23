'use strict';
// Spelenderwijs leren. Een letter, kleur, vorm of getal neemt het hele scherm
// over: het spel wacht, het kind mag het hardop zeggen en krijgt daarna een pluim.
// Bij het tellen onderweg verschijnt een klein cijferkaartje.

// naam: [letter, woord, plaatje]. De zin erbij heet 'letter.<naam>'.
const LETTERDINGEN = {
  doos: ['M', 'muziekdoos', (g) => tekenMuziekdoos(g, 0, 8, 1.5, 0)],
  schoen: ['S', 'schoentjes', (g) => tekenSchoentjes(g, 0, 8, 1.7)],
  kroon: ['K', 'kroon', (g) => tekenKroon(g, 0, 10, 2)],
  aardbei: ['A', 'aardbei', (g) => tekenAardbei(g, 0, 4, 2)],
  honing: ['H', 'honing', (g) => tekenHoning(g, 0, 8, 1.8)],
  room: ['S', 'slagroom', (g) => tekenRoom(g, 0, 8, 1.7)],
  taart: ['T', 'taart', (g) => tekenTaart(g, 0, 34, 0.85, 0)],
  vis: ['V', 'visje', (g) => tekenVisje(g, 4, 6, 0, 1, 1.6)],
  kikker: ['K', 'kikker', (g) => tekenKikker(g, 0, 38, 0, { schaal: 0.95 })],
  wortel: ['W', 'wortel', (g) => tekenWortel(g, 0, 6, 1.8)],
  sjaal: ['S', 'sjaal', (g) => tekenSjaal(g, 0, 0, 1.7)],
  muts: ['M', 'muts', (g) => tekenMuts(g, 0, 16, 1.7)],
  egel: ['E', 'egel', (g) => tekenEgel(g, -4, 40, 0, 1, {})],
  mol: ['M', 'mol', (g) => tekenMol(g, 0, 40, 0, false, 0.85)],
  uil: ['U', 'uil', (g) => tekenUil(g, 0, 42, 1, { schaal: 0.85 })],
  vuurvlieg: ['V', 'vuurvlieg', (g) => tekenVuurvlieg(g, 0, 8, 0.3, 2)],
  hoed: ['H', 'hoed', (g) => tekenHoed(g, 'rand', '#df5f66', 0, 16)],
  bril: ['B', 'bril', (g) => tekenBrilIcoon(g, 'rond', 0, 8, 15)],
  knoop: ['K', 'knoop', (g) => tekenKnoop(g, 0, 8, 28)],
};

const Leer = (() => {
  let nu = null;            // het leermoment dat op het scherm staat
  let pluim = 0;
  let laatsteKleur = -99;   // zodat drukken op de kleurknop niet steeds alles overneemt
  const plaatDoek = document.createElement('canvas');
  const vriendDoek = [document.createElement('canvas'), document.createElement('canvas')];

  // Wat er per fase gezegd wordt.
  const intro = (m) => ({
    letter: [`letter.${m.naam}`],
    kleur: ['leer.kleur'],
    vorm: ['leer.vorm'],
    tel: Array.from({ length: m.n || 0 }, (_, i) => `tel.${i + 1}`),
  }[m.soort]);
  const jij = (m) => ({ letter: ['leer.letter'], tel: ['leer.tel'], kleur: [], vorm: [] }[m.soort]);
  const antwoord = (m) => {
    const goed = `leer.goed${1 + (pluim++ % 3)}`;
    if (m.soort === 'kleur') return [`kleur.${m.woord}`, goed];
    if (m.soort === 'vorm') return [`vorm.${m.woord}`, goed];
    return [goed];
  };

  function naarFase(fase) {
    nu.fase = fase;
    nu.ft = 0;
    nu.zin = 0;
    nu.zt = 0;
    nu.regels = fase === 'intro' ? intro(nu) : fase === 'jij' ? jij(nu) : fase === 'goed' ? antwoord(nu) : [];
    if (nu.regels.length) Geluid.zeg(nu.regels[0]);
    if (fase === 'goed') Geluid.fx.gevonden();
  }

  // Is alles van deze fase gezegd?
  const uitgesproken = () => nu.zin >= nu.regels.length - 1 && !Geluid.praat();

  return {
    get open() { return !!nu; },
    get fase() { return nu?.fase; },
    get soort() { return nu?.soort; },

    start(m) {
      nu = { ...m, t: 0, snippers: [] };
      wolkje.classList.remove('zichtbaar');
      loslaten();
      vosLoslaten();
      Geluid.fx.tover();
      naarFase('intro');
    },

    wis() { nu = null; },

    // Mag een nieuwe kleur het hele scherm overnemen? (hooguit eens per 40 tellen)
    kleurMag(tijd) {
      if (tijd > laatsteKleur && tijd - laatsteKleur < 40) return false;
      laatsteKleur = tijd;
      return true;
    },

    stap(dt) {
      if (!nu) return;
      nu.t += dt;
      nu.ft += dt;
      nu.zt += dt;
      // Volgende zin binnen deze fase.
      const pauze = nu.soort === 'tel' && nu.fase === 'intro' ? 1.15 : 1.6;
      if (nu.zin < nu.regels.length - 1 && nu.zt > pauze && !Geluid.praat()) {
        nu.zin++;
        nu.zt = 0;
        Geluid.zeg(nu.regels[nu.zin]);
      }
      if (nu.fase === 'intro' && nu.ft > 2.8 && nu.zt > 1.4 && uitgesproken()) naarFase('jij');
      else if (nu.fase === 'jij' && nu.ft > (nu.soort === 'tel' ? 2 + nu.n * 0.9 : 5.5) && uitgesproken()) naarFase('goed');
      else if (nu.fase === 'goed' && nu.ft > 2.6 && nu.zt > 1.4 && uitgesproken()) naarFase('klaar');
      else if (nu.fase === 'klaar' && nu.ft > 9) nu = null;
      // Nooit vastlopen op een stem die niet stopt.
      else if (nu.ft > 25) nu = null;
    },

    // De knop van speler één. Te snel drukken doet niets, zodat rammen niet alles overslaat.
    knop() {
      if (!nu) return;
      if (nu.fase === 'intro') { if (nu.ft > 2.5 && nu.soort !== 'tel') naarFase('jij'); }
      else if (nu.fase === 'jij') { if (nu.ft > 1.8) naarFase('goed'); }
      else if (nu.fase === 'goed') { if (nu.ft > 2) nu = null; }
      else if (nu.ft > 0.5) nu = null;
    },

    teken() {
      if (nu) tekenMoment(ctx, nu, plaatDoek, vriendDoek);
    },
  };
})();

// Een plaatje in pixelstijl, rond (x, y), `maat` spelpunten groot. breed is de
// uitsnede van de tekening: kleiner is groter in beeld.
function pixelPlaatje(c, doek, x, y, maat, teken, breed = 130) {
  Pixel.plaatje(doek, breed, breed, 110 / breed, (g) => {
    g.translate(breed / 2, breed / 2);
    teken(g);
  });
  c.imageSmoothingEnabled = !Pixel.aan;
  c.drawImage(doek, x - maat / 2, y - maat / 2, maat, maat);
  c.imageSmoothingEnabled = true;
}

function leesTekst(c, woorden, x, y, maat, kleur, rand = '#2b2150') {
  c.font = `900 ${maat}px ${LEES}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  if (rand) {
    c.lineWidth = maat * 0.14;
    c.strokeStyle = rand;
    c.strokeText(woorden, x, y);
  }
  c.fillStyle = kleur;
  c.fillText(woorden, x, y);
  c.textBaseline = 'alphabetic';
}

function tekenMoment(c, m, plaatDoek, vriendDoek) {
  const op = glad(0, 0.45, m.t);
  const cx = B / 2;
  c.save();
  c.globalAlpha = op;
  // Ook de randen naast het spel afdekken.
  const g = c.createLinearGradient(0, 0, 0, HOOG);
  g.addColorStop(0, '#332b57');
  g.addColorStop(1, '#5b3f6e');
  c.fillStyle = g;
  c.fillRect(-400, -600, B + 800, HOOG + 1200);
  // Draaiende stralen.
  c.save();
  c.translate(cx, 320);
  c.rotate(m.t * 0.12);
  c.fillStyle = 'rgba(253,248,236,.06)';
  for (let i = 0; i < 12; i++) {
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 1200, (i / 12) * TAU, (i / 12) * TAU + TAU / 24);
    c.fill();
  }
  c.restore();
  c.translate(cx, 330);
  c.scale(0.85 + op * 0.15, 0.85 + op * 0.15);
  c.translate(-cx, -330);

  const gezegd = m.fase === 'goed' || m.fase === 'klaar';
  if (m.soort === 'letter') {
    const [letter, woord, teken] = LETTERDINGEN[m.naam];
    const klop = m.fase === 'jij' ? 1 + Math.sin(m.t * 5) * 0.03 : 1;
    leesTekst(c, `${letter} ${letter.toLowerCase()}`, cx - 210, 280, 260 * klop, '#f4d476');
    pixelPlaatje(c, plaatDoek, cx + 240, 280, 410, teken, 100);
    // Het woord, met de eerste letter in kleur.
    c.font = `900 92px ${LEES}`;
    const eerste = woord[0];
    const rest = woord.slice(1);
    const b1 = c.measureText(eerste).width;
    const b2 = c.measureText(rest).width;
    const x0 = cx - (b1 + b2) / 2;
    leesTekst(c, eerste, x0 + b1 / 2, 515, 92, '#ee86b0');
    leesTekst(c, rest, x0 + b1 + b2 / 2, 515, 92, '#fdf8ec');
  } else if (m.soort === 'kleur') {
    const r = 215 * (1 + Math.sin(m.t * 3) * 0.02);
    const rond = (dx, dy) => {
      const punten = Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * TAU;
        const k = r * (1 + Math.sin(a * 3 + 1) * 0.05);
        return [cx + dx + Math.cos(a) * k, 280 + dy + Math.sin(a) * k * 0.95];
      });
      padRond(c, punten.flat());
    };
    rond(10, 14);
    c.fillStyle = 'rgba(23,17,31,.4)';
    c.fill();
    rond(0, 0);
    c.fillStyle = m.hex;
    c.fill();
    leesTekst(c, gezegd ? m.woord : '?', cx, gezegd ? 550 : 285, gezegd ? 120 : 190, '#fdf8ec');
  } else if (m.soort === 'vorm') {
    c.save();
    c.translate(cx, 280);
    c.rotate(Math.sin(m.t * 1.6) * 0.08);
    tekenVorm(c, m.woord, 0, 0, m.woord === 'ster' ? 175 : 200, '#f4d476');
    c.restore();
    if (gezegd) leesTekst(c, m.woord, cx, 550, 110, '#fdf8ec');
    else leesTekst(c, '?', cx, 290, 180, '#5b3f6e', null);
  } else {
    // Tellen: één voor één, en daarna nog eens samen.
    const zichtbaar = m.fase === 'intro' ? Math.min(m.n, m.zin + 1) : m.n;
    const wijs = m.fase === 'jij' ? Math.min(m.n - 1, Math.floor((m.ft - 1) / 0.9)) : -1;
    leesTekst(c, String(m.fase === 'intro' ? zichtbaar : m.n), cx - 380, 290, 320, '#f4d476');
    const perRij = Math.min(5, m.n);
    const maat = perRij > 3 ? 128 : 200;
    for (let i = 0; i < zichtbaar; i++) {
      const rij_ = Math.floor(i / 5);
      const x = cx + 130 + (i % 5 - (Math.min(perRij, m.n - rij_ * 5) - 1) / 2) * maat;
      const y = (m.n > 5 ? 210 : 290) + rij_ * 180;
      const wip = i === wijs ? Math.sin((((m.ft - 1) % 0.9) / 0.9) * Math.PI) : 0;
      if (i === wijs) gloed(c, x, y, maat * 0.8, '244,212,118', 0.8);
      // De telplaatjes zijn klein getekend; hier mogen ze groot.
      pixelPlaatje(c, plaatDoek, x, y - wip * 34, maat * (1.15 + wip * 0.2), (g) => { g.scale(2.3, 2.3); m.teken(g); });
      leesTekst(c, String(i + 1), x, y + maat * 0.6, 54, '#fdf8ec');
    }
  }
  c.restore();

  c.save();
  c.globalAlpha = op;
  // Tina en Balthazar doen mee vanaf de zijkant.
  const juich = m.fase === 'goed' || m.fase === 'klaar';
  const wip = (f) => (juich ? Math.abs(Math.sin(m.t * 7 + f)) * 26 : Math.abs(Math.sin(m.t * 2 + f)) * 6);
  const zij = Math.min(510, B / 2 - 90);    // op een smal scherm dichter naar binnen
  [[cx - zij, 1, 'tina'], [cx + zij, -1, 'balt']].forEach(([x, richting, wie], i) => {
    const doek = vriendDoek[i];
    Pixel.plaatje(doek, 160, 200, 0.7, (k) => {
      const draai = m.fase === 'goed' && m.ft % 2.4 < 0.95 ? (m.ft % 2.4) / 0.95 : null;
      const opties = { t: m.t + i * 2, richting, draai };
      if (wie === 'tina') tekenTina(k, 80, 186, { ...opties, schoenen: true });
      else tekenBalthazar(k, 80, 186, { ...opties, stijl: Vos.stijl });
    });
    c.imageSmoothingEnabled = !Pixel.aan;
    c.drawImage(doek, x - 128, 380 - wip(i * 1.7), 256, 320);
    c.imageSmoothingEnabled = true;
  });

  // Onderin: nu jij!
  if (m.fase === 'jij' || (m.fase === 'intro' && (m.soort === 'kleur' || m.soort === 'vorm'))) {
    for (let i = 0; i < 3; i++) {
      const f = (m.t * 0.8 + i / 3) % 1;
      c.strokeStyle = `rgba(244,212,118,${1 - f})`;
      c.lineWidth = 7;
      for (const kant of [-1, 1]) {
        c.beginPath();
        c.arc(cx + kant * 160, 655, 20 + f * 70, kant > 0 ? -0.8 : Math.PI - 0.8, kant > 0 ? 0.8 : Math.PI + 0.8);
        c.stroke();
      }
    }
    leesTekst(c, m.fase === 'intro' ? 'Zeg het maar!' : 'Nu jij!', cx, 655, 60, '#f4d476');
  } else if (m.fase === 'goed') {
    leesTekst(c, 'Goed zo!', cx, 655, 72 * (1 + Math.sin(m.ft * 8) * 0.04), '#9dba78');
  } else if (m.fase === 'klaar') {
    const klop = 1 + Math.sin(m.t * 5) * 0.04;
    c.translate(cx, 652);
    c.scale(klop, klop);
    c.fillStyle = '#17111f';
    c.fillRect(-150, -36, 308, 86);
    c.fillStyle = '#c4567a';
    c.fillRect(-154, -42, 308, 82);
    if (Pad.actief) {
      tekenKnopje(c, -96, -1, 'kruis', 28);
      leesTekst(c, 'Verder', 30, 0, 52, '#fdf8ec', null);
    } else leesTekst(c, 'Verder ▶', 0, 0, 52, '#fdf8ec', null);
  }
  c.restore();

  // Snippers bij de pluim.
  if (m.fase === 'goed' && m.snippers.length < 90) {
    for (let i = 0; i < 3; i++) m.snippers.push({ x: Math.random() * B, t: m.t, v: 140 + Math.random() * 180, k: KLEUREN[(Math.random() * KLEUREN.length) | 0] });
  }
  for (const d of m.snippers) {
    const leeft = m.t - d.t;
    c.fillStyle = d.k;
    c.fillRect(d.x + Math.sin(leeft * 3 + d.v) * 20, -20 + leeft * d.v, 14, 14 * Math.abs(Math.sin(leeft * 6 + d.v)) + 3);
  }
}

// ── Het kleine cijferkaartje bij het verzamelen ──

let cijfer = null;

function wisLeerkaarten() {
  cijfer = null;
  Leer.wis();
}

// teken(g): het plaatje, rond (0, 0), ongeveer 40 groot.
function toonTel(n, teken) { cijfer = { n, teken, t: 0 }; }

// Een groot leermoment in de rij van wat er gezegd wordt.
const vraagLeer = (m) => rij.push({ leer: m });

const leerLetter = (naam) => vraagLeer({ soort: 'letter', naam });
const leerKleur = (hex, woord) => vraagLeer({ soort: 'kleur', hex, woord });
const leerVorm = (woord) => vraagLeer({ soort: 'vorm', woord });
const leerTel = (n, teken) => vraagLeer({ soort: 'tel', n, teken });

function tekenLeerkaart(dt) {
  const k = cijfer;
  if (!k) return;
  k.t += dt;
  if (k.t > 2.6) { cijfer = null; return; }
  const op = glad(0, 0.25, k.t);
  ctx.save();
  ctx.globalAlpha = k.t > 2.2 ? klem((2.6 - k.t) / 0.4, 0, 1) : 1;
  ctx.translate(150, 340);
  ctx.scale(0.8 + op * 0.3, 0.8 + op * 0.3);
  ctx.fillStyle = 'rgba(23,17,31,.45)';
  ctx.fillRect(-112, -112, 236, 244);
  ctx.fillStyle = '#fdf0d8';
  ctx.fillRect(-120, -122, 236, 244);
  tekst(ctx, String(k.n), -2, -52, 130, '#2f6b73', null);
  const rijen = Math.ceil(k.n / 5);
  for (let i = 0; i < k.n; i++) {
    const rij_ = Math.floor(i / 5);
    const inRij = Math.min(5, k.n - rij_ * 5);
    ctx.save();
    ctx.translate((i % 5 - (inRij - 1) / 2) * 42 - 2, (rijen > 1 ? 36 : 62) + rij_ * 46);
    ctx.scale(0.66, 0.66);
    k.teken(ctx);
    ctx.restore();
  }
  ctx.restore();
}
