'use strict';
// De trailer: een filmpje van ruim een halve minuut bij het opstarten, gemaakt
// van de werelden uit het spel zelf. Elke scène zet een eigen decor klaar en
// beweegt de camera erdoorheen. Een knop vasthouden (of OPTIONS / Esc) slaat
// hem over.

const Trailer = (() => {
  const BALK = 74;            // de zwarte filmbalken boven en onder
  const VASTHOUDEN = 0.9;     // zo lang duurt overslaan: kort rammen is niet genoeg

  let fase = null;    // null, 'proef' (mag er al geluid?), 'wacht' (eerst een knop) of 'film'
  let klaar = null;   // wat er na de trailer komt
  let nr = 0, st = 0, tt = 0, gezegd = 0;
  let vast = 0, losNodig = false;
  const ingedrukt = new Set();

  const vloer = (x) => WERELDEN[s.wereld].vloer(x);
  const deel = () => klem(st / SCENES[nr].duur, 0, 1);

  // Een schoon decor voor een scène.
  function decor(id, wereld) {
    s = nieuweToestand(id);
    s.wereld = wereld;
    s.schoenen = true;
    s.kroon = true;
  }

  // Kijk naar (mx, my) met zoom z, zonder buiten de wereld te komen.
  function kijk(mx, my, z) {
    const breed = B / z;
    const hoog = HOOG / z;
    const [boven, onder] = Camera.GRENS[s.wereld];
    s.cam = {
      x: klem(mx - breed / 2, 0, Math.max(0, WERELDEN[s.wereld].breed - breed)),
      y: klem(my - hoog / 2, boven, Math.max(boven, onder - hoog)),
      z,
    };
  }

  // Tina of Balthazar in beeld; zonder y staan ze op de grond.
  function acteur(wie, x, o = {}, y = vloer(x)) {
    if (!WERELDEN[s.wereld].vrij) ovaal(ctx, x, vloer(x) + 2, 32, 8, 'rgba(45,25,60,.24)');
    tekenFiguur(ctx, wie, x, y, { t: s.t, ...o });
  }

  // Waar het verhaal licht op zet (onder de grond zit er een lichtkring omheen).
  function licht(x, y = vloer(x)) { s.tina.x = x; s.tina.y = y; }

  const fonkels = (x, y, n, kracht = 220) => spat(x, y, n, 'fonkel', kracht, { g: 0 });

  const SCENES = [
    { // Nacht boven het bos
      deun: 'droom', duur: 5, muziek: 'nacht', zin: 'trailer.bos', wachtOpStem: true,
      decor() { decor('feest', 'heuvel'); s.dag = 3; },
      camera(f) { kijk(1880, meng(40, 330, glad(0, 1, f)), meng(0.92, 1.1, f)); },
      elke(dt) {
        if (Math.random() < dt * 14) {
          deeltje('fonkel', s.cam.x + tussen(0, B / s.cam.z), s.cam.y + tussen(200, HOOG / s.cam.z),
            { vx: tussen(-14, 14), vy: tussen(-30, -6), leven: 2.2, r: tussen(2, 5), kleur: '#f4d476' });
        }
      },
    },
    { // De zon komt op boven de heuvel
      deun: 'op', duur: 5, muziek: 'heuvel', zin: 'trailer.heuvel', wachtOpStem: true,
      decor() { decor('taart', 'heuvel'); s.dag = 2.2; },
      camera(f) {
        const g = glad(0, 1, f);
        s.dag = meng(2.2, 0.1, glad(0, 0.85, f));
        kijk(meng(620, 1880, g), meng(470, 285, g), meng(1.35, 0.8, g));
      },
      elke(dt) { weerStap(dt); },
    },
    { // Tina rent het beeld in en draait twee pirouettes
      deun: 'thema', duur: 5, muziek: 'heuvel', zin: 'trailer.tina', wachtOpStem: true,
      decor() { decor('feest', 'heuvel'); s.dag = 0.3; },
      camera(f) {
        const g = glad(0.15, 1, f);
        kijk(1786, vloer(1786) - meng(115, 92, g), meng(1.5, 2.3, g));
      },
      momenten: [
        [1.35, () => { Geluid.fx.draai(); fonkels(1788, vloer(1788) - 70, 30); }],
        [2.55, () => { Geluid.fx.draai(); fonkels(1788, vloer(1788) - 70, 30); }],
        [3.75, () => { Geluid.fx.tover(); fonkels(1788, vloer(1788) - 90, 40, 320); }],
      ],
      teken() {
        const loopt = st < 1.3;
        const x = meng(1580, 1788, klem(st / 1.3, 0, 1));
        const draait = st > 1.35 && st < 3.75;
        acteur('tina', x, {
          richting: 1,
          loop: loopt ? st * 13 : 0,
          draai: draait ? ((st - 1.35) / 1.2) % 1 : null,
          rust: st >= 3.75 ? { naam: 'arabesque', f: klem((st - 3.75) / 1.2, 0, 0.5) } : null,
        });
      },
    },
    { // Balthazar in de schijnwerper, telkens iets anders aan
      deun: 'mode', duur: 4.6, muziek: 'mode', zin: 'trailer.balt', wachtOpStem: true, schijnwerper: 1776,
      decor() { decor('mode', 'heuvel'); s.dag = 2.8; },
      camera(f) { kijk(1776, vloer(1776) - 92, meng(2.4, 1.95, glad(0, 1, f))); },
      momenten: [0, 1, 2, 3, 4, 5].map((i) => [0.15 + i * 0.75, () => { Geluid.fx.noot(i); fonkels(1776, vloer(1776) - 80, 16, 260); }]),
      teken() {
        const tel = Math.floor(Math.max(0, st - 0.15) / 0.75);
        const [, kleur] = VOS_KLEUREN[(tel * 3 + 2) % VOS_KLEUREN.length];
        s.a.outfit = { ...Vos.stijl, jas: kleur, hoedKleur: kleur, hoed: VOS_HOEDEN[tel % 4], bril: VOS_BRILLEN[tel % 4] };
        acteur('balt', 1776, {
          richting: tel % 2 ? -1 : 1,
          rust: { naam: ['buig', 'spiegel', 'hoed', 'das'][tel % 4], f: klem(((st - 0.15) % 0.75) / 0.75, 0.2, 0.8) },
        });
      },
    },
    { // Onder de grond
      deun: 'reis', duur: 2.2, muziek: 'onder', zin: 'trailer.onder', flits: true, wachtOpStem: true,
      decor() { decor('feest', 'onder'); },
      camera(f) { kijk(meng(1720, 1360, f), 480, meng(1.22, 1.4, f)); },
      plek: () => meng(1790, 1390, st / SCENES[nr].duur),
      zet() { licht(this.plek()); },
      teken() {
        const x = this.plek();
        acteur('tina', x, { richting: -1, loop: st * 13 });
        acteur('balt', x + 115, { richting: -1, loop: st * 13 + 1.6 });
      },
    },
    { // Hoog in de lucht, met de walvis
      deun: 'reis', duur: 2.2, muziek: 'lucht', zin: 'trailer.lucht', flits: true, wachtOpStem: true,
      decor() { decor('feest', 'lucht'); s.t = 15; s.dag = 0.5; },
      camera(f) { kijk(meng(1340, 1560, f), 400, meng(1.18, 1.02, f)); },
      teken() {
        const f = deel();
        const x = meng(1200, 1660, f);
        const y = 510 - f * 130 + Math.sin(st * 4) * 14;
        acteur('balt', x - 140, { richting: 1, lucht: true }, y + 45);
        acteur('tina', x, { richting: 1, lucht: true, draai: st > 1.1 && st < 2 ? (st - 1.1) / 0.9 : null }, y);
      },
    },
    { // Diep onder water
      deun: 'reis', duur: 2.4, muziek: 'water', zin: 'trailer.water', flits: true, wachtOpStem: true,
      decor() { decor('water', 'water'); s.t = 36; },
      camera(f) { kijk(meng(1130, 1360, f), 470, meng(1.14, 1.26, f)); },
      elke(dt) {
        if (Math.random() < dt * 16) deeltje('bubbel', s.cam.x + tussen(0, B / s.cam.z), s.cam.y + HOOG / s.cam.z, { vx: 0, vy: tussen(-190, -90), leven: 3, r: tussen(4, 10) });
      },
      teken() {
        const x = meng(1010, 1340, deel());
        const y = 455 + Math.sin(st * 3) * 16;
        acteur('balt', x - 140, { richting: 1, lucht: true }, y + 35);
        acteur('tina', x, { richting: 1, lucht: true }, y);
      },
    },
    { // Sneeuw, noorderlicht en een dansend sneeuwkonijn
      deun: 'reis', duur: 2.8, muziek: 'sneeuw', flits: true,
      decor() { decor('sneeuw', 'heuvel'); s.sneeuw = true; s.dag = 3; s.noorderlicht = 1; },
      camera(f) { kijk(meng(720, 860, f), vloer(800) - 120, meng(1.65, 1.3, f)); },
      momenten: [[1.4, () => Geluid.fx.aanloop()]],
      elke(dt) {
        if (Math.random() < dt * 40) deeltje('vlok', tussen(0, B), -10, { vx: tussen(-20, 20), vy: tussen(70, 130), leven: 6, r: tussen(2, 5), scherm: true });
      },
      teken() {
        tekenSneeuwkonijn(ctx, 830, vloer(830), s.t, { hoofd: true, neus: true, sjaal: true, muts: true, leeft: true });
        const sprong = Math.abs(Math.sin(st * 4)) * 70;
        acteur('tina', 700, { richting: 1, lucht: sprong > 8 }, vloer(700) - sprong);
        acteur('balt', 970, { richting: -1 });
      },
    },
    { // Iedereen op de heuvel, vuurwerk en de titel
      deun: 'slot', duur: 7.4, muziek: 'feest', zin: 'trailer.titel', titel: true, flits: true, wachtOpStem: true,
      decor() {
        decor('feest', 'heuvel');
        s.dag = 3;
        s.vrolijk = true;
        s.bloemen = BLOEMEN.map(() => 1);
        s.knal = 0.3;
      },
      camera(f) {
        // Als de titel binnenknalt, schudt het beeld even.
        const schud = st > 0.6 && st < 1 ? (1 - (st - 0.6) / 0.4) * 9 : 0;
        kijk(1872 + tussen(-schud, schud), meng(250, 190, glad(0, 0.55, f)) + tussen(-schud, schud), meng(1.8, 1.32, glad(0, 0.55, f)));
      },
      momenten: [
        [0.6, () => { Geluid.fx.dreun(); }],
        [2.2, () => { Geluid.fx.gevonden(); }],
      ],
      elke(dt) { s.feest = st; feestje(dt); },
      teken() {
        const hupje = (i) => Math.abs(Math.sin(st * 4 + i)) * 16;
        tekenEgel(ctx, 1715, vloer(1715) - hupje(0) + 3, s.t, 1, { sjaal: true });
        tekenKikker(ctx, 2035, vloer(2035) - hupje(2), s.t, { schaal: 0.9 });
        tekenMol(ctx, 1765, vloer(1765) - hupje(4), s.t, false, 0.85, true);
        const draai = st % 2.4 < 1.2 ? (st % 2.4) / 1.2 : null;
        acteur('tina', 1850, { richting: 1, draai, rust: draai == null ? { naam: 'arabesque', f: 0.5 } : null });
        acteur('balt', 1945, { richting: -1, draai, rust: draai == null ? { naam: 'buig', f: 0.5 } : null });
        tekenUil(ctx, 2150 + Math.sin(st * 1.3) * 20, vloer(2150) - 150 + Math.sin(st * 3) * 10, s.t, { muts: true });
      },
    },
  ];

  function scene(i) {
    nr = i;
    st = 0;
    gezegd = 0;
    const sc = SCENES[i];
    sc.decor();
    sc.camera(0);
    if (sc.muziek) Geluid.muziek(sc.muziek, true);
    Geluid.deun(sc.deun);
    if (sc.flits) Geluid.fx.zwiep();
  }

  function start() {
    fase = 'film';
    tt = 0;
    vast = 0;
    losNodig = ingedrukt.size > 0 || Pad.vast();
    scene(0);
  }

  function begin(daarna) {
    klaar = daarna;
    fase = 'proef';
    tt = 0;
    st = 0;
    vast = 0;
    losNodig = false;
    ingedrukt.clear();
    wisVerhaal();
    loslaten();
    vosLoslaten();
    scherm = 'trailer';
    document.body.classList.remove('speelt');
    for (const id of ['start', 'boek', 'knoppen']) $(id).hidden = true;
    s = nieuweToestand('feest');
    Geluid.muziek('nacht', true);
    Geluid.start();
  }

  function einde() {
    fase = null;
    ingedrukt.clear();
    Geluid.stil();
    Geluid.deun(null);
    Geluid.muziek('heuvel');
    s = nieuweToestand('feest');
    Camera.spring();
    const door = klaar;
    klaar = null;
    door?.();
  }

  function stap(dt) {
    tt += dt;
    if (fase === 'proef') {
      // Mag de browser meteen geluid maken? Dan begint de film vanzelf.
      if (Geluid.klinkt) start();
      else if (tt > 0.5) fase = 'wacht';
      return;
    }
    if (fase === 'wacht') {
      if (Geluid.klinkt) start();
      return;
    }
    const sc = SCENES[nr];
    st += dt;
    s.t += dt;

    const houdt = ingedrukt.size > 0 || Pad.vast();
    if (!houdt) losNodig = false;
    vast = houdt && !losNodig ? vast + dt : Math.max(0, vast - dt * 3);
    if (vast >= VASTHOUDEN) { einde(); return; }

    if (sc.zin && gezegd === 0 && st > 0.3) { gezegd = 1; Geluid.zeg(sc.zin); }
    for (const [wanneer, doe] of sc.momenten || []) if (st >= wanneer && st - dt < wanneer) doe();
    sc.elke?.(dt);
    deeltjesStap(dt);
    sc.camera(deel());

    // Even wachten als de vertelstem nog bezig is (maar niet eindeloos).
    if (st >= sc.duur && !(sc.wachtOpStem && Geluid.praat() && st < sc.duur + 4)) {
      if (nr + 1 < SCENES.length) scene(nr + 1);
      else einde();
    }
  }

  // Het beeld: dit gaat door de pixellaag.
  function teken() {
    if (fase !== 'film') return;
    const sc = SCENES[nr];
    sc.zet?.();
    tekenWereld(false);
    const z = s.cam.z;
    const k = z * ctx.getTransform().a;
    ctx.save();
    ctx.scale(z, z);
    ctx.translate(-Math.round(s.cam.x * k) / k, -Math.round(s.cam.y * k) / k);
    sc.teken?.();
    ctx.restore();
    tekenDeeltjes(true);
  }

  function schrijf(c, woorden, x, y, maat, kleur, lagen) {
    c.font = `700 ${maat}px ${HAND}`;
    const past = Math.min(1, (B * 0.9) / c.measureText(woorden).width);
    c.font = `700 ${maat * past}px ${HAND}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    for (const [dy, k] of lagen) { c.fillStyle = k; c.fillText(woorden, x + dy, y + dy); }
    c.fillStyle = kleur;
    c.fillText(woorden, x, y);
  }

  function ondertitel(c, woorden, alfa) {
    if (alfa <= 0) return;
    c.save();
    c.globalAlpha = alfa;
    c.font = `700 46px ${HAND}`;
    const past = Math.min(1, (B * 0.9) / c.measureText(woorden).width);
    c.font = `700 ${46 * past}px ${HAND}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = 10;
    c.strokeStyle = 'rgba(30,15,45,.85)';
    const y = HOOG - BALK - 46 + (1 - alfa) * 16;
    c.strokeText(woorden, B / 2, y);
    c.fillStyle = '#fdf8ec';
    c.fillText(woorden, B / 2, y);
    c.restore();
  }

  function titel(c) {
    if (st < 0.6) return;
    const in_ = glad(0, 0.4, st - 0.6);
    c.save();
    c.translate(B / 2, 178);
    const groot = meng(2.6, 1, in_) + Math.sin(st * 2) * 0.012;
    c.scale(groot, groot);
    c.globalAlpha = in_;
    schrijf(c, 'TINA BALLERINA', 0, 0, 124, '#f4d476', [[14, '#2b2150'], [8, '#453d73'], [4, '#c4567a']]);
    c.restore();
    const onder = glad(0, 0.4, st - 2.0);   // als de stem het zegt
    if (onder > 0) {
      c.save();
      c.globalAlpha = onder;
      schrijf(c, 'Een magisch avontuur', B / 2, 272, 50, '#fdf8ec', [[4, '#2b2150']]);
      c.restore();
    }
    for (let i = 0; i < 9; i++) {
      const f = (st * 0.7 + i * 0.37) % 1;
      const x = B / 2 + Math.sin(i * 12.9) * Math.min(520, B * 0.42);
      fonkel(c, x, 130 + ((i * 53) % 110), Math.sin(f * Math.PI) * 13 * in_, '#ffffff', st + i);
    }
  }

  function wachtscherm(c) {
    const v = c.createLinearGradient(0, 0, 0, HOOG);
    v.addColorStop(0, '#0e0a1c');
    v.addColorStop(1, '#2b2150');
    c.fillStyle = v;
    c.fillRect(0, 0, B, HOOG);
    for (let i = 0; i < 70; i++) {
      const x = ((i * 397) % 1000) / 1000 * B;
      const y = ((i * 613) % 1000) / 1000 * HOOG;
      c.globalAlpha = 0.35 + Math.sin(tt * 2 + i) * 0.3;
      fonkel(c, x, y, 3 + (i % 4) * 2, '#fbf0cc');
    }
    c.globalAlpha = 1;
    schrijf(c, 'Tina Ballerina', B / 2, HOOG * 0.4, 118, '#f4d476', [[10, '#453d73'], [5, '#c4567a']]);
    c.save();
    c.globalAlpha = 0.65 + Math.sin(tt * 4) * 0.35;
    schrijf(c, '▶ Druk op een knop', B / 2, HOOG * 0.64, 52, '#fdf8ec', [[4, '#2b2150']]);
    c.restore();
  }

  // Alles wat op volle scherpte over het beeld heen gaat.
  function bovenop(c) {
    if (fase === 'proef') { c.fillStyle = '#0e0a1c'; c.fillRect(0, 0, B, HOOG); return; }
    if (fase === 'wacht') { wachtscherm(c); return; }
    if (fase !== 'film') return;
    const sc = SCENES[nr];

    if (sc.schijnwerper != null) {
      const [x, y] = opScherm(sc.schijnwerper, vloer(sc.schijnwerper) - 80);
      const donker = c.createRadialGradient(x, y, 120, x, y, 520);
      donker.addColorStop(0, 'rgba(20,8,36,0)');
      donker.addColorStop(1, 'rgba(20,8,36,.78)');
      c.fillStyle = donker;
      c.fillRect(0, 0, B, HOOG);
      c.fillStyle = 'rgba(255,240,200,.1)';
      c.beginPath();
      c.moveTo(x - 30, 0);
      c.lineTo(x + 30, 0);
      c.lineTo(x + 170, y + 190);
      c.lineTo(x - 170, y + 190);
      c.fill();
    }

    const rand = c.createRadialGradient(B / 2, HOOG / 2, HOOG * 0.42, B / 2, HOOG / 2, B * 0.68);
    rand.addColorStop(0, 'rgba(14,6,26,0)');
    rand.addColorStop(1, 'rgba(14,6,26,.6)');
    c.fillStyle = rand;
    c.fillRect(0, 0, B, HOOG);

    // Een nieuwe scène komt uit het donker, of met een flits.
    const nieuw = 1 - klem(st / (sc.flits ? 0.28 : 0.6), 0, 1);
    if (nieuw > 0) {
      c.fillStyle = sc.flits ? `rgba(255,248,236,${nieuw * 0.85})` : `rgba(10,5,20,${nieuw})`;
      c.fillRect(0, 0, B, HOOG);
    }
    // Aan het eind zakt alles weg in het donker.
    if (nr === SCENES.length - 1 && st > sc.duur - 0.7) {
      c.fillStyle = `rgba(10,5,20,${klem((st - (sc.duur - 0.7)) / 0.7, 0, 1)})`;
      c.fillRect(0, 0, B, HOOG);
    }

    const balk = BALK * glad(0, 0.8, tt);
    c.fillStyle = '#07040d';
    c.fillRect(0, 0, B, balk);
    c.fillRect(0, HOOG - balk, B, balk);

    // De ondertitel komt tegelijk met de stem, en blijft staan zolang die praat.
    const woorden = sc.titel ? null : TEKSTEN[sc.zin]?.tekst;
    const weg = Geluid.praat() ? 0 : glad(sc.duur - 0.2, sc.duur, st);
    if (woorden) ondertitel(c, woorden, Math.min(glad(0.25, 0.45, st), 1 - weg));
    if (sc.titel) titel(c);

    if (tt > 1.2) {
      c.save();
      c.font = `800 21px ${LEES}`;
      c.textAlign = 'right';
      c.textBaseline = 'middle';
      c.fillStyle = 'rgba(253,248,236,.6)';
      const y = HOOG - BALK / 2;
      c.fillText('Houd een knop ingedrukt om over te slaan', B - 70, y);
      c.lineWidth = 5;
      c.strokeStyle = 'rgba(253,248,236,.25)';
      c.beginPath();
      c.arc(B - 38, y, 15, 0, TAU);
      c.stroke();
      if (vast > 0) {
        c.strokeStyle = '#f4d476';
        c.beginPath();
        c.arc(B - 38, y, 15, -TAU / 4, -TAU / 4 + TAU * klem(vast / VASTHOUDEN, 0, 1));
        c.stroke();
      }
      c.restore();
    }
  }

  window.addEventListener('blur', () => ingedrukt.clear());

  return {
    begin,
    stap,
    teken,
    bovenop,
    // Overslaan zonder wachten: OPTIONS op de controller of Esc.
    sla() { if (fase) einde(); },
    // Een nieuwe druk op een knop, toets of het scherm.
    druk() {
      // Ook midden in de film: bij de eerste tik mag het geluid alsnog aan.
      Geluid.start();
      if (fase === 'wacht' || fase === 'proef') start();
    },
    houd(bron) { ingedrukt.add(bron); },
    los(bron) { ingedrukt.delete(bron); },
    get fase() { return fase; },
    get scene() { return nr; },
  };
})();
