'use strict';
// Afwisseling: elk avontuur heeft zijn eigen seizoen en weer, en elke wereld
// heeft onderweg herkenbare plekken. Niets hiervan doet mee aan het spel.

const SEIZOEN_VAN = { feest: 'zomer', taart: 'lente', regenboog: 'regen', water: 'zomer', sneeuw: 'winter', slaap: 'herfst', mode: 'herfst' };

const SEIZOENEN = {
  zomer: { blad: ['#679066', '#7fa56a', '#5f8b62'], spar: '#3f6b5b', heuvel: '#7fa56a', gras: ['#9dba78', '#7fa56a', '#4f7a58'], rand: '#c6db8e' },
  lente: { blad: ['#e8a0b8', '#98b684', '#f9d5d8', '#e8869c'], spar: '#4f7a58', heuvel: '#98b684', gras: ['#b9d27c', '#8fbb62', '#4f7a58'], rand: '#e8f0a8' },
  herfst: { blad: ['#e8833a', '#c04a56', '#e5a93f', '#b85a2c'], spar: '#4f6b52', heuvel: '#a9724f', gras: ['#c4a852', '#94904c', '#5f6a45'], rand: '#e3c393' },
  regen: { blad: ['#4f8a78', '#5f8b62'], spar: '#2f6b73', heuvel: '#5f9ea4', gras: ['#7fa56a', '#679066', '#3f6b5b'], rand: '#a8d0c9' },
  winter: { blad: ['#c3cfe0', '#e3eaf1'], spar: '#6a7390', heuvel: '#c3cfe0', gras: ['#f8f8f8', '#e3eaf1', '#c3cfe0'], rand: '#ffffff' },
};

const seizoen = (s) => (s.sneeuw ? 'winter' : SEIZOEN_VAN[s.id] || 'zomer');
// Hoeveel van de regenboog al terug is (0..1).
const kleurenTerug = (s) => (s.id === 'regenboog' && s.a.kleuren ? s.a.kleuren.filter(Boolean).length / 6 : 1);

// ───────────────────────── Vergezichten op de heuvel ─────────────────────────

function berg(c, x, voet, breed, hoog, kleur, top) {
  vlak(c, [x - breed, voet, x - breed * 0.35, voet - hoog * 0.6, x, voet - hoog, x + breed * 0.3, voet - hoog * 0.66, x + breed, voet], kleur);
  if (top) vlak(c, [x - breed * 0.2, voet - hoog * 0.76, x - breed * 0.06, voet - hoog * 0.68, x + breed * 0.06, voet - hoog * 0.76, x + breed * 0.17, voet - hoog * 0.7, x, voet - hoog], top);
}

function tekenWindmolen(c, x, y, t, kleur, donker) {
  vlak(c, [x - 26, y + 90, x - 15, y, x + 15, y, x + 26, y + 90], kleur);
  vlak(c, [x - 20, y + 4, x, y - 24, x + 20, y + 4], donker);
  c.save();
  c.translate(x, y);
  c.rotate(t * 0.5);
  for (let i = 0; i < 4; i++) {
    c.rotate(TAU / 4);
    lijn(c, [0, 0, 62, 0], donker, 4);
    vlak(c, [16, 3, 60, 3, 60, 17, 16, 17], kleur);
  }
  c.restore();
  ovaal(c, x, y, 6, 6, donker);
}

function tekenDorp(c, x, y, nacht, muur, daken) {
  [[-70, 8, 0.8], [0, -6, 1.15], [62, 10, 0.9]].forEach(([dx, dy, m], i) => {
    const hx = x + dx;
    const hy = y + dy;
    vlak(c, [hx - 17 * m, hy + 40, hx - 14 * m, hy, hx + 14 * m, hy, hx + 17 * m, hy + 40], muur);
    vorm(c, [hx - 36 * m, hy + 4, hx - 24 * m, hy - 24 * m, hx, hy - 36 * m, hx + 24 * m, hy - 24 * m, hx + 36 * m, hy + 4], daken[i % daken.length], null, 0, 0.3);
    ovaal(c, hx - 8 * m, hy - 18 * m, 6 * m, 5 * m, '#fdf0d8');
    ovaal(c, hx + 13 * m, hy - 10 * m, 5 * m, 4 * m, '#fdf0d8');
    ovaal(c, hx, hy + 18, 5 * m, 7 * m, nacht > 0.3 ? '#fbeaa0' : '#5f3d3a');
    if (nacht > 0.3) gloed(c, hx, hy + 18, 30, '250,220,130', nacht * 0.8);
  });
}

// tint(dag, avond, winter) geeft de kleur voor dit moment.
function tekenVergezicht(c, B, cam, s, tint, nacht) {
  const y = -cam.y * 0.06;
  const ver = tint('#98b8c4', '#453d73', '#c3cfe0');
  const sneeuw = tint('#e3eaf1', '#9a9cc4', '#ffffff');
  [[160, 270, 220], [520, 190, 150], [820, 250, 240], [1500, 170, 130], [1800, 230, 190]].forEach(([wx, breed, hoog]) => {
    const x = wx - cam.x * 0.06;
    if (x > -breed && x < B + breed) berg(c, x, 470 + y, breed, hoog, ver, sneeuw);
  });

  // Een waterval van de rotsen.
  const wx = 1150 - cam.x * 0.14;
  if (wx > -200 && wx < B + 200) {
    const rots = tint('#7f8fa0', '#332b57', '#98a3bd');
    vlak(c, [wx - 120, 500 + y, wx - 90, 300 + y, wx - 36, 270 + y, wx + 44, 268 + y, wx + 100, 320 + y, wx + 140, 500 + y], rots);
    vlak(c, [wx - 22, 270 + y, wx + 26, 270 + y, wx + 34, 500 + y, wx - 30, 500 + y], tint('#b8dcf0', '#575887', '#e3eaf1'));
    for (let i = 0; i < 9; i++) {
      const f = (s.t * 0.7 + i / 9) % 1;
      const dx = ((i * 37) % 44) - 20;
      lijn(c, [wx + dx, 274 + y + f * 200, wx + dx, 296 + y + f * 200], '#ffffff', 3);
    }
  }

  // De molen en een paddenstoelendorpje op de heuvels in de verte.
  const heuvelKleur = tint(SEIZOENEN[seizoen(s)].heuvel, '#33305c', '#d9e1e9');
  const mx = 640 - cam.x * 0.18;
  if (mx > -260 && mx < B + 260) {
    ovaal(c, mx, 448 + y, 190, 92, heuvelKleur);
    tekenWindmolen(c, mx, 292 + y, s.t, tint('#f8ecd4', '#7a5a96', '#e3eaf1'), tint('#93324a', '#2b2150', '#6a7390'));
  }
  const dx = 1640 - cam.x * 0.18;
  if (dx > -260 && dx < B + 260) {
    ovaal(c, dx, 452 + y, 220, 90, heuvelKleur);
    tekenDorp(c, dx, 334 + y, nacht, tint('#f8ecd4', '#7a5a96', '#e3eaf1'), [tint('#df5f66', '#5c2233', '#c04a56'), tint('#e5a93f', '#7a3b22', '#c4902c'), tint('#9274cc', '#453d73', '#7a5a96')]);
  }
}

// ───────────────────────── Onderweg op de heuvel ─────────────────────────

function tekenHolleBoom(c, x, y, nacht) {
  vorm(c, [x - 66, y + 8, x - 50, y - 40, x - 46, y - 190, x - 74, y - 250, x + 74, y - 252, x + 46, y - 190, x + 52, y - 40, x + 70, y + 8], '#7d5146', null, 0, 1);
  for (const a of [-28, 2, 30]) lijn(c, [x + a, y - 200, x + a - 5, y - 110, x + a + 2, y - 20], '#5f3d3a', 4);
  vorm(c, [x - 20, y + 4, x - 22, y - 44, x, y - 62, x + 22, y - 44, x + 20, y + 4], '#432a2e', null, 0, 0.4);
  ovaal(c, x + 4, y - 132, 19, 22, '#432a2e');
  ovaal(c, x + 4, y - 130, 12, 15, nacht > 0.2 ? '#fbeaa0' : '#f4d476');
  lijn(c, [x - 8, y - 130, x + 16, y - 130], '#432a2e', 3);
  vorm(c, [x - 130, y - 232, x - 96, y - 300, x - 20, y - 322, x + 60, y - 318, x + 124, y - 270, x + 118, y - 230, x + 30, y - 216, x - 60, y - 220], '#3f6b5b', null, 0, 2);
}

function tekenHek(c, x, y, lengte) {
  const vloer = WERELDEN.heuvel.vloer;
  for (let i = 0; i <= lengte; i += 40) {
    const py = vloer(x + i) - 8;
    vlak(c, [x + i - 6, py, x + i - 6, py - 34, x + i, py - 42, x + i + 6, py - 34, x + i + 6, py], '#e3c393');
  }
  for (const h of [-26, -14]) lijn(c, [x, vloer(x) + h, x + lengte / 2, vloer(x + lengte / 2) + h, x + lengte, vloer(x + lengte) + h], '#c99a6b', 5);
}

function tekenFruitboom(c, x, y, s, soort) {
  lijn(c, [x, y + 4, x - 2, y - 60], '#7d5146', 15);
  lijn(c, [x - 1, y - 44, x + 26, y - 72], '#7d5146', 7);
  const kruin = { lente: '#f9d5d8', herfst: '#e8833a', winter: '#e3eaf1' }[soort] || '#679066';
  vorm(c, [x - 66, y - 68, x - 58, y - 112, x - 18, y - 138, x + 30, y - 132, x + 66, y - 100, x + 58, y - 66, x + 8, y - 54, x - 36, y - 56], kruin, null, 0, 2);
  if (soort !== 'winter') {
    for (const [dx, dy] of [[-40, -88], [-8, -112], [24, -92], [40, -72], [-18, -70]]) ovaal(c, x + dx, y + dy, 6.5, 6.5, soort === 'lente' ? '#ee86b0' : '#df5f66');
  }
}

function tekenLantaarn(c, x, y, t, aan) {
  lijn(c, [x, y, x, y - 92], '#5f3d3a', 6);
  lijn(c, [x, y - 90, x + 20, y - 96], '#5f3d3a', 4);
  const zw = Math.sin(t * 1.4 + x) * 3;
  if (aan) gloed(c, x + 20 + zw, y - 78, 56, '250,215,120', 0.75);
  vorm(c, [x + 11 + zw, y - 86, x + 29 + zw, y - 86, x + 31 + zw, y - 70, x + 20 + zw, y - 64, x + 9 + zw, y - 70], aan ? '#fbeaa0' : '#e06d57', null, 0, 0);
}

function tekenBeekje(c, x, t, winter) {
  const vloer = WERELDEN.heuvel.vloer;
  const y = vloer(x) - 4;
  vorm(c, [x - 34, y, x + 30, y - 2, x + 18, y + 40, x + 52, y + 90, x + 40, y + 200, x - 40, y + 200, x - 26, y + 90, x - 52, y + 40], winter ? '#c3cfe0' : '#4f8fd6', null, 0, 1);
  if (!winter) {
    for (let i = 0; i < 5; i++) {
      const f = (t * 0.4 + i / 5) % 1;
      lijn(c, [x - 16 + Math.sin(f * 8 + i) * 14, y + f * 120, x + 2 + Math.sin(f * 8 + i) * 14, y + f * 120 + 4], '#b8dcf0', 3.5);
    }
  }
  // Een houten bruggetje.
  vorm(c, [x - 70, y + 10, x - 36, y - 6, x, y - 10, x + 36, y - 6, x + 70, y + 10, x + 70, y + 24, x, y + 8, x - 70, y + 24], '#a9724f', null, 0, 0.4);
  for (let i = -2; i <= 2; i++) lijn(c, [x + i * 25, y - 8 + Math.abs(i) * 4, x + i * 25, y + 10 + Math.abs(i) * 4], '#7d5146', 3);
}

function tekenWegwijzer(c, x, y, hoek) {
  lijn(c, [x, y, x, y - 58], '#7d5146', 7);
  c.save();
  c.translate(x, y - 56);
  c.rotate(hoek);
  vlak(c, [-24, -12, 14, -12, 30, 0, 14, 12, -24, 12], '#e3c393');
  c.restore();
}

function tekenHeuvelDecor(c, s, zichtbaar) {
  const vloer = WERELDEN.heuvel.vloer;
  const soort = seizoen(s);
  const winter = soort === 'winter';
  const avond = nachtSterkte(s.dag) > 0.15 || s.feest != null || s.id === 'slaap';
  if (zichtbaar(130, 180)) tekenHolleBoom(c, 130, vloer(130), nachtSterkte(s.dag));
  if (zichtbaar(760, 260)) tekenHek(c, 660, 0, 160);
  if (zichtbaar(1080, 80)) tekenWegwijzer(c, 1010, vloer(1010) - 4, -Math.PI / 2);
  if (zichtbaar(1190, 80)) tekenLantaarn(c, 1180, vloer(1180) - 6, s.t, avond);
  if (zichtbaar(2130, 80)) tekenLantaarn(c, 2130, vloer(2130) - 6, s.t + 2, avond);
  for (const x of [2300, 2450]) if (zichtbaar(x, 120) && !(s.id === 'taart' && x === 2450)) tekenFruitboom(c, x, vloer(x) - 6, 1, soort);
  if (zichtbaar(2820, 120)) tekenBeekje(c, 2790, s.t, winter);
  if (zichtbaar(2960, 80)) tekenWegwijzer(c, 2950, vloer(2950) - 4, Math.PI / 2);
  // Rotsen met een klein watervalletje achter de vijver.
  if (zichtbaar(3560, 200)) {
    const y = vloer(3550) + 10;
    vorm(c, [3490, y, 3500, y - 92, 3540, y - 150, 3620, y - 162, 3660, y], winter ? '#98a3bd' : '#6a7390', null, 0, 2);
    if (!winter) {
      vlak(c, [3534, y - 138, 3562, y - 140, 3566, y - 4, 3526, y - 2], '#7fb6e4');
      for (let i = 0; i < 5; i++) {
        const f = (s.t * 0.9 + i / 5) % 1;
        lijn(c, [3538 + (i % 3) * 10, y - 134 + f * 116, 3538 + (i % 3) * 10, y - 120 + f * 116], '#ffffff', 3);
      }
    }
  }
  // Bij een feest hangen er slingers met lampionnen.
  if ((s.id === 'feest' || s.id === 'mode') && zichtbaar(1990, 420)) {
    const kleuren = ['#df5f66', '#f0c244', '#5cab78', '#4f8fd6', '#9274cc'];
    for (const [a, b] of [[1190, 1850], [2130, 2400]]) {
      const punt = (f) => [meng(a, b, f), vloer(meng(a, b, f)) - 190 + Math.sin(f * Math.PI) * 50];
      const koord = [];
      for (let i = 0; i <= 8; i++) koord.push(...punt(i / 8));
      lijn(c, koord, '#453d73', 3);
      for (let i = 1; i < 8; i++) {
        const [px, py] = punt(i / 8);
        if (avond) gloed(c, px, py + 14, 30, '250,220,130', 0.7);
        ovaal(c, px, py + 13, 9, 12, kleuren[i % 5]);
      }
    }
  }
}

// ───────────────────────── Onder de grond ─────────────────────────

// Elke gang heeft zijn eigen kleur (op de achtergrond, met wat diepte).
function tekenOnderZones(c, B, cam, s) {
  for (const [wx, y, straal, rgb] of [[220, 300, 420, '150,90,60'], [700, 340, 400, '60,120,110'], [1060, 260, 460, '110,80,190'],
    [1500, 420, 430, '50,120,170'], [1930, 300, 420, '170,120,70'], [2420, 340, 460, '200,100,70']]) {
    const x = wx - cam.x * 0.45;
    if (x > -straal && x < B + straal) gloed(c, x, y, straal, rgb, 0.55);
  }
}

function tekenKristallen(c, x, y, m, richting, t) {
  [['#9274cc', -34, 70, -0.35], ['#5fb5a8', 30, 84, 0.3], ['#b9a0e0', 0, 118, 0], ['#7fb6e4', -14, 54, -0.7], ['#ee86b0', 20, 46, 0.75]].forEach(([k, dx, h, hoek], i) => {
    c.save();
    c.translate(x + dx * m, y);
    c.rotate(hoek * richting);
    c.scale(m, m * richting);
    vlak(c, [-13, 4, -15, -h * 0.72, 0, -h, 15, -h * 0.72, 13, 4], k);
    lijn(c, [-3, -h * 0.88, -5, -10], '#ffffff', 2.6);
    if (Math.sin(t * 2.4 + i + x) > 0.94) fonkel(c, 3, -h * 0.8, 9, '#ffffff');
    c.restore();
  });
}

function tekenSkelet(c, x, y) {
  const bot = '#e3c393';
  lijn(c, [x - 150, y + 36, x - 90, y - 4, x - 10, y - 24, x + 70, y - 10, x + 120, y - 46], bot, 13);
  for (let i = 0; i < 5; i++) {
    const rx = x - 70 + i * 34;
    lijn(c, [rx, y - 18, rx + 8, y + 26, rx - 4, y + 56 - Math.abs(i - 2) * 8], bot, 7);
  }
  vorm(c, [x + 104, y - 66, x + 148, y - 92, x + 196, y - 74, x + 190, y - 48, x + 152, y - 40, x + 118, y - 38], bot, null, 0, 0.5);
  ovaal(c, x + 144, y - 68, 9, 9, '#432a2e');
  for (const dx of [168, 182]) lijn(c, [x + dx, y - 46, x + dx - 3, y - 34], bot, 5);
  for (const dx of [-30, 46]) lijn(c, [x + dx, y - 6, x + dx - 14, y + 60, x + dx + 4, y + 82], bot, 9);
}

function tekenOnderDecor(c, s, zichtbaar) {
  const vloer = WERELDEN.onder.vloer;
  // Druipstenen aan het plafond.
  for (let x = 120; x < 2600; x += 148) {
    if (!zichtbaar(x, 60) || Math.abs(x - PLEK.schacht) < 130) continue;
    const l = 26 + ((x * 7) % 62);
    vlak(c, [x - 17, 70, x + 17, 70, x + 2, 82 + l], '#553028');
  }
  // De kristalgrot.
  for (const x of [960, 1240]) if (zichtbaar(x, 140)) tekenKristallen(c, x, 80, 0.85, -1, s.t);
  if (zichtbaar(1290, 140)) {
    gloed(c, 1290, vloer(1290) - 60, 150, '190,150,230', 0.45);
    tekenKristallen(c, 1290, vloer(1290) + 14, 1.15, 1, s.t);
  }
  // Een watervalletje boven het meer.
  if (zichtbaar(1650, 160)) {
    const rand = (kant, breed) => {
      const uit = [];
      for (let y = 96; y <= 648; y += 46) {
        const wijd = breed * (0.55 + ((y - 96) / 552) * 0.55);
        uit.push([1647 + kant * (wijd + Math.sin(y * 0.06 - s.t * 7 + kant) * 4), y]);
      }
      uit.push([1647 + kant * breed * 1.25, 650]);
      return uit;
    };
    for (const [breed, kleur] of [[36, 'rgba(79,143,214,.75)'], [19, '#7fb6e4']]) {
      vlak(c, [...rand(-1, breed), ...rand(1, breed).reverse()].flat(), kleur);
    }
    for (let i = 0; i < 14; i++) {
      const f = (s.t * 0.85 + i / 14) % 1;
      const x = 1647 + (((i * 29) % 40) - 20) * (0.5 + f * 0.6);
      lijn(c, [x, 100 + f * 510, x, 118 + f * 530], '#d5ecea', 4);
    }
    // De rotsrand waar het water overheen komt, en het schuim onderaan.
    vorm(c, [1590, 60, 1704, 60, 1692, 96, 1668, 108, 1647, 98, 1622, 110, 1600, 92], '#553028', null, 0, 1);
    for (let i = 0; i < 7; i++) {
      const f = (s.t * 1.3 + i / 7) % 1;
      ovaal(c, 1647 + (i - 3) * 17, 650 - f * 20, 12 * (1 - f) + 3, 9 * (1 - f) + 2, '#d5ecea');
    }
  }
  // Botten van heel lang geleden.
  if (zichtbaar(1880, 260)) tekenSkelet(c, 1870, 330);
  // Bij Mol thuis: een deur, een plank met potjes en een lijstje.
  if (zichtbaar(2350, 320)) {
    const y = vloer(2470);
    vorm(c, [2440, y + 6, 2438, y - 96, 2476, y - 132, 2514, y - 96, 2512, y + 6], '#a9724f', null, 0, 0.4);
    lijn(c, [2476, y - 128, 2476, y], '#7d5146', 4);
    ovaal(c, 2496, y - 52, 5, 5, '#f0c244');
    lijn(c, [2076, 408, 2206, 406], '#7d5146', 9);
    [['#df5f66', 2094, 24], ['#5cab78', 2124, 32], ['#f0c244', 2156, 20], ['#7fb6e4', 2186, 28]].forEach(([k, x, h]) => {
      vorm(c, [x - 11, 404, x - 12, 404 - h, x, 400 - h, x + 12, 404 - h, x + 11, 404], k, null, 0, 0);
      lijn(c, [x - 9, 399 - h, x + 9, 399 - h], '#e3c393', 5);
    });
    vlak(c, [2226, 322, 2292, 318, 2294, 378, 2228, 382], '#c99a6b');
    vlak(c, [2234, 330, 2284, 327, 2286, 370, 2236, 373], '#f8ecd4');
    ovaal(c, 2260, 353, 12, 14, '#6f5263');
    ovaal(c, 2260, 357, 5, 4, '#e8869c');
  }
}

// ───────────────────────── In de lucht ─────────────────────────

function tekenEiland(c, x, y, m, t, winter) {
  const d = Math.sin(t * 0.7 + x * 0.01) * 6;
  vlak(c, [x - 90 * m, y + d, x + 90 * m, y + d, x + 40 * m, y + 52 * m + d, x + 4 * m, y + 80 * m + d, x - 44 * m, y + 46 * m + d], '#7d5146');
  ovaal(c, x, y + d, 92 * m, 16 * m, winter ? '#e3eaf1' : '#5cab78');
  vlak(c, [x - 46 * m, y - 2 + d, x - 46 * m, y - 34 * m + d, x - 8 * m, y - 34 * m + d, x - 8 * m, y - 2 + d], '#f8ecd4');
  vlak(c, [x - 56 * m, y - 32 * m + d, x - 27 * m, y - 62 * m + d, x + 2 * m, y - 32 * m + d], '#c04a56');
  ovaal(c, x - 27 * m, y - 18 * m + d, 6 * m, 7 * m, '#fbeaa0');
  lijn(c, [x + 40 * m, y + d, x + 40 * m, y - 38 * m + d], '#7d5146', 6 * m);
  ovaal(c, x + 40 * m, y - 52 * m + d, 24 * m, 24 * m, winter ? '#c3cfe0' : '#3f918f');
  // Het water stroomt over de rand de wolken in.
  vlak(c, [x + 62 * m, y + d, x + 76 * m, y + d, x + 80 * m, y + 110 * m + d, x + 64 * m, y + 110 * m + d], 'rgba(184,220,240,.7)');
  for (let i = 0; i < 4; i++) {
    const f = (t * 0.6 + i / 4) % 1;
    ovaal(c, x + 71 * m, y + (8 + f * 100) * m + d, 3 * m, 6 * m, '#ffffff');
  }
}

function tekenWolkenkasteel(c, x, y, nacht) {
  const muur = '#ddd0f2';
  const dak = '#9274cc';
  for (const [dx, b, h] of [[-92, 22, 100], [-44, 30, 140], [16, 40, 176], [78, 26, 116]]) {
    vlak(c, [x + dx - b, y, x + dx - b, y - h, x + dx + b, y - h, x + dx + b, y], muur);
    vlak(c, [x + dx - b - 7, y - h, x + dx, y - h - 54, x + dx + b + 7, y - h], dak);
    ovaal(c, x + dx, y - h + 30, 8, 11, nacht ? '#fbeaa0' : '#7a5a96');
    lijn(c, [x + dx, y - h - 54, x + dx, y - h - 78], '#5b3f6e', 3);
    vlak(c, [x + dx, y - h - 78, x + dx + 20, y - h - 71, x + dx, y - h - 64], '#ee86b0');
  }
  tekenWolk(c, x - 60, y + 10, 1.15, '#f9d5d8', false, 0, null);
  tekenWolk(c, x + 70, y + 16, 1.25, '#fdf8ec', false, 0, null);
}

function tekenWalvis(c, x, y, t) {
  const slag = Math.sin(t * 1.2) * 10;
  c.save();
  c.translate(x, y);
  vlak(c, [-96, 0, -152, -34 + slag, -132, 2 + slag * 0.5, -154, 34 + slag], '#4f8fd6');
  vorm(c, [-104, 2, -60, -38, 20, -52, 90, -30, 110, 2, 80, 30, 0, 40, -70, 24], '#4f8fd6', null, 0, 0);
  vorm(c, [-60, 22, 10, 14, 100, 12, 78, 30, 0, 40], '#ddd0f2', null, 0, 0);
  vlak(c, [2, 20, 30, 24, -8 - slag, 62], '#30608c');
  ovaal(c, 74, -4, 4, 5, '#17111f');
  lijn(c, [66, 10, 84, 14, 100, 8], '#17111f', 2.5);
  for (let i = 0; i < 3; i++) {
    const f = (t * 0.5 + i / 3) % 1;
    fonkel(c, 40 + Math.sin(i * 3) * 18 * f, -52 - f * 50, 9 * (1 - f) + 2, '#b8dcf0');
  }
  c.restore();
}

function tekenLuchtDecor(c, B, cam, s) {
  const nacht = s.vriend.uil === 'slaapt' || s.dag > 2;
  // Een planeet met een ring.
  const px = 420 - cam.x * 0.05;
  ovaal(c, px, 128, 36, 36, '#e8934a');
  c.strokeStyle = '#f4d476';
  c.lineWidth = 6;
  c.beginPath();
  c.ellipse(px, 130, 60, 12, -0.25, 0, TAU);
  c.stroke();
  ovaal(c, 1480 - cam.x * 0.05, 90, 14, 14, '#93d2c2');

  // Ballonnen in de verte.
  [[260, 300, 0.55, '#df5f66'], [980, 190, 0.4, '#f0c244'], [1720, 330, 0.5, '#5fb5a8']].forEach(([wx, y, m, kleur], i) => {
    const x = wx - cam.x * 0.2 + Math.sin(s.t * 0.2 + i) * 40;
    if (x < -80 || x > B + 80) return;
    const by = y + Math.sin(s.t * 0.6 + i * 2) * 12;
    ovaal(c, x, by, 46 * m, 56 * m, kleur);
    ovaal(c, x, by, 16 * m, 56 * m, '#fdf0d8');
    lijn(c, [x - 26 * m, by + 46 * m, x - 10 * m, by + 76 * m], '#5f3d3a', 2.6);
    lijn(c, [x + 26 * m, by + 46 * m, x + 10 * m, by + 76 * m], '#5f3d3a', 2.6);
    vlak(c, [x - 13 * m, by + 74 * m, x + 13 * m, by + 74 * m, x + 11 * m, by + 94 * m, x - 11 * m, by + 94 * m], '#a9724f');
  });

  const kx = 1330 - cam.x * 0.4;
  if (kx > -240 && kx < B + 240) tekenWolkenkasteel(c, kx, 560, nacht);
  for (const [wx, y, m] of [[520, 500, 0.9], [2060, 440, 1.05]]) {
    const x = wx - cam.x * 0.45;
    if (x > -160 && x < B + 160) tekenEiland(c, x, y, m, s.t, s.sneeuw);
  }

  // Af en toe zweeft er een walvis voorbij.
  const w = (s.t * 34 + 500) % (B + 1500);
  if (w < B + 400) tekenWalvis(c, w - 200, 210 + Math.sin(s.t * 0.5) * 30, s.t);

  // Een vlucht vogels.
  const vx = (s.t * 60) % (B + 900) - 200;
  for (const [dx, dy] of [[0, 0], [-34, 18], [-68, 36], [-34, -16], [-68, -30]]) {
    const slag = Math.sin(s.t * 8 + dx) * 6;
    lijn(c, [vx + dx - 11, 96 + dy - slag, vx + dx, 100 + dy, vx + dx + 11, 96 + dy - slag], '#2b2150', 3);
  }
}

// ───────────────────────── Onder water ─────────────────────────

function tekenKoraal(c, x, y, m, kleur) {
  c.save();
  c.translate(x, y);
  c.scale(m, m);
  lijn(c, [0, 0, -4, -40, -22, -66, -26, -90], kleur, 13);
  lijn(c, [-3, -34, 20, -56, 22, -86], kleur, 11);
  lijn(c, [-18, -60, -38, -68, -42, -80], kleur, 8);
  lijn(c, [14, -50, 34, -54, 40, -70], kleur, 8);
  for (const [a, b] of [[-26, -90], [22, -86], [-42, -80], [40, -70]]) ovaal(c, a, b, 7, 7, mengKleur(kleur, '#fff1d6', 0.3));
  c.restore();
}

function tekenKwal(c, x, y, t, kleur) {
  const k = Math.sin(t * 2) * 0.14;
  for (let i = -2; i <= 2; i++) lijn(c, [x + i * 9, y, x + i * 11 + Math.sin(t * 3 + i) * 6, y + 26, x + i * 9 + Math.sin(t * 3 + i + 1) * 9, y + 52], kleur, 3);
  vorm(c, [x - 30 * (1 + k), y + 4, x - 24, y - 24 * (1 - k), x, y - 34 * (1 - k), x + 24, y - 24 * (1 - k), x + 30 * (1 + k), y + 4, x, y - 3], kleur, null, 0, 0);
  ovaal(c, x - 9, y - 12, 2.6, 3.2, '#17111f');
  ovaal(c, x + 9, y - 12, 2.6, 3.2, '#17111f');
}

function tekenSchildpad(c, x, y, t, richting) {
  c.save();
  c.translate(x, y);
  c.scale(richting, 1);
  const slag = Math.sin(t * 2.2) * 14;
  vlak(c, [18, 10, 44, 34 + slag, 6, 20], '#7fa56a');
  vlak(c, [-30, 10, -52, 26 - slag * 0.5, -20, 18], '#7fa56a');
  ovaal(c, 50, -4, 17, 14, '#98b684');
  ovaal(c, 56, -8, 2.8, 3.4, '#17111f');
  vorm(c, [-46, 14, -38, -20, -4, -34, 28, -22, 40, 12, 0, 20], '#3f6b5b', null, 0, 0);
  for (const [a, b] of [[-20, -10], [4, -18], [20, -2], [-4, 2]]) ovaal(c, a, b, 10, 8, '#679066');
  c.restore();
}

function tekenWaterDecor(c, s, zichtbaar) {
  const vloer = WERELDEN.water.vloer;
  // Een verzonken bootje.
  if (zichtbaar(1300, 280)) {
    const y = vloer(1300) + 10;
    lijn(c, [1300, y - 60, 1262, y - 290], '#5f3d3a', 11);
    vlak(c, [1266, y - 276, 1352, y - 236, 1330, y - 188, 1346, y - 176, 1282, y - 172], '#98a3bd');
    vlak(c, [1150, y - 92, 1446, y - 62, 1412, y + 14, 1196, y + 10], '#7d5146');
    for (const dy of [-60, -34, -8]) lijn(c, [1168, y + dy - 6, 1428, y + dy + 6], '#5f3d3a', 4);
    for (const dx of [1230, 1300, 1370]) {
      ovaal(c, dx, y - 36, 14, 14, '#c99a6b');
      ovaal(c, dx, y - 36, 9, 9, '#1f3f5c');
    }
  }
  // Het koraalrif.
  [[640, 0.9, '#df5f66'], [720, 1.25, '#f0903f'], [820, 0.8, '#9274cc'], [1010, 1.1, '#ee86b0'], [2110, 0.9, '#f0903f'], [320, 0.8, '#9274cc']].forEach(([x, m, k]) => {
    if (zichtbaar(x, 80)) tekenKoraal(c, x, vloer(x) + 12, m, k);
  });
  // Een bos van lang wier.
  for (const [x, h] of [[1720, 300], [1810, 410], [1990, 350]]) if (zichtbaar(x, 90)) tekenWier(c, x, vloer(x) + 10, h, '#2f5a40', s.t);
  // De parelgrot.
  if (zichtbaar(2250, 160)) {
    const x = 2240;
    const y = vloer(x) + 8;
    vorm(c, [x - 64, y - 10, x - 56, y - 74, x, y - 100, x + 56, y - 74, x + 64, y - 10, x, y - 26], '#e8869c', null, 0, 0);
    for (const k of [-36, -12, 12, 36]) lijn(c, [x, y - 26, x + k, y - 88 + Math.abs(k) * 0.4], '#c4567a', 3);
    vorm(c, [x - 66, y - 16, x, y - 26, x + 66, y - 16, x + 40, y + 6, x - 40, y + 6], '#f3b4ae', null, 0, 0);
    gloed(c, x, y - 34, 70, '253,248,236', 0.7 + Math.sin(s.t * 2) * 0.2);
    ovaal(c, x, y - 32, 17, 17, '#fdf8ec');
    ovaal(c, x - 5, y - 38, 5, 5, '#ffffff');
  }
  // Wie er zoal voorbijzwemt.
  const h = s.t * 0.09;
  const tx = 1200 + Math.sin(h) * 1000;
  if (zichtbaar(tx, 80)) tekenSchildpad(c, tx, 300 + Math.sin(s.t * 0.6) * 40, s.t, Math.cos(h) > 0 ? 1 : -1);
  [[540, 260, '#ee86b0'], [1150, 330, '#b9a0e0'], [1900, 230, '#93d2c2']].forEach(([x, y, k], i) => {
    if (zichtbaar(x, 60)) tekenKwal(c, x + Math.sin(s.t * 0.3 + i) * 30, y + Math.sin(s.t * 0.8 + i * 2) * 50, s.t + i, k);
  });
}

// ───────────────────────── Op de voorgrond ─────────────────────────

// Dingen vlak voor de camera schuiven sneller voorbij: dat geeft diepte.
function tekenVoorgrond(c, breed, cam, s) {
  if (s.wereld === 'lucht') return;
  const onder = cam.y + HOOG / (s.cam.z || 1) + 8;
  const soort = seizoen(s);
  const wereldBreed = WERELDEN[s.wereld].breed;
  for (let i = 0, fx = 90; fx < wereldBreed * 1.35; i++, fx += 330 + ((i * 131) % 260)) {
    const x = fx - cam.x * 0.3;
    if (x < cam.x - 90 || x > cam.x + breed + 90) continue;
    const h = 34 + ((i * 53) % 40);
    const zwaai = Math.sin(s.t * 1.3 + i) * 5;
    if (s.wereld === 'onder') {
      vorm(c, [x - 60, onder, x - 40, onder - h * 0.8, x, onder - h, x + 46, onder - h * 0.6, x + 66, onder], '#2b1a1f', null, 0, 2);
    } else {
      const kleur = s.wereld === 'water' ? '#1e3a2e' : soort === 'winter' ? '#98a3bd' : soort === 'herfst' ? '#5f3d3a' : '#1e3a2e';
      for (const [dx, f] of [[-24, 0.7], [-10, 1], [6, 0.85], [22, 0.6]]) {
        vlak(c, [x + dx - 9, onder, x + dx + zwaai, onder - h * f * (s.wereld === 'water' ? 1.8 : 1.2), x + dx + 9, onder], kleur);
      }
      if (i % 3 === 0 && s.wereld === 'heuvel' && soort !== 'winter') tekenBloempje(c, x + 34, onder - 26, 13, ['#ee86b0', '#f0c244', '#b9a0e0'][i % 3 === 0 ? (i / 3) % 3 : 0], '#fdf8ec', null);
    }
  }
}

// ───────────────────────── Weer ─────────────────────────

function weerStap(dt) {
  if (s.wereld !== 'heuvel') return;
  const soort = seizoen(s);
  if (soort === 'lente' && Math.random() < dt * 5) {
    deeltje('blad', tussen(0, B), -10, { vx: tussen(-50, -10), vy: tussen(40, 80), leven: 10, r: tussen(5, 8), kleur: Math.random() < 0.6 ? '#f9d5d8' : '#ee86b0', scherm: true });
  } else if (soort === 'herfst' && Math.random() < dt * 3.5) {
    deeltje('blad', tussen(0, B), -10, { vx: tussen(-60, 20), vy: tussen(50, 100), leven: 9, r: tussen(7, 11), kleur: ['#e8833a', '#c04a56', '#f0c244'][(Math.random() * 3) | 0], scherm: true });
  } else if (soort === 'regen') {
    // Hoe meer kleuren terug zijn, hoe minder het regent.
    if (Math.random() < dt * 55 * (1 - kleurenTerug(s))) deeltje('regen', tussen(0, B + 200), -20, { vx: -150, vy: tussen(620, 760), leven: 1.3, scherm: true });
  } else if (soort === 'zomer' && Math.random() < dt * 0.9) {
    deeltje('blad', -10, tussen(200, 560), { vx: tussen(40, 80), vy: tussen(-12, 8), leven: 20, r: 4, kleur: '#fdf8ec', scherm: true });
  }
}
