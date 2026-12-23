'use strict';
// Spelenderwijs leren: een letterkaartje bij wat je vindt, bij het tellen net
// zoveel plaatjes als het cijfer, en de naam van een kleur.

let leerkaarten = [];

function wisLeerkaarten() { leerkaarten = []; }

function nieuweLeerkaart(kaart) {
  kaart.t = 0;
  // Een nieuwer cijfer of kleurtje vervangt het vorige; een letter wacht netjes.
  if (kaart.soort !== 'letter') leerkaarten = leerkaarten.filter((k) => k.soort === 'letter');
  if (kaart.soort === 'letter') leerkaarten.push(kaart);
  else leerkaarten.unshift(kaart);
}

// teken(g): het plaatje, rond (0, 0), ongeveer 40 groot.
const toonLetter = (letter, woord, teken) => nieuweLeerkaart({ soort: 'letter', letter, woord, teken, duur: 4 });
const toonTel = (n, teken) => nieuweLeerkaart({ soort: 'tel', n, teken, duur: 2.6 });
const toonKleur = (hex, woord) => nieuweLeerkaart({ soort: 'kleur', hex, woord, duur: 3 });
const toonVorm = (vorm_, woord) => nieuweLeerkaart({ soort: 'vorm', vorm: vorm_, woord, duur: 3 });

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

// Het letterkaartje laten zien en de zin erbij zeggen.
function leerLetter(naam) {
  const [letter, woord, teken] = LETTERDINGEN[naam];
  toonLetter(letter, woord, teken);
  zeg('letter.' + naam);
}

function tekenLeerkaart(dt) {
  const k = leerkaarten[0];
  if (!k) return;
  k.t += dt;
  if (k.t > k.duur) { leerkaarten.shift(); return; }
  const op = glad(0, 0.25, k.t);
  ctx.save();
  ctx.globalAlpha = Math.min(op, glad(0, 0.35, k.duur - k.t));
  ctx.translate(140, 308);
  ctx.scale(0.8 + op * 0.2, 0.8 + op * 0.2);
  ctx.rotate(-0.03);
  zetKader(0);
  const blok = [-108, -120, 0, -126, 108, -120, 114, 0, 108, 122, 0, 128, -108, 122, -114, 0];
  ctx.translate(7, 9);
  vorm(ctx, blok, 'rgba(70,30,100,.22)', null);
  ctx.translate(-7, -9);
  vorm(ctx, blok, '#fff4e0', null);

  if (k.soort === 'letter') {
    tekst(ctx, k.letter + k.letter.toLowerCase(), 0, -64, 96, '#d85f9c', null);
    ctx.save();
    ctx.translate(0, 30);
    k.teken(ctx);
    ctx.restore();
    ctx.font = `800 ${k.woord.length > 11 ? 25 : 30}px ${HAND}`;
    ctx.textAlign = 'left';
    const rest = k.woord.slice(1);
    const eerste = k.woord[0];
    const breed = ctx.measureText(eerste).width + ctx.measureText(rest).width;
    ctx.fillStyle = '#d85f9c';
    ctx.fillText(eerste, -breed / 2, 102);
    ctx.fillStyle = INKT;
    ctx.fillText(rest, -breed / 2 + ctx.measureText(eerste).width, 102);
  } else if (k.soort === 'tel') {
    tekst(ctx, String(k.n), 0, -46, 128, '#2aa5a0', null);
    const rijen = Math.ceil(k.n / 5);
    for (let i = 0; i < k.n; i++) {
      const rij_ = Math.floor(i / 5);
      const inRij = Math.min(5, k.n - rij_ * 5);
      ctx.save();
      ctx.translate((i % 5 - (inRij - 1) / 2) * 40, (rijen > 1 ? 38 : 62) + rij_ * 46);
      ctx.scale(0.62, 0.62);
      k.teken(ctx);
      ctx.restore();
    }
  } else {
    if (k.soort === 'vorm') tekenVorm(ctx, k.vorm, 0, -24, 62, '#9274cc');
    else ovaal(ctx, 0, -26, 66, 66, k.hex);
    tekst(ctx, k.woord, 0, 82, 40, INKT, null);
  }
  ctx.restore();
}
