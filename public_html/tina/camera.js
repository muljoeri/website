'use strict';
// De camera zoomt mee met wat er gebeurt: dichtbij als iemand praat of niets
// doet, ver weg bij een groot uitzicht, een hoge sprong of een feest.
// s.cam: x, y = linkerbovenhoek van wat je ziet, z = hoeveel er is ingezoomd.

const Camera = (() => {
  // Tot hoever je in elke wereld omhoog en omlaag kunt kijken.
  const GRENS = { heuvel: [-330, 748], onder: [-130, 736], lucht: [-110, 752], water: [-70, 742] };
  const GEWOON = { heuvel: 1.2, onder: 1.3, lucht: 0.94, water: 1.1 };
  const VRIENDJES = {
    egel: ['heuvel', () => PLEK.egel],
    kikker: ['heuvel', () => PLEK.kikker + 78],
    mol: ['onder', () => PLEK.mol],
    uil: ['lucht', () => uilPlek(s).x],
    maan: ['lucht', () => PLEK.maan.x],
  };
  let cx = 0, cy = 0;
  let sinds = 0;   // hoe lang we al in deze wereld zijn
  let ren = 0;     // hoe lang er al flink gelopen wordt
  let stil = 0;    // hoe lang er niets gebeurt

  // Praat er een vriendje in de buurt? Dan even bij hem komen kijken.
  function gesprek() {
    const wie = huidig && TEKSTEN[huidig.id]?.wie;
    const v = wie && VRIENDJES[wie];
    if (!v || v[0] !== s.wereld) return null;
    const x = v[1]();
    return Math.abs(x - s.tina.x) < 420 ? x : null;
  }

  function wens() {
    const t = s.tina;
    const w = WERELDEN[s.wereld];
    let z = GEWOON[s.wereld];
    let fx = t.x + t.richting * 60;
    const vriend = gesprek();
    if (s.a.glij != null && s.a.glij < 1) z = 0.86;
    else if (s.feest != null) z = 1.06 + Math.sin(s.feest * 0.45) * 0.24;
    else if (s.punch > 0) z = 1.55;
    else if (vriend != null) { z = s.wereld === 'lucht' ? 1.15 : 1.5; fx = (vriend + t.x) / 2; }
    else if (sinds < 1.4) z *= 0.78;
    else if (!w.vrij && w.vloer(t.x) - t.y > 130) z = 0.94;
    else if (ren > 1.6) z *= 0.86;
    else if (stil > 6 && s.klaar == null) z *= 1.3;
    else if (s.wereld === 'heuvel' && t.x > 1760 && t.x < 2140) z = 0.98;   // het uitzicht vanaf de top
    return { z, fx };
  }

  // Waar het midden hoort bij deze zoom.
  function midden(z, fx) {
    const t = s.tina;
    const w = WERELDEN[s.wereld];
    const breed = B / z;
    const hoog = HOOG / z;
    const x = klem(fx - breed / 2, 0, Math.max(0, w.breed - breed));
    const [boven, onder] = GRENS[s.wereld];
    const wil = w.vrij ? t.y - 70 - hoog * 0.5 : t.y - hoog * 0.68;
    const y = hoog >= onder - boven ? onder - hoog : klem(wil, boven, onder - hoog);
    return [x + breed / 2, y + hoog / 2];
  }

  const minimaal = () => Math.max(0.84, (B + 4) / WERELDEN[s.wereld].breed);

  function zet() {
    const breed = B / s.cam.z;
    const hoog = HOOG / s.cam.z;
    s.cam.x = klem(cx - breed / 2, 0, Math.max(0, WERELDEN[s.wereld].breed - breed));
    s.cam.y = cy - hoog / 2;
  }

  return {
    GRENS,
    // Meteen op zijn plek, bij het begin en na een reis.
    spring() {
      sinds = 0;
      ren = 0;
      stil = 0;
      const { fx } = wens();
      s.cam.z = Math.max(minimaal(), GEWOON[s.wereld] * 0.78);
      [cx, cy] = midden(s.cam.z, fx);
      zet();
    },

    stap(dt) {
      const t = s.tina;
      sinds += dt;
      s.punch = Math.max(0, (s.punch || 0) - dt);
      ren = Math.abs(t.vx) > 260 ? ren + dt : Math.max(0, ren - dt * 3);
      stil = Math.abs(t.vx) < 20 && (t.opGrond || WERELDEN[s.wereld].vrij) && t.draai == null && !huidig ? stil + dt : 0;
      const w = wens();
      const doel = Math.max(minimaal(), w.z);
      s.cam.z += (doel - s.cam.z) * Math.min(1, dt * (s.punch > 0 ? 4 : 1.5));
      const [mx, my] = midden(s.cam.z, w.fx);
      cx += (mx - cx) * Math.min(1, dt * 5);
      cy += (my - cy) * Math.min(1, dt * 4);
      zet();
    },

    // Achter het startscherm en het boek glijdt de heuvel langzaam voorbij.
    rondkijken() {
      s.cam.z = 1;
      s.cam.x = klem((1800 - B / 2) + Math.sin(s.t * 0.07) * 700, 0, WERELDEN.heuvel.breed - B);
      s.cam.y = -150;
    },
  };
})();
