// Etiquetado con IA en el teléfono: CLIP (transformers.js) clasifica tipo, estampado, abrigo y formalidad.
// Todo corre localmente; el modelo (~150 MB) se descarga una vez y queda en caché del navegador.
(function(){
  const TV = '4.3.2';
  const CDN = `https://cdn.jsdelivr.net/npm/@huggingface/transformers@${TV}/dist/transformers.min.js`;
  const SUBS = [
    ['t-shirt','remeras','remera'],['tank top','remeras','musculosa'],['crop top','remeras','top'],['bodysuit','remeras','body'],
    ['knit sweater','remeras','sweater'],['hoodie sweatshirt','remeras','buzo'],['turtleneck top','remeras','polera'],
    ['button-up shirt','camisas','camisa'],['blouse','camisas','blusa'],['denim shirt','camisas','camisa de jean'],
    ['pair of jeans','pantalones','jean'],['pair of tailored trousers','pantalones','pantalón de vestir'],['pair of sweatpants','pantalones','jogging'],
    ['pair of leggings','pantalones','calza'],['pair of shorts','pantalones','short'],['pair of cargo pants','pantalones','cargo'],['pair of wide leg pants','pantalones','palazzo'],
    ['mini skirt','polleras','pollera mini'],['midi skirt','polleras','pollera midi'],['long maxi skirt','polleras','pollera larga'],['denim skirt','polleras','pollera de jean'],
    ['short dress','vestidos','vestido corto'],['midi dress','vestidos','vestido midi'],['long maxi dress','vestidos','vestido largo'],['jumpsuit','vestidos','enterito'],
    ['jacket','abrigos','campera'],['denim jacket','abrigos','campera de jean'],['leather jacket','abrigos','campera de cuero'],['long wool coat','abrigos','tapado'],
    ['blazer','abrigos','blazer'],['cardigan','abrigos','cardigan'],['trench coat','abrigos','piloto'],['puffer jacket','abrigos','campera inflable'],['vest','abrigos','chaleco'],
    ['pair of sneakers','calzado','zapatillas'],['pair of boots','calzado','botas'],['pair of ankle boots','calzado','botinetas'],['pair of sandals','calzado','sandalias'],
    ['pair of high heels','calzado','tacos'],['pair of ballet flats','calzado','chatitas'],['pair of loafers','calzado','mocasines'],['pair of flip flops','calzado','ojotas'],
    ['handbag','carteras','cartera'],['backpack','carteras','mochila'],['crossbody bag','carteras','bandolera'],['tote bag','carteras','tote'],['clutch purse','carteras','sobre'],['fanny pack','carteras','riñonera'],
    ['belt','accesorios','cinturón'],['knitted scarf','accesorios','bufanda'],['silk bandana scarf','accesorios','pañuelo'],['beanie hat','accesorios','gorro'],['baseball cap','accesorios','gorra'],['pair of sunglasses','accesorios','anteojos de sol'],
    ['necklace','joyas','collar'],['pair of earrings','joyas','aros'],['bracelet','joyas','pulsera'],['ring','joyas','anillo'],['wristwatch','joyas','reloj']
  ];
  // Probado con fotos reales: estas frases separan mejor liso / estampado
  const PATS = [['plain solid colored','liso'],['striped','rayas'],['plaid','cuadros'],['floral print','floral'],['polka dot','lunares'],
    ['leopard print','animal print'],['graphic print','estampado'],['chunky knit','tejido'],['sequined','brillos']];
  const WARM = [['a light thin summer','verano'],['a mid-season','media'],['a warm thick winter','invierno']];
  const FORM = [['sporty athletic',1],['casual everyday',2],['smart casual',3],['elegant formal',4],['glamorous evening party',5]];

  // varias frases por tipo de prenda y se promedian (ensamble de prompts: más estable con fotos caseras)
  const TPL = ['a photo of a {}', 'a product photo of a {}', 'a close-up photo of a {}', 'a photo of a {} on a white background'];
  const prompts = () => [
    ...SUBS.flatMap(s => TPL.map(t => t.replace('{}', s[0]))),
    ...PATS.map(p => `a photo of ${p[0]} clothing`),
    ...WARM.map(w => `a photo of ${w[0]} piece of clothing`),
    ...FORM.map(f => `a photo of ${f[0]} clothing`)
  ];

  let st = {state:'off', progress:0, err:''}, T = null, M = null, loading = null;
  const AI = P.AI = {
    status: () => st,
    onchange: null,
    available(){ return location.protocol.startsWith('http'); },
    async load(){
      if (M) return M;
      if (loading) return loading;
      loading = (async () => {
        try {
          set('loading', 0);
          T = await import(CDN);
          T.env.allowLocalModels = false;
          try { T.env.backends.onnx.wasm.numThreads = 1; } catch(e){}
          const id = P.S.settings.aiModel;
          const files = new Map();
          const cb = p => {
            if (p.status === 'progress' && p.total) { files.set(p.file, [p.loaded, p.total]); }
            let l = 0, t = 0; for (const [a, b] of files.values()) { l += a; t += b; }
            if (t) set('loading', l / t);
          };
          const opts = {dtype:'q8', progress_callback: cb};
          const ps = prompts(), KEY = 'placard:te:' + TV + ':' + hashStr(ps.join('|'));
          // los textos se codifican una sola vez y se guardan: las próximas veces no hace falta el modelo de texto
          let te = null;
          try { const c = localStorage.getItem(KEY); if (c) { const arr = JSON.parse(c); if (arr.length === ps.length) te = arr.map(v => Float32Array.from(v)); } } catch(e){}
          const [proc, vision] = await Promise.all([
            T.AutoProcessor.from_pretrained(id, {progress_callback: cb}),
            T.CLIPVisionModelWithProjection.from_pretrained(id, opts)
          ]);
          if (!te) {
            const [tok, text] = await Promise.all([T.AutoTokenizer.from_pretrained(id, {progress_callback: cb}), T.CLIPTextModelWithProjection.from_pretrained(id, opts)]);
            te = [];
            for (let i0 = 0; i0 < ps.length; i0 += 32) {
              const chunk = ps.slice(i0, i0 + 32);
              const {text_embeds} = await text(tok(chunk, {padding:true, truncation:true}));
              const dim = text_embeds.dims[1], raw = text_embeds.data;
              for (let i = 0; i < chunk.length; i++) te.push(norm(raw.slice(i*dim, (i+1)*dim)));
            }
            try { localStorage.setItem(KEY, JSON.stringify(te.map(v => Array.from(v, x => Math.round(x * 1e4) / 1e4)))); } catch(e){}
          }
          // promedio de las frases de cada tipo de prenda
          const nT = TPL.length, subTe = [];
          for (let k = 0; k < SUBS.length; k++) { const acc = new Float32Array(te[0].length); for (let j = 0; j < nT; j++) { const v = te[k*nT + j]; for (let d = 0; d < acc.length; d++) acc[d] += v[d]; } subTe.push(norm(acc)); }
          te = [...subTe, ...te.slice(SUBS.length * nT)];
          M = {proc, vision, te};
          set('ready', 1);
          return M;
        } catch(e) {
          console.warn('IA', e);
          loading = null;
          set('error', 0, (e && e.message) || String(e));
          throw e;
        }
      })();
      return loading;
    },
    // Devuelve sugerencias {cat, sub, pattern, season, formality, conf}
    async classify(blob){
      const m = await AI.load();
      const img = await T.RawImage.fromBlob(blob);
      const inp = await m.proc(img);
      const {image_embeds} = await m.vision(inp);
      const ie = norm(image_embeds.data);
      const sims = m.te.map(t => dot(t, ie) * 100);
      let o = 0;
      const sub = softmax(sims.slice(o, o += SUBS.length));
      const pat = softmax(sims.slice(o, o += PATS.length));
      const wrm = softmax(sims.slice(o, o += WARM.length));
      const frm = softmax(sims.slice(o, o += FORM.length));
      // Categoría: sumar probabilidades de sus subtipos
      const catP = {};
      SUBS.forEach((s, i) => catP[s[1]] = (catP[s[1]] || 0) + sub[i]);
      const ranked = Object.entries(catP).sort((a, b) => b[1] - a[1]), cat = ranked[0];
      let bi = -1, bp = -1;
      SUBS.forEach((s, i) => { if (s[1] === cat[0] && sub[i] > bp) { bp = sub[i]; bi = i; } });
      const pi = argmax(pat), wi = argmax(wrm);
      const fExp = frm.reduce((s, p, i) => s + p * FORM[i][1], 0);
      return {
        cat: cat[0], catConf: cat[1], sub: SUBS[bi][2], alts: ranked.slice(1, 3).filter(r => r[1] >= 0.08).map(r => [r[0], Math.round(r[1] * 100)]),
        pattern: pat[pi] >= 0.55 ? PATS[pi][1] : 'liso',
        season: WARM[wi][1], seasonConf: wrm[wi], formality: Math.max(1, Math.min(5, Math.round(fExp)))
      };
    }
  };
  function set(s, p, err){ st = {state:s, progress:p || 0, err:err || ''}; AI.onchange && AI.onchange(st); }
  function hashStr(str){ let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  function norm(v){ let s = 0; for (const x of v) s += x*x; s = Math.sqrt(s) || 1; return Float32Array.from(v, x => x / s); }
  function dot(a, b){ let s = 0; for (let i = 0; i < a.length; i++) s += a[i]*b[i]; return s; }
  function softmax(a){ const m = Math.max(...a); const e = a.map(x => Math.exp(x - m)); const s = e.reduce((x, y) => x + y, 0); return e.map(x => x / s); }
  function argmax(a){ let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }
})();
