// Compartir un look como imagen (collage 1080x1350) y guardar archivos desde la app.
(function(){
  const {toast} = P.U, A = P.A;

  // Guarda o comparte un archivo: Compartir de iOS, visor de Claude o descarga común
  A.saveFile = async function(blob, name, title){
    const file = new File([blob], name, {type: blob.type});
    if (navigator.canShare && navigator.canShare({files: [file]})) {
      try { await navigator.share({files: [file], title}); return true; }
      catch(e){ if (e.name === 'AbortError') return false; }
    }
    if (window.claude && window.claude.use) {
      const dl = await Promise.race([window.claude.use('downloads').catch(() => null), new Promise(r => setTimeout(() => r(null), 5000))]);
      if (dl) { try { await dl.save({filename: name, data: blob}); return true; } catch(e){} }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return true;
  };

  // posiciones relativas (x, y, w, h en 0..1) según cantidad de prendas, prendas grandes primero
  function layout(n){
    if (n <= 1) return [[0, 0, 1, 1]];
    if (n === 2) return [[0, 0, .5, 1], [.5, 0, .5, 1]];
    if (n === 3) return [[0, 0, .58, 1], [.58, 0, .42, .5], [.58, .5, .42, .5]];
    if (n === 4) return [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .5, .5]];
    if (n === 5) return [[0, 0, .5, .6], [.5, 0, .5, .6], [0, .6, 1/3, .4], [1/3, .6, 1/3, .4], [2/3, .6, 1/3, .4]];
    if (n === 6) return [[0, 0, 1/3, .5], [1/3, 0, 1/3, .5], [2/3, 0, 1/3, .5], [0, .5, 1/3, .5], [1/3, .5, 1/3, .5], [2/3, .5, 1/3, .5]];
    const out = []; const cols = 3, rows = Math.ceil(n / cols);
    for (let i = 0; i < n; i++) out.push([(i % cols) / cols, Math.floor(i / cols) / rows, 1 / cols, 1 / rows]);
    return out;
  }
  const ORDER = {dress:0, top:1, bottom:2, outer:3, shoes:4, bag:5, acc:6, jewel:7};

  async function bitmapFor(id){
    const blob = await P.photoBlob(id); if (!blob) return null;
    try { return await createImageBitmap(blob); }
    catch(e){
      return await new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = URL.createObjectURL(blob); });
    }
  }
  function rr(ctx, x, y, w, h, r){ ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  A.lookImage = async function(ids, {title = '', sub = ''} = {}){
    const items = ids.map(id => P.U.itemById(id)).filter(Boolean)
      .sort((a, b) => (ORDER[P.CAT[a.cat].slot] ?? 9) - (ORDER[P.CAT[b.cat].slot] ?? 9));
    const W = 1080, H = 1350, pad = 48, top = 150, bottom = 70;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f3f6fc'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#1b1719'; ctx.font = '700 58px Outfit, -apple-system, system-ui, sans-serif'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(title || 'Mi look', pad, 96);
    if (sub) { ctx.fillStyle = '#7a6f74'; ctx.font = '500 32px Outfit, -apple-system, system-ui, sans-serif'; ctx.fillText(sub, pad, 136); }
    const L = layout(items.length), gw = W - pad * 2, gh = H - top - bottom - pad / 2, gap = 16;
    const bms = await Promise.all(items.map(it => bitmapFor(it.id)));
    items.forEach((it, i) => {
      const [rx, ry, rw, rh] = L[i];
      const x = pad + rx * gw + gap / 2, y = top + ry * gh + gap / 2, w = rw * gw - gap, h = rh * gh - gap;
      ctx.save(); rr(ctx, x, y, w, h, 28); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.clip();
      const bm = bms[i];
      if (bm) {
        const s = Math.min((w - 24) / bm.width, (h - 24) / bm.height);
        const dw = bm.width * s, dh = bm.height * s;
        ctx.drawImage(bm, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
      }
      ctx.restore();
    });
    ctx.fillStyle = '#1f4fc8'; ctx.font = '700 28px Outfit, -apple-system, system-ui, sans-serif';
    ctx.fillText('Placande.', pad, H - 34);
    return await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9));
  };

  // Genera la imagen y la muestra: el botón Compartir es un toque nuevo (Safari pide un gesto fresco para compartir)
  A.shareLook = async function(ids, opts = {}){
    let blob;
    try { blob = await A.lookImage(ids, opts); if (!blob) throw 0; }
    catch(e){ toast('No se pudo crear la imagen'); return; }
    const url = URL.createObjectURL(blob);
    const sh = P.U.sheet({title: 'Compartir look', body: `<img src="${url}" alt="Collage del look" style="width:100%;border-radius:18px;display:block;box-shadow:0 6px 24px rgb(0 0 0/.12)">
      <p class="small muted" style="text-align:center;margin:10px 0 0">También podés mantener apretada la imagen para guardarla en Fotos.</p>`,
      foot: `<button class="btn pri block" id="shGo">Compartir</button>`, onclose: () => setTimeout(() => URL.revokeObjectURL(url), 1000)});
    sh.el.querySelector('#shGo').onclick = async () => { if (await A.saveFile(blob, `look-${P.today()}.jpg`, opts.title || 'Mi look')) toast('Listo'); };
  };
})();
