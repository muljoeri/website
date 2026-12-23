'use strict';
// De vier werelden (heuvel, onder de grond, lucht, onder water): waar alles staat
// en hoe de achtergronden eruitzien. De hoogte is altijd 720 beeldpunten.

const HOOG = 720;

const PLEK = {
  bloem: 380,
  sneeuwplek: 640,
  ballon: 900,
  egel: 1360,
  pan: 1500,
  huis: 1660,
  podium: 1990,
  zonnebloem: 2430,
  bijen: 2580,
  hol: 3050,
  kikker: 3390,
  schacht: 230,
  mol: 2300,
  luchtBallon: 230,
  maan: { x: 2450, y: 270, r: 88 },
  room: { x: 1780, y: 260 },
  uilZit: { x: 1480, y: 400 },
};

const WERELDEN = {
  heuvel: {
    breed: 3600,
    vloer: (x) => 630 - 290 * (glad(1000, 1580, x) - glad(2180, 2760, x)) + Math.sin(x / 140) * 4,
  },
  onder: { breed: 2600, vloer: (x) => 612 + Math.sin(x / 190) * 9 },
  lucht: { breed: 2800, vloer: () => 700, vrij: true, boven: 165, beneden: 690 },
  water: { breed: 2400, vloer: (x) => 668 + Math.sin(x / 120) * 8, vrij: true, boven: 195, beneden: 660 },
};

const REGENBOOG = ['#d9625a', '#e8934a', '#efcb57', '#85ac6b', '#5a92b6', '#8c74b4'];
const KLEURNAMEN = ['rood', 'oranje', 'geel', 'groen', 'blauw', 'paars'];

// ── Vooraf bepaalde versiering ──

const BOS_VER = [];
const BOS_MIDDEN = [];
const STERRENHEMEL = [];
const BLOEMEN = [];
const PLUKJES = [];
const PADDENSTOELEN = {
  heuvel: [{ x: 2880, s: 0.95, hoed: '#d9625a' }, { x: 200, s: 0.75, hoed: '#e8934a' }],
  onder: [
    { x: 560, s: 1.05, hoed: '#5aa7a0' },
    { x: 860, s: 1.45, hoed: '#9c80bd' },
    { x: 1760, s: 1.2, hoed: '#d9788f' },
    { x: 2040, s: 0.85, hoed: '#5aa7a0' },
  ],
  lucht: [],
  water: [],
};
const WOLKEN = [
  { x: 560, y: 560, s: 1.05, gezicht: true },
  { x: 930, y: 180, s: 0.8, gezicht: false },
  { x: 1180, y: 520, s: 1.1, gezicht: true },
  { x: 1780, y: 260, s: 1.15, gezicht: true },
  { x: 2150, y: 610, s: 1.1, gezicht: false },
  { x: 2440, y: 420, s: 1.35, gezicht: false },
];

(() => {
  const r = zaad(7);
  for (let x = -100; x < 2600; x += 48 + r() * 42) BOS_VER.push({ x, h: 110 + r() * 130 });
  for (let x = -120; x < 3800; x += 90 + r() * 80) BOS_MIDDEN.push({ x, h: 190 + r() * 170, den: r() < 0.55 });
  for (let i = 0; i < 90; i++) STERRENHEMEL.push({ x: r(), y: r() * 0.64, r: 1 + r() * 2.2, f: r() * 7 });
  const kleuren = ['#e8869c', '#e5a93f', '#9c88c0', '#fdf8ec', '#e06d57', '#7fb6c4'];
  for (let x = 80; x < 3560; x += 58 + r() * 50) {
    const vrij = Math.abs(x - PLEK.hol - 30) > 150 && !(x > 1420 && x < 2160) && Math.abs(x - PLEK.bloem) > 70;
    if (vrij) BLOEMEN.push({ x, dy: 6 + r() * 36, kleur: kleuren[Math.floor(r() * kleuren.length)], f: r() * 6 });
  }
  for (let x = 30; x < 3600; x += 40 + r() * 44) PLUKJES.push({ x, dy: 6 + r() * 66, h: 7 + r() * 9, soort: r() });
})();

function verloop(ctx, breed, boven, onder, y0 = 0, y1 = HOOG) {
  const v = ctx.createLinearGradient(0, y0, 0, y1);
  v.addColorStop(0, boven);
  v.addColorStop(1, onder);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, breed, HOOG);
}

const SCHADUW = 'rgba(45,25,60,.17)';

// ───────────────────────── Wolken en bomen ─────────────────────────

const WOLKVORM = [-84, 14, -72, -14, -48, -12, -38, -38, -8, -50, 20, -34, 30, -24, 44, -40, 68, -30, 70, -8, 88, 6, 76, 28,
  42, 33, 20, 27, -4, 39, -30, 29, -62, 33];

function tekenWolk(ctx, x, y, s, kleur, gezicht, t = 0, rand = INKT) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.translate(5, 9);
  vorm(ctx, WOLKVORM, SCHADUW, null, 0, 1);
  ctx.translate(-5, -9);
  vorm(ctx, WOLKVORM, kleur, rand, 2.6, 1);
  gloed(ctx, -30, 20, 46, '150,120,210', 0.16);
  gloed(ctx, 40, -10, 40, '255,170,190', 0.2);
  if (gezicht) {
    ogen(ctx, -14, 20, -4, 4.6, t % 5 < 0.16);
    ovaal(ctx, -30, 9, 8, 5, 'rgba(224,109,87,.45)');
    ovaal(ctx, 36, 9, 8, 5, 'rgba(224,109,87,.45)');
    lijn(ctx, [-6, 8, 3, 15, 12, 8], INKT, 3);
  }
  ctx.restore();
}

function den(ctx, x, y, h, kleur, streep, sneeuw) {
  const b = h * 0.34;
  ctx.fillStyle = kleur;
  ctx.fillRect(x - h * 0.028, y - h * 0.16, h * 0.056, h * 0.2);
  for (let i = 0; i < 3; i++) {
    const basis = y - h * (0.1 + i * 0.25);
    const w = b * (1 - i * 0.23);
    const top = basis - h * 0.4;
    vlak(ctx, [x - w, basis, x - w * 0.35, basis + 5, x + w * 0.2, basis - 1, x + w, basis, x, top], kleur);
    if (sneeuw) vlak(ctx, [x - w * 0.34, top + h * 0.13, x - w * 0.1, top + h * 0.1, x + w * 0.12, top + h * 0.15, x + w * 0.34, top + h * 0.13, x, top], sneeuw);
  }
  if (streep) lijn(ctx, [x, y - h * 0.9, x + 2, y - h * 0.55, x - 1, y - h * 0.18], streep, 2);
}

function loofboom(ctx, x, y, h, stam, blad, streep) {
  const r = h * 0.25;
  lijn(ctx, [x, y + 6, x + 2, y - h * 0.55], stam, h * 0.085);
  lijn(ctx, [x + 1, y - h * 0.34, x + h * 0.15, y - h * 0.52], stam, h * 0.04);
  vorm(ctx, [x - r * 1.5, y - h * 0.56, x - r * 1.35, y - h * 0.8, x - r * 0.5, y - h * 0.86, x, y - h * 1.02,
    x + r * 0.8, y - h * 0.9, x + r * 1.5, y - h * 0.72, x + r * 1.3, y - h * 0.5, x + r * 0.4, y - h * 0.46,
    x - r * 0.6, y - h * 0.44], blad, null, 0, 3);
  if (streep) {
    for (const [a, b] of [[-0.8, 0.74], [0.3, 0.86], [0.7, 0.62], [-0.2, 0.6]]) {
      lijn(ctx, [x + r * a - 9, y - h * b, x + r * a, y - h * b + 7, x + r * a + 9, y - h * b], streep, 2.2);
    }
  }
}

function tekenPaddenstoel(ctx, x, y, s, hoed, veer = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * (1 + veer * 0.22), s * (1 - veer * 0.3));
  vorm(ctx, [-14, 2, -9, -20, -11, -46, 11, -46, 9, -20, 14, 2], KLEUR.papier, INKT, 2.6, 0.5);
  vorm(ctx, [-42, -40, -36, -64, -16, -79, 6, -81, 28, -71, 41, -54, 42, -40, 14, -45, -14, -45], hoed, INKT, 2.8, 0.8);
  ovaal(ctx, -17, -59, 7, 6, KLEUR.wit, INKT, 0, 1.6);
  ovaal(ctx, 6, -69, 6, 5, KLEUR.wit, INKT, 0, 1.6);
  ovaal(ctx, 23, -55, 5, 4.5, KLEUR.wit, INKT, 0, 1.6);
  lijn(ctx, [-30, -46, -20, -44], 'rgba(56,38,63,.35)', 2);
  ctx.restore();
}

// ───────────────────────── De heuvel: lucht en bos ─────────────────────────

const LUCHTKLEUREN = [
  ['#93c8d0', '#f7ecd2'],
  ['#86b2c6', '#f7d59c'],
  ['#7a6aa6', '#eea38c'],
  ['#221e46', '#5c4b80'],
];

const nachtSterkte = (dag) => klem((dag - 1.4) / 1.6, 0, 1);

function dagKleur(dag, i) {
  const n = Math.min(2, Math.floor(dag));
  return mengKleur(LUCHTKLEUREN[n][i], LUCHTKLEUREN[n + 1][i], klem(dag - n, 0, 1));
}

function tekenRegenboog(ctx, x, y, straal, dik, boog, sterkte) {
  ctx.globalAlpha = sterkte;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(x, y, straal - i * dik, Math.PI, 0);
    ctx.strokeStyle = !boog || boog[i] ? REGENBOOG[i] : '#e4ded2';
    ctx.lineWidth = dik + 1;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function tekenHemel(ctx, B, cam, s) {
  const nacht = nachtSterkte(s.dag);
  const winter = s.sneeuw;
  const soort = seizoen(s);
  const sz = SEIZOENEN[soort];
  let boven = winter ? mengKleur('#a9c1d6', '#1f2048', nacht) : dagKleur(s.dag, 0);
  let onder = winter ? mengKleur('#eef0f2', '#575887', nacht) : dagKleur(s.dag, 1);
  if (soort === 'regen') {
    boven = mengKleur('#6a7390', boven, kleurenTerug(s));
    onder = mengKleur('#c3cfe0', onder, kleurenTerug(s));
  }
  verloop(ctx, B, boven, onder, 0, 600);

  // Grote zachte kleurwolken die langzaam door elkaar drijven. Alleen zonder
  // pixels: met een vast palet worden het vlekken.
  if (!winter && !Pixel.aan) {
    [['255,150,190', 0.18, 190, 0.05], ['120,215,215', 0.52, 130, 0.037], ['255,185,110', 0.8, 280, 0.043], ['180,140,240', 0.35, 330, 0.03]]
      .forEach(([rgb, px, py, v], i) => {
        const x = B * px + Math.sin(s.t * v * 4 + i * 2) * 170 - (cam.x - 1300) * 0.05;
        gloed(ctx, x, py + Math.cos(s.t * v * 5 + i) * 40, 290, rgb, 0.36 * (1 - nacht * 0.6));
      });
  }

  if (nacht > 0) {
    for (const st of STERRENHEMEL) {
      ctx.globalAlpha = nacht * (0.55 + Math.sin(s.t * 2.4 + st.f) * 0.45);
      fonkel(ctx, st.x * B, st.y * HOOG, st.r * 2.6, '#fbf0cc');
    }
    ctx.globalAlpha = 1;
  }

  // Noorderlicht bij het sneeuwfeest.
  if (s.noorderlicht > 0) {
    ['#7fd6b0', '#8fb8e8', '#c59ae0'].forEach((kleur, i) => {
      ctx.beginPath();
      for (let x = -20; x <= B + 40; x += 40) ctx.lineTo(x, 90 + i * 55 + Math.sin(x / 170 + s.t * 0.7 + i * 2) * 46);
      ctx.strokeStyle = kleur;
      ctx.lineWidth = 46;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.3 * s.noorderlicht;
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }

  if (s.boog) tekenRegenboog(ctx, B * 0.5 - (cam.x - 1300) * 0.08, 600 - cam.y * 0.3, B * 0.42, 23, s.boog, 0.92);

  // Zon zakt, maan komt op.
  if (s.dag < 2.7 && !s.boog) {
    const zx = B * 0.78;
    const zy = 130 + s.dag * 145;
    // Een halo in ringen: zo blijft hij als pixels netjes rond.
    ovaal(ctx, zx, zy, 112, 112, 'rgba(250,222,140,.16)');
    ovaal(ctx, zx, zy, 88, 88, 'rgba(250,222,140,.24)');
    ovaal(ctx, zx, zy, 46, 46, mengKleur('#f9e08a', '#ee9a68', klem(s.dag / 2.5, 0, 1)), INKT, 0, 2.5);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + s.t * 0.15;
      lijn(ctx, [zx + Math.cos(a) * 60, zy + Math.sin(a) * 60, zx + Math.cos(a) * 76, zy + Math.sin(a) * 76], 'rgba(229,169,63,.75)', 3.5);
    }
  }
  if (nacht > 0.05) {
    ctx.globalAlpha = nacht;
    const slaapt = s.vriend.maan === 'slaapt';
    tekenMaan(ctx, B * 0.82, meng(260, 120, nacht), 48, s.t, slaapt, s.maanKroon);
    ctx.globalAlpha = 1;
  }

  // Wolkjes die langzaam drijven.
  ctx.globalAlpha = 0.95 - nacht * 0.65;
  for (let i = 0; i < 5; i++) {
    const x = ((i * 430 + s.t * (7 + i * 2) - cam.x * 0.08) % (B + 300) + B + 300) % (B + 300) - 150;
    tekenWolk(ctx, x, 110 + ((i * 97) % 150), 0.5 + (i % 3) * 0.16, KLEUR.wit, false, 0, null);
  }
  ctx.globalAlpha = 1;

  // Het diepe bos, in lagen geknipt papier.
  const tint = (dag, avond, sneeuw) => mengKleur(winter ? sneeuw : dag, avond, nacht);
  const laag = (factor, basis, kleur, golf) => {
    const punt = (x) => basis + Math.sin((x + cam.x * factor) / golf) * 30 + Math.sin((x + cam.x * factor) / 47) * 4 - cam.y * factor;
    for (const [dy, k] of [[-7, SCHADUW], [0, kleur]]) {
      ctx.beginPath();
      ctx.moveTo(0, HOOG);
      for (let x = -((cam.x * factor) % 36); x <= B + 36; x += 36) ctx.lineTo(x, punt(x) + dy);
      ctx.lineTo(B + 36, HOOG);
      ctx.fillStyle = k;
      ctx.fill();
    }
  };

  tekenVergezicht(ctx, B, cam, s, tint, nacht);
  laag(0.12, 444, tint(mengKleur(sz.heuvel, '#a8d0c9', 0.5), '#3d3a68', '#d9e1e9'), 190);
  const ver = tint(mengKleur(sz.spar, '#a8d0c9', 0.42), '#33305c', '#a7bccb');
  for (const b of BOS_VER) {
    const x = b.x - cam.x * 0.22;
    if (x > -90 && x < B + 90) den(ctx, x, 500 - cam.y * 0.22, b.h, ver);
  }
  laag(0.22, 488, ver, 140);

  const spar = tint(sz.spar, '#27254a', '#6c8e9e');
  const bladeren = sz.blad.map((k) => tint(k, mengKleur(k, '#2b2150', 0.72), '#b9cbd6'));
  const stam = tint('#7b5a48', '#2b2340', '#7d6a6a');
  const streep = nacht < 0.5 ? (winter ? 'rgba(253,248,236,.7)' : 'rgba(244,236,200,.35)') : 'rgba(160,150,210,.25)';
  for (let i = 0; i < BOS_MIDDEN.length; i++) {
    const b = BOS_MIDDEN[i];
    const x = b.x - cam.x * 0.5;
    if (x < -160 || x > B + 160) continue;
    const blad = bladeren[(i * 7) % bladeren.length];
    const y = 590 - cam.y * 0.5;
    ctx.save();
    ctx.translate(5, -6);
    if (b.den) den(ctx, x, y, b.h, SCHADUW);
    else loofboom(ctx, x, y, b.h, SCHADUW, SCHADUW);
    ctx.restore();
    if (b.den) den(ctx, x, y, b.h, spar, streep, winter ? tint('#eef1f4', '#9a9cc4', '#eef1f4') : null);
    else loofboom(ctx, x, y, b.h, stam, blad, streep);
  }
  laag(0.5, 580, tint(mengKleur(sz.heuvel, '#2f5a40', 0.45), '#232244', '#d4dee8'), 100);
}

// ───────────────────────── De heuvel: de grond ─────────────────────────

function grondPad(ctx, vanX, totX, dy) {
  const vloer = WERELDEN.heuvel.vloer;
  const begin = Math.floor(vanX / 20) * 20;
  ctx.beginPath();
  ctx.moveTo(begin, 1000);
  for (let x = begin; x <= totX + 20; x += 20) ctx.lineTo(x, vloer(x) + dy);
  ctx.lineTo(totX + 20, 1000);
  ctx.closePath();
}

function tekenToverbloem(ctx, x, y, open, t) {
  const w = Math.sin(t * 1.5) * 4;
  ctx.beginPath();
  ctx.moveTo(x, y + 4);
  ctx.quadraticCurveTo(x - 26, y - 50, x + w, y - 92);
  ctx.lineCap = 'round';
  ctx.strokeStyle = KLEUR.mos;
  ctx.lineWidth = 10;
  ctx.stroke();
  ovaal(ctx, x - 34, y - 34, 32, 12, KLEUR.salie, INKT, 0.45);
  ovaal(ctx, x + 20, y - 52, 30, 11, KLEUR.salie, INKT, -0.55);
  lijn(ctx, [x - 56, y - 45, x - 36, y - 35, x - 14, y - 26], INKT, 1.3);
  const kx = x + w;
  const ky = y - 108;
  gloed(ctx, kx, ky - 10, 110, '236,160,210', 0.55 + Math.sin(t * 3) * 0.15);
  const blad = (hoek, lang, breed, kleur) => {
    ctx.save();
    ctx.translate(kx, ky + 16);
    ctx.rotate(hoek);
    ovaal(ctx, 0, -lang / 2, breed, lang / 2, kleur, INKT);
    lijn(ctx, [0, -6, 1, -lang * 0.35, 0, -lang * 0.6], 'rgba(56,38,63,.3)', 1.4);
    ctx.restore();
  };
  const spreid = 0.18 + open * 1.25;
  blad(-spreid * 0.55, 76, 22, '#c9709f');
  blad(spreid * 0.55, 76, 22, '#c9709f');
  blad(0, 80, 24, '#d8819f');
  blad(-spreid, 64, 21, '#e8a0b8');
  blad(spreid, 64, 21, '#e8a0b8');
  blad(-spreid * 0.16 - open * 1.5, 52, 18, KLEUR.blos);
  blad(spreid * 0.16 + open * 1.5, 52, 18, KLEUR.blos);
  if (open < 0.5) blad(0, 66, 20, '#e8a0b8');
  ovaal(ctx, kx, ky + 18, 22, 11, KLEUR.mos, INKT);
}

function tekenHuisje(ctx, x, y, s) {
  const nacht = nachtSterkte(s.dag);
  lijn(ctx, [x + 46, y - 168, x + 46, y - 208], INKT, 23);
  lijn(ctx, [x + 46, y - 170, x + 46, y - 206], '#a8604f', 17);
  for (let i = 0; i < 3; i++) {
    const f = (s.t * 0.25 + i / 3) % 1;
    ctx.globalAlpha = 1 - f;
    ovaal(ctx, x + 46 + Math.sin(f * 5) * 10, y - 218 - f * 70, 8 + f * 13, 7 + f * 10, 'rgba(253,248,236,.8)', null);
  }
  ctx.globalAlpha = 1;
  vorm(ctx, [x - 68, y + 4, x - 57, y - 58, x - 61, y - 120, x, y - 124, x + 61, y - 120, x + 57, y - 58, x + 68, y + 4, x, y + 8], KLEUR.papier, INKT, 3, 1);
  arceer(ctx, x + 42, y - 62, 17, 50, 'rgba(56,38,63,.18)', 7);
  vorm(ctx, [x - 114, y - 108, x - 96, y - 166, x - 56, y - 202, x, y - 216, x + 58, y - 201, x + 97, y - 164, x + 114, y - 108, x + 60, y - 124, x, y - 128, x - 60, y - 124], '#d2685f', INKT, 3.4, 1.2);
  for (const [dx, dy, r] of [[-62, -148, 16], [-12, -182, 14], [42, -164, 18], [80, -130, 9], [2, -142, 8]]) {
    ovaal(ctx, x + dx, y + dy, r, r * 0.82, KLEUR.wit, INKT, 0, 2);
  }
  if (s.sneeuw) vorm(ctx, [x - 80, y - 180, x - 40, y - 214, x + 6, y - 225, x + 52, y - 210, x + 84, y - 178, x + 46, y - 186, x + 16, y - 196, x - 14, y - 184, x - 44, y - 190], KLEUR.sneeuw, INKT, 2.6, 1);
  vorm(ctx, [x - 27, y + 3, x - 28, y - 42, x - 18, y - 62, x, y - 69, x + 18, y - 62, x + 28, y - 42, x + 27, y + 3, x, y + 5], '#96603f', INKT, 3, 0.4);
  lijn(ctx, [x - 9, y - 60, x - 10, y], 'rgba(56,38,63,.4)', 2);
  lijn(ctx, [x + 9, y - 60, x + 10, y], 'rgba(56,38,63,.4)', 2);
  ovaal(ctx, x + 15, y - 28, 4, 4, KLEUR.mosterd, INKT, 0, 1.5);
  hart(ctx, x, y - 48, 8, KLEUR.roze, INKT);
  for (const k of [-1, 1]) {
    if (nacht > 0.2) gloed(ctx, x + k * 45, y - 74, 46, '250,205,120', nacht);
    ovaal(ctx, x + k * 45, y - 74, 13, 13, nacht > 0.3 ? '#f6d680' : '#bcdcd8', INKT, 0, 3);
    lijn(ctx, [x + k * 45 - 13, y - 74, x + k * 45 + 13, y - 74], INKT, 2);
    lijn(ctx, [x + k * 45, y - 87, x + k * 45, y - 61], INKT, 2);
  }
}

function tekenPodium(ctx, x, y, t, aan) {
  vlak(ctx, [x - 162, y - 5, x + 162, y - 5, x + 160, y + 14, x - 160, y + 14], '#b9855a', INKT, 2.8);
  for (let i = 1; i < 8; i++) lijn(ctx, [x - 160 + i * 40, y - 4, x - 161 + i * 40, y + 13], INKT, 1.6);
  for (const k of [-1, 1]) {
    lijn(ctx, [x + k * 154, y, x + k * 153, y - 190], INKT, 12);
    lijn(ctx, [x + k * 154, y - 2, x + k * 153, y - 188], KLEUR.hout, 7);
    ster(ctx, x + k * 154, y - 201, 16, Math.sin(t * 2) * 0.2);
  }
  const punt = (f) => [x - 154 + 308 * f, y - 182 + Math.sin(f * Math.PI) * 46];
  const koord = [];
  for (let i = 0; i <= 10; i++) koord.push(...punt(i / 10));
  lijn(ctx, koord, INKT, 2.4);
  const kleuren = [KLEUR.roze, KLEUR.mosterd, KLEUR.water, KLEUR.lavendel, KLEUR.salie];
  for (let i = 1; i < 10; i++) {
    const [px, py] = punt(i / 10);
    if (aan) gloed(ctx, px, py + 9, 24, '250,230,160', 0.6 + Math.sin(t * 6 + i) * 0.35);
    vlak(ctx, [px - 10, py, px + 10, py, px, py + 20], kleuren[i % kleuren.length], INKT, 1.8);
  }
}

function tekenKonijnenhol(ctx, x, y, t, sneeuw) {
  vorm(ctx, [x - 108, y + 8, x - 76, y - 44, x - 34, y - 68, x + 8, y - 72, x + 56, y - 56, x + 92, y - 26, x + 108, y + 8, x, y + 12], sneeuw ? '#dfe7ee' : '#96684a', INKT, 3, 1.4);
  ovaal(ctx, x, y - 24, 46, 38, '#432a2a', INKT, 0, 3);
  ovaal(ctx, x, y - 17, 34, 28, '#24141c');
  gloed(ctx, x, y - 18, 48, '186,150,230', 0.45 + Math.sin(t * 2.5) * 0.2);
  lijn(ctx, [x - 82, y - 20, x - 66, y - 32], 'rgba(56,38,63,.4)', 2.5);
  lijn(ctx, [x + 66, y - 26, x + 84, y - 8], 'rgba(56,38,63,.4)', 2.5);
  for (let i = -3; i <= 3; i++) {
    const gx = x + i * 26;
    const gy = y - 62 + Math.abs(i) * 14;
    lijn(ctx, [gx - 4, gy - 10, gx, gy + 2, gx + 5, gy - 11], sneeuw ? '#8fa9b8' : KLEUR.mos, 3);
  }
  lijn(ctx, [x + 120, y + 6, x + 119, y - 62], INKT, 12);
  lijn(ctx, [x + 120, y + 4, x + 119, y - 60], KLEUR.hout, 7);
  vlak(ctx, [x + 88, y - 106, x + 150, y - 103, x + 148, y - 60, x + 90, y - 58], '#d3a873', INKT, 2.8);
  tekenWortel(ctx, x + 119, y - 82, 0.8, 0.6);
}

function tekenVijver(ctx, x, y, t, bevroren) {
  if (bevroren) {
    ovaal(ctx, x, y, 142, 38, '#eef1f4', INKT, 0, 3);
    ovaal(ctx, x, y, 128, 30, '#c3dbe8', INKT, 0, 2);
    lijn(ctx, [x - 80, y - 4, x - 40, y - 14, x - 6, y - 10], KLEUR.wit, 4);
    lijn(ctx, [x + 14, y + 14, x + 46, y + 4, x + 70, y + 8], KLEUR.wit, 3);
    lijn(ctx, [x - 30, y + 12, x - 8, y + 2, x - 14, y - 10], '#8fb0c4', 1.6);
    return;
  }
  ovaal(ctx, x, y, 142, 38, '#cdb78a', INKT, 0, 3);
  ovaal(ctx, x, y, 128, 30, '#74b0b4', INKT, 0, 2);
  lijn(ctx, [x - 78, y - 6, x - 58, y - 11, x - 34, y - 8], KLEUR.wit, 3);
  lijn(ctx, [x + 4, y + 12, x + 24, y + 15, x + 42, y + 11], KLEUR.wit, 3);
  const r = (t * 0.5) % 1;
  ctx.globalAlpha = 1 - r;
  ovaal(ctx, x - 30, y + 6, 8 + r * 30, 3 + r * 9, null, KLEUR.wit, 0, 2);
  ctx.globalAlpha = 1;
  ovaal(ctx, x + 58, y + 6, 30, 11, KLEUR.mos, INKT, 0, 2);
  lijn(ctx, [x + 58, y + 6, x + 80, y + 1], INKT, 1.4);
  tekenBloempje(ctx, x + 82, y - 1, 8, KLEUR.blos);
}

function tekenBallon(ctx, x, y, t) {
  const d = Math.sin(t * 1.3) * 5;
  ctx.save();
  ctx.translate(x, y + d - 6);
  for (const k of [-1, 1]) lijn(ctx, [k * 26, -44, k * 34, -88, k * 46, -122], INKT, 2.6);
  const cy = -190;
  const vormen = () => {
    ctx.beginPath();
    ctx.moveTo(-24, -105);
    ctx.bezierCurveTo(-108, -160, -100, cy - 92, 0, cy - 92);
    ctx.bezierCurveTo(100, cy - 92, 108, -160, 24, -105);
    ctx.closePath();
  };
  vormen();
  ctx.fillStyle = '#d9788f';
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (const [bx, kleur] of [[-64, KLEUR.boter], [-28, KLEUR.water], [28, KLEUR.water], [64, KLEUR.boter]]) {
    ovaal(ctx, bx, cy, 14, 112, kleur, INKT, -bx / 360, 1.6);
  }
  ovaal(ctx, 0, cy, 13, 112, KLEUR.papier, INKT, 0, 1.6);
  arceer(ctx, 52, cy + 30, 34, 60, 'rgba(56,38,63,.2)', 8);
  ovaal(ctx, -40, cy - 45, 18, 32, 'rgba(253,248,236,.3)', null, 0.5);
  ctx.restore();
  hart(ctx, 0, cy - 8, 17, KLEUR.koraal, INKT);
  vlak(ctx, [-29, -44, 29, -44, 27, 0, -27, 0], '#bd8a58', INKT, 3);
  for (let i = 0; i < 3; i++) lijn(ctx, [-28, -32 + i * 11, 28, -32 + i * 11], INKT, 1.6);
  for (let i = -2; i <= 2; i++) lijn(ctx, [i * 11, -42, i * 11, -3], INKT, 1.2);
  vlak(ctx, [-34, -50, 34, -50, 34, -40, -34, -40], KLEUR.hout, INKT, 2.4);
  ctx.restore();
}

function tekenHeuvelGrond(ctx, B, cam, s) {
  const nacht = nachtSterkte(s.dag);
  const winter = s.sneeuw;
  const vloer = WERELDEN.heuvel.vloer;
  const zichtbaar = (x, marge = 220) => x > cam.x - marge && x < cam.x + B + marge;

  grondPad(ctx, cam.x - 20, cam.x + B + 20, -9);
  ctx.fillStyle = SCHADUW;
  ctx.fill();
  grondPad(ctx, cam.x - 20, cam.x + B + 20, -1);
  const v = ctx.createLinearGradient(0, 330, 0, 760);
  const sz = SEIZOENEN[seizoen(s)];
  v.addColorStop(0, sz.gras[0]);
  v.addColorStop(0.4, sz.gras[1]);
  v.addColorStop(1, sz.gras[2]);
  ctx.fillStyle = v;
  ctx.fill();
  ctx.strokeStyle = sz.rand;
  ctx.lineWidth = 7;
  ctx.stroke();

  // Zandpaadje
  grondPad(ctx, cam.x - 20, cam.x + B + 20, 19);
  ctx.strokeStyle = winter ? '#cdd8e6' : '#e3cb97';
  ctx.lineWidth = 15;
  ctx.stroke();

  // Getekende plukjes, steentjes en krulletjes
  for (const p of PLUKJES) {
    if (!zichtbaar(p.x, 20)) continue;
    const y = vloer(p.x) + p.dy + 12;
    if (p.soort < 0.7) lijn(ctx, [p.x - 6, y - p.h, p.x, y, p.x + 1, y - p.h * 1.3, p.x, y, p.x + 7, y - p.h * 0.8], winter ? '#a3b4c8' : '#3f6b4f', 2);
    else if (p.soort < 0.85) ovaal(ctx, p.x, y, 7, 4.5, winter ? '#dbe3ec' : '#b9b39a', INKT, 0, 1.6);
    else lijn(ctx, [p.x - 14, y + 6, p.x - 4, y, p.x + 6, y + 7, p.x + 16, y + 1], 'rgba(56,38,63,.2)', 2);
  }

  tekenHeuvelDecor(ctx, s, zichtbaar);
  if (zichtbaar(PLEK.huis, 300)) tekenHuisje(ctx, PLEK.huis, vloer(PLEK.huis) - 2, s);
  if (zichtbaar(PLEK.podium, 300)) tekenPodium(ctx, PLEK.podium, vloer(PLEK.podium), s.t, nacht > 0.2 || s.feest != null);
  if (zichtbaar(PLEK.hol, 260)) tekenKonijnenhol(ctx, PLEK.hol, vloer(PLEK.hol), s.t, winter);
  if (zichtbaar(PLEK.kikker, 200)) tekenVijver(ctx, PLEK.kikker + 20, vloer(PLEK.kikker + 20) + 36, s.t, winter);

  if (!winter) {
    BLOEMEN.forEach((b, i) => {
      if (!zichtbaar(b.x, 30)) return;
      const y = vloer(b.x) + b.dy;
      const open = s.bloemen[i] || 0;
      const top = y - 16 - open * 14;
      const wieg = Math.sin(s.t * 2 + b.f) * 2;
      lijn(ctx, [b.x, y, b.x + wieg, top], '#3f6b4f', 2.6);
      if (open > 0.05) {
        if (nacht > 0.2) gloed(ctx, b.x + wieg, top, 26 * open, '250,225,240', nacht * 0.8);
        tekenBloempje(ctx, b.x + wieg, top, 4 + open * 8, b.kleur, b.kleur === KLEUR.mosterd ? KLEUR.koraal : KLEUR.boter);
      } else ovaal(ctx, b.x + wieg, top, 4.5, 6.5, b.kleur, INKT, 0, 1.4);
    });
  }

  for (const p of PADDENSTOELEN.heuvel) {
    if (zichtbaar(p.x)) tekenPaddenstoel(ctx, p.x, vloer(p.x) + 5, p.s, p.hoed, p.veer || 0);
  }
  if (!winter && zichtbaar(PLEK.bloem)) tekenToverbloem(ctx, PLEK.bloem, vloer(PLEK.bloem) + 4, s.bloemOpen, s.t);
  if (zichtbaar(PLEK.ballon)) tekenBallon(ctx, PLEK.ballon, vloer(PLEK.ballon) + 6 - s.ballonLift, s.t);

  // Avondschemer over alles heen.
  if (nacht > 0) {
    grondPad(ctx, cam.x - 20, cam.x + B + 20, -1);
    ctx.fillStyle = `rgba(30,24,84,${0.36 * nacht})`;
    ctx.fill();
    for (let i = 0; i < 40; i++) {
      const x = (i * 93 + Math.sin(s.t * 0.7 + i) * 40 + 3600) % 3600;
      if (!zichtbaar(x, 20)) continue;
      const y = vloer(x) - 40 - ((i * 37) % 170) + Math.sin(s.t * 1.3 + i * 2) * 18;
      gloed(ctx, x, y, 12, '250,236,140', nacht * (0.5 + Math.sin(s.t * 3 + i) * 0.5));
    }
  }
}

// ── Voorwerpen die bij één avontuur horen ──

function tekenZonnebloem(ctx, x, y, open, t) {
  const w = Math.sin(t * 1.4) * 3;
  lijn(ctx, [x, y, x - 8, y - 70, x + w, y - 130], INKT, 14);
  lijn(ctx, [x, y, x - 8, y - 70, x + w, y - 128], KLEUR.mos, 9);
  ovaal(ctx, x - 30, y - 54, 27, 12, KLEUR.salie, INKT, 0.5);
  ovaal(ctx, x + 22, y - 76, 25, 11, KLEUR.salie, INKT, -0.5);
  const kx = x + w;
  const ky = y - 140;
  const r = 20 + open * 20;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + t * 0.2 * open;
    ovaal(ctx, kx + Math.cos(a) * r, ky + Math.sin(a) * r, 8 + open * 10, 6 + open * 3, KLEUR.mosterd, INKT, a, 1.8);
  }
  ovaal(ctx, kx, ky, 17 + open * 10, 17 + open * 10, '#8a5a3f', INKT);
  if (open > 0.5) {
    ogen(ctx, kx - 9, kx + 9, ky - 4, 3, false);
    lijn(ctx, [kx - 8, ky + 8, kx, ky + 13, kx + 8, ky + 8], INKT, 2.4);
  } else arceer(ctx, kx, ky, 17, 17, 'rgba(56,38,63,.4)', 5);
}

function tekenBijenboom(ctx, x, y, t) {
  lijn(ctx, [x + 60, y + 8, x + 66, y - 110, x + 56, y - 210], INKT, 38);
  lijn(ctx, [x + 60, y + 6, x + 66, y - 110, x + 56, y - 208], '#8d6249', 31);
  lijn(ctx, [x + 58, y - 170, x + 8, y - 182, x - 30, y - 176], INKT, 17);
  lijn(ctx, [x + 58, y - 170, x + 8, y - 182, x - 30, y - 176], '#8d6249', 11);
  vorm(ctx, [x - 44, y - 206, x - 28, y - 262, x + 26, y - 290, x + 76, y - 300, x + 130, y - 264, x + 140, y - 216, x + 104, y - 188, x + 52, y - 204, x + 6, y - 192], '#7ea36c', INKT, 3, 2);
  for (const [a, b] of [[10, -240], [60, -262], [100, -232], [40, -224]]) lijn(ctx, [x + a - 9, y + b, x + a, y + b + 7, x + a + 9, y + b], 'rgba(56,38,63,.35)', 2.4);
  // Bijenkorf
  const kx = x - 24;
  const ky = y - 168;
  lijn(ctx, [kx, ky - 8, kx, ky + 10], INKT, 3);
  vorm(ctx, [kx - 12, ky + 8, kx + 12, ky + 8, kx + 27, ky + 26, kx + 30, ky + 46, kx + 20, ky + 62, kx - 20, ky + 62, kx - 30, ky + 46, kx - 27, ky + 26], KLEUR.mosterd, INKT, 2.8, 0.5);
  for (const b of [23, 36, 50]) lijn(ctx, [kx - 27, ky + b, kx, ky + b + 4, kx + 27, ky + b], INKT, 1.8);
  ovaal(ctx, kx, ky + 46, 7, 8, INKT);
  for (let i = 0; i < 3; i++) {
    tekenBij(ctx, kx + Math.sin(t * (1.3 + i * 0.3) + i * 2) * 54, ky + 30 + Math.cos(t * (1.7 + i * 0.2) + i) * 36, t + i, 0.9);
  }
}

function tekenStruik(ctx, x, y, t, vol) {
  vorm(ctx, [x - 48, y + 6, x - 52, y - 24, x - 28, y - 46, x, y - 52, x + 30, y - 46, x + 52, y - 22, x + 48, y + 6, x, y + 10], '#5f8b62', INKT, 3, 2);
  for (const [a, b] of [[-28, -20], [0, -34], [24, -18], [-6, -10]]) lijn(ctx, [x + a - 7, y + b, x + a, y + b + 6, x + a + 7, y + b], 'rgba(56,38,63,.4)', 2.2);
  for (const [a, b] of [[-30, -34], [26, -36]]) tekenBloempje(ctx, x + a, y + b, 6, KLEUR.wit);
  if (vol) {
    gloed(ctx, x, y - 68, 50, '250,220,170', 0.75);
    tekenAardbei(ctx, x, y - 68 + Math.sin(t * 3 + x) * 5, 1.35);
  }
}

function tekenPan(ctx, x, y, t, vol) {
  for (const k of [-1, 0, 1]) lijn(ctx, [x + k * 22 - 6, y + 4, x + k * 22 + 8, y - 8], '#7b5a45', 7);
  for (const k of [-1, 0, 1]) {
    const h = 20 + Math.sin(t * 9 + k * 2) * 5;
    gloed(ctx, x + k * 17, y - 10, 30, '245,170,80', 0.7);
    vlak(ctx, [x + k * 17 - 9, y - 4, x + k * 17, y - 4 - h, x + k * 17 + 9, y - 4], '#e8933f', INKT, 1.5);
  }
  vorm(ctx, [x - 44, y - 68, x + 44, y - 68, x + 40, y - 34, x + 24, y - 18, x - 24, y - 18, x - 40, y - 34], '#5d5470', INKT, 3, 0.6);
  ovaal(ctx, x, y - 68, 44, 11, vol ? KLEUR.blos : '#3f3850', INKT, 0, 3);
  for (let i = 0; i < 4; i++) {
    const f = (t * 0.7 + i / 4) % 1;
    ctx.globalAlpha = (1 - f) * (vol ? 1 : 0.35);
    ovaal(ctx, x - 24 + i * 16 + Math.sin(f * 7 + i) * 6, y - 74 - f * 52, 4 + f * 4, 4 + f * 4, vol ? KLEUR.blos : KLEUR.wit, INKT, 0, 1.2);
  }
  ctx.globalAlpha = 1;
}

function tekenTafel(ctx, x, y) {
  lijn(ctx, [x - 34, y + 4, x - 30, y - 34], KLEUR.hout, 9);
  lijn(ctx, [x + 34, y + 4, x + 30, y - 34], KLEUR.hout, 9);
  vlak(ctx, [x - 58, y - 44, x + 58, y - 44, x + 56, y - 32, x - 56, y - 32], KLEUR.hout, INKT, 2.8);
  vlak(ctx, [x - 40, y - 45, x + 40, y - 45, x + 28, y - 24, x, y - 30, x - 28, y - 24], KLEUR.water, INKT, 2);
}

function tekenRondje(ctx, x, y, t) {
  ctx.save();
  ctx.setLineDash([11, 9]);
  ctx.lineDashOffset = -t * 18;
  ovaal(ctx, x, y + 6, 58, 16, 'rgba(229,169,63,.28)', KLEUR.mosterd, 0, 5);
  ctx.restore();
  fonkel(ctx, x - 62, y - 10 + Math.sin(t * 4) * 4, 8, KLEUR.mosterd);
  fonkel(ctx, x + 62, y - 14 + Math.cos(t * 4) * 4, 8, KLEUR.mosterd);
}

// ───────────────────────── Onder de grond ─────────────────────────

function tekenOnderAchter(ctx, B, cam, s) {
  verloop(ctx, B, '#2b2150', '#5f3d3a');
  tekenOnderZones(ctx, B, cam, s);
  const r = zaad(31);
  for (let i = 0; i < 64; i++) {
    const x = r() * 2400 - cam.x * 0.35;
    const y = 130 + r() * 440;
    const g = 18 + r() * 58;
    const soort = r();
    if (x < -100 || x > B + 100) continue;
    ovaal(ctx, x + 4, y - 4, g, g * 0.7, 'rgba(20,8,30,.25)');
    ovaal(ctx, x, y, g, g * 0.7, 'rgba(150,90,130,.34)', null);
    if (soort < 0.2) {
      gloed(ctx, x, y, 22, i % 2 ? '140,220,225' : '236,150,190', 0.5 + Math.sin(s.t * 2 + i) * 0.4);
      fonkel(ctx, x, y, 6, KLEUR.wit);
    } else if (soort < 0.32) {
      ctx.beginPath();
      for (let a = 0; a < 14; a += 0.4) ctx.lineTo(x + Math.cos(a) * a, y + Math.sin(a) * a);
      ctx.strokeStyle = 'rgba(240,215,185,.35)';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (soort < 0.4) {
      lijn(ctx, [x - 14, y, x + 14, y], 'rgba(240,215,185,.3)', 4);
      for (const k of [-10, -3, 4, 11]) lijn(ctx, [x + k - 3, y - 8, x + k, y, x + k - 3, y + 8], 'rgba(240,215,185,.3)', 2.5);
    }
  }
}

function tekenOnderGrond(ctx, B, cam, s) {
  const vloer = WERELDEN.onder.vloer;
  const zichtbaar = (x, marge = 230) => x > cam.x - marge && x < cam.x + B + marge;
  const links = Math.floor((cam.x - 40) / 20) * 20;
  const rechts = cam.x + B + 40;

  ctx.beginPath();
  ctx.moveTo(links, -700);
  for (let x = links; x <= rechts; x += 20) ctx.lineTo(x, 82 + Math.sin(x / 83) * 24 + Math.sin(x / 37) * 9);
  ctx.lineTo(rechts, -700);
  inkt(ctx, '#553028', INKT, 4);

  const r = zaad(5);
  for (let x = 90; x < 2600; x += 120 + r() * 120) {
    const l = 50 + r() * 100;
    const k = r() * 30 - 15;
    if (!zichtbaar(x, 80) || Math.abs(x - PLEK.schacht) < 120) continue;
    const punt = [x, 78, x + k, 78 + l * 0.5, x + k * 0.6 + Math.sin(s.t + x) * 3, 85 + l];
    lijn(ctx, punt, INKT, 9);
    lijn(ctx, punt, '#97684a', 5);
    lijn(ctx, [x + k * 0.9, 74 + l * 0.6, x + k * 0.9 + 18, 82 + l * 0.8], '#97684a', 3);
  }

  if (zichtbaar(PLEK.schacht)) {
    const x = PLEK.schacht;
    const straal = ctx.createLinearGradient(0, 0, 0, 620);
    straal.addColorStop(0, 'rgba(250,232,180,.75)');
    straal.addColorStop(1, 'rgba(250,232,180,.08)');
    ctx.beginPath();
    for (const [a, b] of [[-48, 0], [48, 0], [105, 625], [-105, 625]]) ctx.lineTo(x + a, b);
    ctx.fillStyle = straal;
    ctx.fill();
    ovaal(ctx, x, 30, 62, 46, '#bcdcd8', INKT, 0, 5);
    for (const k of [-24, 24]) {
      lijn(ctx, [x + k, 40, x + k, vloer(x)], INKT, 11);
      lijn(ctx, [x + k, 42, x + k, vloer(x) - 2], KLEUR.hout, 7);
    }
    for (let y = 80; y < vloer(x) - 10; y += 42) {
      lijn(ctx, [x - 24, y, x + 24, y + 1], INKT, 10);
      lijn(ctx, [x - 22, y, x + 22, y + 1], KLEUR.hout, 6);
    }
  }

  ctx.beginPath();
  ctx.moveTo(links, 760);
  for (let x = links; x <= rechts; x += 20) ctx.lineTo(x, vloer(x));
  ctx.lineTo(rechts, 760);
  const v = ctx.createLinearGradient(0, 600, 0, 720);
  v.addColorStop(0, '#946150');
  v.addColorStop(1, '#46272a');
  inkt(ctx, v, INKT, 3.5);
  for (let i = 0; i < 80; i++) {
    const x = (i * 131) % 2600;
    if (zichtbaar(x, 30)) ovaal(ctx, x, 648 + ((i * 47) % 62), 5 + (i % 4) * 3, 4 + (i % 3) * 2, 'rgba(215,160,150,.45)', null);
  }

  tekenOnderDecor(ctx, s, zichtbaar);

  // Meertje
  if (zichtbaar(1510, 260)) {
    ovaal(ctx, 1510, 660, 170, 38, '#3f7f98', INKT, 0, 3.4);
    gloed(ctx, 1510, 655, 190, '120,210,225', 0.3);
    lijn(ctx, [1400, 650, 1430, 642, 1462, 646], '#bfe6e8', 3);
    for (let i = 0; i < 3; i++) {
      const fx = 1510 + Math.sin(s.t * (0.7 + i * 0.2) + i * 2) * 105;
      const kant = Math.cos(s.t * (0.7 + i * 0.2) + i * 2) > 0 ? 1 : -1;
      tekenSpeelvis(ctx, fx, 652 + i * 11, s.t + i, kant, ['#e8934a', '#d9788f', '#efcb57'][i], 0.55);
    }
  }

  for (const [x, h, kl, gl] of [[1080, 60, '#8fd0d4', '140,215,225'], [1115, 96, '#b79ad2', '190,150,230'], [1152, 52, '#e3a0bb', '235,150,190'],
    [2530, 120, '#8fd0d4', '140,215,225'], [2565, 70, '#e3a0bb', '235,150,190'], [380, 46, '#b79ad2', '190,150,230']]) {
    if (!zichtbaar(x)) continue;
    const y = vloer(x) + 8;
    gloed(ctx, x, y - h * 0.5, h * 1.2, gl, 0.45 + Math.sin(s.t * 2 + x) * 0.2);
    vlak(ctx, [x - h * 0.22, y, x - h * 0.27, y - h * 0.68, x, y - h, x + h * 0.25, y - h * 0.66, x + h * 0.2, y], kl, INKT, 2.4);
    lijn(ctx, [x, y - h, x + 2, y - h * 0.55, x, y - 3], KLEUR.wit, 2);
    lijn(ctx, [x - h * 0.27, y - h * 0.68, x + 2, y - h * 0.58, x + h * 0.25, y - h * 0.66], INKT, 1.4);
  }

  for (const p of PADDENSTOELEN.onder) {
    if (!zichtbaar(p.x)) continue;
    const rgb = p.hoed === '#5aa7a0' ? '140,225,205' : p.hoed === '#9c80bd' ? '185,150,230' : '235,140,175';
    gloed(ctx, p.x, vloer(p.x) - 60 * p.s, 110 * p.s, rgb, 0.4 + (p.veer || 0) * 0.5);
    tekenPaddenstoel(ctx, p.x, vloer(p.x) + 7, p.s, p.hoed, p.veer || 0);
  }

  // Wormpjes die even komen kijken
  for (const x of [720, 1920]) {
    if (!zichtbaar(x)) continue;
    const op = 14 + Math.sin(s.t * 1.7 + x) * 6 + (s.wormBlij > 0 ? 12 : 0);
    const y = vloer(x) + 26;
    const kx = x + Math.sin(s.t * 3) * 7;
    lijn(ctx, [x, y, x - 6, y - op * 0.7, kx, y - op - 24], INKT, 19);
    lijn(ctx, [x, y, x - 6, y - op * 0.7, kx, y - op - 24], '#e39a98', 13);
    ogen(ctx, kx - 4, kx + 4, y - op - 27, 2.1, false);
    ovaal(ctx, x, y + 3, 17, 6, '#5f382f', INKT, 0, 2);
  }

  // Het slaapkamertje van Mol
  if (zichtbaar(PLEK.mol, 300)) {
    const x = PLEK.mol;
    const y = vloer(x);
    const slaapt = s.vriend.mol === 'slaapt';
    ovaal(ctx, x + 30, y + 14, 190, 24, '#b9637a', INKT, 0, 3);
    ovaal(ctx, x + 30, y + 14, 150, 17, null, '#e8c48a', 0, 3);
    gloed(ctx, x - 118, y - 118, 170, '250,200,120', 0.6 + Math.sin(s.t * 5) * 0.05);
    lijn(ctx, [x - 118, y + 2, x - 118, y - 100], KLEUR.hout, 7);
    vlak(ctx, [x - 146, y - 100, x - 90, y - 100, x - 103, y - 138, x - 133, y - 138], '#ecc065', INKT, 2.6);
    vlak(ctx, [x - 80, y - 78, x - 64, y - 76, x - 64, y + 2, x - 80, y + 2], KLEUR.hout, INKT, 2.4);
    vlak(ctx, [x + 70, y - 48, x + 86, y - 46, x + 86, y + 2, x + 70, y + 2], KLEUR.hout, INKT, 2.4);
    vlak(ctx, [x - 68, y - 28, x + 74, y - 28, x + 74, y - 8, x - 68, y - 8], KLEUR.hout, INKT, 2.4);
    ovaal(ctx, x - 40, y - 34, 30, 14, KLEUR.wit, INKT);
    if (slaapt) tekenMol(ctx, x - 6, y - 14, s.t, true, 0.95);
    else if (s.vriend.mol === 'wakker') tekenMol(ctx, x + 6, y - 24, s.t, false, 0.95, s.hoedjes);
    else if (s.vriend.mol === 'nacht') tekenMol(ctx, x - 6, y - 14, s.t, true, 0.95);
    const hoog = slaapt || s.vriend.mol === 'nacht' ? 58 : 30;
    vorm(ctx, [x - 32, y - 32, x + 2, y - hoog, x + 34, y - hoog + 2, x + 82, y - 28, x + 82, y - 8, x + 26, y - 4, x - 32, y - 8], KLEUR.water, INKT, 2.8, 0.8);
    for (let i = 0; i < 5; i++) ster(ctx, x - 10 + i * 20, y - 17 - (i % 2) * 8, 6, 0, KLEUR.papier, null);
    if (slaapt || s.vriend.mol === 'nacht') zzz(ctx, x + 24, y - 92, s.t);
  }
}

// ───────────────────────── In de lucht ─────────────────────────

function tekenLuchtAchter(ctx, B, cam, s) {
  const nacht = s.vriend.uil === 'slaapt' || s.dag > 2 ? 1 : 0;
  verloop(ctx, B, s.sneeuw ? '#4a5a8a' : nacht ? '#1d1b42' : '#3a3f7c', s.sneeuw ? '#c9d2e4' : '#b3a3d0');
  const v = ctx.createLinearGradient(0, 380, 0, HOOG);
  v.addColorStop(0, 'rgba(240,166,160,0)');
  v.addColorStop(1, s.sneeuw ? 'rgba(235,238,245,.8)' : 'rgba(245,196,160,.85)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 380, B, HOOG - 380);

  for (const st of STERRENHEMEL) {
    ctx.globalAlpha = 0.55 + Math.sin(s.t * 2.4 + st.f) * 0.45;
    fonkel(ctx, ((st.x * 1900 - cam.x * 0.12) % 1900 + 1900) % 1900, st.y * HOOG, st.r * 2.4, '#fbf0cc');
  }
  ctx.globalAlpha = 1;

  const vf = (s.t % 7) / 1.3;
  if (vf < 1) {
    const x = B * 0.75 - vf * 380;
    const y = 60 + vf * 170;
    ctx.globalAlpha = 1 - vf;
    lijn(ctx, [x, y, x + 55, y - 24, x + 110, y - 48], '#f8eab0', 4);
    ster(ctx, x, y, 11, s.t * 8);
    ctx.globalAlpha = 1;
  }

  tekenLuchtDecor(ctx, B, cam, s);
  if (!s.glijbaan) tekenRegenboog(ctx, 1250 - cam.x * 0.55, 790, 520, 26, s.boog, s.boog ? 0.95 : 0.72);

  for (let i = 0; i < 16; i++) {
    const schuif = cam.x * 0.35 + s.t * 6;
    const x = i * 190 - (schuif % 190) - 190;
    tekenWolk(ctx, x, 722 + Math.sin((i + Math.floor(schuif / 190)) * 2.1) * 18, 1.35, 'rgba(253,248,236,.6)', false, 0, null);
  }
}

function uilPlek(s) {
  if (s.uilZit) return PLEK.uilZit;
  return { x: 1480 + Math.sin(s.t * 0.35) * 330, y: 400 + Math.sin(s.t * 0.7) * 110 };
}

function tekenLuchtVoor(ctx, B, cam, s) {
  const zichtbaar = (x, marge = 250) => x > cam.x - marge && x < cam.x + B + marge;

  if (zichtbaar(1100)) {
    const y = 612 + Math.sin(s.t * 0.9) * 7;
    vlak(ctx, [1008, y, 1192, y, 1150, y + 46, 1104, y + 84, 1052, y + 42], KLEUR.aarde, INKT, 3);
    lijn(ctx, [1040, y + 20, 1064, y + 40, 1080, y + 30], INKT, 1.6);
    ovaal(ctx, 1100, y, 96, 17, s.sneeuw ? KLEUR.sneeuw : KLEUR.salie, INKT, 0, 3);
    loofboom(ctx, 1070, y - 8, 112, '#8d6249', s.sneeuw ? '#dfe8ee' : '#e3a0bb', 'rgba(56,38,63,.35)');
    tekenPaddenstoel(ctx, 1140, y - 4, 0.5, '#d9625a');
  }

  WOLKEN.forEach((w, i) => {
    if (!zichtbaar(w.x)) return;
    const blij = s.wolken[i] || 0;
    const y = w.y + Math.sin(s.t + i * 1.7) * 9;
    if (blij > 0) gloed(ctx, w.x, y, 130 * w.s, '244,190,220', Math.min(1, blij));
    tekenWolk(ctx, w.x, y, w.s * (1 + Math.min(blij, 1) * 0.08), blij > 0 ? '#f8dfe8' : KLEUR.wit, w.gezicht || blij > 0, s.t + i);
  });

  // Takje voor Uil als die stil zit
  if (s.uilZit && s.vriend.uil !== 'weg' && zichtbaar(PLEK.uilZit.x)) {
    const u = PLEK.uilZit;
    tekenWolk(ctx, u.x, u.y + 30, 0.95, '#e9e2f2', false, s.t);
    lijn(ctx, [u.x - 70, u.y + 8, u.x, u.y + 2, u.x + 72, u.y - 6], INKT, 12);
    lijn(ctx, [u.x - 68, u.y + 8, u.x, u.y + 2, u.x + 70, u.y - 6], KLEUR.hout, 7);
  }

  const m = PLEK.maan;
  if (zichtbaar(m.x)) tekenMaan(ctx, m.x, m.y + Math.sin(s.t * 0.8) * 8, m.r, s.t, s.vriend.maan === 'slaapt', s.maanKroon);

  if (zichtbaar(PLEK.luchtBallon)) tekenBallon(ctx, PLEK.luchtBallon, 712, s.t);

  const uil = uilPlek(s);
  if (s.vriend.uil !== 'weg' && zichtbaar(uil.x)) {
    tekenUil(ctx, uil.x, uil.y, s.t, { vliegt: !s.uilZit, slaapt: s.vriend.uil === 'slaapt', muts: s.uilMuts, schaal: 0.95 });
  }
}

// ───────────────────────── Onder water ─────────────────────────

function tekenWier(ctx, x, y, h, kleur, t, wild = 0) {
  for (let i = -2; i <= 2; i++) {
    const hoog = h * (1 - Math.abs(i) * 0.18);
    const zwaai = Math.sin(t * (1.4 + wild * 5) + x + i) * (10 + wild * 14);
    const p = [x + i * 13, y, x + i * 17 - zwaai * 0.5, y - hoog * 0.35, x + i * 19 + zwaai * 0.7, y - hoog * 0.68, x + i * 22 - zwaai, y - hoog];
    lijn(ctx, p, INKT, 14);
    lijn(ctx, p, kleur, 9);
  }
}

function tekenWaterAchter(ctx, B, cam, s) {
  verloop(ctx, B, '#7dbcb8', '#1f3f5c', 80, HOOG);
  // Lichtbundels
  for (let i = 0; i < 8; i++) {
    const x = ((i * 330 - cam.x * 0.3 + Math.sin(s.t * 0.4 + i) * 40) % (B + 400) + B + 400) % (B + 400) - 200;
    ctx.beginPath();
    for (const [a, b] of [[0, 100], [60, 100], [190, HOOG], [40, HOOG]]) ctx.lineTo(x + a, b);
    ctx.fillStyle = 'rgba(232,248,220,.09)';
    ctx.fill();
  }
  // Verre rotsen en planten
  const r = zaad(17);
  for (let i = 0; i < 30; i++) {
    const x = r() * 1900 - cam.x * 0.35 - 60;
    const h = 60 + r() * 190;
    if (x < -120 || x > B + 120) continue;
    if (i % 2) ovaal(ctx, x, 690, h * 0.7, h * 0.6, 'rgba(32,70,86,.55)');
    else {
      const zw = Math.sin(s.t + i) * 12;
      lijn(ctx, [x, 700, x - 14 + zw, 700 - h * 0.5, x + 10 - zw, 700 - h], 'rgba(36,86,88,.6)', 16);
    }
  }
}

function tekenWaterGrond(ctx, B, cam, s) {
  const vloer = WERELDEN.water.vloer;
  const zichtbaar = (x, marge = 200) => x > cam.x - marge && x < cam.x + B + marge;
  const links = Math.floor((cam.x - 40) / 20) * 20;
  // Het wateroppervlak, met de lucht erboven.
  ctx.beginPath();
  ctx.moveTo(links, -700);
  for (let x = links; x <= cam.x + B + 40; x += 20) ctx.lineTo(x, 100 + Math.sin(x / 45 + s.t * 2) * 7);
  ctx.lineTo(cam.x + B + 40, -700);
  ctx.fillStyle = nachtSterkte(s.dag) > 0.5 ? '#332b57' : '#d5ecea';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(links, 760);
  for (let x = links; x <= cam.x + B + 40; x += 20) ctx.lineTo(x, vloer(x));
  ctx.lineTo(cam.x + B + 40, 760);
  inkt(ctx, '#d5bb8c', INKT, 3.5);
  for (let i = 0; i < 70; i++) {
    const x = (i * 139) % 2400;
    if (zichtbaar(x, 20)) ovaal(ctx, x, 690 + ((i * 29) % 30), 4 + (i % 3) * 2, 3 + (i % 2) * 2, '#b99a72', null);
  }
  tekenWaterDecor(ctx, s, zichtbaar);
  for (const [x, h, kl] of [[180, 130, '#6f9a63'], [620, 190, '#4f8a78'], [1050, 110, '#8aa65f'], [1500, 170, '#6f9a63'], [1920, 120, '#4f8a78'], [2330, 200, '#8aa65f']]) {
    if (zichtbaar(x)) tekenWier(ctx, x, vloer(x) + 8, h, kl, s.t);
  }
  // Schelpen, steen en schatkist
  for (const [x, kl] of [[480, KLEUR.blos], [1380, KLEUR.papier], [2040, KLEUR.blos]]) {
    if (!zichtbaar(x)) continue;
    const y = vloer(x) + 6;
    vorm(ctx, [x - 30, y, x - 27, y - 18, x - 12, y - 30, x + 2, y - 33, x + 18, y - 27, x + 30, y - 14, x + 30, y], kl, INKT, 2.6, 0.6);
    for (const k of [-18, -6, 6, 18]) lijn(ctx, [x, y - 2, x + k, y - 24 + Math.abs(k) * 0.4], INKT, 1.4);
  }
  if (zichtbaar(960)) {
    const x = 960;
    const y = vloer(x) + 6;
    gloed(ctx, x, y - 36, 70, '250,220,120', 0.55 + Math.sin(s.t * 2) * 0.2);
    vlak(ctx, [x - 36, y - 30, x + 36, y - 30, x + 33, y + 2, x - 33, y + 2], KLEUR.hout, INKT, 2.8);
    vorm(ctx, [x - 38, y - 32, x - 30, y - 52, x, y - 58, x + 30, y - 52, x + 38, y - 32, x, y - 36], '#8d5a3c', INKT, 2.8, 0.4);
    vlak(ctx, [x - 7, y - 36, x + 7, y - 36, x + 7, y - 20, x - 7, y - 20], KLEUR.mosterd, INKT, 2);
  }
  // Vissen die rondzwemmen
  for (let i = 0; i < 7; i++) {
    const snel = 0.12 + (i % 3) * 0.05;
    const x = 1200 + Math.sin(s.t * snel + i * 1.9) * 1100;
    if (!zichtbaar(x)) continue;
    const richting = Math.cos(s.t * snel + i * 1.9) > 0 ? 1 : -1;
    tekenSpeelvis(ctx, x, 250 + ((i * 89) % 320) + Math.sin(s.t + i) * 20, s.t + i, richting,
      ['#e8934a', '#d9788f', '#efcb57', '#9c80bd', '#85ac6b'][i % 5], 0.7 + (i % 3) * 0.18);
  }
}
