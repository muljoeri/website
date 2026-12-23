'use strict';
// Het menu (OPTIONS op de controller, Esc op het toetsenbord) en de vraag of je
// het avontuur echt wilt stoppen. Alles is met controller, toetsen, muis en
// vinger te bedienen.

// Een knopje zoals op de controller, of een toets van het toetsenbord.
function tekenKnopje(c, x, y, soort, r = 20) {
  c.save();
  c.translate(x, y);
  c.lineWidth = r * 0.17;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const teken = { kruis: '#7fb6e4', vierkant: '#ee86b0', rondje: '#f08a80', driehoek: '#93d2c2' }[soort];
  if (teken) {
    c.fillStyle = '#332b57';
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.fill();
    c.strokeStyle = teken;
    const h = r * 0.46;
    c.beginPath();
    if (soort === 'kruis') { c.moveTo(-h, -h); c.lineTo(h, h); c.moveTo(h, -h); c.lineTo(-h, h); }
    else if (soort === 'vierkant') c.rect(-h, -h, h * 2, h * 2);
    else if (soort === 'rondje') c.arc(0, 0, h * 1.15, 0, TAU);
    else { c.moveTo(0, -h * 1.2); c.lineTo(h * 1.2, h * 0.85); c.lineTo(-h * 1.2, h * 0.85); c.closePath(); }
    c.stroke();
  } else {
    const woord = { l1: 'L1 R1', options: '≡' }[soort] || soort;
    c.font = `900 ${r * (woord.length > 3 ? 0.68 : woord.length > 1 ? 0.8 : 1.15)}px ${LEES}`;
    const b = Math.max(r * 2, c.measureText(woord).width + r * 0.5);
    c.fillStyle = '#fdf0d8';
    c.fillRect(-b / 2, -r * 0.9, b, r * 1.8);
    c.fillStyle = '#332b57';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(woord, 0, r * 0.08);
    c.textBaseline = 'alphabetic';
  }
  c.restore();
}

const Menu = (() => {
  const vak = document.getElementById('menu');
  const titel = document.getElementById('menu-titel');
  const uitleg = document.getElementById('menu-vraag');
  const lijst = document.getElementById('menu-knoppen');
  const hulp = document.getElementById('menu-hulp');
  let soort = null;       // null, 'pauze', 'stop' (avontuur verlaten) of 'weg' (afsluiten)
  let keuze = 0;
  let items = [];

  const MATEN = [['normaal', 1], ['groot', 1.22], ['reuze', 1.45]];
  let maatNr = 0;
  try { maatNr = klem(Number(localStorage.getItem('tina-tekst')) || 0, 0, 2); } catch { /* mag */ }
  const zetMaat = () => document.documentElement.style.setProperty('--maat', MATEN[maatNr][1]);
  zetMaat();

  const volgende = (lijstje, nu, stap) => lijstje[(lijstje.indexOf(nu) + stap + lijstje.length) % lijstje.length];

  function pauzeItems() {
    const spel = scherm === 'spel';
    const uit = [{ t: spel ? '▶ Verder spelen' : '▶ Terug', doe: sluit }];
    uit.push({
      instelling: true, t: `⇄ Ik speel: ${NAMEN[held]}`,
      doe: () => {
        if (spel) wissel();
        else {
          held = maatWie();
          try { localStorage.setItem('tina-held', held); } catch { /* dan niet */ }
        }
      },
    });
    uit.push({ instelling: true, t: `🌳 Natuurgeluiden: ${Geluid.liedje ? 'aan' : 'uit'}`, doe: () => { Geluid.zetLiedje(!Geluid.liedje); toonLiedjeKnop(); } });
    uit.push({ instelling: true, t: `🔊 Geluid: ${Geluid.aan ? 'aan' : 'uit'}`, doe: () => { Geluid.zetAan(!Geluid.aan); toonLiedjeKnop(); } });
    uit.push({
      instelling: true, t: `▦ Pixels: ${Pixel.stand}`,
      doe: (stap = 1) => {
        Pixel.stand = volgende(Object.keys(Pixel.STANDEN), Pixel.stand, stap);
        if (scherm === 'boek') tekenKaarten();
      },
    });
    uit.push({
      instelling: true, t: `Aa Tekst: ${MATEN[maatNr][0]}`,
      doe: (stap = 1) => {
        maatNr = (maatNr + stap + MATEN.length) % MATEN.length;
        try { localStorage.setItem('tina-tekst', String(maatNr)); } catch { /* dan niet */ }
        zetMaat();
      },
    });
    // Een controller mag in de meeste browsers geen volledig scherm aanzetten.
    if (!Pad.actief && document.fullscreenEnabled) {
      uit.push({ t: '⛶ Volledig scherm', doe: () => document.getElementById('scherm').click() });
    }
    if (scherm === 'boek' || scherm === 'start') {
      const terug = scherm === 'boek' ? naarBoek : naarStart;
      uit.push({ t: '🎬 Trailer bekijken', doe: () => { sluit(); Trailer.begin(terug); } });
    }
    if (spel) uit.push({ t: '📖 Stoppen, naar het boek', doe: () => { if (s.klaar != null) naarBoek(); else toon('stop'); } });
    uit.push({ t: '🚪 Spel afsluiten', doe: () => toon('weg') });
    return uit;
  }

  const stopItems = () => [
    { t: '▶ Nee, verder spelen', doe: sluit },
    { t: '📖 Ja, stoppen', doe: () => { sluit(); naarBoek(); } },
  ];
  const wegItems = () => [
    { t: '▶ Nee, verder spelen', doe: sluit },
    { t: '🚪 Ja, afsluiten', doe: () => { sluit(); afsluiten(); } },
  ];

  function tekenHulp() {
    const c = hulp.getContext('2d');
    hulp.width = 400;
    hulp.height = 430;
    const regels = Pad.actief
      ? [['kruis', 'springen'], ['vierkant', 'toveren (pirouette)'], ['rondje', 'andere kleur'], ['driehoek', 'andere hoed'], ['l1', 'Tina ⇄ Balthazar'], ['options', 'dit menu']]
      : [['↑', 'springen'], ['spatie', 'toveren (pirouette)'], ['C', 'andere kleur'], ['V', 'andere hoed'], ['X', 'Tina ⇄ Balthazar'], ['Esc', 'dit menu']];
    regels.forEach(([knop, woord], i) => {
      const y = 34 + i * 60;
      tekenKnopje(c, 52, y, knop, 25);
      c.fillStyle = '#fdf8ec';
      c.font = `800 27px ${LEES}`;
      c.textBaseline = 'middle';
      c.fillText(woord, 106, y + 1);
    });
    c.font = `700 22px ${LEES}`;
    c.textAlign = 'center';
    c.fillStyle = '#ddd0f2';
    c.fillText(Pad.actief ? 'Tweede controller: tweede speler' : 'Tweede speler: WASD, F, Q en E', 200, 404);
    c.textAlign = 'left';
  }

  function bouw() {
    items = soort === 'stop' ? stopItems() : soort === 'weg' ? wegItems() : pauzeItems();
    keuze = klem(keuze, 0, items.length - 1);
    titel.textContent = { stop: 'Stoppen?', weg: 'Afsluiten?' }[soort] || 'Pauze';
    uitleg.hidden = soort === 'pauze';
    if (soort === 'stop') uitleg.textContent = `Wil je ‘${AV().titel}’ echt verlaten? Wat je gevonden hebt, begint dan opnieuw.`;
    if (soort === 'weg') {
      uitleg.textContent = 'Wil je het spel echt afsluiten?'
        + (scherm === 'spel' && s.klaar == null ? ' Dit avontuur begint de volgende keer opnieuw.' : '');
    }
    hulp.hidden = soort !== 'pauze';
    lijst.replaceChildren(...items.map((item, i) => {
      const knop = document.createElement('button');
      knop.type = 'button';
      knop.className = 'menu-knop';
      knop.textContent = item.t;
      knop.addEventListener('click', () => kies(i));
      knop.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') markeer(i); });
      return knop;
    }));
    markeer(keuze);
    if (soort === 'pauze') tekenHulp();
  }

  function markeer(i) {
    keuze = (i + items.length) % items.length;
    [...lijst.children].forEach((k, n) => k.classList.toggle('gekozen', n === keuze));
    lijst.children[keuze]?.scrollIntoView({ block: 'nearest' });
  }

  function kies(i, stap) {
    keuze = i;
    const welke = soort;
    items[i].doe(stap);
    Geluid.fx.blad();
    // Staat hetzelfde menu nog open, dan de opschriften bijwerken.
    if (soort && soort === welke) bouw();
  }

  function toon(welke = 'pauze') {
    soort = welke;
    keuze = 0;
    loslaten();
    vosLoslaten();
    Geluid.stil();
    vak.hidden = false;
    document.activeElement?.blur?.();
    bouw();
    if (welke !== 'pauze') Geluid.zeg(`menu.${welke}`);
  }

  function sluit() {
    soort = null;
    vak.hidden = true;
  }

  return {
    get open() { return soort; },
    toon,
    sluit,
    vraagStoppen: () => toon('stop'),
    knop(naam) {
      if (!soort) return;
      if (naam === 'terug') { sluit(); return; }
      if (naam === 'kies') { kies(keuze); return; }
      if (naam === 'omhoog') markeer(keuze - 1);
      else if (naam === 'omlaag') markeer(keuze + 1);
      // Links en rechts veranderen alleen een instelling.
      else if (items[keuze].instelling) kies(keuze, naam === 'links' ? -1 : 1);
    },
  };
})();
