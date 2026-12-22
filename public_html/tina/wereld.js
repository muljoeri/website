'use strict';
// De drie werelden: waar alles staat en hoe de achtergronden eruitzien.
// De hoogte is altijd 720 beeldpunten; de breedte past zich aan het scherm aan.

const HOOG = 720;

const klem = (v, a, b) => Math.max(a, Math.min(b, v));
const glad = (a, b, v) => { const f = klem((v - a) / (b - a), 0, 1); return f * f * (3 - 2 * f); };
const meng = (a, b, f) => a + (b - a) * f;

function mengKleur(a, b, f) {
  const p = (h, i) => parseInt(h.slice(i, i + 2), 16);
  const k = [1, 3, 5].map((i) => Math.round(meng(p(a, i), p(b, i), f)));
  return '#' + k.map((v) => v.toString(16).padStart(2, '0')).join('');
}

// Vaste "toevalsgetallen", zodat het bos er elke keer hetzelfde uitziet.
function zaad(n) {
  return () => {
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PLEK = {
  bloem: 380,
  ballon: 900,
  huis: 1660,
  egel: 1500,
  podium: 1990,
  hol: 3050,
  kikker: 3390,
  schacht: 230,
  mol: 2300,
  luchtBallon: 230,
  maan: { x: 2450, y: 270, r: 88 },
};

const WERELDEN = {
  heuvel: {
    breed: 3600,
    vloer: (x) => 630 - 290 * (glad(1000, 1580, x) - glad(2180, 2760, x)) + Math.sin(x / 140) * 4,
  },
  onder: { breed: 2600, vloer: (x) => 612 + Math.sin(x / 190) * 9 },
  lucht: { breed: 2800, vloer: () => 700 },
};

// Wortels en sterren die je kunt verzamelen.
function maakLekkers() {
  const lijst = { heuvel: [], onder: [], lucht: [] };
  const leg = (w, soort, x, hoogte) => lijst[w].push({ soort, x, y: WERELDEN[w].vloer(x) - hoogte, weg: false });
  for (const [x, h] of [[640, 180], [1250, 45], [1420, 45], [2320, 45], [2470, 190], [2620, 45], [3230, 45]]) leg('heuvel', 'wortel', x, h);
  for (const [x, h] of [[140, 190], [1830, 215], [3500, 190]]) leg('heuvel', 'ster', x, h);
  for (const [x, h] of [[470, 45], [690, 200], [1040, 45], [1180, 190], [1330, 45], [1560, 185], [1880, 45], [2000, 220], [2130, 45]]) leg('onder', 'wortel', x, h);
  for (const [x, y] of [[450, 470], [620, 340], [800, 240], [990, 330], [1120, 470], [1260, 570], [1390, 270], [1540, 190],
    [1700, 300], [1830, 480], [1990, 560], [2090, 360], [2220, 210], [2610, 500], [2680, 640]]) {
    lijst.lucht.push({ soort: 'ster', x, y, weg: false });
  }
  return lijst;
}

// ── Vooraf bepaalde versiering ──

const BOS_VER = [];
const BOS_MIDDEN = [];
const STERRENHEMEL = [];
const BLOEMEN = [];
const PLUKJES = [];
const PADDENSTOELEN = {
  heuvel: [{ x: 2880, s: 0.9, hoed: '#ff5d6c' }, { x: 210, s: 0.75, hoed: '#ff9d3f' }],
  onder: [
    { x: 560, s: 1.05, hoed: '#3fd8c8' },
    { x: 860, s: 1.45, hoed: '#b583ff' },
    { x: 1760, s: 1.2, hoed: '#ff7bb8' },
    { x: 2040, s: 0.85, hoed: '#3fd8c8' },
  ],
  lucht: [],
};
const WOLKEN = [
  { x: 560, y: 560, s: 1.1, gezicht: true },
  { x: 930, y: 160, s: 0.8, gezicht: false },
  { x: 1380, y: 470, s: 1.2, gezicht: true },
  { x: 1780, y: 190, s: 0.9, gezicht: true },
  { x: 2150, y: 620, s: 1.15, gezicht: false },
  { x: 2440, y: 420, s: 1.35, gezicht: false },
];

(() => {
  const r = zaad(7);
  for (let x = -100; x < 2600; x += 46 + r() * 40) BOS_VER.push({ x, h: 110 + r() * 130 });
  for (let x = -120; x < 3800; x += 80 + r() * 70) BOS_MIDDEN.push({ x, h: 190 + r() * 170, den: r() < 0.55 });
  for (let i = 0; i < 110; i++) STERRENHEMEL.push({ x: r(), y: r() * 0.66, r: 1 + r() * 2.2, f: r() * 7 });
  const kleuren = ['#ff7bb8', '#ffd23f', '#b98cff', '#ffffff', '#ff8a5c', '#7fd8ff'];
  for (let x = 80; x < 3560; x += 52 + r() * 46) {
    const bijHol = Math.abs(x - PLEK.hol - 30) < 150;
    const bijHuis = x > 1540 && x < 2160;
    if (!bijHol && !bijHuis && Math.abs(x - PLEK.bloem) > 70) {
      BLOEMEN.push({ x, dy: 6 + r() * 36, kleur: kleuren[Math.floor(r() * kleuren.length)], f: r() * 6 });
    }
  }
  for (let x = 30; x < 3600; x += 34 + r() * 40) PLUKJES.push({ x, dy: 4 + r() * 60, h: 7 + r() * 9 });
})();

function verloop(ctx, breed, boven, onder, y0 = 0, y1 = HOOG) {
  const v = ctx.createLinearGradient(0, y0, 0, y1);
  v.addColorStop(0, boven);
  v.addColorStop(1, onder);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, breed, HOOG);
}

// ───────────────────────── De heuvel ─────────────────────────

const LUCHTKLEUREN = [
  ['#5cbdfb', '#d5f1ff'],
  ['#62a5ee', '#ffe9b0'],
  ['#6c5fc4', '#ffa9a0'],
  ['#131845', '#54448f'],
];

function dagKleur(dag, i) {
  const n = Math.min(2, Math.floor(dag));
  return mengKleur(LUCHTKLEUREN[n][i], LUCHTKLEUREN[n + 1][i], klem(dag - n, 0, 1));
}

const nachtSterkte = (dag) => klem((dag - 1.4) / 1.6, 0, 1);

function tekenHeuvelLucht(ctx, B, cam, s) {
  const nacht = nachtSterkte(s.dag);
  verloop(ctx, B, dagKleur(s.dag, 0), dagKleur(s.dag, 1), 0, 600);

  if (nacht > 0) {
    for (const st of STERRENHEMEL) {
      ctx.globalAlpha = nacht * (0.55 + Math.sin(s.t * 2.4 + st.f) * 0.45);
      fonkel(ctx, st.x * B, st.y * HOOG, st.r * 2.6, '#fff8d6');
    }
    ctx.globalAlpha = 1;
  }

  // Zon zakt, maan komt op.
  const zonY = 120 + s.dag * 150;
  if (s.dag < 2.7) {
    gloed(ctx, B * 0.78, zonY, 190, '255,236,150', 0.9);
    ovaal(ctx, B * 0.78, zonY, 46, 46, mengKleur('#fff1a0', '#ff9a5c', klem(s.dag / 2.5, 0, 1)));
  }
  if (nacht > 0.05) {
    const m = PLEK.maan;
    ctx.globalAlpha = nacht;
    tekenMaan(ctx, B * 0.8, meng(260, 120, nacht), m.r * 0.55, s.t, !s.maanWakker, !s.maanWakker);
    ctx.globalAlpha = 1;
  }

  // Wolkjes die langzaam drijven.
  ctx.globalAlpha = 0.85 - nacht * 0.6;
  for (let i = 0; i < 5; i++) {
    const x = ((i * 430 + s.t * (7 + i * 2) - cam.x * 0.08) % (B + 300) + B + 300) % (B + 300) - 150;
    tekenWolk(ctx, x, 90 + ((i * 97) % 150), 0.55 + (i % 3) * 0.16, '#ffffff', false);
  }
  ctx.globalAlpha = 1;

  // Verre heuvels en het diepe bos, in lagen.
  const laag = (factor, basis, kleur, golf) => {
    ctx.beginPath();
    ctx.moveTo(0, HOOG);
    for (let x = 0; x <= B + 40; x += 40) {
      ctx.lineTo(x, basis + Math.sin((x + cam.x * factor) / golf) * 32 - cam.y * factor);
    }
    ctx.lineTo(B + 40, HOOG);
    ctx.fillStyle = kleur;
    ctx.fill();
  };
  const tint = (dagKl, nachtKl) => mengKleur(dagKl, nachtKl, nacht);

  laag(0.12, 420, tint('#9fd3c4', '#38417a'), 190);
  const ver = tint('#72b7a0', '#2b3264');
  for (const b of BOS_VER) {
    const x = b.x - cam.x * 0.22;
    if (x > -90 && x < B + 90) tekenDen(ctx, x, 500 - cam.y * 0.22, b.h, ver);
  }
  laag(0.22, 488, ver, 140);

  const den = tint('#459a72', '#1d2a4c');
  const blad = tint('#57ad68', '#23355a');
  const licht = tint('#7cc97a', '#2e4470');
  for (const b of BOS_MIDDEN) {
    const x = b.x - cam.x * 0.5;
    if (x < -160 || x > B + 160) continue;
    const y = 585 - cam.y * 0.5;
    if (b.den) tekenDen(ctx, x, y, b.h, den);
    else tekenLoofboom(ctx, x, y, b.h, tint('#7d5a42', '#2a2440'), blad, licht);
  }
  laag(0.5, 578, tint('#3f8f66', '#1a2644'), 100);
}

function grondPad(ctx, vanX, totX, dy) {
  const vloer = WERELDEN.heuvel.vloer;
  ctx.beginPath();
  ctx.moveTo(vanX, 1000);
  for (let x = vanX; x <= totX + 16; x += 16) ctx.lineTo(x, vloer(x) + dy);
  ctx.lineTo(totX + 16, 1000);
  ctx.closePath();
}

// Alles wat in de wereld zelf staat (getekend met de camera verschoven).
function tekenHeuvelGrond(ctx, B, cam, s) {
  const nacht = nachtSterkte(s.dag);
  const vloer = WERELDEN.heuvel.vloer;
  const zichtbaar = (x, marge = 200) => x > cam.x - marge && x < cam.x + B + marge;

  grondPad(ctx, cam.x - 20, cam.x + B + 20, -2);
  const v = ctx.createLinearGradient(0, 330, 0, 760);
  v.addColorStop(0, '#83d65e');
  v.addColorStop(0.35, '#5bbb4f');
  v.addColorStop(1, '#2f7d47');
  ctx.fillStyle = v;
  ctx.fill();
  ctx.strokeStyle = '#b4ec77';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Zandpaadje
  grondPad(ctx, cam.x - 20, cam.x + B + 20, 16);
  ctx.strokeStyle = 'rgba(245,214,150,.75)';
  ctx.lineWidth = 15;
  ctx.stroke();

  if (zichtbaar(PLEK.huis, 300)) tekenHuisje(ctx, PLEK.huis, vloer(PLEK.huis) - 2, s.t, nacht);
  if (zichtbaar(PLEK.podium, 300)) tekenPodium(ctx, PLEK.podium, vloer(PLEK.podium), s.t, nacht > 0.2 || !!s.feest);

  if (zichtbaar(PLEK.hol, 260)) tekenKonijnenhol(ctx, PLEK.hol, vloer(PLEK.hol), s.t);

  if (zichtbaar(PLEK.kikker, 200)) {
    const x = PLEK.kikker + 20;
    const y = vloer(x) + 34;
    ovaal(ctx, x, y, 140, 36, '#4db8e8', '#d8c08a', 0, 9);
    ovaal(ctx, x - 40, y - 6, 34, 9, 'rgba(255,255,255,.35)');
    ovaal(ctx, x + 58, y + 6, 27, 11, '#4bb04f');
    tekenBloempje(ctx, x + 66, y + 2, 8, '#ffb8e8');
  }

  for (const p of PLUKJES) {
    if (!zichtbaar(p.x, 20)) continue;
    const y = vloer(p.x) + p.dy;
    lijn(ctx, [p.x - 6, y - p.h, p.x, y, p.x + 1, y - p.h * 1.3, p.x, y, p.x + 7, y - p.h * 0.8], '#3c9a45', 2.5);
  }

  BLOEMEN.forEach((b, i) => {
    if (!zichtbaar(b.x, 30)) return;
    const y = vloer(b.x) + b.dy;
    const open = s.bloemen[i] || 0;
    const top = y - 16 - open * 14;
    const wieg = Math.sin(s.t * 2 + b.f) * 2;
    lijn(ctx, [b.x, y, b.x + wieg, top], '#37904a', 3);
    if (open > 0.05) {
      if (nacht > 0.2) gloed(ctx, b.x + wieg, top, 26 * open, '255,230,250', nacht * 0.8);
      tekenBloempje(ctx, b.x + wieg, top, 4 + open * 8, b.kleur, b.kleur === '#ffd23f' ? '#ff8a2b' : '#ffe066');
    } else {
      ovaal(ctx, b.x + wieg, top, 4, 6, b.kleur);
    }
  });

  for (const p of PADDENSTOELEN.heuvel) {
    if (zichtbaar(p.x)) tekenPaddenstoel(ctx, p.x, vloer(p.x) + 4, p.s, p.hoed, '#fff', p.veer || 0);
  }

  if (zichtbaar(PLEK.bloem)) {
    tekenToverbloem(ctx, PLEK.bloem, vloer(PLEK.bloem) + 4, s.bloemOpen, s.t, !s.items.doos && !s.vliegend);
  }
  if (zichtbaar(PLEK.ballon)) tekenBallon(ctx, PLEK.ballon, vloer(PLEK.ballon) + 6 - s.ballonLift, s.t);

  // Avondschemer over alles heen.
  if (nacht > 0) {
    grondPad(ctx, cam.x - 20, cam.x + B + 20, -2);
    ctx.fillStyle = `rgba(24,22,80,${0.34 * nacht})`;
    ctx.fill();
    for (let i = 0; i < 46; i++) {
      const x = (i * 83 + Math.sin(s.t * 0.7 + i) * 40) % 3600;
      if (!zichtbaar(x, 20)) continue;
      const y = vloer(x) - 40 - ((i * 37) % 170) + Math.sin(s.t * 1.3 + i * 2) * 18;
      gloed(ctx, x, y, 13, '255,245,140', nacht * (0.5 + Math.sin(s.t * 3 + i) * 0.5));
    }
  }
}

// ───────────────────────── Onder de grond ─────────────────────────

function tekenOnderAchter(ctx, B, cam, s) {
  verloop(ctx, B, '#2a1740', '#5a3350');
  const r = zaad(31);
  // Verre rotsen met edelstenen en oude schelpen.
  for (let i = 0; i < 70; i++) {
    const x = r() * 2400 - cam.x * 0.35;
    const y = 120 + r() * 440;
    const g = 18 + r() * 60;
    const soort = r();
    if (x < -100 || x > B + 100) continue;
    ovaal(ctx, x, y, g, g * 0.7, 'rgba(120,70,95,.32)');
    if (soort < 0.22) {
      gloed(ctx, x, y, 20, i % 2 ? '120,240,255' : '255,150,220', 0.5 + Math.sin(s.t * 2 + i) * 0.4);
      fonkel(ctx, x, y, 6, '#fff');
    } else if (soort < 0.32) {
      ctx.beginPath();
      for (let a = 0; a < 14; a += 0.4) ctx.lineTo(x + Math.cos(a) * a, y + Math.sin(a) * a);
      ctx.strokeStyle = 'rgba(235,205,180,.3)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
}

function tekenOnderGrond(ctx, B, cam, s) {
  const vloer = WERELDEN.onder.vloer;
  const zichtbaar = (x, marge = 220) => x > cam.x - marge && x < cam.x + B + marge;
  const links = cam.x - 40;
  const rechts = cam.x + B + 40;

  // Plafond van aarde
  ctx.beginPath();
  ctx.moveTo(links, -20);
  for (let x = links - (links % 20); x <= rechts; x += 20) {
    ctx.lineTo(x, 82 + Math.sin(x / 83) * 24 + Math.sin(x / 37) * 9);
  }
  ctx.lineTo(rechts, -20);
  ctx.fillStyle = '#4a2a1e';
  ctx.fill();
  ctx.strokeStyle = '#6e4030';
  ctx.lineWidth = 7;
  ctx.stroke();

  // Wortels van de bomen boven
  const r = zaad(5);
  for (let x = 90; x < 2600; x += 120 + r() * 120) {
    const l = 50 + r() * 100;
    const k = r() * 30 - 15;
    if (!zichtbaar(x, 80) || Math.abs(x - PLEK.schacht) < 120) continue;
    ctx.beginPath();
    ctx.moveTo(x, 70);
    ctx.quadraticCurveTo(x + k * 2, 70 + l * 0.5, x + k + Math.sin(s.t + x) * 3, 85 + l);
    ctx.strokeStyle = '#8a5a3f';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.stroke();
    lijn(ctx, [x + k * 0.9, 70 + l * 0.6, x + k * 0.9 + 18, 80 + l * 0.8], '#8a5a3f', 3);
  }

  // Schacht met daglicht en de klimtrap
  if (zichtbaar(PLEK.schacht)) {
    const x = PLEK.schacht;
    const straal = ctx.createLinearGradient(0, 0, 0, 620);
    straal.addColorStop(0, 'rgba(255,240,180,.75)');
    straal.addColorStop(1, 'rgba(255,240,180,.06)');
    vlak(ctx, [x - 48, 0, x + 48, 0, x + 105, 625, x - 105, 625], straal);
    ovaal(ctx, x, 30, 62, 46, '#bfe8ff', '#6e4030', 0, 9);
    for (const k of [-24, 24]) lijn(ctx, [x + k, 40, x + k, vloer(x)], '#b98255', 8);
    for (let y = 80; y < vloer(x) - 10; y += 42) lijn(ctx, [x - 24, y, x + 24, y], '#b98255', 7);
  }

  // Vloer
  ctx.beginPath();
  ctx.moveTo(links, 760);
  for (let x = links - (links % 16); x <= rechts; x += 16) ctx.lineTo(x, vloer(x));
  ctx.lineTo(rechts, 760);
  const v = ctx.createLinearGradient(0, 600, 0, 720);
  v.addColorStop(0, '#8a5540');
  v.addColorStop(1, '#3d2119');
  ctx.fillStyle = v;
  ctx.fill();
  ctx.strokeStyle = '#b4785a';
  ctx.lineWidth = 6;
  ctx.stroke();
  for (let i = 0; i < 90; i++) {
    const x = (i * 131) % 2600;
    if (zichtbaar(x, 30)) ovaal(ctx, x, 645 + ((i * 47) % 66), 5 + (i % 4) * 3, 4 + (i % 3) * 2, 'rgba(190,140,115,.4)');
  }

  // Glimmend ondergronds meertje
  if (zichtbaar(1510, 260)) {
    ovaal(ctx, 1510, 660, 170, 38, '#2e86b8', '#8fe8ff', 0, 4);
    gloed(ctx, 1510, 655, 190, '90,220,255', 0.35);
    for (let i = 0; i < 3; i++) {
      const fx = 1510 + Math.sin(s.t * (0.7 + i * 0.2) + i * 2) * 110;
      const kant = Math.cos(s.t * (0.7 + i * 0.2) + i * 2) > 0 ? 1 : -1;
      const fy = 648 + i * 13;
      ovaal(ctx, fx, fy, 13, 6, ['#ffb347', '#ff7bb8', '#ffe066'][i]);
      vlak(ctx, [fx - kant * 10, fy, fx - kant * 21, fy - 7, fx - kant * 21, fy + 7], ['#ffb347', '#ff7bb8', '#ffe066'][i]);
      ovaal(ctx, fx + kant * 7, fy - 1, 1.6, 1.6, '#222');
    }
  }

  // Kristallen
  for (const [x, h, kl, gl] of [[1080, 60, '#7fe4ff', '110,220,255'], [1115, 96, '#c9a0ff', '190,140,255'], [1152, 52, '#ff9ede', '255,140,220'],
    [2530, 120, '#7fe4ff', '110,220,255'], [2565, 70, '#ff9ede', '255,140,220'], [380, 46, '#c9a0ff', '190,140,255']]) {
    if (!zichtbaar(x)) continue;
    gloed(ctx, x, vloer(x) - h * 0.5, h * 1.2, gl, 0.45 + Math.sin(s.t * 2 + x) * 0.2);
    tekenKristal(ctx, x, vloer(x) + 8, h, kl, 'rgba(255,255,255,.75)');
  }

  for (const p of PADDENSTOELEN.onder) {
    if (!zichtbaar(p.x)) continue;
    const rgb = p.hoed === '#3fd8c8' ? '80,240,220' : p.hoed === '#b583ff' ? '185,135,255' : '255,125,190';
    gloed(ctx, p.x, vloer(p.x) - 60 * p.s, 110 * p.s, rgb, 0.4 + (p.veer || 0) * 0.5);
    tekenPaddenstoel(ctx, p.x, vloer(p.x) + 6, p.s, p.hoed, '#e9fffb', p.veer || 0);
  }

  // Wormpjes die even komen kijken
  for (const x of [720, 1920]) {
    if (!zichtbaar(x)) continue;
    const op = 14 + Math.sin(s.t * 1.7 + x) * 6 + (s.wormBlij > 0 ? 12 : 0);
    const y = vloer(x) + 26;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - 10, y - op, x + Math.sin(s.t * 3) * 7, y - op - 24);
    ctx.strokeStyle = '#ff9d9d';
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.stroke();
    const kx = x + Math.sin(s.t * 3) * 7;
    gezichtOgen(ctx, kx - 4, kx + 4, y - op - 27, 2.2, false);
    ovaal(ctx, x, y + 3, 17, 6, '#5a3428');
  }

  // Het slaapkamertje van Mol
  if (zichtbaar(PLEK.mol, 300)) {
    const x = PLEK.mol;
    const y = vloer(x);
    ovaal(ctx, x + 30, y + 14, 190, 24, '#c65d7b', '#ffd9a0', 0, 4);
    // Lampje
    gloed(ctx, x - 118, y - 118, 170, '255,200,110', 0.6 + Math.sin(s.t * 5) * 0.05);
    lijn(ctx, [x - 118, y, x - 118, y - 100], '#8a5a3b', 6);
    vlak(ctx, [x - 144, y - 100, x - 92, y - 100, x - 103, y - 136, x - 133, y - 136], '#ffd66b');
    // Bed
    ctx.fillStyle = '#8a5a3b';
    ctx.fillRect(x - 78, y - 76, 14, 80);
    ctx.fillRect(x + 72, y - 46, 14, 50);
    ctx.fillRect(x - 72, y - 26, 150, 18);
    ovaal(ctx, x - 40, y - 34, 30, 14, '#ffffff', '#cfc4e0');
    if (!s.molWakker) tekenMol(ctx, x - 6, y - 14, s.t, true, 0.95);
    else if (s.feest == null) tekenMol(ctx, x + 6, y - 24, s.t, false, 0.95);
    ctx.beginPath();
    ctx.moveTo(x - 30, y - 34);
    ctx.quadraticCurveTo(x + 30, y - (s.molWakker ? 30 : 58), x + 80, y - 28);
    ctx.lineTo(x + 80, y - 8);
    ctx.lineTo(x - 30, y - 8);
    ctx.closePath();
    ctx.fillStyle = '#6fa8ff';
    ctx.fill();
    for (let i = 0; i < 5; i++) ster(ctx, x - 8 + i * 20, y - 18 - (i % 2) * 8, 5, 0, '#fff', '#fff');
    if (!s.molWakker) {
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      for (let i = 0; i < 3; i++) {
        const f = (s.t * 0.45 + i / 3) % 1;
        ctx.globalAlpha = 1 - f;
        ctx.font = `700 ${16 + f * 20}px 'Baloo 2', sans-serif`;
        ctx.fillText('z', x + 20 + f * 34 + Math.sin(f * 6) * 7, y - 92 - f * 70);
      }
      ctx.globalAlpha = 1;
    }
    // Kussentje met de schoentjes
    ovaal(ctx, x + 150, y - 12, 38, 15, '#b98cff', '#8f52d6');
    if (!s.items.schoen && !s.vliegend) {
      gloed(ctx, x + 150, y - 38, 56, '255,150,210', 0.7 + Math.sin(s.t * 4) * 0.25);
      tekenSchoentjes(ctx, x + 150, y - 38, 1.15);
      fonkel(ctx, x + 178, y - 62, 9 + Math.sin(s.t * 6) * 3, '#fff', s.t);
    }
  }
}

// ───────────────────────── In de lucht ─────────────────────────

function tekenLuchtAchter(ctx, B, cam, s) {
  verloop(ctx, B, '#1f2a78', '#a9a0f0');
  const v = ctx.createLinearGradient(0, 380, 0, HOOG);
  v.addColorStop(0, 'rgba(255,170,190,0)');
  v.addColorStop(1, 'rgba(255,196,160,.85)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 380, B, HOOG - 380);

  for (const st of STERRENHEMEL) {
    ctx.globalAlpha = 0.55 + Math.sin(s.t * 2.4 + st.f) * 0.45;
    fonkel(ctx, ((st.x * 1900 - cam.x * 0.12) % 1900 + 1900) % 1900, st.y * HOOG, st.r * 2.4, '#fff8d6');
  }
  ctx.globalAlpha = 1;

  // Vallende ster
  const vf = (s.t % 7) / 1.3;
  if (vf < 1) {
    const x = B * 0.75 - vf * 380;
    const y = 60 + vf * 170;
    ctx.globalAlpha = 1 - vf;
    lijn(ctx, [x, y, x + 110, y - 48], '#fff6c2', 4);
    ster(ctx, x, y, 11, s.t * 8);
    ctx.globalAlpha = 1;
  }

  // Regenboog
  const rx = 1250 - cam.x * 0.55;
  ['#ff6f8e', '#ffab4f', '#ffe35c', '#86e68a', '#6fcdf7', '#a98cff'].forEach((kleur, i) => {
    ctx.beginPath();
    ctx.arc(rx, 780, 520 - i * 24, Math.PI, 0);
    ctx.strokeStyle = kleur;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 25;
    ctx.stroke();
  });
  ctx.globalAlpha = 1;

  // Wolkendek in de verte
  for (let i = 0; i < 22; i++) {
    const x = i * 150 - ((cam.x * 0.35 + s.t * 6) % 150) - 150;
    tekenWolk(ctx, x, 715 + Math.sin(i * 2.1 + Math.floor((cam.x * 0.35 + s.t * 6) / 150) * 2.1) * 16, 1.25, 'rgba(255,255,255,.55)', false);
  }
}

function tekenLuchtVoor(ctx, B, cam, s) {
  const zichtbaar = (x, marge = 250) => x > cam.x - marge && x < cam.x + B + marge;

  // Zwevend eilandje met een boompje
  if (zichtbaar(1100)) {
    const y = 610 + Math.sin(s.t * 0.9) * 7;
    vlak(ctx, [1010, y, 1190, y, 1150, y + 46, 1100, y + 82, 1052, y + 40], '#9a6a45');
    ovaal(ctx, 1100, y, 96, 17, '#83d65e', '#b4ec77');
    tekenLoofboom(ctx, 1070, y - 6, 110, '#8a5a3b', '#ff9ac6', '#ffc7df');
    tekenPaddenstoel(ctx, 1138, y - 6, 0.5, '#ff5d6c');
  }

  WOLKEN.forEach((w, i) => {
    if (!zichtbaar(w.x)) return;
    const blij = s.wolken[i] || 0;
    const y = w.y + Math.sin(s.t + i * 1.7) * 9;
    if (blij > 0) gloed(ctx, w.x, y, 130 * w.s, '255,190,235', Math.min(1, blij));
    tekenWolk(ctx, w.x, y, w.s * (1 + Math.min(blij, 1) * 0.08), blij > 0 ? '#ffe3f4' : '#ffffff', w.gezicht || blij > 0, s.t + i);
  });

  const m = PLEK.maan;
  if (zichtbaar(m.x)) tekenMaan(ctx, m.x, m.y + Math.sin(s.t * 0.8) * 8, m.r, s.t, !s.maanWakker, !s.items.kroon && !s.vliegend);

  if (zichtbaar(PLEK.luchtBallon)) tekenBallon(ctx, PLEK.luchtBallon, 712, s.t);

  const uil = uilPlek(s);
  if (zichtbaar(uil.x)) tekenUil(ctx, uil.x, uil.y, s.t, true, 0.9);
}

function uilPlek(s) {
  return { x: 1480 + Math.sin(s.t * 0.35) * 330, y: 400 + Math.sin(s.t * 0.7) * 110 };
}
