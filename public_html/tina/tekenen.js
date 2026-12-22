'use strict';
// Alle figuren en voorwerpen worden hier met de hand op het canvas getekend,
// zodat het spel geen plaatjes nodig heeft en op elk scherm scherp blijft.

const TAU = Math.PI * 2;

function ovaal(ctx, x, y, rx, ry, kleur, rand, hoek = 0, dikte = 2) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, hoek, 0, TAU);
  if (kleur) { ctx.fillStyle = kleur; ctx.fill(); }
  if (rand) { ctx.strokeStyle = rand; ctx.lineWidth = dikte; ctx.stroke(); }
}

function lijn(ctx, punten, kleur, dikte) {
  ctx.beginPath();
  ctx.moveTo(punten[0], punten[1]);
  for (let i = 2; i < punten.length; i += 2) ctx.lineTo(punten[i], punten[i + 1]);
  ctx.strokeStyle = kleur;
  ctx.lineWidth = dikte;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function vlak(ctx, punten, kleur) {
  ctx.beginPath();
  ctx.moveTo(punten[0], punten[1]);
  for (let i = 2; i < punten.length; i += 2) ctx.lineTo(punten[i], punten[i + 1]);
  ctx.closePath();
  ctx.fillStyle = kleur;
  ctx.fill();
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
    v.addColorStop(0.35, `rgba(${rgb},.45)`);
    v.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = v;
    g.fillRect(0, 0, 128, 128);
    gloedKaartjes.set(rgb, kaart);
  }
  const oud = ctx.globalAlpha;
  ctx.globalAlpha = oud * sterkte;
  ctx.drawImage(kaart, x - straal, y - straal, straal * 2, straal * 2);
  ctx.globalAlpha = oud;
}

// Vierpuntige fonkel.
function fonkel(ctx, x, y, r, kleur, hoek = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(hoek);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const s = i % 2 ? r * 0.28 : r;
    const a = (i / 8) * TAU;
    ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s);
  }
  ctx.closePath();
  ctx.fillStyle = kleur;
  ctx.fill();
  ctx.restore();
}

function ster(ctx, x, y, r, hoek = 0, kleur = '#ffe066', rand = '#f2a93b') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(hoek);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const s = i % 2 ? r * 0.5 : r;
    const a = (i / 10) * TAU - Math.PI / 2;
    ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s);
  }
  ctx.closePath();
  ctx.fillStyle = kleur;
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1.5, r * 0.14);
  ctx.strokeStyle = rand;
  ctx.stroke();
  ctx.restore();
}

function hart(ctx, x, y, r, kleur) {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.8);
  ctx.bezierCurveTo(x - r * 1.5, y - r * 0.2, x - r * 0.6, y - r * 1.2, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r * 0.6, y - r * 1.2, x + r * 1.5, y - r * 0.2, x, y + r * 0.8);
  ctx.fillStyle = kleur;
  ctx.fill();
}

// ───────────────────────── Tina ─────────────────────────

function tekenOor(ctx, x, hoek, binnen = true) {
  ctx.save();
  ctx.translate(x, -108);
  ctx.rotate(hoek);
  ovaal(ctx, 0, -27, 10, 31, '#fffaf6', '#b9a7c9');
  if (binnen) ovaal(ctx, 0, -27, 4.8, 22, '#ffb3cf');
  ctx.restore();
}

function tekenTutuLaag(ctx, y, breedte, hoogte, kleur, t, fase) {
  ctx.beginPath();
  const n = 11;
  ctx.moveTo(-breedte * 0.38, y - hoogte);
  ctx.lineTo(-breedte, y + Math.sin(t * 3 + fase) * 1.5);
  for (let i = 1; i <= n; i++) {
    const x = -breedte + (2 * breedte * i) / n;
    const mx = x - breedte / n;
    ctx.quadraticCurveTo(mx, y + 9 + Math.sin(t * 4 + i + fase) * 1.6, x, y + Math.sin(i * 0.5) * 1.5);
  }
  ctx.lineTo(breedte * 0.38, y - hoogte);
  ctx.closePath();
  ctx.fillStyle = kleur;
  ctx.fill();
}

function tekenBeen(ctx, punten, schoen, voetHoek = 0) {
  lijn(ctx, punten, '#b9a7c9', 11);
  lijn(ctx, punten, '#fffaf6', 8);
  const vx = punten[punten.length - 2];
  const vy = punten[punten.length - 1];
  if (schoen) {
    // Linten kruisen om het been.
    const kx = punten[punten.length - 4];
    const ky = punten[punten.length - 3];
    const p = (f) => [vx + (kx - vx) * f, vy + (ky - vy) * f];
    const [ax, ay] = p(0.18);
    const [bx, by] = p(0.62);
    lijn(ctx, [ax - 5, ay, bx + 5, by], '#ff5c9d', 2);
    lijn(ctx, [ax + 5, ay, bx - 5, by], '#ff5c9d', 2);
    ovaal(ctx, vx + 2, vy, 9.5, 5.6, '#ff6fae', '#d9407f', voetHoek, 1.5);
  } else {
    ovaal(ctx, vx + 2, vy, 9, 5.4, '#fffaf6', '#b9a7c9', voetHoek, 1.5);
  }
}

/**
 * Tina Balarina. (x, y) is de plek van haar voeten.
 * o: richting, t, loop (loopfase), lucht, draai (0..1 of null), schoenen,
 *    kroon, vleugels, zwaai (oren), schaal
 */
function tekenTina(ctx, x, y, o) {
  const t = o.t || 0;
  const draait = o.draai != null;
  const s = o.schaal || 1;
  let breed = o.richting || 1;
  if (draait) {
    const c = Math.cos(o.draai * TAU * 2);
    breed *= (c < 0 ? -1 : 1) * Math.max(0.3, Math.abs(c));
  }
  const loopt = !!o.loop && !o.lucht && !draait;
  const wip = loopt ? -Math.abs(Math.sin(o.loop)) * 6 : draait ? -6 : Math.sin(t * 2.2) * 1.2;

  ctx.save();
  ctx.translate(x, y + wip * s);
  ctx.scale(s * breed, s);

  if (o.vleugels) {
    const slag = 0.75 + Math.sin(t * 9) * 0.25;
    for (const kant of [-1, 1]) {
      ctx.save();
      ctx.translate(kant * 8, -56);
      ctx.scale(kant * slag, 1);
      ovaal(ctx, 30, -18, 34, 20, 'rgba(196,232,255,.62)', 'rgba(255,255,255,.95)', -0.5);
      ovaal(ctx, 22, 12, 23, 14, 'rgba(255,207,238,.62)', 'rgba(255,255,255,.95)', 0.45);
      ctx.restore();
    }
  }

  // Pluimstaartje
  ovaal(ctx, -22, -36, 11, 11, '#ffffff', '#b9a7c9');

  // Benen
  if (draait) {
    tekenBeen(ctx, [-8, -36, -28, -22, -9, -15], o.schoenen, 0.6);
    tekenBeen(ctx, [5, -36, 4, -18, 2, -2 - wip], o.schoenen, 1.2);
  } else if (o.lucht) {
    tekenBeen(ctx, [-8, -36, -17, -21, -20, -9], o.schoenen, 0.5);
    tekenBeen(ctx, [7, -36, 17, -23, 23, -11], o.schoenen, -0.3);
  } else {
    const a = loopt ? Math.sin(o.loop) : 0;
    const b = loopt ? Math.cos(o.loop) : 0;
    tekenBeen(ctx, [-7, -36, -8 + a * 7, -20, -9 + a * 13, -5 - Math.max(0, b) * 7 - wip], o.schoenen);
    tekenBeen(ctx, [7, -36, 8 - a * 7, -20, 9 - a * 13, -5 - Math.max(0, -b) * 7 - wip], o.schoenen);
  }

  const tutuBreed = draait ? 50 : o.lucht ? 43 : 37;
  tekenTutuLaag(ctx, -35, tutuBreed, 15, 'rgba(255,150,196,.95)', t, 0);

  // Lijfje
  ctx.beginPath();
  ctx.moveTo(-13, -63);
  ctx.quadraticCurveTo(2, -68, 15, -63);
  ctx.quadraticCurveTo(12, -50, 17, -36);
  ctx.quadraticCurveTo(0, -30, -16, -36);
  ctx.quadraticCurveTo(-11, -50, -13, -63);
  ctx.fillStyle = '#ff6fae';
  ctx.fill();
  ctx.strokeStyle = '#d9407f';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  tekenTutuLaag(ctx, -39, tutuBreed * 0.86, 8, 'rgba(255,190,218,.93)', t, 2);
  tekenTutuLaag(ctx, -43, tutuBreed * 0.66, 5, 'rgba(255,226,239,.9)', t, 4);
  lijn(ctx, [-13, -45, 14, -45], '#d9407f', 3.5);
  fonkel(ctx, -18, -34, 3.5 + Math.sin(t * 5) * 1.5, '#ffffff');
  fonkel(ctx, 21, -37, 3.5 + Math.cos(t * 4) * 1.5, '#ffffff');

  // Armen
  const arm = (kant, hx, hy, bx, by) => {
    for (const [kleur, dik] of [['#b9a7c9', 10], ['#fffaf6', 7]]) {
      ctx.beginPath();
      ctx.moveTo(kant * 11 + 1, -58);
      ctx.quadraticCurveTo(bx, by, hx, hy);
      ctx.strokeStyle = kleur;
      ctx.lineWidth = dik;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  };
  if (draait) { arm(-1, -40, -98, -40, -62); arm(1, 44, -98, 44, -62); }
  else if (o.lucht) { arm(-1, -37, -68, -24, -52); arm(1, 40, -68, 28, -52); }
  else {
    const a = loopt ? Math.sin(o.loop) * 9 : Math.sin(t * 2.2) * 2;
    arm(-1, -26 + a, -41, -27, -54);
    arm(1, 29 + a, -41, 30, -54);
  }

  // Oren achter het hoofd
  const zwaai = (o.zwaai || 0) + Math.sin(t * 2) * 0.04;
  tekenOor(ctx, -9, -0.24 - zwaai);
  tekenOor(ctx, 13, 0.18 - zwaai * 1.3);

  // Hoofd
  ovaal(ctx, 2, -87, 28, 26, '#fffaf6', '#b9a7c9');

  // Ogen
  const knippert = !draait && t % 3.4 < 0.13;
  for (const ox of [-6, 15]) {
    if (draait) {
      ctx.beginPath();
      ctx.arc(ox, -89, 5, Math.PI * 1.1, Math.PI * 1.9);
      ctx.strokeStyle = '#3a2440';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else if (knippert) {
      lijn(ctx, [ox - 4, -91, ox + 4, -91], '#3a2440', 2.4);
    } else {
      ovaal(ctx, ox, -91, 4.6, 6, '#3a2440');
      ovaal(ctx, ox + 1.6, -93.6, 1.9, 2.2, '#ffffff');
      ovaal(ctx, ox - 1.6, -88.5, 1, 1, '#ffffff');
      lijn(ctx, [ox + 3.5, -96, ox + 7, -99], '#3a2440', 1.6);
    }
  }
  ovaal(ctx, -13, -79, 6, 4, 'rgba(255,120,160,.42)');
  ovaal(ctx, 21, -79, 6, 4, 'rgba(255,120,160,.42)');
  vlak(ctx, [1, -83, 10, -83, 5.5, -77.5], '#ff6f9c');
  ctx.beginPath();
  ctx.moveTo(-1, -74);
  ctx.quadraticCurveTo(2.5, -71, 5.5, -76);
  ctx.quadraticCurveTo(8.5, -71, 12, -74);
  ctx.strokeStyle = '#8c5a78';
  ctx.lineWidth = 1.7;
  ctx.stroke();
  for (const dy of [-80, -75]) {
    lijn(ctx, [-13, dy, -27, dy - 2 + (dy + 75) * -0.5], '#b9a7c9', 1.2);
    lijn(ctx, [22, dy, 36, dy - 2 + (dy + 75) * -0.5], '#b9a7c9', 1.2);
  }

  // Bloemetje bij haar oor
  tekenBloempje(ctx, -17, -108, 6.5, '#c9a0ff');

  if (o.kroon) tekenKroon(ctx, 3, -112, 0.82);

  ctx.restore();
}

function tekenBloempje(ctx, x, y, r, kleur, hart_ = '#ffe066') {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU - Math.PI / 2;
    ovaal(ctx, x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, r * 0.62, r * 0.62, kleur);
  }
  ovaal(ctx, x, y, r * 0.5, r * 0.5, hart_);
}

// ─────────────────────── Haar spulletjes ───────────────────────

function tekenKroon(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-17, 4);
  ctx.lineTo(-19, -15);
  ctx.lineTo(-8, -6);
  ctx.lineTo(0, -21);
  ctx.lineTo(8, -6);
  ctx.lineTo(19, -15);
  ctx.lineTo(17, 4);
  ctx.quadraticCurveTo(0, 9, -17, 4);
  ctx.closePath();
  ctx.fillStyle = '#ffd23f';
  ctx.fill();
  ctx.strokeStyle = '#d98e04';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ovaal(ctx, -19, -16, 3, 3, '#ff6fae');
  ovaal(ctx, 0, -22, 3.5, 3.5, '#6fd6ff');
  ovaal(ctx, 19, -16, 3, 3, '#ff6fae');
  ovaal(ctx, 0, -2, 4, 4.5, '#ff4f93');
  ctx.restore();
}

function tekenSchoentjes(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  for (const [dx, hoek] of [[-9, -0.35], [11, 0.3]]) {
    ctx.save();
    ctx.translate(dx, 3);
    ctx.rotate(hoek);
    lijn(ctx, [-5, -3, -9, -15, -2, -20], '#ff5c9d', 2.6);
    lijn(ctx, [4, -3, 10, -13, 5, -21], '#ff5c9d', 2.6);
    ovaal(ctx, 0, 3, 9, 14, '#ff6fae', '#d9407f');
    ovaal(ctx, 0, -1, 4.5, 6.5, '#ffd0e3');
    ctx.restore();
  }
  ctx.restore();
}

function tekenNootje(ctx, x, y, s, kleur) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ovaal(ctx, -4, 6, 5.5, 4.2, kleur, null, -0.35);
  lijn(ctx, [1, 5, 1, -11, 8, -6], kleur, 2.6);
  ctx.restore();
}

function tekenMuziekdoos(ctx, x, y, s = 1, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  vlak(ctx, [-18, -4, -15, -18, 15, -18, 18, -4], '#b57bee');
  vlak(ctx, [-13, -7, -11, -15, 11, -15, 13, -7], '#e9d4ff');
  ctx.fillStyle = '#8f52d6';
  ctx.fillRect(-18, -4, 36, 20);
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-18, -4, 36, 20);
  hart(ctx, 0, 6, 5.5, '#ffd23f');
  // Danseresje op het doosje
  const w = Math.cos(t * 3) * 4;
  lijn(ctx, [0, -9, 0, -17], '#fff', 2);
  vlak(ctx, [-6 - w * 0.4, -16, 6 + w * 0.4, -16, 0, -22], '#ff9ac6');
  ovaal(ctx, 0, -25, 3.5, 3.5, '#fff');
  tekenNootje(ctx, 22, -20 + Math.sin(t * 4) * 3, 0.8, '#ffd23f');
  ctx.restore();
}

function tekenSpul(ctx, soort, x, y, s, t) {
  if (soort === 'doos') tekenMuziekdoos(ctx, x, y, s, t);
  else if (soort === 'schoen') tekenSchoentjes(ctx, x, y, s);
  else tekenKroon(ctx, x, y + 6 * s, s);
}

function tekenWortel(ctx, x, y, s = 1, hoek = 0.5) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(hoek);
  ctx.scale(s, s);
  for (const a of [-0.45, 0, 0.45]) ovaal(ctx, Math.sin(a) * 12, -17 - Math.cos(a) * 3, 3.6, 10, '#5fc45a', null, a);
  ctx.beginPath();
  ctx.moveTo(-10, -10);
  ctx.quadraticCurveTo(0, -17, 10, -10);
  ctx.quadraticCurveTo(6, 8, 0, 21);
  ctx.quadraticCurveTo(-6, 8, -10, -10);
  ctx.fillStyle = '#ff8a2b';
  ctx.fill();
  ctx.strokeStyle = '#d9640c';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  lijn(ctx, [-6, -5, -1, -4], '#d9640c', 1.6);
  lijn(ctx, [6, 1, 2, 2], '#d9640c', 1.6);
  ctx.restore();
}

// ───────────────────────── Vriendjes ─────────────────────────

function gezichtOgen(ctx, x1, x2, y, r, slaapt, kleur = '#2b1c2f') {
  for (const x of [x1, x2]) {
    if (slaapt) {
      ctx.beginPath();
      ctx.arc(x, y - r * 0.4, r, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.strokeStyle = kleur;
      ctx.lineWidth = Math.max(2, r * 0.5);
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ovaal(ctx, x, y, r, r * 1.2, kleur);
      ovaal(ctx, x + r * 0.35, y - r * 0.45, r * 0.38, r * 0.42, '#fff');
    }
  }
}

function tekenMol(ctx, x, y, t, slaapt, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  const adem = 1 + Math.sin(t * (slaapt ? 1.6 : 4)) * 0.025;
  ctx.scale(s, s * adem);
  ovaal(ctx, 0, -36, 36, 38, '#6d5566', '#4a3846');
  ovaal(ctx, 0, -24, 22, 24, '#9a7f90');
  ovaal(ctx, -18, -2, 13, 6, '#ffa9bd');
  ovaal(ctx, 18, -2, 13, 6, '#ffa9bd');
  const armY = slaapt ? -26 : -36 + Math.sin(t * 6) * 4;
  ovaal(ctx, -33, armY, 11, 9, '#ffa9bd', '#d77a92', -0.4);
  ovaal(ctx, 33, armY, 11, 9, '#ffa9bd', '#d77a92', 0.4);
  gezichtOgen(ctx, -11, 11, -52, 3.6, slaapt);
  ovaal(ctx, 0, -42, 9, 7, '#ff8fa8', '#d77a92');
  ovaal(ctx, -2, -44, 2.5, 1.8, '#ffd0da');
  ctx.beginPath();
  ctx.arc(0, -33, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = '#2b1c2f';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (slaapt) {
    // Slaapmuts
    ctx.beginPath();
    ctx.moveTo(-24, -64);
    ctx.quadraticCurveTo(-2, -100, 34, -74);
    ctx.quadraticCurveTo(10, -76, 22, -62);
    ctx.quadraticCurveTo(0, -72, -24, -64);
    ctx.fillStyle = '#5aa9e6';
    ctx.fill();
    ovaal(ctx, 36, -72, 7, 7, '#fff');
  }
  ctx.restore();
}

function tekenEgel(ctx, x, y, t, richting = 1, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * richting, s);
  ctx.beginPath();
  ctx.moveTo(-36, -4);
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + (i / 12) * Math.PI * 0.92;
    const r = i % 2 ? 46 : 33;
    ctx.lineTo(Math.cos(a) * r - 4, Math.sin(a) * r * 0.95 - 6);
  }
  ctx.lineTo(22, -4);
  ctx.closePath();
  ctx.fillStyle = '#8a5a3b';
  ctx.fill();
  ovaal(ctx, 13, -20, 20, 19, '#f3cfa3', '#c49a6c');
  ovaal(ctx, 30, -15, 9, 7, '#f3cfa3');
  ovaal(ctx, 38, -17, 4.5, 4.5, '#3a2440');
  gezichtOgen(ctx, 12, 26, -26, 3, false);
  ovaal(ctx, 9, -16, 4, 3, 'rgba(255,120,140,.5)');
  ovaal(ctx, 8, -38, 6, 7, '#c49a6c');
  ovaal(ctx, -16, -2, 8, 5, '#6b4330');
  ovaal(ctx, 10, -2, 8, 5, '#6b4330');
  tekenWortel(ctx, -20, -44 + Math.sin(t * 3) * 1.5, 0.55, -0.9);
  ctx.restore();
}

function tekenKikker(ctx, x, y, t, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ovaal(ctx, -22, -8, 14, 9, '#4bb04f', null, -0.4);
  ovaal(ctx, 22, -8, 14, 9, '#4bb04f', null, 0.4);
  ovaal(ctx, 0, -20, 25, 21, '#6cd05e', '#3f9a45');
  ovaal(ctx, 0, -14, 15, 12 + Math.sin(t * 3) * 1.5, '#d8f7b0');
  for (const k of [-1, 1]) {
    ovaal(ctx, k * 13, -40, 10, 10, '#6cd05e', '#3f9a45');
    ovaal(ctx, k * 13, -40, 6.5, 6.5, '#fff');
    ovaal(ctx, k * 13 + 1, -39, 3.6, 4, '#2b1c2f');
  }
  ctx.beginPath();
  ctx.arc(0, -30, 12, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.strokeStyle = '#2c6b31';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();
}

function tekenUil(ctx, x, y, t, fladdert, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const slag = fladdert ? Math.sin(t * 10) * 0.7 : 0.1;
  ovaal(ctx, -30, -34, 12, 24, '#9c6b45', '#74492c', 0.5 + slag);
  ovaal(ctx, 30, -34, 12, 24, '#9c6b45', '#74492c', -0.5 - slag);
  vlak(ctx, [-24, -60, -28, -82, -8, -68], '#b98255');
  vlak(ctx, [24, -60, 28, -82, 8, -68], '#b98255');
  ovaal(ctx, 0, -37, 29, 35, '#b98255', '#74492c');
  ovaal(ctx, 0, -24, 19, 20, '#f6dfb8');
  for (const k of [-1, 1]) {
    ovaal(ctx, k * 11.5, -52, 13, 13, '#fff2d8', '#74492c');
  }
  gezichtOgen(ctx, -11, 11, -52, 5.5, !fladdert && t % 4 < 0.15);
  vlak(ctx, [-5, -44, 5, -44, 0, -35], '#ffb02e');
  lijn(ctx, [-10, -2, -10, 3], '#ffb02e', 5);
  lijn(ctx, [10, -2, 10, 3], '#ffb02e', 5);
  ctx.restore();
}

function tekenMaan(ctx, x, y, r, t, slaapt, kroon) {
  gloed(ctx, x, y, r * 2.6, '255,244,190', 0.85);
  ovaal(ctx, x, y, r, r, '#ffefb0', '#f0d272', 0, 3);
  ovaal(ctx, x - r * 0.55, y - r * 0.4, r * 0.13, r * 0.13, '#f6df8f');
  ovaal(ctx, x + r * 0.62, y + r * 0.22, r * 0.17, r * 0.17, '#f6df8f');
  ovaal(ctx, x - r * 0.2, y + r * 0.66, r * 0.1, r * 0.1, '#f6df8f');
  gezichtOgen(ctx, x - r * 0.28, x + r * 0.28, y - r * 0.08, r * 0.09, slaapt, '#7a5a2e');
  ovaal(ctx, x - r * 0.5, y + r * 0.18, r * 0.14, r * 0.09, 'rgba(255,150,120,.5)');
  ovaal(ctx, x + r * 0.5, y + r * 0.18, r * 0.14, r * 0.09, 'rgba(255,150,120,.5)');
  if (slaapt) {
    ovaal(ctx, x, y + r * 0.32, r * 0.08, r * 0.1, '#7a5a2e');
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const f = (t * 0.4 + i / 3) % 1;
      ctx.globalAlpha = 1 - f;
      ctx.font = `700 ${18 + f * 22}px 'Baloo 2', sans-serif`;
      ctx.fillText('z', x - r - 10 - f * 40, y - r * 0.4 - f * 60);
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.beginPath();
    ctx.arc(x, y + r * 0.18, r * 0.24, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.strokeStyle = '#7a5a2e';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  if (kroon) {
    ctx.save();
    ctx.translate(x + r * 0.25, y - r * 0.96);
    ctx.rotate(0.24);
    tekenKroon(ctx, 0, 0, r / 40);
    ctx.restore();
  }
}

function tekenVlinder(ctx, x, y, t, kleur, s = 1) {
  const slag = 0.25 + Math.abs(Math.sin(t * 9)) * 0.75;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  for (const k of [-1, 1]) {
    ovaal(ctx, k * 8 * slag, -5, 9 * slag, 10, kleur, 'rgba(255,255,255,.8)', k * 0.5);
    ovaal(ctx, k * 6 * slag, 7, 6 * slag, 6.5, kleur, 'rgba(255,255,255,.8)', -k * 0.4);
  }
  ovaal(ctx, 0, 0, 2.2, 10, '#4a3346');
  lijn(ctx, [0, -9, -5, -16], '#4a3346', 1.4);
  lijn(ctx, [0, -9, 5, -16], '#4a3346', 1.4);
  ctx.restore();
}

// ───────────────────────── Omgeving ─────────────────────────

function tekenDen(ctx, x, y, h, kleur) {
  const b = h * 0.36;
  ctx.fillStyle = kleur;
  ctx.fillRect(x - h * 0.03, y - h * 0.16, h * 0.06, h * 0.18);
  for (let i = 0; i < 3; i++) {
    const basis = y - h * (0.1 + i * 0.25);
    const w = b * (1 - i * 0.24);
    ctx.beginPath();
    ctx.moveTo(x - w, basis);
    ctx.quadraticCurveTo(x, basis + h * 0.07, x + w, basis);
    ctx.quadraticCurveTo(x + w * 0.2, basis - h * 0.2, x, basis - h * 0.4);
    ctx.quadraticCurveTo(x - w * 0.2, basis - h * 0.2, x - w, basis);
    ctx.fill();
  }
}

function tekenLoofboom(ctx, x, y, h, stam, blad, licht) {
  lijn(ctx, [x, y + 6, x, y - h * 0.55], stam, h * 0.1);
  lijn(ctx, [x, y - h * 0.34, x + h * 0.16, y - h * 0.55], stam, h * 0.05);
  const r = h * 0.24;
  ovaal(ctx, x - r * 0.85, y - h * 0.6, r, r * 0.9, blad);
  ovaal(ctx, x + r * 0.85, y - h * 0.62, r * 0.95, r * 0.9, blad);
  ovaal(ctx, x, y - h * 0.78, r * 1.15, r * 1.05, blad);
  ovaal(ctx, x, y - h * 0.57, r * 1.1, r * 0.85, blad);
  if (licht) ovaal(ctx, x - r * 0.35, y - h * 0.84, r * 0.5, r * 0.34, licht, null, -0.4);
}

function tekenPaddenstoel(ctx, x, y, s, hoed, stip = '#ffffff', veer = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * (1 + veer * 0.22), s * (1 - veer * 0.3));
  ctx.beginPath();
  ctx.moveTo(-13, 0);
  ctx.quadraticCurveTo(-7, -22, -10, -44);
  ctx.lineTo(10, -44);
  ctx.quadraticCurveTo(7, -22, 13, 0);
  ctx.closePath();
  ctx.fillStyle = '#fff1d8';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-40, -40);
  ctx.bezierCurveTo(-40, -88, 40, -88, 40, -40);
  ctx.quadraticCurveTo(0, -50, -40, -40);
  ctx.fillStyle = hoed;
  ctx.fill();
  ovaal(ctx, -17, -58, 7, 6, stip);
  ovaal(ctx, 6, -68, 6, 5, stip);
  ovaal(ctx, 22, -53, 5, 4.5, stip);
  ctx.restore();
}

function tekenKristal(ctx, x, y, h, kleur, rand) {
  vlak(ctx, [x - h * 0.22, y, x - h * 0.27, y - h * 0.68, x, y - h, x + h * 0.25, y - h * 0.66, x + h * 0.2, y], kleur);
  lijn(ctx, [x, y - h, x + h * 0.02, y], rand, 2);
  lijn(ctx, [x - h * 0.27, y - h * 0.68, x + h * 0.02, y - h * 0.58, x + h * 0.25, y - h * 0.66], rand, 2);
}

function tekenWolk(ctx, x, y, s, kleur, gezicht, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = kleur;
  ctx.beginPath();
  for (const [dx, dy, r] of [[-52, 8, 28], [-22, -10, 40], [22, -16, 46], [55, 6, 30], [8, 12, 34], [-30, 16, 26]]) {
    ctx.moveTo(dx + r, dy);
    ctx.arc(dx, dy, r, 0, TAU);
  }
  ctx.fill();
  if (gezicht) {
    gezichtOgen(ctx, -14, 20, -2, 5, t % 5 < 0.16);
    ovaal(ctx, -30, 10, 8, 5, 'rgba(255,130,170,.55)');
    ovaal(ctx, 36, 10, 8, 5, 'rgba(255,130,170,.55)');
    ctx.beginPath();
    ctx.arc(3, 6, 10, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.strokeStyle = '#2b1c2f';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

function tekenBallon(ctx, x, y, t) {
  // (x, y) is de onderkant van het mandje.
  const d = Math.sin(t * 1.3) * 5;
  ctx.save();
  ctx.translate(x, y + d - 6);
  for (const k of [-1, 1]) lijn(ctx, [k * 26, -44, k * 46, -122], '#8a5a3b', 3);
  const cy = -190;
  const vorm = () => {
    ctx.beginPath();
    ctx.moveTo(-24, -105);
    ctx.bezierCurveTo(-108, -160, -98, cy - 92, 0, cy - 92);
    ctx.bezierCurveTo(98, cy - 92, 108, -160, 24, -105);
    ctx.closePath();
  };
  vorm();
  ctx.fillStyle = '#ff6fae';
  ctx.fill();
  ctx.save();
  vorm();
  ctx.clip();
  const banen = [[-64, '#ffd23f'], [-28, '#7fd8ff'], [28, '#7fd8ff'], [64, '#ffd23f']];
  for (const [bx, kleur] of banen) ovaal(ctx, bx, cy, 14, 112, kleur, null, -bx / 360);
  ovaal(ctx, 0, cy, 13, 112, '#fff4fa');
  ovaal(ctx, -40, cy - 45, 20, 34, 'rgba(255,255,255,.28)', null, 0.5);
  ctx.restore();
  hart(ctx, 0, cy - 8, 17, '#ff4f93');
  ctx.fillStyle = '#c98d52';
  ctx.fillRect(-30, -44, 60, 44);
  for (let i = 0; i < 4; i++) lijn(ctx, [-30, -36 + i * 11, 30, -36 + i * 11], '#a86f3a', 2.5);
  for (let i = -2; i <= 2; i++) lijn(ctx, [i * 12, -42, i * 12, -2], '#a86f3a', 2);
  ctx.fillStyle = '#8a5a3b';
  ctx.fillRect(-34, -49, 68, 9);
  ctx.restore();
}

// De toverbloem met het muziekdoosje. open loopt van 0 (knop) tot 1 (bloem).
function tekenToverbloem(ctx, x, y, open, t, heeftDoos) {
  const w = Math.sin(t * 1.5) * 4;
  ctx.beginPath();
  ctx.moveTo(x, y + 4);
  ctx.quadraticCurveTo(x - 26, y - 50, x + w, y - 92);
  ctx.strokeStyle = '#3f9a4d';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.stroke();
  ovaal(ctx, x - 34, y - 34, 32, 12, '#55b85c', '#3f9a4d', 0.45);
  ovaal(ctx, x + 20, y - 52, 30, 11, '#55b85c', '#3f9a4d', -0.55);
  const kx = x + w;
  const ky = y - 108;
  gloed(ctx, kx, ky - 10, 110, '255,170,235', 0.55 + Math.sin(t * 3) * 0.15);
  const blaadje = (hoek, lengte, breedte, kleur) => {
    ctx.save();
    ctx.translate(kx, ky + 16);
    ctx.rotate(hoek);
    ovaal(ctx, 0, -lengte / 2, breedte, lengte / 2, kleur, '#c2529f');
    ctx.restore();
  };
  const spreid = 0.18 + open * 1.25;
  blaadje(-spreid * 0.55, 76, 22, '#e86fc4');
  blaadje(spreid * 0.55, 76, 22, '#e86fc4');
  blaadje(0, 80, 24, '#f48fd4');
  if (open > 0.5 && heeftDoos) {
    tekenMuziekdoos(ctx, kx, ky - 26, 1.1, t);
  }
  blaadje(-spreid, 64, 21, '#ff9ede');
  blaadje(spreid, 64, 21, '#ff9ede');
  blaadje(-spreid * 0.16 - open * 1.5, 52, 18, '#ffb8e8');
  blaadje(spreid * 0.16 + open * 1.5, 52, 18, '#ffb8e8');
  if (open < 0.5) blaadje(0, 66, 20, '#ffa9e2');
  ovaal(ctx, kx, ky + 18, 22, 11, '#3f9a4d');
}

function tekenHuisje(ctx, x, y, t, nacht) {
  // Paddenstoelenhuisje van Tina, met een rond deurtje.
  lijn(ctx, [x + 46, y - 168, x + 46, y - 208], '#b5564a', 18);
  for (let i = 0; i < 3; i++) {
    const f = (t * 0.25 + i / 3) % 1;
    ovaal(ctx, x + 46 + Math.sin(f * 5) * 10, y - 214 - f * 70, 8 + f * 14, 7 + f * 11, `rgba(255,255,255,${0.55 * (1 - f)})`);
  }
  ctx.beginPath();
  ctx.moveTo(x - 68, y + 4);
  ctx.quadraticCurveTo(x - 52, y - 70, x - 60, y - 118);
  ctx.lineTo(x + 60, y - 118);
  ctx.quadraticCurveTo(x + 52, y - 70, x + 68, y + 4);
  ctx.closePath();
  ctx.fillStyle = '#ffe9c7';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 112, y - 108);
  ctx.bezierCurveTo(x - 108, y - 236, x + 108, y - 236, x + 112, y - 108);
  ctx.quadraticCurveTo(x, y - 132, x - 112, y - 108);
  ctx.fillStyle = '#f0567a';
  ctx.fill();
  for (const [dx, dy, r] of [[-62, -148, 16], [-12, -182, 14], [42, -164, 18], [80, -130, 10], [2, -140, 9]]) {
    ovaal(ctx, x + dx, y + dy, r, r * 0.82, '#fff4ef');
  }
  // Deur
  ctx.beginPath();
  ctx.moveTo(x - 27, y + 2);
  ctx.lineTo(x - 27, y - 42);
  ctx.arc(x, y - 42, 27, Math.PI, 0);
  ctx.lineTo(x + 27, y + 2);
  ctx.closePath();
  ctx.fillStyle = '#a5683f';
  ctx.fill();
  ctx.strokeStyle = '#7a472a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ovaal(ctx, x + 14, y - 30, 4, 4, '#ffd23f');
  hart(ctx, x, y - 49, 8, '#ff9ac6');
  for (const k of [-1, 1]) {
    if (nacht > 0.2) gloed(ctx, x + k * 45, y - 74, 46, '255,210,110', nacht);
    ovaal(ctx, x + k * 45, y - 74, 13, 13, nacht > 0.3 ? '#ffe27a' : '#bfe8ff', '#7a472a', 0, 3);
    lijn(ctx, [x + k * 45 - 13, y - 74, x + k * 45 + 13, y - 74], '#7a472a', 2);
    lijn(ctx, [x + k * 45, y - 87, x + k * 45, y - 61], '#7a472a', 2);
  }
}

function tekenKonijnenhol(ctx, x, y, t) {
  ctx.beginPath();
  ctx.moveTo(x - 105, y + 6);
  ctx.bezierCurveTo(x - 75, y - 92, x + 75, y - 92, x + 105, y + 6);
  ctx.fillStyle = '#9a6a45';
  ctx.fill();
  ovaal(ctx, x, y - 24, 46, 38, '#3a2216', '#6e4830', 0, 6);
  ovaal(ctx, x, y - 16, 34, 27, '#1d100a');
  gloed(ctx, x, y - 18, 46, '190,140,255', 0.4 + Math.sin(t * 2.5) * 0.2);
  for (let i = -3; i <= 3; i++) {
    lijn(ctx, [x + i * 26, y - 55 + Math.abs(i) * 14, x + i * 26 + 5, y - 68 + Math.abs(i) * 14], '#5bbf52', 4);
  }
  // Wegwijzer met een wortel
  lijn(ctx, [x + 118, y + 4, x + 118, y - 62], '#8a5a3b', 9);
  ctx.fillStyle = '#d8a467';
  ctx.fillRect(x + 90, y - 104, 58, 46);
  ctx.strokeStyle = '#8a5a3b';
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 90, y - 104, 58, 46);
  tekenWortel(ctx, x + 119, y - 80, 0.8, 0.6);
}

function tekenPodium(ctx, x, y, t, aan) {
  // Houten dansvloer met palen en slingers.
  ctx.fillStyle = '#c98d52';
  ctx.fillRect(x - 160, y - 4, 320, 18);
  ctx.fillStyle = '#a86f3a';
  ctx.fillRect(x - 160, y + 10, 320, 6);
  for (let i = 0; i <= 8; i++) lijn(ctx, [x - 160 + i * 40, y - 4, x - 160 + i * 40, y + 10], '#a86f3a', 2);
  for (const k of [-1, 1]) {
    lijn(ctx, [x + k * 154, y, x + k * 154, y - 190], '#8a5a3b', 9);
    ster(ctx, x + k * 154, y - 200, 15, Math.sin(t * 2) * 0.2);
  }
  const punt = (f) => [x - 154 + 308 * f, y - 182 + Math.sin(f * Math.PI) * 46];
  ctx.beginPath();
  ctx.moveTo(x - 154, y - 182);
  ctx.quadraticCurveTo(x, y - 90, x + 154, y - 182);
  ctx.strokeStyle = '#6b4a8a';
  ctx.lineWidth = 3;
  ctx.stroke();
  const kleuren = ['#ff6fae', '#ffd23f', '#7fd8ff', '#b98cff', '#8ce67a'];
  for (let i = 1; i < 10; i++) {
    const [px, py] = punt(i / 10);
    const k = kleuren[i % kleuren.length];
    if (aan) gloed(ctx, px, py + 9, 24, '255,235,160', 0.6 + Math.sin(t * 6 + i) * 0.35);
    vlak(ctx, [px - 10, py, px + 10, py, px, py + 20], k);
  }
}

// ───────────────────────── Wegwijzers ─────────────────────────

// Zwevende toets die laat zien wat je kunt indrukken.
function tekenToets(ctx, x, y, soort, t) {
  const d = Math.sin(t * 5) * 5;
  const b = soort === 'spatie' ? 132 : 58;
  ctx.save();
  ctx.translate(x, y + d);
  gloed(ctx, 0, 0, b * 0.95, '255,240,150', 0.8);
  const hok = (dy, kleur) => {
    ctx.beginPath();
    ctx.roundRect(-b / 2, -27 + dy, b, 52, 13);
    ctx.fillStyle = kleur;
    ctx.fill();
  };
  hok(6, '#8d79ab');
  hok(0, '#ffffff');
  if (soort === 'spatie') {
    ster(ctx, -40, 0, 11, t * 2);
    lijn(ctx, [-18, -4, -18, 9, 34, 9, 34, -4], '#6a3f94', 5);
    ster(ctx, 50, -5, 6, -t * 2);
  } else {
    ctx.rotate({ omhoog: 0, rechts: Math.PI / 2, omlaag: Math.PI, links: -Math.PI / 2 }[soort]);
    vlak(ctx, [0, -17, 17, 2, 7, 2, 7, 16, -7, 16, -7, 2, -17, 2], '#6a3f94');
  }
  ctx.restore();
}

// Grote gouden pijl die de weg wijst.
function tekenWijspijl(ctx, x, y, hoek, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(hoek);
  ctx.translate(Math.sin(t * 6) * 9, 0);
  gloed(ctx, 0, 0, 58, '255,225,90', 0.75);
  ctx.beginPath();
  for (const [px, py] of [[-28, -11], [2, -11], [2, -26], [34, 0], [2, 26], [2, 11], [-28, 11]]) ctx.lineTo(px, py);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.fillStyle = '#ffb81f';
  ctx.fill();
  ctx.restore();
}
