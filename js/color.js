// Fotos: compresión y extracción de colores dominantes (k-means en espacio Lab).
(function(){
  function srgb2lin(c){ c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function rgb2lab(r, g, b){
    const R = srgb2lin(r), G = srgb2lin(g), B = srgb2lin(b);
    let x = (R*0.4124 + G*0.3576 + B*0.1805) / 0.95047;
    let y = (R*0.2126 + G*0.7152 + B*0.0722);
    let z = (R*0.0193 + G*0.1192 + B*0.9505) / 1.08883;
    const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16/116;
    x = f(x); y = f(y); z = f(z);
    return [116*y - 16, 500*(x - y), 200*(y - z)];
  }
  function lab2rgb(L, a, b){
    let y = (L + 16) / 116, x = a / 500 + y, z = y - b / 200;
    const fi = t => t*t*t > 0.008856 ? t*t*t : (t - 16/116) / 7.787;
    x = fi(x) * 0.95047; y = fi(y); z = fi(z) * 1.08883;
    let R = x*3.2406 + y*-1.5372 + z*-0.4986, G = x*-0.9689 + y*1.8758 + z*0.0415, B = x*0.0557 + y*-0.2040 + z*1.0570;
    const g = c => { c = c > 0.0031308 ? 1.055*Math.pow(c, 1/2.4) - 0.055 : 12.92*c; return Math.max(0, Math.min(255, Math.round(c*255))); };
    return [g(R), g(G), g(B)];
  }
  const hex2rgb = h => [1,3,5].map(i => parseInt(h.slice(i, i+2), 16));
  const rgb2hex = (r,g,b) => '#' + [r,g,b].map(v => v.toString(16).padStart(2,'0')).join('');
  P.hex2rgb = hex2rgb; P.rgb2hex = rgb2hex; P.rgb2lab = rgb2lab;
  P.hueOf = hex => { const [r,g,b] = hex2rgb(hex).map(v => v/255); const mx = Math.max(r,g,b), mn = Math.min(r,g,b), d = mx - mn; if (!d) return 0; let h = mx === r ? ((g-b)/d) % 6 : mx === g ? (b-r)/d + 2 : (r-g)/d + 4; h *= 60; return h < 0 ? h + 360 : h; };

  // Referencias Lab de la paleta con nombre
  const REFS = [];
  // los metales no salen de la foto: un sweater mostaza no es "dorado". Se asignan solo a joyas (P.metalize)
  for (const c of P.COLORS) if (!c.metal) for (const h of [c.hex, ...(c.alt || [])]) REFS.push({n:c.n, lab:rgb2lab(...hex2rgb(h))});
  function nearestName(lab){
    let best = null, bd = 1e9;
    for (const r of REFS) {
      const dL = (lab[0] - r.lab[0]) * 0.75, da = lab[1] - r.lab[1], db = lab[2] - r.lab[2];
      const d = dL*dL + da*da + db*db;
      if (d < bd) { bd = d; best = r.n; }
    }
    return best;
  }
  // joyas: los tonos detectados se pasan a metal (salvo que el color se haya elegido a mano)
  const TO_GOLD = new Set(['amarillo','mostaza','camel','beige','crema','naranja']), TO_SILVER = new Set(['gris','blanco']);
  P.metalize = it => {
    if (it.cat !== 'joyas' || it.colorsEdited || !it.colors || !it.colors.length) return it;
    const seen = new Map();
    for (const c of it.colors) {
      const n = TO_GOLD.has(c.n) ? 'dorado' : TO_SILVER.has(c.n) ? 'plateado' : c.n;
      if (seen.has(n)) seen.get(n).pct += c.pct; else seen.set(n, {n, hex: P.COLOR[n].hex, pct: c.pct});
    }
    it.colors = [...seen.values()].sort((a, b) => b.pct - a.pct);
    return it;
  };
  P.nearestColorName = hex => nearestName(rgb2lab(...hex2rgb(hex)));

  async function loadBitmap(file){
    if (window.createImageBitmap) {
      // decodificar ya achicada: las fotos del iPhone (24 MP) ocupan mucha memoria
      try { return await createImageBitmap(file, {imageOrientation:'from-image', resizeWidth:1400, resizeQuality:'high'}); } catch(e) {}
      try { return await createImageBitmap(file, {imageOrientation:'from-image'}); } catch(e) {}
      try { return await createImageBitmap(file); } catch(e) {}
    }
    return new Promise((res, rej) => {
      const img = new Image(), u = URL.createObjectURL(file);
      img.onload = () => { res(img); setTimeout(() => URL.revokeObjectURL(u), 1000); };
      img.onerror = () => rej(new Error('No se pudo leer la imagen'));
      img.src = u;
    });
  }
  function canvasOf(w, h){ const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function toBlob(c, q){ return new Promise(res => c.toBlob(b => res(b), 'image/jpeg', q)); }
  function draw(bmp, max){
    const W = bmp.width, H = bmp.height, s = Math.min(1, max / Math.max(W, H));
    const c = canvasOf(Math.round(W*s), Math.round(H*s));
    const x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(bmp, 0, 0, c.width, c.height);
    return c;
  }

  // Devuelve {full, thumb, colors:[{n,hex,pct}], canvas}
  P.processPhoto = async function(file){
    const bmp = await loadBitmap(file);
    const full = draw(bmp, 1100), thumb = draw(bmp, 380), small = draw(bmp, 72);
    if (bmp.close) try { bmp.close(); } catch(e){}
    const [fb, tb] = await Promise.all([toBlob(full, 0.8), toBlob(thumb, 0.74)]);
    const colors = extractColors(small);
    return {full: fb, thumb: tb, colors, canvas: thumb, hash: P.dhash(thumb)};
  };

  // Huella de la foto (dHash de 64 bits) para avisar si una prenda se cargó dos veces
  P.dhash = function(src){
    try {
      // achicar en dos pasos con suavizado: así la huella sale igual venga de la foto grande o de la miniatura
      const N = 16, m = canvasOf(68, 64), mx = m.getContext('2d');
      mx.imageSmoothingEnabled = true; mx.imageSmoothingQuality = 'high'; mx.drawImage(src, 0, 0, 68, 64);
      const c = canvasOf(N + 1, N), x = c.getContext('2d', {willReadFrequently:true});
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, N + 1, N);
      const d = x.getImageData(0, 0, N + 1, N).data, g = k => d[k]*.3 + d[k+1]*.59 + d[k+2]*.11; let h = '';
      for (let y = 0; y < N; y++) for (let i = 0; i < N; i += 4) { let n = 0; for (let b = 0; b < 4; b++) { const q = (y * (N + 1) + i + b) * 4; n = n * 2 + (g(q) > g(q + 4) + 3 ? 1 : 0); } h += n.toString(16); }
      return h;
    } catch(e){ return null; }
  };
  P.hamming = (a, b) => { if (a.length !== b.length) return 999; let n = 0; for (let i = 0; i < a.length; i++) { let v = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (v) { n += v & 1; v >>= 1; } } return n; };
  // misma forma (huella casi igual) y mismo color principal; si las dos tienen categoría, también la misma
  const mainC = it => (it.colors && it.colors[0] || {}).n;
  const hexNear = (a, b) => { const x = (a.colors[0] || {}).hex, y = (b.colors[0] || {}).hex; if (!x || !y) return true; const v = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)); const p = v(x), q = v(y); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 28; };
  P.findDup = it => it.phash ? P.S.items.find(o => o.id !== it.id && o.phash && mainC(o) === mainC(it)
    && (it.uncat || o.uncat || !it.cat || (o.cat === it.cat && (!it.sub || !o.sub || o.sub === it.sub))) && P.hamming(o.phash, it.phash) <= 6 && hexNear(o, it)) || null : null;
  // completa huellas de prendas viejas, de a poco
  P.backfillHashes = async function(){
    for (const it of P.S.items.filter(i => !i.phash || i.phash.length !== 64)) {
      try {
        const u = await P.thumbURL(it.id); if (!u) continue;
        const img = new Image(); img.src = u; await img.decode();
        const h = P.dhash(img); if (h) { it.phash = h; await P.saveItem(it); }
      } catch(e){}
      await new Promise(r => setTimeout(r, 30));
    }
  };

  function extractColors(c){
    const W = c.width, H = c.height;
    const d = c.getContext('2d', {willReadFrequently:true}).getImageData(0, 0, W, H).data;
    const px = [], border = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y*W + x) * 4; if (d[i+3] < 128) continue;
      const lab = rgb2lab(d[i], d[i+1], d[i+2]);
      const nx = (x + .5) / W - .5, ny = (y + .5) / H - .5;
      const isB = x < W*.07 || x >= W*.93 || y < H*.07 || y >= H*.93;
      if (isB) border.push(lab);
      px.push({lab, w: Math.exp(-(nx*nx + ny*ny) / (2 * .3 * .3))});
    }
    // Fondo: crecimiento de región desde el borde siguiendo cambios suaves de color.
    // Lo que queda conectado al borde sin un "salto" (sombra, contorno) se considera fondo.
    const lab = new Array(W * H), bg = new Uint8Array(W * H), q = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y*W + x) * 4; lab[y*W + x] = rgb2lab(d[i], d[i+1], d[i+2]); }
    for (let x = 0; x < W; x++) { q.push(x, (H-1)*W + x); }
    for (let y = 0; y < H; y++) { q.push(y*W, y*W + W - 1); }
    for (const i of q) bg[i] = 1;
    const seedMean = border.length ? border.reduce((a, l) => [a[0]+l[0], a[1]+l[1], a[2]+l[2]], [0,0,0]).map(v => v / border.length) : [50,0,0];
    while (q.length) {
      const i = q.pop(), x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny*W + nx; if (bg[j]) continue;
        if (dist(lab[j], lab[i]) < 4 && dist(lab[j], seedMean) < 22) { bg[j] = 1; q.push(j); }
      }
    }
    let nbg = 0; for (let i = 0; i < bg.length; i++) nbg += bg[i];
    const frac = nbg / bg.length;
    if (frac > 0.08 && frac < 0.97) {
      let k = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y*W + x) * 4; if (d[i+3] < 128) continue; if (bg[y*W + x]) px[k].w *= 0.03; k++; }
    } else if (border.length) {
      // sin segmentación clara: bajar un poco el peso de lo parecido al borde
      for (const p of px) { const dd = dist(p.lab, seedMean); if (dd < 10) p.w *= 0.4; }
    }
    const cl = kmeans(px, 5, 12).sort((a, b) => b.w - a.w);
    // fondos con dibujo (acolchado, alfombra): un color secundario que abunda en el borde es fondo, no prenda
    if (border.length) for (let i = 1; i < cl.length; i++) {
      const near = border.reduce((n, l) => n + (dist(l, cl[i].c) < 12 ? 1 : 0), 0) / border.length;
      if (near > 0.3 && dist(cl[i].c, cl[0].c) > 15) cl[i].w *= 0.2;
    }
    // balance de blancos: si el fondo es casi neutro pero con tinte (luz cálida), se corrige ese tinte
    const bc = Math.hypot(seedMean[1], seedMean[2]);
    if (bc > 3 && bc < 16 && seedMean[0] > 45) for (const k of cl) { k.c = [k.c[0], k.c[1] - seedMean[1] * 0.8, k.c[2] - seedMean[2] * 0.8]; }
    const tot = cl.reduce((s, k) => s + k.w, 0) || 1;
    const byName = new Map();
    for (const k of cl) {
      const n = nearestName(k.c), pct = k.w / tot;
      const e = byName.get(n);
      if (e) e.pct += pct; else byName.set(n, {n, hex: rgb2hex(...lab2rgb(...k.c)), pct});
    }
    const out = [...byName.values()].sort((a, b) => b.pct - a.pct).filter((c, i) => i === 0 || c.pct >= 0.2).slice(0, 3);
    out.forEach(c => c.pct = Math.round(c.pct * 100) / 100);
    return out;
  }
  function dist(a, b){ const x = a[0]-b[0], y = a[1]-b[1], z = a[2]-b[2]; return Math.sqrt(x*x + y*y + z*z); }
  function kmeans(px, k, iters){
    if (!px.length) return [];
    k = Math.min(k, px.length);
    // init determinista tipo k-means++: el más pesado, luego el más lejano ponderado
    const cs = [px.reduce((a, b) => b.w > a.w ? b : a).lab.slice()];
    while (cs.length < k) {
      let best = null, bd = -1;
      for (const p of px) { const m = Math.min(...cs.map(c => dist(p.lab, c))) * Math.sqrt(p.w); if (m > bd) { bd = m; best = p; } }
      cs.push(best.lab.slice());
    }
    let asg = new Array(px.length).fill(0), ws;
    for (let it = 0; it < iters; it++) {
      const sum = cs.map(() => [0,0,0]); ws = cs.map(() => 0);
      for (let i = 0; i < px.length; i++) {
        let bi = 0, bd = 1e9;
        for (let j = 0; j < cs.length; j++) { const dd = dist(px[i].lab, cs[j]); if (dd < bd) { bd = dd; bi = j; } }
        asg[i] = bi; const w = px[i].w; ws[bi] += w;
        sum[bi][0] += px[i].lab[0]*w; sum[bi][1] += px[i].lab[1]*w; sum[bi][2] += px[i].lab[2]*w;
      }
      for (let j = 0; j < cs.length; j++) if (ws[j] > 0) cs[j] = sum[j].map(v => v / ws[j]);
    }
    return cs.map((c, j) => ({c, w: ws[j]})).filter(x => x.w > 0);
  }
  P.extractColors = extractColors;
})();
