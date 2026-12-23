'use strict';
// Tina, Balthazar, hun vriendjes en alle spulletjes. Alles is met de hand op het canvas
// getekend; (x, y) is meestal de plek waar iets op de grond staat.

// ───────────────────────── Tina ─────────────────────────

function tekenOor(ctx, x, hoek) {
  ctx.save();
  ctx.translate(x, -108);
  ctx.rotate(hoek);
  ovaal(ctx, 0, -28, 10, 32, KLEUR.wit, INKT, 0, 2.6);
  ovaal(ctx, 0.5, -27, 4.6, 22, KLEUR.blos);
  lijn(ctx, [1, -44, 2.5, -30, 1, -14], 'rgba(196,86,122,.5)', 1.3);
  ctx.restore();
}

function tekenRok(ctx, y, breedte, hoogte, kleur, t, fase) {
  const p = [-breedte * 0.36, y - hoogte, breedte * 0.36, y - hoogte];
  const n = 8;
  for (let i = 0; i <= n; i++) {
    const x = breedte - (2 * breedte * i) / n;
    p.push(x, y + 2 + Math.sin(t * 3 + i + fase) * 1.2);
    if (i < n) p.push(x - breedte / n, y + 9 + Math.sin(t * 4 + i + fase) * 1.4);
  }
  vlak(ctx, p, kleur, INKT, 1.9);
}

function tekenBeen(ctx, punten, schoen, voetHoek = 0) {
  lijn(ctx, punten, '#d5c3e6', 9.4);
  lijn(ctx, punten, KLEUR.wit, 7);
  const vx = punten[punten.length - 2];
  const vy = punten[punten.length - 1];
  if (schoen) {
    const kx = punten[punten.length - 4];
    const ky = punten[punten.length - 3];
    const p = (f) => [vx + (kx - vx) * f, vy + (ky - vy) * f];
    const [ax, ay] = p(0.2);
    const [bx, by] = p(0.66);
    lijn(ctx, [ax - 5, ay, bx + 5, by], KLEUR.rozeDiep, 2);
    lijn(ctx, [ax + 5, ay, bx - 5, by], KLEUR.rozeDiep, 2);
    ovaal(ctx, vx + 2, vy, 9.5, 5.6, KLEUR.roze, INKT, voetHoek, 2);
  } else {
    ovaal(ctx, vx + 2, vy, 9, 5.4, KLEUR.wit, INKT, voetHoek, 2);
  }
}

/**
 * Tina Ballarina. o: richting, t, loop (loopfase), lucht, draai (0..1 of null),
 * schoenen, kroon, vleugels, bel (duikbel), sjaal, zwaai, schaal, slaapt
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
      ovaal(ctx, 30, -18, 34, 20, 'rgba(200,226,236,.75)', INKT, -0.5, 1.8);
      ovaal(ctx, 22, 13, 23, 14, 'rgba(244,200,212,.75)', INKT, 0.45, 1.8);
      lijn(ctx, [6, -4, 26, -18, 52, -28], 'rgba(56,38,63,.35)', 1.2);
      lijn(ctx, [6, 4, 22, 12, 36, 20], 'rgba(56,38,63,.35)', 1.2);
      ctx.restore();
    }
  }

  ovaal(ctx, -22, -36, 11, 11, KLEUR.wit, INKT);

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

  const rok = draait ? 50 : o.lucht ? 43 : 37;
  tekenRok(ctx, -35, rok, 16, KLEUR.roze, t, 0);

  // Lijfje
  vorm(ctx, [-13, -64, 1, -67, 15, -64, 13, -50, 17, -37, 0, -32, -16, -37, -12, -50], KLEUR.koraal, INKT, 2.2, 0.6);
  arceer(ctx, 10, -46, 7, 14, 'rgba(56,38,63,.28)', 4.5);
  tekenRok(ctx, -40, rok * 0.82, 7, KLEUR.blos, t, 2);
  lijn(ctx, [-13, -46, 0, -44, 14, -46], KLEUR.rozeDiep, 3.6);
  for (const [dx, dy] of [[-18, -36], [-4, -33], [15, -35]]) ovaal(ctx, dx, dy, 1.7, 1.7, KLEUR.wit);

  const arm = (kant, hx, hy, bx, by) => {
    for (const [kleur, dik] of [['#d5c3e6', 8.8], [KLEUR.wit, 6.4]]) {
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

  if (o.sjaal) {
    vlak(ctx, [-18, -66, 20, -66, 18, -57, -16, -57], KLEUR.petrol, INKT, 2);
    vlak(ctx, [-12, -58, -26 + Math.sin(t * 4) * 3, -38, -17, -36, -4, -56], KLEUR.petrol, INKT, 2);
  }

  const zwaai = (o.zwaai || 0) + Math.sin(t * 2) * 0.04;
  tekenOor(ctx, -10, -0.24 - zwaai);
  tekenOor(ctx, 14, 0.18 - zwaai * 1.3);

  ovaal(ctx, 2, -87, 28, 26, KLEUR.wit, INKT, 0, 2.8);
  arceer(ctx, -17, -79, 8, 13, 'rgba(56,38,63,.16)', 4.5);

  const knippert = !draait && t % 3.4 < 0.13;
  for (const ox of [-6, 15]) {
    if (draait || o.slaapt) {
      lijn(ctx, [ox - 4.5, -89, ox, draait ? -93 : -86, ox + 4.5, -89], INKT, 2.6);
    } else if (knippert) {
      lijn(ctx, [ox - 4, -91, ox + 4, -91], INKT, 2.4);
    } else {
      ovaal(ctx, ox, -91, 4.3, 5.8, INKT);
      ovaal(ctx, ox + 1.5, -93.4, 1.7, 1.9, KLEUR.wit);
      const buiten = ox < 0 ? -1 : 1;
      lijn(ctx, [ox + buiten * 3.5, -94.5, ox + buiten * 7.5, -97], INKT, 1.6);
    }
  }
  ovaal(ctx, -13, -79, 6, 3.8, 'rgba(224,109,87,.4)');
  ovaal(ctx, 21, -79, 6, 3.8, 'rgba(224,109,87,.4)');
  vlak(ctx, [1, -83, 10, -83, 5.5, -77.5], KLEUR.rozeDiep, INKT, 1.2);
  ctx.beginPath();
  ctx.moveTo(5.5, -77.5);
  ctx.lineTo(5.5, -74);
  ctx.quadraticCurveTo(2, -69, -2, -73.5);
  ctx.moveTo(5.5, -74);
  ctx.quadraticCurveTo(9, -69, 13, -73.5);
  ctx.strokeStyle = INKT;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  for (const dy of [-80, -75]) {
    lijn(ctx, [-14, dy, -28, dy - 3 - (dy + 75) * 0.5], INKT, 1.1);
    lijn(ctx, [23, dy, 37, dy - 3 - (dy + 75) * 0.5], INKT, 1.1);
  }

  tekenBloempje(ctx, -18, -109, 6.8, KLEUR.lavendel);
  if (o.kroon) tekenKroon(ctx, 3, -112, 0.82);

  if (o.bel) {
    ctx.beginPath();
    ctx.arc(3, -96, 58, 0, TAU);
    ctx.fillStyle = 'rgba(214,244,245,.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(253,248,236,.85)';
    ctx.lineWidth = 3;
    ctx.stroke();
    lijn(ctx, [-34, -122, -24, -138, -8, -145], 'rgba(253,248,236,.9)', 4);
  }
  ctx.restore();
}

function tekenBloempje(ctx, x, y, r, kleur, midden = KLEUR.boter, rand = INKT) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU - Math.PI / 2;
    ovaal(ctx, x + Math.cos(a) * r * 0.76, y + Math.sin(a) * r * 0.76, r * 0.6, r * 0.6, kleur, r > 5 ? rand : null, 0, 1.4);
  }
  ovaal(ctx, x, y, r * 0.48, r * 0.48, midden, r > 5 ? rand : null, 0, 1.2);
}

// ─────────────────────── Spulletjes ───────────────────────

function tekenKroon(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  vlak(ctx, [-17, 5, -19, -15, -8, -6, 0, -21, 8, -6, 19, -15, 17, 5], KLEUR.mosterd, INKT, 2.4);
  ovaal(ctx, -19, -16, 3, 3, KLEUR.roze, INKT, 0, 1.4);
  ovaal(ctx, 0, -22, 3.5, 3.5, KLEUR.lucht, INKT, 0, 1.4);
  ovaal(ctx, 19, -16, 3, 3, KLEUR.roze, INKT, 0, 1.4);
  ovaal(ctx, 0, -2, 4, 4.5, KLEUR.koraal, INKT, 0, 1.4);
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
    lijn(ctx, [-5, -3, -9, -15, -2, -20], KLEUR.rozeDiep, 2.6);
    lijn(ctx, [4, -3, 10, -13, 5, -21], KLEUR.rozeDiep, 2.6);
    ovaal(ctx, 0, 3, 9, 14, KLEUR.roze, INKT, 0, 2);
    ovaal(ctx, 0, -1, 4.5, 6.5, KLEUR.blos, INKT, 0, 1.2);
    ctx.restore();
  }
  ctx.restore();
}

function tekenNootje(ctx, x, y, s, kleur) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ovaal(ctx, -4, 6, 5.5, 4.2, kleur, INKT, -0.35, 1.2);
  lijn(ctx, [1, 5, 1, -11, 8, -6], kleur, 2.8);
  ctx.restore();
}

function tekenMuziekdoos(ctx, x, y, s = 1, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  vlak(ctx, [-18, -4, -15, -18, 15, -18, 18, -4], KLEUR.lavendel, INKT, 2);
  vlak(ctx, [-13, -7, -11, -15, 11, -15, 13, -7], KLEUR.papier, INKT, 1.2);
  vlak(ctx, [-18, -4, 18, -4, 18, 16, -18, 16], KLEUR.pruim, INKT, 2);
  hart(ctx, 0, 6, 5.5, KLEUR.mosterd, INKT);
  const w = Math.cos(t * 3) * 4;
  lijn(ctx, [0, -9, 0, -17], KLEUR.wit, 2.4);
  vlak(ctx, [-6 - w * 0.4, -16, 6 + w * 0.4, -16, 0, -22], KLEUR.roze, INKT, 1.2);
  ovaal(ctx, 0, -25, 3.5, 3.5, KLEUR.wit, INKT, 0, 1.2);
  tekenNootje(ctx, 22, -20 + Math.sin(t * 4) * 3, 0.8, KLEUR.mosterd);
  ctx.restore();
}

function tekenWortel(ctx, x, y, s = 1, hoek = 0.5) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(hoek);
  ctx.scale(s, s);
  for (const a of [-0.45, 0, 0.45]) ovaal(ctx, Math.sin(a) * 12, -17 - Math.cos(a) * 3, 3.6, 10, KLEUR.salie, INKT, a, 1.6);
  vorm(ctx, [-10, -11, 0, -15, 10, -11, 5, 6, 0, 22, -5, 6], '#e8833a', INKT, 2.2, 0.6);
  lijn(ctx, [-6, -5, -1, -4], INKT, 1.3);
  lijn(ctx, [6, 1, 2, 2], INKT, 1.3);
  lijn(ctx, [-4, 8, -1, 9], INKT, 1.3);
  ctx.restore();
}

function tekenAardbei(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  vorm(ctx, [-13, -8, 0, -11, 13, -8, 10, 6, 0, 17, -10, 6], KLEUR.koraal, INKT, 2.2, 0.6);
  for (const [a, b] of [[-6, -2], [3, -4], [7, 3], [-2, 6], [1, 1]]) ovaal(ctx, a, b, 1.2, 1.8, KLEUR.boter);
  vlak(ctx, [-11, -10, -3, -10, 0, -18, 3, -10, 11, -10, 2, -5, -2, -5], KLEUR.mos, INKT, 1.6);
  ctx.restore();
}

function tekenHoning(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  vorm(ctx, [-12, -10, 12, -10, 16, 4, 11, 15, -11, 15, -16, 4], KLEUR.mosterd, INKT, 2.2, 0.5);
  vlak(ctx, [-12, -16, 12, -16, 13, -9, -13, -9], KLEUR.hout, INKT, 2);
  vlak(ctx, [-9, -3, 9, -3, 9, 8, -9, 8], KLEUR.papier, INKT, 1.2);
  hart(ctx, 0, 2, 4, KLEUR.koraal);
  lijn(ctx, [-10, -8, -12, 0, -9, -2], KLEUR.boter, 3);
  ctx.restore();
}

function tekenRoom(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  for (const [a, b, r] of [[-8, -3, 9], [8, -3, 9], [0, -9, 10], [0, -17, 6]]) ovaal(ctx, a, b, r, r * 0.85, KLEUR.wit, INKT, 0, 1.8);
  vorm(ctx, [-18, -1, 18, -1, 12, 14, -12, 14], KLEUR.petrol, INKT, 2.2, 0.5);
  for (const a of [-9, 0, 9]) ovaal(ctx, a, 6, 2.2, 2.2, KLEUR.papier);
  ctx.restore();
}

function tekenTaart(ctx, x, y, s = 1, t = 0, kaarsen = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ovaal(ctx, 0, 2, 40, 8, KLEUR.papier, INKT, 0, 2);
  vlak(ctx, [-32, -20, 32, -20, 32, 0, -32, 0], KLEUR.blos, INKT, 2.2);
  vlak(ctx, [-23, -38, 23, -38, 23, -20, -23, -20], KLEUR.boter, INKT, 2.2);
  vorm(ctx, [-25, -40, 25, -40, 26, -32, 17, -28, 11, -34, 3, -27, -6, -34, -14, -28, -20, -34, -26, -31], KLEUR.wit, INKT, 1.8, 0.4);
  lijn(ctx, [-30, -10, -20, -6, -10, -11, 0, -6, 10, -11, 20, -6, 30, -10], KLEUR.wit, 3);
  for (const a of [-15, 0, 15]) tekenAardbei(ctx, a, -43, 0.45);
  for (const a of [-9, 8]) {
    vlak(ctx, [a - 2.5, -62, a + 2.5, -62, a + 2.5, -45, a - 2.5, -45], KLEUR.lucht, INKT, 1.4);
    if (kaarsen) {
      gloed(ctx, a, -68, 18, '255,210,110', 0.8);
      ovaal(ctx, a, -68 + Math.sin(t * 13 + a) * 0.8, 3.2, 5.5, KLEUR.mosterd, INKT, 0, 1.2);
    }
  }
  ctx.restore();
}

function tekenDruppel(ctx, x, y, s, kleur) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  vorm(ctx, [0, -24, 7, -10, 15, 2, 11, 14, 0, 18, -11, 14, -15, 2, -7, -10], kleur, INKT, 2.6, 0.5);
  ovaal(ctx, -6, 4, 3.2, 5, 'rgba(253,248,236,.85)', null, 0.4);
  ovaal(ctx, -3, 7, 2.2, 2.6, INKT);
  ovaal(ctx, 6, 7, 2.2, 2.6, INKT);
  lijn(ctx, [-1, 11, 1.5, 13, 4, 11], INKT, 1.5);
  ctx.restore();
}

function tekenSjaal(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  vlak(ctx, [-18, -8, 18, -8, 16, 1, -16, 1], KLEUR.petrol, INKT, 2);
  vlak(ctx, [2, 0, 14, 0, 18, 18, 6, 19], KLEUR.petrol, INKT, 2);
  for (const a of [-9, 0, 9]) lijn(ctx, [a, -7, a - 1, 0], KLEUR.boter, 2);
  lijn(ctx, [7, 14, 17, 13], KLEUR.boter, 2);
  ctx.restore();
}

function tekenMuts(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  vorm(ctx, [-17, 6, -15, -10, 0, -18, 15, -10, 17, 6], KLEUR.koraal, INKT, 2.2, 0.4);
  vlak(ctx, [-19, 2, 19, 2, 19, 11, -19, 11], KLEUR.papier, INKT, 2);
  for (const a of [-10, 0, 10]) lijn(ctx, [a, 3, a, 10], INKT, 1);
  ovaal(ctx, 0, -20, 7, 7, KLEUR.wit, INKT, 0, 2);
  ctx.restore();
}

function tekenVuurvlieg(ctx, x, y, t, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  gloed(ctx, 0, 3, 34, '255,240,140', 0.75 + Math.sin(t * 5) * 0.25);
  const slag = Math.sin(t * 25) * 0.25;
  ovaal(ctx, -6, -6, 6, 3.5, 'rgba(216,240,245,.9)', INKT, -0.6 - slag, 1);
  ovaal(ctx, 6, -6, 6, 3.5, 'rgba(216,240,245,.9)', INKT, 0.6 + slag, 1);
  ovaal(ctx, 0, 4, 6, 7, '#f8ea6a', INKT, 0, 1.4);
  ovaal(ctx, 0, -3, 5, 4.5, INKT);
  ovaal(ctx, -2, -4, 1.2, 1.4, KLEUR.wit);
  ovaal(ctx, 2, -4, 1.2, 1.4, KLEUR.wit);
  ctx.restore();
}

function tekenVisje(ctx, x, y, t, richting = 1, s = 1) {
  // Kikkervisje
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(richting * s, s);
  const k = Math.sin(t * 9) * 7;
  vorm(ctx, [-8, -6, -24, k * 0.5 - 2, -36, k, -24, k * 0.5 + 3, -8, 6], '#5d7a4c', INKT, 2, 0.4);
  ovaal(ctx, 0, 0, 14, 11, '#7b9b5c', INKT);
  ovaal(ctx, 5, -3, 4.5, 4.8, KLEUR.wit, INKT, 0, 1.4);
  ovaal(ctx, 6, -2.5, 2.2, 2.6, INKT);
  lijn(ctx, [5, 5, 9, 6, 12, 3], INKT, 1.4);
  ctx.restore();
}

function tekenSpeelvis(ctx, x, y, t, richting, kleur, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(richting * s, s);
  const k = Math.sin(t * 6) * 4;
  vlak(ctx, [-16, 0, -32, -12 + k, -28, 0, -32, 12 + k], kleur, INKT, 2);
  ovaal(ctx, 0, 0, 22, 13, kleur, INKT);
  lijn(ctx, [-4, -10, -8, 0, -4, 10], 'rgba(56,38,63,.4)', 1.5);
  lijn(ctx, [4, -11, 0, 0, 4, 11], 'rgba(56,38,63,.4)', 1.5);
  ovaal(ctx, 11, -3, 3.6, 4, KLEUR.wit, INKT, 0, 1.2);
  ovaal(ctx, 12, -3, 1.7, 2, INKT);
  ctx.restore();
}

// ───────────────────────── Vriendjes ─────────────────────────

function ogen(ctx, x1, x2, y, r, dicht, kleur = INKT) {
  for (const x of [x1, x2]) {
    if (dicht) lijn(ctx, [x - r * 1.2, y - 1, x, y + r * 0.8, x + r * 1.2, y - 1], kleur, Math.max(1.8, r * 0.55));
    else {
      ovaal(ctx, x, y, r, r * 1.2, kleur);
      ovaal(ctx, x + r * 0.35, y - r * 0.45, r * 0.36, r * 0.4, KLEUR.wit);
    }
  }
}

function zzz(ctx, x, y, t, kleur = KLEUR.wit) {
  for (let i = 0; i < 3; i++) {
    const f = (t * 0.4 + i / 3) % 1;
    ctx.globalAlpha = 1 - f;
    tekst(ctx, 'z', x + f * 30 + Math.sin(f * 6) * 7, y - f * 66, 17 + f * 20, kleur);
  }
  ctx.globalAlpha = 1;
}

function tekenFeesthoed(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  vlak(ctx, [-13, 2, 1, -32, 15, 2], KLEUR.petrol, INKT, 2);
  lijn(ctx, [-8, -8, 8, -5], KLEUR.boter, 3);
  lijn(ctx, [-3, -19, 6, -17], KLEUR.roze, 3);
  ovaal(ctx, 1, -33, 5, 5, KLEUR.koraal, INKT, 0, 1.6);
  ctx.restore();
}

function tekenMol(ctx, x, y, t, slaapt, s = 1, hoed = false) {
  ctx.save();
  ctx.translate(x, y);
  const adem = 1 + Math.sin(t * (slaapt ? 1.6 : 4)) * 0.025;
  ctx.scale(s, s * adem);
  vorm(ctx, [-34, -10, -37, -44, -20, -70, 0, -76, 20, -70, 37, -44, 34, -10, 0, 2], '#6f5263', INKT, 2.8, 0.7);
  ovaal(ctx, 0, -24, 21, 23, '#9d8190');
  arceer(ctx, -24, -36, 11, 26, 'rgba(56,38,63,.3)', 5);
  ovaal(ctx, -18, -2, 13, 6.5, '#e9a0a6', INKT);
  ovaal(ctx, 18, -2, 13, 6.5, '#e9a0a6', INKT);
  const armY = slaapt ? -26 : -36 + Math.sin(t * 6) * 4;
  ovaal(ctx, -33, armY, 11, 9, '#e9a0a6', INKT, -0.4);
  ovaal(ctx, 33, armY, 11, 9, '#e9a0a6', INKT, 0.4);
  ogen(ctx, -11, 11, -53, 3.4, slaapt);
  ovaal(ctx, 0, -42, 9, 7, KLEUR.roze, INKT, 0, 2);
  ovaal(ctx, -2.5, -44, 2.4, 1.7, KLEUR.wit);
  lijn(ctx, [-6, -31, 0, -28, 6, -31], INKT, 2);
  lijn(ctx, [-10, -40, -25, -43], INKT, 1.1);
  lijn(ctx, [10, -40, 25, -43], INKT, 1.1);
  if (slaapt) {
    vorm(ctx, [-25, -64, -8, -84, 14, -88, 36, -74, 40, -64, 24, -72, 20, -64, 0, -70], KLEUR.petrol, INKT, 2, 0.5);
    ovaal(ctx, 39, -62, 7, 7, KLEUR.wit, INKT, 0, 1.8);
  } else if (hoed) tekenFeesthoed(ctx, 4, -74);
  ctx.restore();
}

function tekenEgel(ctx, x, y, t, richting = 1, o = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(richting, 1);
  const p = [-36, -4];
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + (i / 12) * Math.PI * 0.92;
    const r = i % 2 ? 48 : 33;
    p.push(Math.cos(a) * r - 4, Math.sin(a) * r * 0.95 - 6);
  }
  p.push(24, -4);
  vlak(ctx, p, '#8c5b42', INKT, 2.4);
  for (const [a, b] of [[-28, -18], [-16, -30], [-2, -36], [-22, -9], [-8, -18]]) lijn(ctx, [a, b, a - 5, b - 7], INKT, 1.6);
  ovaal(ctx, 13, -20, 20, 19, '#eec9a0', INKT);
  ovaal(ctx, 30, -15, 9, 7, '#eec9a0', INKT, 0, 1.6);
  ovaal(ctx, 39, -17, 4.5, 4.5, INKT);
  ogen(ctx, 12, 26, -26, 2.8, o.slaapt);
  ovaal(ctx, 9, -16, 4.5, 3, 'rgba(224,109,87,.45)');
  ovaal(ctx, 6, -38, 5.5, 7, '#c99a72', INKT, -0.3, 1.8);
  ovaal(ctx, -16, -2, 8, 5, '#6b4535', INKT);
  ovaal(ctx, 10, -2, 8, 5, '#6b4535', INKT);
  if (o.sjaal) tekenSjaal(ctx, 6, -6, 0.9);
  if (o.hoed) tekenFeesthoed(ctx, 14, -38, 0.8);
  if (o.slaapt) zzz(ctx, 30, -50, t);
  ctx.restore();
}

function tekenKikker(ctx, x, y, t, o = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(o.schaal || 1, o.schaal || 1);
  ovaal(ctx, -23, -8, 14, 9, KLEUR.mos, INKT, -0.4);
  ovaal(ctx, 23, -8, 14, 9, KLEUR.mos, INKT, 0.4);
  ovaal(ctx, 0, -20, 26, 21, '#87b25a', INKT, 0, 2.6);
  ovaal(ctx, 0, -13, 15, 12 + Math.sin(t * 3) * 1.6, '#e3efb4', INKT, 0, 1.4);
  for (const k of [-1, 1]) {
    ovaal(ctx, k * 13, -40, 10.5, 10.5, '#87b25a', INKT);
    if (o.slaapt) lijn(ctx, [k * 13 - 6, -40, k * 13, -36, k * 13 + 6, -40], INKT, 2.2);
    else {
      ovaal(ctx, k * 13, -40, 6.5, 6.5, KLEUR.wit);
      ovaal(ctx, k * 13 + 1, -39, 3.4, 3.8, INKT);
    }
  }
  lijn(ctx, [-12, -26, -5, -21, 5, -21, 12, -26], INKT, 2.2);
  ovaal(ctx, -18, -24, 4, 2.6, 'rgba(224,109,87,.45)');
  ovaal(ctx, 18, -24, 4, 2.6, 'rgba(224,109,87,.45)');
  if (o.hoed) tekenFeesthoed(ctx, 0, -46, 0.75);
  if (o.slaapt) zzz(ctx, 20, -55, t);
  ctx.restore();
}

function tekenUil(ctx, x, y, t, o = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(o.schaal || 1, o.schaal || 1);
  const slag = o.vliegt ? Math.sin(t * 10) * 0.7 : 0.1;
  ovaal(ctx, -30, -34, 12, 24, '#8d6247', INKT, 0.5 + slag);
  ovaal(ctx, 30, -34, 12, 24, '#8d6247', INKT, -0.5 - slag);
  vlak(ctx, [-24, -58, -29, -83, -7, -68], '#a97a55', INKT);
  vlak(ctx, [24, -58, 29, -83, 7, -68], '#a97a55', INKT);
  ovaal(ctx, 0, -37, 29, 35, '#a97a55', INKT, 0, 2.6);
  ovaal(ctx, 0, -23, 19, 20, KLEUR.papier, INKT, 0, 1.4);
  for (const [a, b] of [[-8, -28], [6, -26], [-2, -18], [10, -15], [-11, -14]]) lijn(ctx, [a - 3, b - 2, a, b + 1, a + 3, b - 2], '#a97a55', 1.8);
  for (const k of [-1, 1]) ovaal(ctx, k * 11.5, -52, 13, 13, KLEUR.wit, INKT, 0, 2);
  ogen(ctx, -11, 11, -52, 5, o.slaapt || (!o.vliegt && t % 4 < 0.15));
  vlak(ctx, [-5, -44, 5, -44, 0, -34], KLEUR.mosterd, INKT, 1.8);
  lijn(ctx, [-10, -3, -10, 3], KLEUR.mosterd, 5);
  lijn(ctx, [10, -3, 10, 3], KLEUR.mosterd, 5);
  if (o.muts) tekenMuts(ctx, 0, -76, 0.95);
  if (o.slaapt) zzz(ctx, 30, -70, t);
  ctx.restore();
}

function tekenMaan(ctx, x, y, r, t, slaapt, kroon) {
  gloed(ctx, x, y, r * 2.6, '250,230,170', 0.8);
  ovaal(ctx, x, y, r, r, '#f8e6a4', INKT, 0, 3);
  for (const [a, b, c] of [[-0.55, -0.4, 0.13], [0.62, 0.22, 0.17], [-0.2, 0.66, 0.1]]) {
    ovaal(ctx, x + r * a, y + r * b, r * c, r * c, '#ecd386', INKT, 0, 1.2);
  }
  arceer(ctx, x + r * 0.55, y + r * 0.5, r * 0.3, r * 0.3, 'rgba(56,38,63,.2)', 6);
  ogen(ctx, x - r * 0.28, x + r * 0.28, y - r * 0.08, r * 0.085, slaapt);
  ovaal(ctx, x - r * 0.5, y + r * 0.18, r * 0.14, r * 0.09, 'rgba(224,109,87,.4)');
  ovaal(ctx, x + r * 0.5, y + r * 0.18, r * 0.14, r * 0.09, 'rgba(224,109,87,.4)');
  if (slaapt) {
    ovaal(ctx, x, y + r * 0.32, r * 0.08, r * 0.1, INKT);
    zzz(ctx, x - r - 34, y - r * 0.3, t);
  } else lijn(ctx, [x - r * 0.24, y + r * 0.24, x, y + r * 0.4, x + r * 0.24, y + r * 0.24], INKT, 3.5);
  if (kroon) {
    ctx.save();
    ctx.translate(x + r * 0.25, y - r * 0.96);
    ctx.rotate(0.24);
    tekenKroon(ctx, 0, 0, r / 40);
    ctx.restore();
  }
}

function tekenBij(ctx, x, y, t, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const slag = Math.sin(t * 28) * 0.3;
  ovaal(ctx, -3, -9, 5, 8, 'rgba(240,250,250,.95)', INKT, -0.5 - slag, 1.2);
  ovaal(ctx, 6, -9, 5, 8, 'rgba(240,250,250,.95)', INKT, 0.5 + slag, 1.2);
  ovaal(ctx, 0, 0, 12, 9, KLEUR.boter, INKT, 0, 1.8);
  lijn(ctx, [-3, -8, -4, 8], INKT, 3);
  lijn(ctx, [3, -8, 2, 8], INKT, 3);
  ovaal(ctx, 8, -2, 1.7, 2, INKT);
  lijn(ctx, [6, 3, 9, 4], INKT, 1);
  ctx.restore();
}

function tekenVlinder(ctx, x, y, t, kleur, s = 1) {
  const slag = 0.25 + Math.abs(Math.sin(t * 9)) * 0.75;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  for (const k of [-1, 1]) {
    ovaal(ctx, k * 8 * slag, -5, 9 * slag, 10, kleur, INKT, k * 0.5, 1.4);
    ovaal(ctx, k * 6 * slag, 7, 6 * slag, 6.5, kleur, INKT, -k * 0.4, 1.4);
  }
  ovaal(ctx, 0, 0, 2.2, 10, INKT);
  lijn(ctx, [0, -9, -5, -16], INKT, 1.2);
  lijn(ctx, [0, -9, 5, -16], INKT, 1.2);
  ctx.restore();
}

// ───────────────────────── Sneeuwkonijn ─────────────────────────

function tekenSneeuwbal(ctx, x, y, r, rol = 0) {
  ovaal(ctx, x, y - r, r, r, KLEUR.sneeuw, INKT, 0, 2.8);
  ctx.save();
  ctx.translate(x, y - r);
  ctx.rotate(rol);
  for (const [a, b] of [[-0.4, -0.3], [0.35, 0.1], [-0.1, 0.5], [0.3, -0.5]]) {
    lijn(ctx, [a * r - 6, b * r, a * r, b * r + 4, a * r + 6, b * r + 1], '#b9c4d6', 2.2);
  }
  ctx.restore();
  arceer(ctx, x + r * 0.45, y - r * 0.55, r * 0.4, r * 0.4, 'rgba(90,110,150,.3)', 6);
}

// o: hoofd, neus, sjaal, muts, leeft
function tekenSneeuwkonijn(ctx, x, y, t, o) {
  ctx.save();
  ctx.translate(x, y);
  if (o.leeft) {
    ctx.translate(Math.sin(t * 4) * 16, -Math.abs(Math.sin(t * 8)) * 14);
    ctx.rotate(Math.sin(t * 4) * 0.08);
  }
  tekenSneeuwbal(ctx, 0, 0, 46);
  if (o.leeft) {
    for (const k of [-1, 1]) lijn(ctx, [k * 36, -52, k * 62, -74 - Math.sin(t * 8 + k) * 14], '#7b5a45', 4);
  }
  ovaal(ctx, -18, -2, 17, 9, KLEUR.sneeuw, INKT);
  ovaal(ctx, 18, -2, 17, 9, KLEUR.sneeuw, INKT);
  if (o.hoofd) {
    for (const [dx, h] of [[-13, -0.2], [13, 0.22]]) {
      ctx.save();
      ctx.translate(dx, -138);
      ctx.rotate(h);
      ovaal(ctx, 0, -24, 9, 28, KLEUR.sneeuw, INKT, 0, 2.6);
      ovaal(ctx, 0, -23, 4, 18, '#cfdbe8');
      ctx.restore();
    }
    tekenSneeuwbal(ctx, 0, -84, 30);
    ogen(ctx, -10, 10, -120, 3.8, false);
    if (o.neus) vlak(ctx, [-4, -112, 4, -112, o.leeft ? 1 : 0, -96], '#e8833a', INKT, 1.6);
    lijn(ctx, [-9, -100, 0, -95, 9, -100], INKT, 2);
    for (const k of [-1, 1]) lijn(ctx, [k * 9, -108, k * 25, -111], INKT, 1.1);
    if (o.sjaal) tekenSjaal(ctx, 0, -86, 1.5);
    if (o.muts) tekenMuts(ctx, 0, -148, 1.1);
    for (const b of [-60, -42, -24]) ovaal(ctx, 0, b, 4, 4, INKT);
  }
  ctx.restore();
}

// ───────────────────────── Balthazar ─────────────────────────

const VOSVACHT = '#ec8a48';
const VOSCREME = '#fdf0d8';

// Het pad van een vorm (ook gebruikt voor brillenglazen en de modeshow).
function vormPad(ctx, soort, x, y, r) {
  ctx.beginPath();
  if (soort === 'vierkant') {
    const h = r * 0.88;
    ctx.moveTo(x - h + 4, y - h);
    ctx.arcTo(x + h, y - h, x + h, y + h, r * 0.2);
    ctx.arcTo(x + h, y + h, x - h, y + h, r * 0.2);
    ctx.arcTo(x - h, y + h, x - h, y - h, r * 0.2);
    ctx.arcTo(x - h, y - h, x + h, y - h, r * 0.2);
  } else if (soort === 'driehoek') {
    ctx.moveTo(x, y - r * 1.1);
    ctx.lineTo(x + r * 1.08, y + r * 0.78);
    ctx.lineTo(x - r * 1.08, y + r * 0.78);
  } else if (soort === 'ster') {
    for (let i = 0; i < 10; i++) {
      const s = i % 2 ? r * 0.56 : r * 1.2;
      const a = (i / 10) * TAU - Math.PI / 2;
      ctx.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s);
    }
  } else if (soort === 'hart') {
    ctx.moveTo(x, y + r);
    ctx.bezierCurveTo(x - r * 1.7, y - r * 0.15, x - r * 0.7, y - r * 1.4, x, y - r * 0.4);
    ctx.bezierCurveTo(x + r * 0.7, y - r * 1.4, x + r * 1.7, y - r * 0.15, x, y + r);
  } else ctx.arc(x, y, r, 0, TAU);
  ctx.closePath();
}

function tekenVorm(ctx, soort, x, y, r, kleur) {
  vormPad(ctx, soort, x, y, r);
  ctx.fillStyle = verf(ctx, kleur, x - r, y - r, x + r, y + r);
  ctx.fill();
}

function tekenHoed(ctx, soort, kleur, x, y) {
  if (!soort) return;
  if (soort === 'baret') {
    ovaal(ctx, x - 4, y - 2, 23, 10, kleur, null, -0.2);
    ovaal(ctx, x - 6, y - 12, 3.5, 4.5, kleur);
  } else if (soort === 'rand') {
    ovaal(ctx, x, y + 3, 39, 8, kleur, null, -0.05);
    vorm(ctx, [x - 17, y + 2, x - 14, y - 20, x, y - 25, x + 15, y - 20, x + 17, y + 2], kleur, null, 0, 0.5);
    vlak(ctx, [x - 17, y - 5, x + 17, y - 6, x + 17, y + 1, x - 17, y + 2], mengKleur(kleur, '#fff1d6', 0.55));
  } else if (soort === 'pet') {
    vorm(ctx, [x - 21, y + 3, x - 18, y - 14, x, y - 20, x + 18, y - 14, x + 21, y + 3], kleur, null, 0, 0.5);
    ovaal(ctx, x + 24, y + 2, 17, 5, mengKleur(kleur, '#8a3f9a', 0.25), null, 0.08);
    ovaal(ctx, x, y - 20, 4, 3.5, mengKleur(kleur, '#fff1d6', 0.5));
  } else {
    [[-20, 3, kleur], [-7, -4, VOSCREME], [7, -5, kleur], [20, 1, VOSCREME]].forEach(([dx, dy, k]) => tekenBloempje(ctx, x + dx, y + dy, 8.5, k, KLEUR.mosterd, null));
  }
}

/**
 * Balthazar Frederiks. o: t, richting, loop, lucht, draai, stijl {jas, hoed,
 * hoedKleur, bril, sjaal, schoen}, parasol, bel, slaapt, schaal
 */
function tekenBalthazar(ctx, x, y, o) {
  const t = o.t || 0;
  const st = o.stijl;
  const draait = o.draai != null;
  const s = o.schaal || 1;
  let breed = o.richting || 1;
  if (draait) {
    const c = Math.cos(o.draai * TAU * 2);
    breed *= (c < 0 ? -1 : 1) * Math.max(0.3, Math.abs(c));
  }
  const loopt = !!o.loop && !o.lucht && !draait;
  const wip = loopt ? -Math.abs(Math.sin(o.loop)) * 6 : draait ? -6 : Math.sin(t * 2.5 + 1) * 1.3;
  const broek = mengKleur(st.jas, '#4a2a6a', 0.46);
  const licht = mengKleur(st.jas, '#fff1d6', 0.42);

  ctx.save();
  ctx.translate(x, y + wip * s);
  ctx.scale(s * breed, s);

  // Parasol om mee te zweven.
  if (o.parasol) {
    lijn(ctx, [20, -54, 24, -172], '#b97f55', 4);
    ctx.save();
    ctx.translate(20, -172);
    ctx.rotate(Math.sin(t * 2) * 0.08);
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(4, -26);
      ctx.arc(4, 8, 56, Math.PI + (i * Math.PI) / 6, Math.PI + ((i + 1) * Math.PI) / 6);
      ctx.fillStyle = i % 2 ? '#f6b7cd' : '#7fd0c6';
      ctx.fill();
    }
    ctx.restore();
  }

  // Een dikke, deftige staart.
  ctx.save();
  ctx.translate(-12, -34);
  ctx.rotate(0.42 + Math.sin(t * 3) * 0.14);
  ovaal(ctx, -30, 0, 34, 18, VOSVACHT);
  ovaal(ctx, -53, 0, 15, 13, VOSCREME);
  ctx.restore();

  // Wijde broek en plateauschoenen.
  const been = (hx, vx, vy) => {
    vlak(ctx, [hx - 6, -38, hx + 6, -38, vx + 11, vy - 3, vx - 11, vy - 3], broek);
    ovaal(ctx, vx + 3, vy, 11.5, 6, st.schoen);
  };
  if (draait || o.lucht) {
    been(-8, -20, -12);
    been(8, 19, -14);
  } else {
    const a = loopt ? Math.sin(o.loop) : 0;
    const b = loopt ? Math.cos(o.loop) : 0;
    been(-8, -10 + a * 12, -5 - Math.max(0, b) * 7 - wip);
    been(8, 10 - a * 12, -5 - Math.max(0, -b) * 7 - wip);
  }

  // Jasje met grote kragen.
  vorm(ctx, [-17, -69, 0, -73, 18, -69, 17, -52, 21, -33, 0, -29, -21, -33, -16, -52], st.jas, null, 0, 0.5);
  vlak(ctx, [-7, -70, 9, -70, 1, -47], VOSCREME);
  vlak(ctx, [-9, -71, -4, -70, 1, -48, -15, -59], licht);
  vlak(ctx, [11, -71, 6, -70, 1, -48, 17, -59], licht);
  for (const dy of [-42, -35]) ovaal(ctx, 1.5, dy, 2.6, 2.6, KLEUR.boter);

  const arm = (kant, hx, hy, bx, by) => {
    ctx.beginPath();
    ctx.moveTo(kant * 12 + 1, -62);
    ctx.quadraticCurveTo(bx, by, hx, hy);
    ctx.strokeStyle = mengKleur(st.jas, '#8a3f9a', 0.14);
    ctx.lineWidth = 9.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    ovaal(ctx, hx, hy, 6, 6, VOSVACHT);
  };
  if (o.parasol) { arm(-1, -34, -52, -30, -62); arm(1, 21, -58, 34, -52); }
  else if (draait) { arm(-1, -40, -96, -40, -60); arm(1, 30, -48, 38, -72); }
  else if (o.lucht) { arm(-1, -38, -74, -26, -54); arm(1, 40, -74, 28, -54); }
  else {
    const a = loopt ? Math.sin(o.loop) * 9 : Math.sin(t * 2.2) * 2;
    arm(-1, -27 + a, -43, -30, -58);
    arm(1, 29 + a, -46, 34, -60);
  }

  if (st.sjaal) {
    vlak(ctx, [-20, -71, 21, -71, 18, -61, -17, -61], st.sjaal);
    const w = Math.sin(t * 4) * 5;
    vlak(ctx, [-13, -63, -34 + w, -52, -40 + w, -40, -6, -60], st.sjaal);
  }

  // Oren.
  for (const [a, b, c] of [[-26, -102, -3], [10, -110, 33]]) {
    const top = a < 0 ? -27 : 31;
    vlak(ctx, [a, b, top, -142, c, -110], VOSVACHT);
    vlak(ctx, [a + 6, b - 5, top * 0.93, -131, c - 7, -111], VOSCREME);
    vlak(ctx, [top - 5, -131, top, -143, top + 4, -129], '#7a4a86');
  }

  ovaal(ctx, 2, -91, 29, 25, VOSVACHT);
  vorm(ctx, [-27, -88, -8, -85, 8, -93, 22, -84, 37, -84, 30, -72, 12, -63, -14, -68], VOSCREME, null, 0, 0.5);

  const dicht = draait || o.slaapt || t % 3.9 < 0.13;
  for (const ox of [-7, 17]) {
    if (dicht) lijn(ctx, [ox - 4.5, -96, ox, draait ? -100 : -93, ox + 4.5, -96], INKT, 2.6);
    else {
      ovaal(ctx, ox, -95, 3.7, 4.6, INKT);
      ovaal(ctx, ox + 1.3, -97, 1.4, 1.6, KLEUR.wit);
      // Zwierige wimpers.
      lijn(ctx, [ox - 5, -101, ox + 4, -102.5, ox + 8, -106], '#9a4a3a', 2);
    }
  }
  ovaal(ctx, -16, -80, 5.5, 3.5, 'rgba(224,90,110,.38)');
  ovaal(ctx, 27, -82, 5, 3.3, 'rgba(224,90,110,.38)');
  ovaal(ctx, 14, -82, 5.5, 4.2, INKT);
  ovaal(ctx, 12.5, -83.5, 1.6, 1.2, KLEUR.wit);
  lijn(ctx, [6, -73, 13, -71, 22, -76], INKT, 1.9);

  if (st.bril) {
    ctx.lineWidth = 2.8;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#2aa5a0';
    for (const ox of [-8, 17]) {
      vormPad(ctx, st.bril, ox, -95, st.bril === 'ster' ? 9 : 9.5);
      ctx.fillStyle = 'rgba(255,214,110,.34)';
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(1, -96);
    ctx.quadraticCurveTo(4.5, -99, 8, -96);
    ctx.stroke();
  }

  tekenHoed(ctx, st.hoed, st.hoedKleur, 3, -116);

  if (o.bel) {
    ctx.beginPath();
    ctx.arc(3, -100, 56, 0, TAU);
    ctx.fillStyle = 'rgba(214,244,245,.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(253,248,236,.85)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

// ───────────────────────── Wegwijzers ─────────────────────────

// Zwevende toets die laat zien wat je kunt indrukken.
function tekenToets(ctx, x, y, soort, t) {
  const d = Math.sin(t * 5) * 5;
  // Met een controller: de vierkantknop in plaats van de spatiebalk.
  if (soort === 'spatie' && Pad.actief) {
    ctx.save();
    ctx.translate(x, y + d);
    gloed(ctx, 0, 0, 80, '250,226,140', 0.8);
    ovaal(ctx, 0, 6, 33, 33, KLEUR.lavendel);
    ovaal(ctx, 0, 0, 33, 33, KLEUR.wit);
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#d85f9c';
    ctx.strokeRect(-13, -13, 26, 26);
    ctx.restore();
    return;
  }
  const b = soort === 'spatie' ? 132 : 58;
  const blok = [-b / 2, -27, 0, -29, b / 2, -27, b / 2 + 2, 0, b / 2, 25, 0, 27, -b / 2, 25, -b / 2 - 2, 0];
  ctx.save();
  ctx.translate(x, y + d);
  gloed(ctx, 0, 0, b * 0.95, '250,226,140', 0.8);
  ctx.translate(0, 6);
  vorm(ctx, blok, KLEUR.lavendel, INKT, 3, 0.4);
  ctx.translate(0, -6);
  vorm(ctx, blok, KLEUR.wit, INKT, 3, 0.4);
  if (soort === 'spatie') {
    ster(ctx, -40, 0, 11, t * 2);
    lijn(ctx, [-18, -3, -18, 9, 34, 9, 34, -3], KLEUR.pruim, 5);
    ster(ctx, 51, -5, 7, -t * 2);
  } else {
    ctx.rotate({ omhoog: 0, rechts: Math.PI / 2, omlaag: Math.PI, links: -Math.PI / 2 }[soort]);
    vlak(ctx, [0, -17, 17, 2, 7, 2, 7, 16, -7, 16, -7, 2, -17, 2], KLEUR.pruim, INKT, 1.6);
  }
  ctx.restore();
}

function tekenWijspijl(ctx, x, y, hoek, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(hoek);
  ctx.translate(Math.sin(t * 6) * 9, 0);
  gloed(ctx, 0, 0, 58, '250,215,110', 0.75);
  vlak(ctx, [-28, -11, 2, -11, 2, -26, 34, 0, 2, 26, 2, 11, -28, 11], KLEUR.mosterd, INKT, 4);
  lijn(ctx, [-22, -4, -2, -4], KLEUR.boter, 3);
  ctx.restore();
}
