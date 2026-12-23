'use strict';
// Richting pixel art, maar niet helemaal: de wereld wordt op een lage resolutie
// getekend, teruggebracht tot een vast kleurenpalet en daarna scherp vergroot.
// Figuren en voorwerpen krijgen een donker randje in hun eigen kleur.
// Tekst om te lezen en de menu's blijven op volle scherpte.

const Pixel = (() => {
  // Hoeveel beeldpunten hoog de tekening is. 0 = uit (glad).
  const STANDEN = { fijn: 360, grof: 250, uit: 0 };
  let stand = 'fijn';
  try { stand = localStorage.getItem('tina-pixels') || 'fijn'; } catch { /* mag */ }
  if (!(stand in STANDEN)) stand = 'fijn';

  const PALET = [
    // nacht en paars
    '#17111f', '#241a3a', '#2b2150', '#332b57', '#453d73', '#575887', '#5b3f6e', '#7a5a96', '#9274cc', '#9c88c0', '#b9a0e0', '#ddd0f2',
    // blauw en water
    '#1f3f5c', '#30608c', '#4f8fd6', '#7fb6e4', '#b8dcf0', '#1f4a52', '#2f6b73', '#3f918f', '#5f9ea4', '#7dbcb8', '#a8d0c9', '#d5ecea',
    // groen
    '#1e3a2e', '#2f5a40', '#3f6b5b', '#4f7a58', '#679066', '#5cab78', '#7fa56a', '#98b684', '#9dba78', '#c6db8e',
    // geel en oranje
    '#8a6a24', '#c4902c', '#e5a93f', '#f0c244', '#f4d476', '#fbeaa0', '#7a3b22', '#b85a2c', '#ec8a48', '#f0903f', '#f7b070',
    // rood en roze
    '#5c2233', '#93324a', '#c04a56', '#df5f66', '#e06d57', '#f08a80', '#a04a74', '#c4567a', '#e8869c', '#ee86b0', '#f3b4ae', '#f9d5d8',
    // aarde en hout
    '#2b1a1f', '#432a2e', '#5f3d3a', '#7d5146', '#96684a', '#a9724f', '#c99a6b', '#e3c393',
    // licht, sneeuw en grijs
    '#f8ecd4', '#fdf0d8', '#fdf8ec', '#ffffff', '#6a7390', '#98a3bd', '#c3cfe0', '#e3eaf1',
  ];

  const rgb = PALET.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));

  // Opzoektabel: 32×32×32 kleuren naar de dichtstbijzijnde paletkleur.
  const tabel = new Uint32Array(32768);
  for (let i = 0; i < 32768; i++) {
    const r = ((i >> 10) & 31) * 8 + 4;
    const g = ((i >> 5) & 31) * 8 + 4;
    const b = (i & 31) * 8 + 4;
    let beste = 0;
    let afstand = Infinity;
    for (let k = 0; k < rgb.length; k++) {
      const dr = r - rgb[k][0];
      const dg = g - rgb[k][1];
      const db = b - rgb[k][2];
      const d = 3 * dr * dr + 4 * dg * dg + 2 * db * db;
      if (d < afstand) { afstand = d; beste = k; }
    }
    const [pr, pg, pb] = rgb[beste];
    tabel[i] = (pb << 16) | (pg << 8) | pr;
  }

  // Geordende ruis, zodat zachte overgangen in een pixelpatroon uiteenvallen.
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => Math.round((v - 7.5) * 0.45));
  const knip = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

  function kwantiseer(g, w, h) {
    const beeld = g.getImageData(0, 0, w, h);
    const px = new Uint32Array(beeld.data.buffer);
    for (let y = 0, i = 0; y < h; y++) {
      for (let x = 0; x < w; x++, i++) {
        const v = px[i];
        if (v === 0) continue;
        const d = BAYER[((y & 3) << 2) | (x & 3)];
        const r = knip((v & 255) + d) >> 3;
        const gr = knip(((v >> 8) & 255) + d) >> 3;
        const b = knip(((v >> 16) & 255) + d) >> 3;
        px[i] = (v & 0xff000000) | tabel[(r << 10) | (gr << 5) | b];
      }
    }
    g.putImageData(beeld, 0, 0);
  }

  const maakDoek = (w = 8, h = 8) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d', { willReadFrequently: true })];
  };

  const [laag, laagCtx] = maakDoek();
  const [sprite, spriteCtx] = maakDoek(256, 256);
  spriteCtx.sprite = true;
  let maat = 3;          // schermpunten per tekenpunt
  let tekenDoel = null;  // de laag waarop nu getekend wordt, of null

  // Zet de laag klaar. schaal = schermpunten per spelpunt.
  function begin(B, H, schaal) {
    if (!STANDEN[stand]) { tekenDoel = null; return null; }
    maat = Math.max(2, Math.round((H * schaal) / STANDEN[stand]));
    const w = Math.ceil((B * schaal) / maat);
    const h = Math.ceil((H * schaal) / maat);
    if (laag.width !== w || laag.height !== h) { laag.width = w; laag.height = h; }
    laagCtx.setTransform(1, 0, 0, 1, 0, 0);
    laagCtx.clearRect(0, 0, w, h);
    laagCtx.setTransform(schaal / maat, 0, 0, schaal / maat, 0, 0);
    tekenDoel = laagCtx;
    return laagCtx;
  }

  // Zet de laag scherp vergroot op het scherm.
  function toon(scherm, x, y) {
    if (!tekenDoel) return;
    tekenDoel = null;
    kwantiseer(laagCtx, laag.width, laag.height);
    scherm.save();
    scherm.setTransform(1, 0, 0, 1, 0, 0);
    scherm.imageSmoothingEnabled = false;
    scherm.drawImage(laag, Math.round(x), Math.round(y), laag.width * maat, laag.height * maat);
    scherm.restore();
  }

  // Hard maken (geen halve punten) en een randje in een donkere tint eromheen.
  function omlijn(g, w, h) {
    const beeld = g.getImageData(0, 0, w, h);
    const px = new Uint32Array(beeld.data.buffer);
    for (let i = 0; i < px.length; i++) {
      const a = px[i] >>> 24;
      if (a === 0) continue;
      px[i] = a >= 110 ? (px[i] | 0xff000000) >>> 0 : 0;
    }
    const uit = px.slice();
    for (let y = 0, i = 0; y < h; y++) {
      for (let x = 0; x < w; x++, i++) {
        if (px[i] !== 0) continue;
        const buur = (x > 0 && px[i - 1]) || (x < w - 1 && px[i + 1]) || (y > 0 && px[i - w]) || (y < h - 1 && px[i + w]);
        if (!buur) continue;
        const r = ((buur & 255) * 0.34) | 0;
        const gr = (((buur >> 8) & 255) * 0.26) | 0;
        const b = ((((buur >> 16) & 255) * 0.4) | 0) + 18;
        uit[i] = (0xff000000 | (b << 16) | (gr << 8) | r) >>> 0;
      }
    }
    px.set(uit);
    g.putImageData(beeld, 0, 0);
  }

  // Teken iets als sprite: `teken(g)` krijgt een eigen velletje met dezelfde
  // plaatsing. (x, y) is het ankerpunt; links, boven, onder in spelpunten.
  function figuur(doel, x, y, links, boven, onder, teken) {
    const m = doel.getTransform();
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [px, py] of [[x - links, y - boven], [x + links, y - boven], [x - links, y + onder], [x + links, y + onder]]) {
      const sx = m.a * px + m.c * py + m.e;
      const sy = m.b * px + m.d * py + m.f;
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx);
      y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    // Alleen wat binnen de laag valt.
    x0 = Math.max(Math.floor(x0) - 1, 0);
    y0 = Math.max(Math.floor(y0) - 1, 0);
    x1 = Math.min(Math.ceil(x1) + 1, doel.canvas.width);
    y1 = Math.min(Math.ceil(y1) + 1, doel.canvas.height);
    const w = x1 - x0;
    const h = y1 - y0;
    if (w < 2 || h < 2) return;
    if (sprite.width < w || sprite.height < h) {
      sprite.width = Math.max(sprite.width, w);
      sprite.height = Math.max(sprite.height, h);
    }
    spriteCtx.setTransform(1, 0, 0, 1, 0, 0);
    spriteCtx.clearRect(0, 0, w + 1, h + 1);
    spriteCtx.save();
    spriteCtx.setTransform(m.a, m.b, m.c, m.d, m.e - x0, m.f - y0);
    teken(spriteCtx);
    spriteCtx.restore();
    spriteCtx.setTransform(1, 0, 0, 1, 0, 0);
    omlijn(spriteCtx, w, h);
    doel.save();
    doel.setTransform(1, 0, 0, 1, 0, 0);
    doel.imageSmoothingEnabled = false;
    doel.drawImage(sprite, 0, 0, w, h, x0, y0, w, h);
    doel.restore();
  }

  // Van een tekenfunctie (ctx, x, y, ...) een sprite maken. `bereik(args)` geeft
  // [halve breedte, hoogte boven, hoogte onder].
  function alsSprite(kaal, bereik) {
    return (c, x, y, ...rest) => {
      if (c !== tekenDoel) return kaal(c, x, y, ...rest);
      const [links, boven, onder] = bereik(rest);
      return figuur(c, x, y, links, boven, onder, (g) => kaal(g, x, y, ...rest));
    };
  }

  // Een los plaatje (kaart in het boek, leerscherm) in dezelfde stijl.
  // teken(g) werkt in een vlak van breed × hoog; pix = beeldpunten per eenheid.
  // Het doek krijgt zelf de juiste maat; CSS (of drawImage) vergroot het.
  function plaatje(doek, breed, hoog, pix, teken) {
    const p = STANDEN[stand] ? pix : 2.2;
    const w = Math.round(breed * p);
    const h = Math.round(hoog * p);
    if (doek.width !== w || doek.height !== h) { doek.width = w; doek.height = h; }
    doek.style.imageRendering = STANDEN[stand] ? 'pixelated' : 'auto';
    const g = doek.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    if (!STANDEN[stand]) {
      g.setTransform(p, 0, 0, p, 0, 0);
      teken(g);
      return;
    }
    const [klein, k] = maakDoek(w, h);
    k.setTransform(p, 0, 0, p, 0, 0);
    const vorig = tekenDoel;
    tekenDoel = k;
    teken(k);
    tekenDoel = vorig;
    kwantiseer(k, w, h);
    g.drawImage(klein, 0, 0);
  }

  return {
    begin,
    toon,
    figuur,
    alsSprite,
    plaatje,
    STANDEN,
    get stand() { return stand; },
    set stand(v) {
      stand = v in STANDEN ? v : 'fijn';
      try { localStorage.setItem('tina-pixels', stand); } catch { /* dan niet */ }
    },
    get aan() { return !!STANDEN[stand]; },
  };
})();
