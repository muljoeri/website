'use strict';
// De tekenstijl: zachte kleurvlakken die in elkaar overlopen, zonder zwarte
// lijnen eromheen. De randen trillen een beetje (alsof elk plaatje opnieuw
// geknipt wordt) en er ligt een fijne korrel over alles heen.

const TAU = Math.PI * 2;
const INKT = '#4b3358';   // zachte pruimkleur voor oogjes en mondjes, geen zwart
const ZOOM = 'rgba(150,112,190,.34)';   // lila schaduwrandje om heel lichte vlakken
const HAND = "'Shantell Sans', 'Comic Sans MS', ui-rounded, cursive";

const KLEUR = {
  papier: '#f8ecd4', wit: '#fdf8ec', roze: '#e8869c', rozeDiep: '#c4567a', blos: '#f3b4ae',
  koraal: '#e06d57', mosterd: '#e5a93f', boter: '#f4d476', salie: '#98b684', mos: '#679066',
  bos: '#3f6b5b', petrol: '#2f6b73', water: '#5f9ea4', lucht: '#a8d0c9', lavendel: '#9c88c0',
  pruim: '#5b3f6e', nacht: '#29264c', aarde: '#7d5146', aardeDiep: '#4b2f37', hout: '#a9724f', sneeuw: '#eef1f4',
};

const klem = (v, a, b) => Math.max(a, Math.min(b, v));
const glad = (a, b, v) => { const f = klem((v - a) / (b - a), 0, 1); return f * f * (3 - 2 * f); };
const meng = (a, b, f) => a + (b - a) * f;

const mengKluis = new Map();
function mengKleur(a, b, f) {
  if (f <= 0) return a;
  if (f >= 1) return b;
  const sleutel = a + b + (f * 64 | 0);
  let uit = mengKluis.get(sleutel);
  if (!uit) {
    const p = (h, i) => parseInt(h.slice(i, i + 2), 16);
    const g = (f * 64 | 0) / 64;
    uit = '#' + [1, 3, 5].map((i) => Math.round(meng(p(a, i), p(b, i), g)).toString(16).padStart(2, '0')).join('');
    if (mengKluis.size > 3000) mengKluis.clear();
    mengKluis.set(sleutel, uit);
  }
  return uit;
}

// Vaste "toevalsgetallen", zodat de wereld er elke keer hetzelfde uitziet.
function zaad(n) {
  return () => {
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Het trillen van de lijnen ──
// Drie tekeningetjes die elkaar afwisselen. Achtergronden staan stil (kader 0).
let kader = 0;
const zetKader = (n) => { kader = n; };

function ruisje(z, i) {
  let h = (z + i * 7919 + kader * 104729) | 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1;
}

// Het zaad hangt af van vorm en kleur, niet van de plek: zo flikkert iets dat
// beweegt niet.
function vormZaad(a, b, kleur) {
  let h = (Math.round(a * 3) * 31 + Math.round(b * 3) * 131) | 0;
  if (typeof kleur === 'string') h = (h + kleur.charCodeAt(1) * 977 + kleur.charCodeAt(kleur.length - 2) * 37) | 0;
  return h;
}

const isHex = (k) => typeof k === 'string' && k.length === 7 && k[0] === '#';

// Licht van linksboven: een vlak loopt zacht van warm licht naar iets paars.
function verf(ctx, kleur, x0, y0, x1, y1) {
  if (!isHex(kleur) || (x1 - x0 < 26 && y1 - y0 < 26)) return kleur;
  const g = ctx.createLinearGradient(x0, y0, x0 + (x1 - x0) * 0.4, y1);
  g.addColorStop(0, mengKleur(kleur, '#fff1d6', 0.26));
  g.addColorStop(0.55, kleur);
  g.addColorStop(1, mengKleur(kleur, '#8a3f9a', 0.19));
  return g;
}

function inkt(ctx, vul, rand, dikte, vak) {
  if (vul) {
    ctx.fillStyle = vak ? verf(ctx, vul, vak[0], vak[1], vak[2], vak[3]) : vul;
    ctx.fill();
    // Geen donkere lijnen om vlakken. Alleen wit krijgt een lila zoompje.
    if (rand === INKT) {
      if ((vul !== KLEUR.wit && vul !== KLEUR.sneeuw) || !vak || vak[2] - vak[0] < 13) return;
      rand = ZOOM;
      dikte = 2.2;
    }
  }
  if (rand) {
    ctx.strokeStyle = rand;
    ctx.lineWidth = dikte;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

// De rechthoek om een rij punten [x, y, x, y, ...].
function omtrek(p) {
  let x0 = p[0], y0 = p[1], x1 = p[0], y1 = p[1];
  for (let i = 2; i < p.length; i += 2) {
    if (p[i] < x0) x0 = p[i]; else if (p[i] > x1) x1 = p[i];
    if (p[i + 1] < y0) y0 = p[i + 1]; else if (p[i + 1] > y1) y1 = p[i + 1];
  }
  return [x0, y0, x1, y1];
}

// Vloeiende gesloten vorm door punten [x, y, x, y, ...].
function padRond(ctx, p) {
  const n = p.length;
  ctx.beginPath();
  ctx.moveTo((p[n - 2] + p[0]) / 2, (p[n - 1] + p[1]) / 2);
  for (let i = 0; i < n; i += 2) {
    ctx.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[(i + 2) % n]) / 2, (p[i + 1] + p[(i + 3) % n]) / 2);
  }
  ctx.closePath();
}

function ovaal(ctx, x, y, rx, ry, vul, rand, hoek = 0, dikte = 2.4) {
  if (rx <= 0 || ry <= 0) return;
  const r = (rx + ry) / 2;
  const n = r < 6 ? 7 : r < 20 ? 11 : r < 55 ? 16 : 26;
  const amp = Math.min(1.5, 0.15 + r * 0.024);
  const z = vormZaad(rx, ry, vul);
  const ruim = 2 / (1 + Math.cos(Math.PI / n));
  const c = Math.cos(hoek);
  const s = Math.sin(hoek);
  const p = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const k = ruisje(z, i) * amp;
    const px = Math.cos(a) * (rx + k) * ruim;
    const py = Math.sin(a) * (ry + k) * ruim;
    p.push(x + px * c - py * s, y + px * s + py * c);
  }
  padRond(ctx, p);
  const half = Math.max(rx, ry);
  const hy = hoek ? half : ry;
  const hx = hoek ? half : rx;
  inkt(ctx, vul, rand, dikte, [x - hx, y - hy, x + hx, y + hy]);
}

// Vrije vorm met ronde hoeken, met een beetje trilling op elk punt.
function vorm(ctx, punten, vul, rand, dikte = 2.4, amp = 1.1) {
  const z = vormZaad(punten.length, punten[2] - punten[0], vul);
  padRond(ctx, punten.map((v, i) => v + ruisje(z, i) * amp));
  inkt(ctx, vul, rand, dikte, omtrek(punten));
}

// Vorm met scherpe hoeken en zijden die niet helemaal recht zijn.
function vlak(ctx, punten, vul, rand, dikte = 2.4) {
  const n = punten.length;
  const z = vormZaad(n, punten[2] - punten[0], vul);
  const px = (i) => punten[i % n] + ruisje(z, i % n) * 1.1;
  const py = (i) => punten[(i + 1) % n] + ruisje(z, (i % n) + 1) * 1.1;
  ctx.beginPath();
  ctx.moveTo(px(0), py(0));
  for (let i = 0; i < n; i += 2) {
    const mx = (px(i) + px(i + 2)) / 2 + ruisje(z, i + 50) * 1.3;
    const my = (py(i) + py(i + 2)) / 2 + ruisje(z, i + 51) * 1.3;
    ctx.quadraticCurveTo(mx, my, px(i + 2), py(i + 2));
  }
  ctx.closePath();
  inkt(ctx, vul, rand, dikte, omtrek(punten));
}

function lijn(ctx, punten, kleur, dikte) {
  if (kleur === INKT) {
    if (dikte >= 6) return;                 // dat was een donkere rand onder een gekleurde lijn
    kleur = 'rgba(75,51,88,.66)';
  }
  const z = vormZaad(punten.length, dikte, kleur);
  ctx.beginPath();
  ctx.moveTo(punten[0], punten[1]);
  for (let i = 2; i < punten.length; i += 2) {
    const mx = (punten[i - 2] + punten[i]) / 2 + ruisje(z, i) * 1.2;
    const my = (punten[i - 1] + punten[i + 1]) / 2 + ruisje(z, i + 1) * 1.2;
    ctx.quadraticCurveTo(mx, my, punten[i], punten[i + 1]);
  }
  ctx.strokeStyle = kleur;
  ctx.lineWidth = dikte;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// Een zachte schaduwvlek.
function arceer(ctx, x, y, rx, ry) {
  gloed(ctx, x, y, Math.max(rx, ry) * 1.15, '110,55,135', 0.2);
}

// Zachte lichtgloed. Elke kleur wordt één keer voorgetekend en daarna hergebruikt.
const gloedKaartjes = new Map();
function gloed(ctx, x, y, straal, rgb, sterkte = 1) {
  let kaart = gloedKaartjes.get(rgb);
  if (!kaart) {
    kaart = document.createElement('canvas');
    kaart.width = kaart.height = 128;
    const g = kaart.getContext('2d');
    const v = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    v.addColorStop(0, `rgba(${rgb},1)`);
    v.addColorStop(0.4, `rgba(${rgb},.4)`);
    v.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = v;
    g.fillRect(0, 0, 128, 128);
    gloedKaartjes.set(rgb, kaart);
  }
  const oud = ctx.globalAlpha;
  ctx.globalAlpha = oud * klem(sterkte, 0, 1);
  ctx.drawImage(kaart, x - straal, y - straal, straal * 2, straal * 2);
  ctx.globalAlpha = oud;
}

// Vierpuntige fonkel.
function fonkel(ctx, x, y, r, kleur, hoek = 0) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const s = i % 2 ? r * 0.26 : r;
    const a = (i / 8) * TAU + hoek;
    ctx.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s);
  }
  ctx.closePath();
  ctx.fillStyle = kleur;
  ctx.fill();
}

function ster(ctx, x, y, r, hoek = 0, kleur = KLEUR.boter, rand = INKT) {
  const p = [];
  for (let i = 0; i < 10; i++) {
    const s = i % 2 ? r * 0.52 : r;
    const a = (i / 10) * TAU - Math.PI / 2 + hoek;
    p.push(x + Math.cos(a) * s, y + Math.sin(a) * s);
  }
  vlak(ctx, p, kleur, rand, Math.max(1.6, r * 0.12));
}

function hart(ctx, x, y, r, kleur, rand) {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.85);
  ctx.bezierCurveTo(x - r * 1.5, y - r * 0.2, x - r * 0.6, y - r * 1.2, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r * 0.6, y - r * 1.2, x + r * 1.5, y - r * 0.2, x, y + r * 0.85);
  inkt(ctx, kleur, rand, 1.8);
}

function tekst(ctx, woorden, x, y, maat, kleur = KLEUR.wit, rand = INKT) {
  ctx.font = `700 ${maat}px ${HAND}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (rand) {
    ctx.lineWidth = maat * 0.18;
    ctx.strokeStyle = rand === INKT ? '#8d5aa8' : rand;
    ctx.strokeText(woorden, x, y);
  }
  ctx.fillStyle = kleur;
  ctx.fillText(woorden, x, y);
  ctx.textBaseline = 'alphabetic';
}

// Papierkorrel: één keer gemaakt, daarna als laag over het hele scherm gelegd.
function maakKorrel() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const beeld = g.createImageData(256, 256);
  const r = zaad(99);
  for (let i = 0; i < beeld.data.length; i += 4) {
    const v = 255 - r() * r() * 36;
    beeld.data[i] = v;
    beeld.data[i + 1] = v - 3;
    beeld.data[i + 2] = v - 9;
    beeld.data[i + 3] = 255;
  }
  g.putImageData(beeld, 0, 0);
  return c.toDataURL();
}
