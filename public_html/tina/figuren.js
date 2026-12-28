'use strict';
// Tina, Balthazar, hun vriendjes en alle spulletjes. Alles is met de hand op het canvas
// getekend; (x, y) is meestal de plek waar iets op de grond staat.

// ───────────────────────── Tina ─────────────────────────

// Welke kleur tutu en wat ze in haar haar heeft (met ○ en △ te veranderen).
const TINA_STIJL = { tutu: '#e8869c', hoofd: 'bloem' };

const ARMKLEUR = '#e3eaf1';

function tekenOor(ctx, x, y, hoek, binnen = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(hoek);
  ovaal(ctx, 0, -25, 7.5, 28, KLEUR.wit);
  if (binnen > 0.1) ovaal(ctx, 0.8, -25, 3.2 * binnen, 20, KLEUR.blos);
  ctx.restore();
}

function ledemaat(ctx, punten, kleur, dikte) {
  ctx.beginPath();
  ctx.moveTo(punten[0], punten[1]);
  ctx.quadraticCurveTo(punten[2], punten[3], punten[4], punten[5]);
  ctx.strokeStyle = kleur;
  ctx.lineWidth = dikte;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function tekenBeen(ctx, heup, knie, voet, schoen, hoek = 0) {
  ledemaat(ctx, [...heup, ...knie, ...voet], KLEUR.wit, 7);
  if (schoen) {
    ledemaat(ctx, [voet[0] - 4, voet[1] - 8, voet[0], voet[1] - 5, voet[0] + 4, voet[1] - 9], KLEUR.rozeDiep, 2.8);
    ovaal(ctx, voet[0] + 3, voet[1], 9, 4.6, KLEUR.roze, null, hoek);
  } else ovaal(ctx, voet[0] + 2, voet[1], 8, 4.6, KLEUR.wit, null, hoek);
}

function tekenTutu(ctx, y, w, kleur, t) {
  const laag = (yy, breed, k) => {
    const g = Math.sin(t * 3) * 1.2;
    vlak(ctx, [-10, yy - 10, 10, yy - 10, breed, yy + g, breed - 6, yy + 8, breed * 0.55, yy + 3, breed * 0.28, yy + 10,
      0, yy + 4, -breed * 0.28, yy + 10, -breed * 0.55, yy + 3, -breed + 6, yy + 8, -breed, yy - g], k);
  };
  laag(y + 2, w, mengKleur(kleur, '#5b3f6e', 0.22));
  laag(y - 3, w * 0.8, kleur);
}

// ───────────────────────── De pirouette ─────────────────────────
// Geen plat plaatje dat omklapt, maar een echte draai: alles wat niet rond is
// (snuit, ogen, oren, staart, armen, been) schuift om de as heen.
// Hoek 0 = opzij kijken, π/2 = naar ons toe, 3π/2 = van ons af.

// Hoe ver de draai is bij d (0..1): twee rondjes, zacht op gang en zacht uit.
// `begin` is de hoek waaronder de figuur stilstaat, zodat de draai naadloos begint en eindigt.
function draaiStand(d, begin) {
  const zacht = d * 0.5 + glad(0, 1, d) * 0.5;
  const hoek = begin + zacht * TAU * 2;
  return {
    op: glad(0, 0.18, d) * glad(0, 0.18, 1 - d),   // armen en been gaan omhoog en weer omlaag
    // Waar iets zit dat `vanaf` radialen van de neus om de as staat:
    // [links/rechts, voor (+) of achter (−)].
    plek: (vanaf, r = 1) => [Math.cos(hoek + vanaf) * r, Math.sin(hoek + vanaf)],
  };
}

function tekenTinaDraai(ctx, x, y, o) {
  const t = o.t || 0;
  const s = o.schaal || 1;
  const { op, plek } = draaiStand(o.draai, TAU / 6);
  const [c, z] = plek(0);                          // de kant van de neus
  const tutu = TINA_STIJL.tutu;
  const wip = -7 * op;                             // op de punt van de teen

  ctx.save();
  ctx.translate(x, y + wip * s);
  ctx.scale(s * (o.richting || 1), s);

  const vleugels = () => {
    const slag = (0.75 + Math.sin(t * 9) * 0.25) * Math.max(0.35, Math.abs(z));
    for (const kant of [-1, 1]) {
      ctx.save();
      ctx.translate(kant * 6, -76);
      ctx.scale(kant * slag, 1);
      ovaal(ctx, 27, -14, 30, 17, '#b8dcf0', null, -0.5);
      ovaal(ctx, 20, 14, 20, 12, '#f9d5d8', null, 0.45);
      ctx.restore();
    }
  };
  if (o.vleugels && z >= 0) vleugels();

  const [sx, sz] = plek(Math.PI, 17);
  const staart = () => ovaal(ctx, sx, -55, 8, 8, KLEUR.wit);
  if (sz < 0) staart();

  // Het ene been draagt, het andere wijst gebogen opzij (passé).
  const grond = -4 - wip;
  const [ax] = plek(TAU / 4);
  const [bx, bz] = plek(-TAU / 4);
  const standbeen = () => tekenBeen(ctx, [ax * 7, -56], [meng(ax * 9, 0, op), -30], [meng(ax * 9, 1, op), grond], o.schoenen);
  const vrijbeen = () => tekenBeen(ctx, [bx * 7, -56], [meng(bx * 9, bx * 27, op), meng(-30, -36, op)],
    [meng(bx * 9, bx * 4, op), meng(grond, -26, op)], o.schoenen, op * bx * 0.6);
  if (bz < 0) { vrijbeen(); standbeen(); } else { standbeen(); vrijbeen(); }

  const arm = (vanaf) => {
    const [kx, kz] = plek(vanaf);
    const hand = [kx * meng(17, 45, op), meng(-59, -90 + kz * 7, op)];
    ledemaat(ctx, [kx * 8, -81, kx * meng(26, 29, op), meng(-69, -73 + kz * 4, op), ...hand], ARMKLEUR, 6);
    ovaal(ctx, hand[0], hand[1], 4, 4, KLEUR.wit);
  };
  const armen = [TAU / 4, -TAU / 4];
  for (const a of armen) if (plek(a)[1] < 0) arm(a);

  const breed = meng(34, 47, op);                  // de tutu waaiert uit
  tekenTutu(ctx, -54, breed, tutu, t);
  const plooi = mengKleur(tutu, '#fff1d6', 0.45);  // plooien die meedraaien
  for (let i = 0; i < 6; i++) {
    const [px, pz] = plek((i / 6) * TAU);
    if (pz > 0.25) lijn(ctx, [px * 8, -63, px * breed * 0.72, -53 + pz * 3], plooi, 2.4);
  }
  if (sz >= 0) staart();

  vlak(ctx, [-10, -86, 10, -86, 8, -62, -8, -62], mengKleur(tutu, '#5b2a5e', 0.3));
  lijn(ctx, [-8, -63, 0, -61, 8, -63], mengKleur(tutu, '#fff1d6', 0.5), 3.6);
  if (o.vleugels && z < 0) vleugels();
  for (const a of armen) if (plek(a)[1] >= 0) arm(a);

  if (o.sjaal) {
    const rug = -c;
    vlak(ctx, [-13, -90, 14, -90, 13, -82, -12, -82], KLEUR.petrol);
    vlak(ctx, [rug * 9, -83, rug * 24 + Math.sin(t * 4) * 3, -62, rug * 15, -59, rug * 2, -82], KLEUR.petrol);
  }

  // Hoofd: het verste oor eerst.
  const hx = 5 * c;
  const binnen = klem(z + 0.6, 0, 1);
  for (const [ex] of [plek(1.75), plek(-1.75)].sort((p, q) => p[1] - q[1])) {
    tekenOor(ctx, hx + ex * 9, -117, ex * (0.2 + op * 0.14), binnen);
  }

  // Een bloem of strik zit opzij en draait mee; een diadeem of kransje rondom.
  const opzij = TINA_STIJL.hoofd === 'bloem' || TINA_STIJL.hoofd === 'strik';
  const [fx, fz] = plek(2.27, 13);
  const tooi = () => {
    ctx.save();
    ctx.translate(opzij ? hx + fx + 10 : hx - 3, 0);
    tekenTooi(ctx, TINA_STIJL.hoofd, tutu);
    ctx.restore();
  };
  if (opzij && fz < 0) tooi();

  ovaal(ctx, hx, -103, 21, 19, KLEUR.wit);
  ovaal(ctx, hx + c * 11, -97, 12, 9, KLEUR.wit);
  for (const a of [0.52, -0.52]) {                 // blij de ogen dicht
    const [ex, ez] = plek(a, 16);
    const w = 3.5 * Math.sqrt(Math.max(0, ez));
    if (ez > 0.15) lijn(ctx, [hx + ex - w, -106, hx + ex, -104, hx + ex + w, -106], INKT, 2.8);
  }
  for (const a of [0.75, -0.75]) {
    const [rx, rz] = plek(a, 16);
    if (rz > 0.45) ovaal(ctx, hx + rx, -98, 4 * rz, 2.6, KLEUR.blos);
  }
  const neus = hx + c * 21;
  if (z > -0.1) vlak(ctx, [neus - 3, -102, neus + 3, -102, neus, -98], KLEUR.rozeDiep);
  if (z > 0.2) lijn(ctx, [hx + c * 19 - 3, -93, hx + c * 19, -92, hx + c * 19 + 3, -94], KLEUR.pruim, 2);

  if (!opzij || fz >= 0) tooi();
  if (o.kroon) tekenKroon(ctx, hx - 1, -122, 0.72);

  if (o.bel) {
    ctx.beginPath();
    ctx.arc(3, -102, 56, 0, TAU);
    ctx.strokeStyle = '#e3eaf1';
    ctx.lineWidth = 3;
    ctx.stroke();
    lijn(ctx, [-34, -126, -24, -142, -8, -150], '#ffffff', 4);
  }
  ctx.restore();
}

/**
 * Tina Ballerina. o: richting, t, loop (loopfase), lucht, draai (0..1 of null),
 * schoenen, kroon, vleugels, bel (duikbel), sjaal, zwaai, schaal, slaapt,
 * rust {naam, f}: wat ze doet als ze stilstaat
 */
function tekenTina(ctx, x, y, o) {
  if (o.draai != null) return tekenTinaDraai(ctx, x, y, o);
  const t = o.t || 0;
  const s = o.schaal || 1;
  const breed = o.richting || 1;
  const loopt = !!o.loop && !o.lucht;
  const doet = !loopt && !o.lucht && !o.slaapt ? o.rust?.naam : null;
  const f = doet ? o.rust.f : 0;
  const golf = doet ? Math.sin(f * Math.PI) : 0;
  const op = doet ? glad(0, 0.2, f) * glad(0, 0.2, 1 - f) : 0;   // in en uit een houding
  let wip = loopt ? -Math.abs(Math.sin(o.loop)) * 5 : Math.sin(t * 2.2) * 1.1;
  if (doet === 'sprongetje') wip -= Math.abs(Math.sin(f * Math.PI * 2)) * 16;
  const zak = doet === 'plie' ? op * 10 : 0;

  ctx.save();
  ctx.translate(x, y + wip * s);
  ctx.scale(s * breed, s);

  if (o.vleugels) {
    const slag = 0.75 + Math.sin(t * 9) * 0.25;
    for (const kant of [-1, 1]) {
      ctx.save();
      ctx.translate(kant * 6, -76);
      ctx.scale(kant * slag, 1);
      ovaal(ctx, 27, -14, 30, 17, '#b8dcf0', null, -0.5);
      ovaal(ctx, 20, 14, 20, 12, '#f9d5d8', null, 0.45);
      ctx.restore();
    }
  }

  ovaal(ctx, -15, -55 + zak, 8, 8, KLEUR.wit);

  // Benen
  const heupA = [-6, -56 + zak];
  const heupB = [6, -56 + zak];
  const grond = -4 - wip;
  if (o.lucht) {
    tekenBeen(ctx, heupA, [-18, -38], [-34, -24], o.schoenen, 0.3);
    tekenBeen(ctx, heupB, [18, -40], [34, -34], o.schoenen, -0.3);
  } else if (loopt) {
    const a = Math.sin(o.loop);
    const b = Math.cos(o.loop);
    tekenBeen(ctx, heupA, [-6 + a * 9, -30], [-6 + a * 16, grond - Math.max(0, b) * 10], o.schoenen);
    tekenBeen(ctx, heupB, [6 - a * 9, -30], [6 - a * 16, grond - Math.max(0, -b) * 10], o.schoenen);
  } else if (doet === 'plie') {
    tekenBeen(ctx, heupA, [-8 - op * 16, -30 + zak * 0.5], [-11, grond], o.schoenen);
    tekenBeen(ctx, heupB, [8 + op * 16, -30 + zak * 0.5], [11, grond], o.schoenen);
  } else if (doet === 'arabesque') {
    tekenBeen(ctx, heupA, [-7 - op * 16, -30 - op * 16], [-8 - op * 36, grond - op * 46], o.schoenen, op * 0.6);
    tekenBeen(ctx, heupB, [7, -30], [7, grond], o.schoenen);
  } else {
    tekenBeen(ctx, heupA, [-8, -30], [-8, grond], o.schoenen);
    tekenBeen(ctx, heupB, [8, -30], [9, grond], o.schoenen);
  }

  ctx.save();
  ctx.translate(0, zak);
  const tutu = TINA_STIJL.tutu;
  tekenTutu(ctx, -54, o.lucht ? 40 : 34, tutu, t);

  // Lijfje
  const lijf = mengKleur(tutu, '#5b2a5e', 0.3);
  vlak(ctx, [-10, -86, 10, -86, 8, -62, -8, -62], lijf);
  lijn(ctx, [-8, -63, 0, -61, 8, -63], mengKleur(tutu, '#fff1d6', 0.5), 3.6);

  const arm = (kant, bx, by, hx, hy) => {
    ledemaat(ctx, [kant * 8, -81, bx, by, hx, hy], ARMKLEUR, 6);
    ovaal(ctx, hx, hy, 4, 4, KLEUR.wit);
  };
  const leng = (van, naar) => van + (naar - van) * op;
  if (o.lucht) { arm(-1, -26, -76, -40, -92); arm(1, 28, -76, 42, -94); }
  else if (loopt) {
    const a = Math.sin(o.loop) * 11;
    arm(-1, -22, -70, -15 + a, -58);
    arm(1, 22, -70, 17 + a, -58);
  } else if (doet === 'plie') { arm(-1, leng(-22, -28), -74, leng(-14, -40), leng(-60, -78)); arm(1, leng(22, 28), -74, leng(15, 42), leng(-60, -78)); }
  else if (doet === 'arabesque') { arm(-1, -24, -74, leng(-14, -38), leng(-60, -72)); arm(1, 26, leng(-70, -84), leng(15, 40), leng(-60, -102)); }
  else if (doet === 'gaap') { arm(-1, leng(-22, -34), leng(-70, -96), leng(-14, -24), leng(-60, -132)); arm(1, leng(22, 36), leng(-70, -96), leng(15, 30), leng(-60, -132)); }
  else if (doet === 'krab') { arm(-1, -22, -70, -14, -60); arm(1, leng(22, 40), leng(-70, -96), leng(15, 17) + Math.sin(t * 26) * 3 * op, leng(-60, -126)); }
  else {
    const a = Math.sin(t * 2.2) * 1.5;
    arm(-1, -23, -69, -14 + a, -59);
    arm(1, 23, -69, 15 + a, -59);
  }

  if (o.sjaal) {
    vlak(ctx, [-13, -90, 14, -90, 13, -82, -12, -82], KLEUR.petrol);
    vlak(ctx, [-9, -83, -24 + Math.sin(t * 4) * 3, -62, -15, -59, -2, -82], KLEUR.petrol);
  }

  // Hoofd en oren
  const zwaai = (o.zwaai || 0) + Math.sin(t * 2) * 0.04;
  const knik = doet === 'krab' ? op * 0.16 : doet === 'gaap' ? -op * 0.14 : o.slaapt ? 0.1 : 0;
  ctx.translate(2, -88);
  ctx.rotate(knik);
  ctx.translate(-2, 88);
  tekenOor(ctx, -7, -117, -0.22 - zwaai - (doet === 'oor' ? Math.sin(f * Math.PI * 3) * 0.25 : 0));
  tekenOor(ctx, 9, -118, 0.13 - zwaai * 1.3 + (doet === 'oor' ? golf * 1.25 : 0));

  ovaal(ctx, 3, -103, 21, 19, KLEUR.wit);
  ovaal(ctx, 13, -97, 12, 9, KLEUR.wit);

  const blik = doet === 'kijk' ? -Math.sin(f * TAU) * 6 : 0;
  const dicht = o.slaapt || (doet === 'gaap' && golf > 0.4) || t % 3.4 < 0.13;
  for (const ox of [6, 18]) {
    if (dicht) lijn(ctx, [ox - 3.5 + blik, -106, ox + blik, -104, ox + 3.5 + blik, -106], INKT, 2.8);
    else {
      ovaal(ctx, ox + blik, -107, 2.9, 4.4, INKT);
      ovaal(ctx, ox + 1 + blik, -109, 1.3, 1.4, KLEUR.wit);
    }
  }
  ovaal(ctx, 6 + blik * 0.5, -98, 4, 2.6, KLEUR.blos);
  vlak(ctx, [21 + blik, -102, 27 + blik, -102, 24 + blik, -98], KLEUR.rozeDiep);
  if (doet === 'gaap' && golf > 0.3) ovaal(ctx, 20, -92, 3.6, 2 + golf * 3.4, KLEUR.pruim);
  else lijn(ctx, [19 + blik, -93, 22 + blik, -92, 25 + blik, -94], KLEUR.pruim, 2);

  tekenTooi(ctx, TINA_STIJL.hoofd, tutu);
  if (o.kroon) tekenKroon(ctx, 2, -122, 0.72);
  ctx.restore();

  if (o.bel) {
    ctx.beginPath();
    ctx.arc(3, -102, 56, 0, TAU);
    ctx.strokeStyle = '#e3eaf1';
    ctx.lineWidth = 3;
    ctx.stroke();
    lijn(ctx, [-34, -126, -24, -142, -8, -150], '#ffffff', 4);
  }
  ctx.restore();
}

// Wat er in Tina's haar zit.
function tekenTooi(ctx, soort, kleur) {
  if (soort === 'bloem') tekenBloempje(ctx, -10, -120, 7.5, KLEUR.lavendel);
  else if (soort === 'strik') {
    const k = mengKleur(kleur, '#3a2468', 0.18);
    vlak(ctx, [-10, -119, -23, -128, -23, -112], k);
    vlak(ctx, [-10, -119, 3, -128, 3, -112], k);
    ovaal(ctx, -10, -119, 3.6, 3.6, mengKleur(kleur, '#fff1d6', 0.4));
  } else if (soort === 'diadeem') {
    lijn(ctx, [-15, -112, 3, -123, 20, -116], KLEUR.mosterd, 3.4);
    for (const [a, b] of [[-8, -119], [3, -123], [13, -120]]) ovaal(ctx, a, b, 3, 3, '#7fb6e4');
  } else {
    for (const [a, b, k] of [[-12, -117, kleur], [-2, -122, KLEUR.boter], [9, -122, '#7fb6e4']]) tekenBloempje(ctx, a, b, 5.6, k, KLEUR.wit, null);
  }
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
      ovaal(ctx, x, y, r * 0.82, r, kleur);
      ovaal(ctx, x + r * 0.28, y - r * 0.4, r * 0.32, r * 0.34, KLEUR.wit);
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
  const zwaait = !slaapt && t % 8 < 2 ? Math.sin((t % 8) * Math.PI / 2) : 0;
  ovaal(ctx, -33, armY, 11, 9, '#e9a0a6', INKT, -0.4);
  ovaal(ctx, 33 + zwaait * 6 + Math.sin(t * 12) * 4 * zwaait, armY - zwaait * 24, 11, 9, '#e9a0a6', INKT, 0.4);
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
  const snuf = !o.slaapt && (t + 2) % 6 < 1.4 ? Math.sin(t * 22) * 1.8 : 0;
  ovaal(ctx, 30, -15 + snuf, 9, 7, '#eec9a0', INKT, 0, 1.6);
  ovaal(ctx, 39, -17 + snuf * 1.4, 4.5, 4.5, INKT);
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
  const hap = (t * 0.9 + x * 0.01) % 7;
  if (!o.slaapt && hap < 1.6) {
    // Een vliegje cirkelt rond, en dan: tong!
    const vx = 40 + Math.cos(t * 7) * 6;
    const vy = -52 + Math.sin(t * 9) * 5;
    if (hap < 1.35) ovaal(ctx, vx, vy, 3, 2.4, KLEUR.pruim);
    if (hap > 1.1) lijn(ctx, [4, -23, meng(4, vx, Math.sin(((hap - 1.1) / 0.5) * Math.PI)), meng(-23, vy, Math.sin(((hap - 1.1) / 0.5) * Math.PI))], '#e8869c', 4);
  }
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
  const om = !o.slaapt && !o.vliegt && t % 9 > 6 ? Math.sin(((t % 9) - 6) / 3 * TAU) * 7 : 0;
  for (const k of [-1, 1]) ovaal(ctx, k * 11.5 + om, -52, 13, 13, KLEUR.wit, INKT, 0, 2);
  ogen(ctx, -11 + om, 11 + om, -52, 5, o.slaapt || (!o.vliegt && t % 4 < 0.15));
  vlak(ctx, [-5 + om, -44, 5 + om, -44, om, -34], KLEUR.mosterd, INKT, 1.8);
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

// Balthazar draait net zo, met zijn jas die uitwaaiert.
function tekenBalthazarDraai(ctx, x, y, o) {
  const t = o.t || 0;
  const st = o.stijl;
  const s = o.schaal || 1;
  const { op, plek } = draaiStand(o.draai, TAU / 12);
  const [c, z] = plek(0);
  const wip = -7 * op;
  const broek = mengKleur(st.jas, '#2a1e4a', 0.5);
  const licht = mengKleur(st.jas, '#fff1d6', 0.4);

  ctx.save();
  ctx.translate(x, y + wip * s);
  ctx.scale(s * (o.richting || 1), s);

  if (o.parasol) {
    lijn(ctx, [c * 22, -60, c * 26, -172], KLEUR.hout, 4);
    ctx.save();
    ctx.translate(c * 22, -172);
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(c * 4, -26);
      ctx.arc(c * 4, 8, 54, Math.PI + (i * Math.PI) / 6, Math.PI + ((i + 1) * Math.PI) / 6);
      ctx.fillStyle = i % 2 ? '#f3b4ae' : '#5fb5a8';
      ctx.fill();
    }
    ctx.restore();
  }

  // De staart wijst naar achteren; van voren of van achteren zie je alleen de pluim.
  const staart = () => {
    const kant = klem(c * 1.2, -1, 1);
    const bol = 1 - Math.abs(kant);
    if (bol > 0.1) {
      ovaal(ctx, -c * 8, -38, 15 * bol, 17, VOSVACHT);
      ovaal(ctx, -c * 8, -28, 9 * bol, 8, VOSCREME);
    }
    ctx.save();
    ctx.translate(-kant * 9, -48);
    ctx.scale(Math.abs(kant) < 0.05 ? 0.05 : kant, 1);
    ctx.rotate(0.55 - op * 0.3);
    vorm(ctx, [4, -5, -20, -16, -46, -15, -66, -2, -48, 13, -22, 12, 4, 7], VOSVACHT, null, 0, 0.6);
    vorm(ctx, [-44, -15, -66, -2, -48, 13, -40, 2], VOSCREME, null, 0, 0.4);
    ctx.restore();
  };
  if (z > 0) staart();

  const [ax] = plek(TAU / 4);
  const [bx, bz] = plek(-TAU / 4);
  const been = (hx, vx, vy) => {
    vlak(ctx, [hx - 5, -54, hx + 5, -54, vx + 7.5, vy - 3, vx - 7.5, vy - 3], broek);
    ovaal(ctx, vx + c * 4, vy, meng(7, 10, Math.abs(c)), 5.2, st.schoen);
  };
  const standbeen = () => been(ax * 6, meng(ax * 8, 0, op), -5 - wip);
  const vrijbeen = () => been(bx * 6, meng(bx * 8, bx * 24, op), meng(-5 - wip, -23, op));
  if (bz < 0) { vrijbeen(); standbeen(); } else { standbeen(); vrijbeen(); }

  const arm = (vanaf) => {
    const [kx, kz] = plek(vanaf);
    const vast = o.parasol && vanaf < 0;
    const hand = vast ? [c * 22, -68] : [kx * meng(17, 46, op), meng(-57, -92 + kz * 7, op)];
    ledemaat(ctx, [kx * 9, -81, kx * meng(29, 30, op), meng(-67, -73 + kz * 4, op), ...hand],
      mengKleur(st.jas, '#3a2468', 0.16), 7.5);
    ovaal(ctx, hand[0], hand[1], 4.6, 4.6, VOSVACHT);
  };
  const armen = [TAU / 4, -TAU / 4];
  for (const a of armen) if (plek(a)[1] < 0) arm(a);

  const k = 1 + op * 0.3;
  vorm(ctx, [-12, -87, 0, -89, 13, -87, 14, -70, 11, -59, 19 * k, -38, 4, -46, -5, -40, -19 * k, -34, -13, -58, -15, -72], st.jas, null, 0, 0.4);
  if (z > -0.1) {                                  // kraag en knopen zitten voorop
    ctx.save();
    ctx.translate(2 + (c - 0.87) * 11, 0);
    ctx.scale(klem(z + 0.55, 0.05, 1), 1);
    ctx.translate(-2, 0);
    vlak(ctx, [-6, -88, 8, -88, 2, -66], VOSCREME);
    vlak(ctx, [-8, -89, -3, -88, 2, -67, -13, -77], licht);
    vlak(ctx, [10, -89, 5, -88, 2, -67, 14, -77], licht);
    for (const dy of [-62, -54]) ovaal(ctx, 2, dy, 2.4, 2.4, KLEUR.boter);
    ctx.restore();
  } else lijn(ctx, [0, -86, c * 5, -50], broek, 2.4);
  if (z <= 0) staart();
  for (const a of armen) if (plek(a)[1] >= 0) arm(a);

  if (st.sjaal) {
    const rug = -c;
    const w = Math.sin(t * 4) * 4;
    vlak(ctx, [-14, -92, 15, -92, 13, -83, -12, -83], st.sjaal);
    vlak(ctx, [rug * 9, -85, rug * 29 + w, -76, rug * 34 + w, -65, rug * 3, -82], st.sjaal);
  }

  const hx = 4 * c - 2.5;
  for (const [ex] of [plek(1.75), plek(-1.75)].sort((p, q) => p[1] - q[1])) {
    const m = hx + ex * 12;
    const tip = m + ex * 8;
    vlak(ctx, [m - 7, -112, tip, -142, m + 8, -112], VOSVACHT);
    if (z > -0.15) vlak(ctx, [m - 3.5, -115, m + ex * 6, -134, m + 4, -115], VOSCREME);
    vlak(ctx, [tip - 4, -134, tip, -143, tip + 4, -133], '#5f3d3a');
  }

  // Snuit en wangen: van ons af gezien steken ze alleen aan de rand uit.
  const links = hx + Math.min(-21, 36 * c);
  const rechts = hx + Math.max(21, 36 * c);
  const snuit = () => {
    const v = Math.max(0, z);
    vlak(ctx, [hx - 9 * v + 6 * c, -110, hx + 9 * v + 9 * c, -108, hx + 36 * c + 3 * v, -96, hx + 14 * c, -89, hx - 3 * v, -92], VOSVACHT);
    vorm(ctx, [links, -95, hx + 12 * c - 6, -97, hx + 12 * c + 6, -97, rechts, -95,
      hx + (rechts - hx) * 0.7, -87, hx + 11 * c + 6, -83, hx + 11 * c - 6, -84, hx + (links - hx) * 0.7, -87], VOSCREME, null, 0, 0.3);
  };
  if (z <= -0.2) snuit();
  ovaal(ctx, hx, -103, 19, 17, VOSVACHT);
  if (z > -0.2) {
    snuit();
    ovaal(ctx, hx + 37 * c, -96 + 3 * (1 - Math.abs(c)), 4, 3.6, KLEUR.pruim);
  }
  if (z > 0.2) lijn(ctx, [hx + 24 * c - 4, -89, hx + 24 * c + 2, -88, hx + 24 * c + 5, -90], KLEUR.pruim, 2);

  const ogen = [plek(0.55, 14), plek(-0.55, 14)].filter(([, ez]) => ez > 0.15);
  for (const [ex] of ogen) lijn(ctx, [hx + ex - 3.5, -104, hx + ex, -106, hx + ex + 3.5, -104], INKT, 2.8);
  if (st.bril) {
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#2f6b73';
    for (const [ex, ez] of ogen) {
      vormPad(ctx, st.bril, hx + ex, -104, 4.5 + 2.5 * ez);
      ctx.stroke();
    }
    if (ogen.length === 2) lijn(ctx, [hx + (ogen[0][0] + ogen[1][0]) / 2 - 1, -105, hx + (ogen[0][0] + ogen[1][0]) / 2 + 1, -106], '#2f6b73', 2.4);
  }

  if (st.hoed) {
    ctx.save();
    ctx.translate(hx + 1.5, -118);
    ctx.rotate(-0.06 * c);
    ctx.scale(0.8, 0.8);
    if (st.hoed === 'pet') {
      // De klep van de pet draait mee.
      const klep = () => ovaal(ctx, 24 * c, 2, meng(12, 17, Math.abs(c)), 5, mengKleur(st.hoedKleur, '#8a3f9a', 0.25), null, 0.08 * c);
      if (z < 0) klep();
      vorm(ctx, [-21, 3, -18, -14, 0, -20, 18, -14, 21, 3], st.hoedKleur, null, 0, 0.5);
      ovaal(ctx, 0, -20, 4, 3.5, mengKleur(st.hoedKleur, '#fff1d6', 0.5));
      if (z >= 0) klep();
    } else tekenHoed(ctx, st.hoed, st.hoedKleur, 0, 0);
    ctx.restore();
  }

  if (o.bel) {
    ctx.beginPath();
    ctx.arc(3, -102, 56, 0, TAU);
    ctx.strokeStyle = '#e3eaf1';
    ctx.lineWidth = 3;
    ctx.stroke();
    lijn(ctx, [-34, -126, -24, -142, -8, -150], '#ffffff', 4);
  }
  ctx.restore();
}

/**
 * Balthazar Frederiks. o: t, richting, loop, lucht, draai, stijl {jas, hoed,
 * hoedKleur, bril, sjaal, schoen}, parasol, bel, slaapt, schaal,
 * rust {naam, f}: wat hij doet als hij stilstaat
 */
function tekenBalthazar(ctx, x, y, o) {
  if (o.draai != null) return tekenBalthazarDraai(ctx, x, y, o);
  const t = o.t || 0;
  const st = o.stijl;
  const s = o.schaal || 1;
  const breed = o.richting || 1;
  const loopt = !!o.loop && !o.lucht;
  const doet = !loopt && !o.lucht && !o.slaapt ? o.rust?.naam : null;
  const f = doet ? o.rust.f : 0;
  const golf = doet ? Math.sin(f * Math.PI) : 0;
  const op = doet ? glad(0, 0.2, f) * glad(0, 0.2, 1 - f) : 0;
  const wip = loopt ? -Math.abs(Math.sin(o.loop)) * 5 : Math.sin(t * 2.5 + 1) * 1.1;
  const broek = mengKleur(st.jas, '#2a1e4a', 0.5);
  const licht = mengKleur(st.jas, '#fff1d6', 0.4);

  ctx.save();
  ctx.translate(x, y + wip * s);
  ctx.scale(s * breed, s);

  // Parasol om mee te zweven.
  if (o.parasol) {
    lijn(ctx, [22, -60, 26, -172], KLEUR.hout, 4);
    ctx.save();
    ctx.translate(22, -172);
    ctx.rotate(Math.sin(t * 2) * 0.08);
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(4, -26);
      ctx.arc(4, 8, 54, Math.PI + (i * Math.PI) / 6, Math.PI + ((i + 1) * Math.PI) / 6);
      ctx.fillStyle = i % 2 ? '#f3b4ae' : '#5fb5a8';
      ctx.fill();
    }
    ctx.restore();
  }

  // Een dikke, deftige staart.
  ctx.save();
  ctx.translate(-9, -48);
  ctx.rotate(0.55 + Math.sin(t * 3) * 0.12 + (doet === 'staart' ? Math.sin(f * Math.PI * 4) * 0.5 * op : 0));
  vorm(ctx, [4, -5, -20, -16, -46, -15, -66, -2, -48, 13, -22, 12, 4, 7], VOSVACHT, null, 0, 0.6);
  vorm(ctx, [-44, -15, -66, -2, -48, 13, -40, 2], VOSCREME, null, 0, 0.4);
  ctx.restore();

  // Strakke broek met wijde pijpen en plateauschoenen.
  const been = (hx, vx, vy) => {
    vlak(ctx, [hx - 5, -54, hx + 5, -54, vx + 8, vy - 3, vx - 7, vy - 3], broek);
    ovaal(ctx, vx + 4, vy, 10, 5.2, st.schoen);
  };
  if (o.lucht) {
    been(-6, -22, -18);
    been(6, 22, -20);
  } else {
    const a = loopt ? Math.sin(o.loop) : 0;
    const b = loopt ? Math.cos(o.loop) : 0;
    been(-6, -8 + a * 14, -5 - Math.max(0, b) * 9 - wip);
    been(6, 8 - a * 14, -5 - Math.max(0, -b) * 9 - wip);
  }

  // Buigen en dan weer overeind.
  if (doet === 'buig') {
    ctx.translate(0, -52);
    ctx.rotate(op * 0.32);
    ctx.translate(0, 52);
  }

  // Lange jas met grote kragen.
  vorm(ctx, [-12, -87, 0, -89, 13, -87, 14, -70, 11, -59, 19, -38, 4, -46, -5, -40, -19, -34, -13, -58, -15, -72], st.jas, null, 0, 0.4);
  vlak(ctx, [-6, -88, 8, -88, 2, -66], VOSCREME);
  vlak(ctx, [-8, -89, -3, -88, 2, -67, -13, -77], licht);
  vlak(ctx, [10, -89, 5, -88, 2, -67, 14, -77], licht);
  for (const dy of [-62, -54]) ovaal(ctx, 2, dy, 2.4, 2.4, KLEUR.boter);

  const arm = (kant, bx, by, hx, hy) => {
    ledemaat(ctx, [kant * 9, -81, bx, by, hx, hy], mengKleur(st.jas, '#3a2468', 0.16), 7.5);
    ovaal(ctx, hx, hy, 4.6, 4.6, VOSVACHT);
  };
  const leng = (van, naar) => van + (naar - van) * op;
  if (o.parasol) { arm(-1, -26, -70, -30, -58); arm(1, 34, -64, 23, -68); }
  else if (o.lucht) { arm(-1, -24, -74, -38, -92); arm(1, 26, -74, 40, -92); }
  else if (loopt) {
    const a = Math.sin(o.loop) * 11;
    arm(-1, -20, -68, -16 + a, -54);
    arm(1, 20, -68, 17 + a, -54);
  } else {
    // Achterste poot netjes op de heup.
    arm(-1, -27, -68, -11, -59);
    if (doet === 'spiegel') arm(1, leng(22, 36), leng(-68, -70), leng(17, 36), leng(-56, -90));
    else if (doet === 'hoed') arm(1, leng(22, 40), leng(-68, -92), leng(17, 17), leng(-56, -122));
    else if (doet === 'das') arm(1, leng(22, 30), leng(-68, -64), leng(17, 9) + Math.sin(t * 9) * 2 * op, leng(-56, -80));
    else if (doet === 'buig') arm(1, leng(22, 28), leng(-68, -60), leng(17, 4), leng(-56, -68));
    else arm(1, 26, -66, 18 + Math.sin(t * 2.2) * 1.5, -55);
  }

  if (st.sjaal) {
    vlak(ctx, [-14, -92, 15, -92, 13, -83, -12, -83], st.sjaal);
    const w = Math.sin(t * 4) * 4;
    vlak(ctx, [-9, -85, -29 + w, -76, -34 + w, -65, -3, -82], st.sjaal);
  }

  // Hoofd: oren, kop, snuit.
  const tip = (dx) => (doet === 'oor' ? Math.sin(f * Math.PI * 3) * dx : 0);
  vlak(ctx, [-15, -106, -14 - tip(7), -141, 1, -118], VOSVACHT);
  vlak(ctx, [-11, -111, -12 - tip(6), -133, -3, -117], VOSCREME);
  vlak(ctx, [-16, -133, -14 - tip(7), -142, -8, -133], '#5f3d3a');
  vlak(ctx, [3, -118, 19 + tip(7), -143, 21, -108], VOSVACHT);
  vlak(ctx, [8, -117, 17 + tip(6), -135, 17, -112], VOSCREME);
  vlak(ctx, [13, -135, 19 + tip(7), -144, 23, -133], '#5f3d3a');

  ovaal(ctx, 1, -103, 19, 17, VOSVACHT);
  vlak(ctx, [8, -112, 24, -105, 38, -97, 34, -92, 14, -89], VOSVACHT);
  vorm(ctx, [-19, -99, -4, -97, 12, -100, 36, -95, 28, -88, 12, -83, -4, -86, -23, -88], VOSCREME, null, 0, 0.3);
  ovaal(ctx, 37, -96, 4, 3.6, KLEUR.pruim);

  const blik = doet === 'kijk' ? -Math.sin(f * TAU) * 5 : 0;
  const zwijmel = doet === 'spiegel' && golf > 0.5;
  const dicht = o.slaapt || zwijmel || t % 3.9 < 0.13;
  for (const ox of [5, 18]) {
    if (dicht) lijn(ctx, [ox - 3.5 + blik, -104, ox + blik, -106, ox + 3.5 + blik, -104], INKT, 2.8);
    else {
      ovaal(ctx, ox + blik, -104, 2.6, 3.4, INKT);
      ovaal(ctx, ox + 0.9 + blik, -105.4, 1.1, 1.2, KLEUR.wit);
      // Zwierige, halfdichte oogleden.
      lijn(ctx, [ox - 4 + blik, -108, ox + 3 + blik, -109, ox + 6 + blik, -112], '#7a3b22', 2.4);
    }
  }
  lijn(ctx, [21, -89, 27, -88, 31, -91], KLEUR.pruim, 2);

  if (st.bril) {
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#2f6b73';
    for (const ox of [4, 19]) {
      vormPad(ctx, st.bril, ox + blik, -104, st.bril === 'ster' ? 7.2 : 7);
      ctx.stroke();
    }
    lijn(ctx, [11 + blik, -105, 12 + blik, -106], '#2f6b73', 2.4);
  }

  if (st.hoed) {
    ctx.save();
    ctx.translate(2, -118 - (doet === 'hoed' ? golf * 13 : 0));
    ctx.rotate(doet === 'hoed' ? -golf * 0.25 : -0.06);
    ctx.scale(0.8, 0.8);
    tekenHoed(ctx, st.hoed, st.hoedKleur, 0, 0);
    ctx.restore();
  }

  // Een handspiegeltje om zichzelf te bewonderen.
  if (doet === 'spiegel' && op > 0.3) {
    const mx = leng(17, 40);
    const my = leng(-56, -102);
    lijn(ctx, [mx - 3, my + 14, mx, my + 6], KLEUR.mosterd, 4);
    ovaal(ctx, mx, my - 4, 9, 11, KLEUR.mosterd);
    ovaal(ctx, mx, my - 4, 6, 8, '#b8dcf0');
    if (f > 0.4 && f < 0.6) fonkel(ctx, mx + 4, my - 9, 8, '#ffffff');
  }

  if (o.bel) {
    ctx.beginPath();
    ctx.arc(5, -104, 54, 0, TAU);
    ctx.strokeStyle = '#e3eaf1';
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

// ───────────────────────── Als sprite ─────────────────────────
// Deze krijgen in de pixelstijl harde randen en een donker randje.

const groot = (links, boven, onder) => () => [links, boven, onder];
tekenTina = Pixel.alsSprite(tekenTina, ([o]) => { const s = o.schaal || 1; return [92 * s, 200 * s, 22 * s]; });
tekenBalthazar = Pixel.alsSprite(tekenBalthazar, ([o]) => { const s = o.schaal || 1; return [92 * s, 240 * s, 22 * s]; });
tekenMol = Pixel.alsSprite(tekenMol, ([, , s = 1]) => [66 * s, 100 * s, 16 * s]);
tekenEgel = Pixel.alsSprite(tekenEgel, groot(62, 76, 14));
tekenKikker = Pixel.alsSprite(tekenKikker, ([, o = {}]) => { const s = o.schaal || 1; return [58 * s, 74 * s, 10 * s]; });
tekenUil = Pixel.alsSprite(tekenUil, ([, o = {}]) => { const s = o.schaal || 1; return [56 * s, 110 * s, 14 * s]; });
tekenWortel = Pixel.alsSprite(tekenWortel, ([s = 1]) => [34 * s, 36 * s, 34 * s]);
ster = Pixel.alsSprite(ster, ([r]) => [r + 4, r + 4, r + 4]);
tekenKroon = Pixel.alsSprite(tekenKroon, ([s = 1]) => [28 * s, 30 * s, 12 * s]);
tekenAardbei = Pixel.alsSprite(tekenAardbei, ([s = 1]) => [18 * s, 22 * s, 22 * s]);
tekenHoning = Pixel.alsSprite(tekenHoning, ([s = 1]) => [20 * s, 20 * s, 20 * s]);
tekenVisje = Pixel.alsSprite(tekenVisje, ([, , s = 1]) => [44 * s, 20 * s, 20 * s]);

