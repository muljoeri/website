'use strict';
// Controllers (PS4 en andere). Wie het eerst op een knop drukt is Tina, de
// tweede is Balthazar. Met SHARE wissel je van rol.
//
//   Speler 1:  stick / pijltjes lopen, ✕ springen, □ toveren (pirouette),
//              ○ andere kleur, △ andere hoed, L1/R1 wisselen, OPTIONS menu
//   Speler 2:  stick / pijltjes lopen, ✕ springen, □ toveren,
//              ○ andere kleur, △ andere hoed, de rest: muziek

const Pad = (() => {
  const RICHTINGEN = ['links', 'rechts', 'omhoog', 'omlaag'];
  const vorig = new Map();        // per controller: wat er vorige keer ingedrukt was
  const spelers = [null, null];   // welke controller is speler 1 en 2
  let herhaal = 0;
  let actief = false;

  function zetActief(aan) {
    actief = aan;
    document.body.classList.toggle('pad', aan);
  }
  window.addEventListener('mousemove', () => { if (actief) document.body.classList.remove('pad'); });
  window.addEventListener('keydown', () => { if (actief) zetActief(false); });

  function lees(p) {
    const k = (i) => !!p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.5);
    const x = p.axes[0] || 0;
    const y = p.axes[1] || 0;
    return {
      links: k(14) || x < -0.5,
      rechts: k(15) || x > 0.5,
      omhoog: k(12) || y < -0.65,
      omlaag: k(13) || y > 0.65,
      kruis: k(0), rondje: k(1), vierkant: k(2), driehoek: k(3),
      l: k(4) || k(6), r: k(5) || k(7),
      share: k(8), options: k(9),
    };
  }

  function eerste(nu, neer, los, dt) {
    if (Studio.open) {
      if (neer.includes('options') || neer.includes('rondje')) Studio.toets({ key: 'Escape', code: 'Escape', preventDefault() {} });
      return;
    }
    const knop = (n) => ['kruis', 'rondje', 'vierkant', 'driehoek'].includes(n);
    // Door een menu of het boek lopen; vasthouden herhaalt.
    const bladeren = (doe) => {
      const richting = RICHTINGEN.find((n) => nu[n]);
      if (richting && neer.includes(richting)) { doe(richting); herhaal = 0.45; }
      else if (richting && (herhaal -= dt) <= 0) { doe(richting); herhaal = 0.28; }
    };
    if (Menu.open) {
      // Ingedrukt houden bladert op en neer, maar verandert een instelling maar één keer.
      bladeren((r) => { if (r === 'omhoog' || r === 'omlaag' || neer.includes(r)) Menu.knop(r); });
      if (neer.includes('kruis')) Menu.knop('kies');
      else if (neer.includes('rondje') || neer.includes('options')) Menu.knop('terug');
      return;
    }
    if (scherm === 'start') {
      if (neer.includes('options')) Menu.toon();
      else if (neer.some(knop)) begin();
      return;
    }
    if (scherm === 'boek') {
      if (neer.includes('options')) { Menu.toon(); return; }
      bladeren(boekToets);
      if (neer.some(knop)) boekToets('spatie');
      return;
    }
    for (const n of los) {
      if (RICHTINGEN.includes(n)) toetsen[n] = false;
      if (n === 'kruis') toetsen.omhoog = nu.omhoog;
    }
    for (const n of neer) {
      if (scherm !== 'spel') return;
      if (n === 'options') { if (s.klaar != null) naarBoek(); else Menu.toon(); return; }
      if (Leer.open) { if (knop(n)) Leer.knop(); continue; }
      if (RICHTINGEN.includes(n)) indrukken(n);
      else if (n === 'kruis') { if (magVerder()) naarBoek(); else indrukken('omhoog'); }
      else if (n === 'vierkant') indrukken('spatie');
      else if (n === 'rondje') heldActie('kleren');
      else if (n === 'driehoek') heldActie('hoed');
      else if (n === 'l' || n === 'r') heldActie('wissel');
    }
  }

  function tweede(nu, neer, los) {
    if (Menu.open) return;   // het menu is van speler één
    // Alleen bij veranderingen, zodat toetsen die iemand anders vasthoudt blijven staan.
    for (const n of los) if (RICHTINGEN.includes(n)) Vos.toetsen[n] = false;
    for (const n of neer) {
      if (RICHTINGEN.includes(n)) { vosErbij(); Vos.toetsen[n] = true; }
      else vosActie({ kruis: 'spring', vierkant: 'draai', rondje: 'kleren', driehoek: 'hoed' }[n] || 'noot');
    }
  }

  function laatLos(wie) {
    if (wie === 0) loslaten();
    else vosLoslaten();
  }

  function peil(dt) {
    let pads;
    try { pads = navigator.getGamepads ? [...navigator.getGamepads()] : []; } catch { return; }
    for (const i of [0, 1]) {
      if (spelers[i] != null && !pads[spelers[i]]) {
        vorig.delete(spelers[i]);
        spelers[i] = null;
        laatLos(i);
      }
    }
    for (const p of pads) {
      if (!p) continue;
      const nu = lees(p);
      const oud = vorig.get(p.index) || {};
      vorig.set(p.index, nu);
      const neer = Object.keys(nu).filter((k) => nu[k] && !oud[k]);
      const los = Object.keys(nu).filter((k) => !nu[k] && oud[k]);
      // Na het afsluiten: toch nog een knop, dan gaan we weer spelen.
      if (scherm === 'weg') {
        if (neer.length) toch();
        continue;
      }
      // In de trailer is elke controller gelijk; wie speelt blijkt daarna pas.
      if (scherm === 'trailer') {
        if (neer.length) {
          zetActief(true);
          Geluid.start();
          if (neer.includes('options')) Trailer.sla();
          else Trailer.druk();
        }
        continue;
      }
      let wie = spelers.indexOf(p.index);
      if (wie < 0) {
        if (!neer.length) continue;
        wie = spelers[0] == null ? 0 : spelers[1] == null ? 1 : -1;
        if (wie < 0) continue;
        spelers[wie] = p.index;
      }
      if (neer.length) {
        if (!actief) zetActief(true);
        else document.body.classList.add('pad');
        Geluid.start();
      }
      if (neer.includes('share')) {
        [spelers[0], spelers[1]] = [spelers[1], spelers[0]];
        laatLos(0);
        laatLos(1);
        continue;
      }
      if (wie === 0) eerste(nu, neer, los, dt);
      else tweede(nu, neer, los);
    }
  }

  // Houdt iemand nu een knop of richting vast?
  function vast() {
    let pads;
    try { pads = navigator.getGamepads ? [...navigator.getGamepads()] : []; } catch { return false; }
    return pads.some((p) => p && Object.values(lees(p)).some(Boolean));
  }

  return { peil, vast, get actief() { return actief; } };
})();
