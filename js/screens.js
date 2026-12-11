// Pantallas: Placard (carga y edición de prendas), Looks, Calendario y Stats.
(function(){
  const {$, $$, ic, toast, sheet} = P.U, U = P.U, E = P.E, A = P.A, esc = P.esc;

  // ================= PLACARD =================
  const SORTS = [['rec','Recientes'],['use','Más usadas'],['less','Menos usadas'],['color','Por color']];
  A.renderPlacard = function(v){
    const st = A.placard; st.sort = st.sort || 'rec';
    const counts = {}; let nUncat = 0; for (const it of P.S.items) if (!it.archived) { if (it.uncat) nUncat++; else counts[it.cat] = (counts[it.cat] || 0) + 1; }
    const nArch = P.S.items.filter(i => i.archived).length;
    const nWash = P.S.items.filter(i => !i.archived && P.isLaundry(i)).length;
    if (st.cat === 'wash' && !nWash) st.cat = 'all';
    const colorsPresent = [...new Set(P.S.items.map(E.mainColor))];
    const review = P.S.items.filter(i => i.needsReview).length;
    v.innerHTML = `<div class="fadein">
      <div class="row between" style="margin:6px 0 4px"><h1>Mi placard</h1><div class="row"><span class="muted">${P.S.items.length} ${P.S.items.length === 1 ? "prenda" : "prendas"}</span>${P.S.items.length ? `<button class="btn sm" id="selMode">${st.sel ? 'Listo' : 'Elegir varias'}</button>` : ''}</div></div>
      ${review ? `<div class="banner"><span><b>${review}</b> sin revisar</span><button class="btn sm" id="goReview">Revisar</button></div>` : ''}
      <div class="searchbar"><input type="search" id="q" placeholder="Buscar: jean, negro, floral…" value="${esc(st.q)}" aria-label="Buscar prendas">
        <select id="sort" aria-label="Ordenar" style="width:auto">${SORTS.map(s => `<option value="${s[0]}" ${st.sort === s[0] ? 'selected' : ''}>${s[1]}</option>`).join('')}</select></div>
      <div class="chips"><button class="chip" data-cat="all" aria-pressed="${st.cat === 'all'}">Todo</button>${P.CATS.filter(c => counts[c.id]).map(c => `<button class="chip" data-cat="${c.id}" aria-pressed="${st.cat === c.id}">${c.n} <span class="muted">${counts[c.id]}</span></button>`).join('')}${nUncat ? `<button class="chip" data-cat="uncat" aria-pressed="${st.cat === 'uncat'}">Sin categoría <span class="muted">${nUncat}</span></button>` : ''}${nWash ? `<button class="chip" data-cat="wash" aria-pressed="${st.cat === 'wash'}">A lavar <span class="muted">${nWash}</span></button>` : ''}${nArch ? `<button class="chip" data-cat="arch" aria-pressed="${st.cat === 'arch'}">Archivadas <span class="muted">${nArch}</span></button>` : ''}</div>
      ${colorsPresent.length > 1 ? `<div class="chips">${colorsPresent.map(n => `<button class="chip" data-color="${esc(n)}" aria-pressed="${st.color === n}"><i class="sw" style="background:${P.COLOR[n].hex}"></i>${esc(n)}</button>`).join('')}</div>` : ''}
      <div id="grid" style="margin-top:6px"></div></div>`;
    const draw = () => {
      const hist = E.history();
      let list = P.S.items.filter(it => (st.cat === 'arch' ? it.archived : st.cat === 'wash' ? !it.archived && P.isLaundry(it) : st.cat === 'uncat' ? it.uncat && !it.archived : !it.archived && (st.cat === 'all' || (it.cat === st.cat && !it.uncat))) && (!st.color || E.mainColor(it) === st.color));
      const q = st.q.trim().toLowerCase();
      if (q) list = list.filter(it => [it.sub, P.CAT[it.cat].n, it.pattern, it.notes, ...(it.colors || []).map(c => c.n), ...(it.occasions || []).map(o => P.OCC[o] && P.OCC[o].n)].join(' ').toLowerCase().includes(q));
      const uses = it => (hist.get(it.id) || []).length;
      if (st.sort === 'use') list.sort((a, b) => uses(b) - uses(a));
      else if (st.sort === 'less') list.sort((a, b) => uses(a) - uses(b));
      else if (st.sort === 'color') { const order = P.COLORS.map(c => c.n); list.sort((a, b) => order.indexOf(E.mainColor(a)) - order.indexOf(E.mainColor(b))); }
      const g = $('#grid', v);
      st.visible = list.map(i => i.id);
      const selT = it => st.sel && st.sel.has(it.id) ? U.tile(it, `<span class="ck">${ic('check')}</span>`).replace('class="tile"', 'class="tile sel"') : U.tile(it);
      g.innerHTML = list.length ? `<div class="grid">${list.map(selT).join('')}</div>`
        : P.S.items.length ? '<div class="empty"><h3>Nada por acá</h3><p>Probá con otro filtro.</p></div>'
        : `<div class="empty card">${ic('camera', '')}<h3>Empezá por lo que más usás</h3><p>Sacale foto a cada prenda sobre un fondo liso (la cama o una pared) y con buena luz. Podés elegir varias fotos juntas de la galería.</p>
           <button class="btn block" id="demo2" style="margin-top:8px">Probar con prendas de ejemplo</button></div>`;
      U.hydrate(g);
      $('#demo2', g) && ($('#demo2', g).onclick = async () => { await A.loadSamples(); A.render(); });
    };
    draw();
    $('#q', v).oninput = e => { st.q = e.target.value; draw(); };
    $('#sort', v).onchange = e => { st.sort = e.target.value; draw(); };
    $$('[data-cat]', v).forEach(b => b.onclick = () => { st.cat = b.dataset.cat; A.render(); });
    $$('[data-color]', v).forEach(b => b.onclick = () => { st.color = st.color === b.dataset.color ? null : b.dataset.color; A.render(); });
    $('#goReview', v) && ($('#goReview', v).onclick = () => A.reviewQueue());
    v.onclick = e => {
      const t = e.target.closest('[data-item]'); if (!t || !v.contains(t)) return;
      if (st.sel) { const id = t.dataset.item; st.sel.has(id) ? st.sel.delete(id) : st.sel.add(id); draw(); selBar(); }
      else A.openItem(t.dataset.item);
    };
    $('#selMode', v) && ($('#selMode', v).onclick = () => { st.sel = st.sel ? null : new Set(); A.render(); });
    const selBar = () => {
      $('#selBar') && $('#selBar').remove();
      if (!st.sel) return;
      const f = document.createElement('div'); f.id = 'selBar'; f.className = 'selbar2';
      f.innerHTML = `<span><b>${st.sel.size}</b> elegidas</span><button class="btn sm" data-sa>Todas</button><button class="btn sm pri" data-se ${st.sel.size ? '' : 'disabled'}>Editar juntas</button>`;
      document.body.append(f);
      $('[data-sa]', f).onclick = () => { (st.visible || []).forEach(id => st.sel.add(id)); draw(); selBar(); };
      $('[data-se]', f).onclick = () => bulkEdit([...st.sel]);
    };
    selBar();
  };

  // ---- Edición en lote ----
  function bulkEdit(ids){
    const items = ids.map(U.itemById).filter(Boolean);
    const ch = {};
    const body = document.createElement('div');
    const draw = () => {
      body.innerHTML = `<p class="muted" style="margin-top:0">Lo que toques se aplica a las ${items.length} prendas. Lo que no toques queda como está.</p>
        <label class="f">Categoría</label><div class="wrapchips">${P.CATS.map(c => `<button class="chip" data-k="cat" data-v="${c.id}" aria-pressed="${ch.cat === c.id}">${c.one}</button>`).join('')}</div>
        ${ch.cat ? `<label class="f">Tipo</label><div class="wrapchips">${P.CAT[ch.cat].subs.map(s => `<button class="chip" data-k="sub" data-v="${esc(s)}" aria-pressed="${ch.sub === s}">${esc(P.cap(s))}</button>`).join('')}</div>` : ''}
        <label class="f">Temporada</label><div class="wrapchips">${P.SEASONS.map(s => `<button class="chip" data-m="seasons" data-v="${s.id}" aria-pressed="${!!(ch.seasons && ch.seasons.includes(s.id))}">${s.n}</button>`).join('')}<button class="chip" data-k="seasons" data-v="" aria-pressed="${!!(ch.seasons && !ch.seasons.length)}">Todo el año</button></div>
        <label class="f">Sumar ocasión</label><div class="wrapchips">${P.OCCASIONS.map(o => `<button class="chip" data-m="occAdd" data-v="${o.id}" aria-pressed="${!!(ch.occAdd && ch.occAdd.includes(o.id))}">${o.n}</button>`).join('')}</div>
        <label class="f">Más</label><div class="wrapchips"><button class="chip" data-k="arch" data-v="1" aria-pressed="${ch.arch === '1'}">Archivar</button><button class="chip" data-k="arch" data-v="0" aria-pressed="${ch.arch === '0'}">Desarchivar</button><button class="chip" data-k="wash" data-v="1" aria-pressed="${ch.wash === '1'}">Para lavar</button><button class="chip" data-k="wash" data-v="0" aria-pressed="${ch.wash === '0'}">Ya lavadas</button><button class="chip" data-k="rev" data-v="1" aria-pressed="${ch.rev === '1'}">Marcar como revisadas</button></div>
        <button class="btn block ghost" id="bkDel" style="margin-top:22px;color:var(--acc)">${ic('trash')}Borrar las ${items.length} prendas</button>`;
    };
    body.onclick = async e => {
      const b = e.target.closest('[data-k],[data-m]');
      if (b && b.dataset.k) { const k = b.dataset.k, v = b.dataset.v; if (k === 'seasons') ch.seasons = []; else ch[k] = ch[k] === v ? undefined : v; if (k === 'cat') ch.sub = undefined; draw(); return; }
      if (b && b.dataset.m) { const k = b.dataset.m, v = b.dataset.v; ch[k] = ch[k] || []; const i = ch[k].indexOf(v); i >= 0 ? ch[k].splice(i, 1) : ch[k].push(v); draw(); return; }
      if (e.target.closest('#bkDel')) {
        if (!await U.confirm(`¿Borrar ${items.length} prendas?`, 'Se borran las fotos y las prendas. No se puede deshacer.', 'Borrar', true)) return;
        for (const it of items) { P.S.items.splice(P.S.items.indexOf(it), 1); await P.DB.del('items', it.id); await P.delPhoto(it.id); }
        A.placard.sel = null; A.hoy.list = null; sh.close(); $('#selBar') && $('#selBar').remove(); A.render(); toast('Prendas borradas');
      }
    };
    const sh = sheet({title: `Editar ${items.length} prendas`, body, foot: `<button class="btn pri" id="bkOk">Aplicar</button>`});
    draw();
    $('#bkOk', sh.el).onclick = async () => {
      for (const it of items) {
        if (ch.cat) { it.cat = ch.cat; it.uncat = false; it.sub = ch.sub || P.CAT[ch.cat].subs[0]; const d = P.SUB_DEFAULTS[it.sub]; if (d && d.f) it.formality = d.f; it.needsReview = false; }
        if (ch.seasons) it.seasons = ch.seasons.slice();
        if (ch.occAdd) for (const o of ch.occAdd) if (!it.occasions.includes(o)) it.occasions.push(o);
        if (ch.arch) it.archived = ch.arch === '1';
        if (ch.wash) it.laundry = ch.wash === '1' ? Date.now() + 3 * 864e5 : 0;
        if (ch.rev) it.needsReview = false;
        it.edited = true;
        await P.saveItem(it);
      }
      A.placard.sel = null; A.hoy.list = null; sh.close(); $('#selBar') && $('#selBar').remove(); A.render(); toast(`${items.length} prendas actualizadas`);
    };
  }

  // ---- Agregar ----
  A.openAdd = function(){
    const aiSt = A.aiState(), aiOn = aiSt.ok;
    // ir bajando la IA mientras elige las fotos
    if (aiOn && P.AI.status().state === 'off') P.AI.load().catch(() => {});
    let cat = A.addCat || null;
    const sh = sheet({title: 'Agregar prendas', body: `
      <p class="muted" style="margin-top:0">¿Qué vas a cargar? Si elegís varias fotos juntas de la misma categoría, ahorrás tiempo.</p>
      <div class="wrapchips" id="addCats"><button class="chip" data-c="" aria-pressed="${!cat}">${aiOn ? 'Que lo detecte la IA' : 'Varias / elijo después'}</button>${P.CATS.map(c => `<button class="chip" data-c="${c.id}" aria-pressed="${cat === c.id}">${c.n}</button>`).join('')}</div>
      <div class="stack" style="margin-top:20px">
        <button class="btn pri block" id="addCam">${ic('camera')}Sacar foto</button>
        <button class="btn block" id="addLib">${ic('looks')}Elegir de la galería (varias)</button>
      </div>
      <p class="small muted" style="margin-top:16px">Tip: fondo liso, prenda estirada y luz de día. La app detecta los colores sola${aiOn ? ' y la IA sugiere el tipo de prenda' : ''}; después podés corregir todo.</p>
      ${aiSt.why === 'error' ? `<div class="banner"><span>${ic('spark')} <b>La IA no está disponible acá</b>${location.hostname.includes('claude') ? ' (la vista previa de Claude la bloquea; en el sitio instalado funciona)' : ' (revisá la conexión)'}. Los colores se detectan igual; el tipo de prenda lo elegís vos.</span></div>` : ''}
      ${aiOn || aiSt.why === 'error' ? '' : `<div class="banner"><span>${ic('spark')} <b>Sin IA, el tipo de prenda lo elegís vos.</b> Activala para que lo adivine por la foto. Gratis, funciona en el teléfono; baja unos 150 MB una vez.</span><button class="btn sm" id="addAI">Activar</button></div>`}
      ${P.S.items.length ? '' : '<button class="btn block ghost" id="addDemo">Cargar prendas de ejemplo para probar</button>'}`});
    $$('[data-c]', sh.el).forEach(b => b.onclick = () => { cat = b.dataset.c || null; A.addCat = cat; $$('[data-c]', sh.el).forEach(x => x.setAttribute('aria-pressed', x === b)); });
    $('#addAI', sh.el) && ($('#addAI', sh.el).onclick = async () => { P.S.settings.ai = true; await P.saveSettings(); P.AI.load().catch(() => {}); sh.close(); setTimeout(A.openAdd, 350); toast('IA activada: se descarga en segundo plano'); });
    $('#addCam', sh.el).onclick = () => { sh.close(); $('#cameraPick').click(); };
    $('#addLib', sh.el).onclick = () => { sh.close(); $('#filePick').click(); };
    $('#addDemo', sh.el) && ($('#addDemo', sh.el).onclick = async () => { sh.close(); await A.loadSamples(); A.render(); });
  };

  function blankItem(cat){
    const c = cat || 'remeras', sub = P.CAT[c].subs[0];
    return {id: P.uid(), created: Date.now(), cat: c, sub, colors: [], pattern: 'liso', seasons: [], occasions: [],
      formality: (P.SUB_DEFAULTS[sub] || {}).f || 3, fav: false, notes: '', needsReview: !cat, archived: false, uncat: !cat};
  }
  async function aiTag(it, blob, presetCat){
    if (!P.S.settings.ai) return false;
    try {
      const r = await Promise.race([P.AI.classify(blob), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 240000))]);
      it.uncat = false;
      if (!presetCat || presetCat === r.cat) {
        it.cat = r.cat; it.sub = r.sub;
      } else {
        it.sub = P.CAT[presetCat].subs[0];
      }
      it.pattern = r.pattern; it.formality = r.formality;
      // temporada: primero lo que dice el tipo de prenda; la IA solo si está muy segura
      const w = (P.SUB_DEFAULTS[it.sub] || {}).w;
      it.seasons = w != null && w <= 1 ? ['verano'] : w >= 5 ? ['invierno'] : w >= 4 ? ['media','invierno'] : r.seasonConf >= 0.7 ? [r.season] : [];
      it.ai = true; it.aiConf = Math.round(r.catConf * 100); it.aiAlts = r.alts || [];
      it.needsReview = r.catConf < 0.55 && !presetCat;
      return true;
    } catch(e){ console.warn(e); A.aiFailed = (e && e.message) || 'error'; return false; }
  }
  // texto claro sobre si la IA puede detectar el tipo de prenda en este momento
  A.aiState = function(){
    if (!P.S.settings.ai) return {ok:false, why:'off'};
    const st = P.AI.status();
    if (st.state === 'error' || A.aiFailed) return {ok:false, why:'error'};
    return {ok:true, why: st.state};
  };

  A.addFiles = async function(files){
    const preset = A.addCat || null;
    if (files.length === 1) {
      toast('Analizando la foto…', 30000);
      try {
        const ph = await P.processPhoto(files[0]);
        const it = blankItem(preset);
        it.colors = ph.colors;
        it._photo = ph;
        it.phash = ph.hash; const dup = P.findDup(it); if (dup) it.dupOf = dup.id;
        if (P.S.settings.ai) {
          toast('La IA está mirando la prenda…', 240000);
          P.AI.onchange = st => { if (st.state === 'loading') toast((st.progress >= 0.99 ? 'Preparando la IA (solo la primera vez)…' : `Descargando la IA (solo la primera vez)… ${Math.round(st.progress * 100)}%`), 240000); };
          const ok = await aiTag(it, ph.thumb, preset);
          P.AI.onchange = null;
          toast(ok ? 'Listo' : 'La IA no pudo mirar la foto: elegí la categoría', ok ? 600 : 2500);
        } else toast('Listo', 600);
        editItem(it, true);
      } catch(e){ toast('No pude leer esa foto: ' + e.message, 3500); }
      return;
    }
    // varias fotos: se guardan todas y quedan para revisar
    const sh = sheet({title: 'Cargando prendas', body: `${P.C.loki(80)}<p class="small muted" style="text-align:center;margin:0 0 10px">Loki vigila que no se pierda ninguna.</p><p id="lp">Procesando 0 de ${files.length}…</p><div class="prog"><i id="lpb"></i></div>
      <p class="small muted" style="margin-top:14px">${P.S.settings.ai ? 'La IA etiqueta cada prenda; la primera vez tarda más porque descarga el modelo.' : 'Detectando colores de cada foto.'} No cierres la app.</p>`});
    let ok = 0, dups = 0, bad = 0, quota = false;
    P.AI.onchange = st => { const lp = $('#lp', sh.el); if (lp && st.state === 'loading') lp.textContent = (st.progress >= 0.99 ? 'Preparando la IA (solo la primera vez)…' : `Descargando la IA (solo la primera vez)… ${Math.round(st.progress * 100)}%`); };
    for (let i = 0; i < files.length; i++) {
      try {
        const ph = await P.processPhoto(files[i]);
        const it = blankItem(preset);
        it.colors = ph.colors;
        it.phash = ph.hash; const dup = P.findDup(it); if (dup) { it.dupOf = dup.id; dups++; }
        const tagged = await aiTag(it, ph.thumb, preset);
        it.needsReview = (tagged ? (!preset && it.aiConf < 55) : !preset) || !!it.dupOf;
        await P.savePhoto(it.id, ph.full, ph.thumb);
        P.S.items.unshift(it); await P.saveItem(it); ok++;
      } catch(e){ console.warn(e); bad++; if (e && /quota/i.test(e.name + ' ' + e.message)) quota = true; }
      const lp = $('#lp', sh.el); if (lp) lp.textContent = `Procesando ${i + 1} de ${files.length}…`;
      const b = $('#lpb', sh.el); if (b) b.style.width = ((i + 1) / files.length * 100) + '%';
    }
    sh.close(); P.AI.onchange = null;
    A.hoy.list = null;
    toast(`${ok} ${ok === 1 ? "prenda agregada" : "prendas agregadas"}` + (dups ? `. ${dups === 1 ? 'Una parece repetida' : dups + ' parecen repetidas'}: fijate al revisar` : '') + (bad ? `. ${bad === 1 ? 'Una foto no se pudo cargar' : bad + ' fotos no se pudieron cargar'}${quota ? ': el teléfono se quedó sin espacio' : ''}` : ''), dups || bad ? 5000 : 2000);
    A.render();
    if (P.S.items.some(i => i.needsReview)) setTimeout(() => A.reviewQueue(), 400);
  };

  A.retagAll = async function(){
    const list = P.S.items.filter(i => !i.ai && !i.edited);
    if (!list.length) return toast('No quedan prendas sin etiquetar (las que corregiste a mano no se tocan)');
    const sh = sheet({title: 'Etiquetando con IA', body: `<p id="lp">Cargando el modelo…</p><div class="prog"><i id="lpb"></i></div><p class="small muted" style="margin-top:12px">Se respeta la categoría que ya elegiste; la IA completa estampado, abrigo y formalidad.</p>`});
    try { await P.AI.load(); } catch(e){ sh.close(); return toast('No se pudo cargar la IA'); }
    let n = 0;
    for (const it of list) {
      const blob = await P.photoBlob(it.id);
      if (blob) {
        const keepCat = it.needsReview ? null : it.cat, keepSub = it.sub;
        await aiTag(it, blob, keepCat);
        if (keepCat) it.sub = keepSub;
        await P.saveItem(it);
      }
      n++;
      const lp = $('#lp', sh.el); if (lp) lp.textContent = `${n} de ${list.length}`;
      const b = $('#lpb', sh.el); if (b) b.style.width = (n / list.length * 100) + '%';
    }
    sh.close(); A.hoy.list = null; toast('Etiquetado terminado'); A.render();
  };

  A.reviewQueue = function(){
    const q = P.S.items.filter(i => i.needsReview);
    if (!q.length) return toast('Nada para revisar');
    let i = 0;
    const next = () => { if (i < q.length) editItem(q[i++], false, {queue: `${i} de ${q.length}`, onDone: next}); else { toast('¡Todo revisado!'); A.render(); } };
    next();
  };

  A.openItem = id => { const it = U.itemById(id); if (it) editItem(it, false); };

  // ---- Editor de prenda ----
  function editItem(orig, isNew, opts = {}){
    const it = JSON.parse(JSON.stringify(Object.assign({}, orig, {_photo: undefined})));
    const ph = orig._photo;
    const hist = E.history().get(it.id) || [];
    const photoHTML = ph ? `<img class="photo-edit" id="edPhoto" alt="">` : `<img class="photo-edit" data-pid="${esc(it.id)}" data-full="1" alt="">`;
    const aiMsg = () => {
      const st = A.aiState();
      if (st.why === 'off') return `${ic('spark')} <b>¿Qué prenda es?</b> Sin IA, el tipo lo elegís vos (los colores sí se detectan solos). Podés activar la IA en Ajustes para que lo adivine.`;
      if (st.why === 'error') return `${ic('spark')} <b>La IA no está disponible acá</b>, así que no pudo adivinar el tipo. Elegí la categoría a mano.${location.hostname.includes('claude') ? ' En la vista previa de Claude la IA está bloqueada; en el sitio instalado funciona.' : ''}`;
      return `${ic('spark')} <b>La IA no estuvo segura</b>. Elegí la categoría a mano.`;
    };
    const body = document.createElement('div');
    const render = () => {
      const cat = P.CAT[it.cat];
      if (!cat.subs.includes(it.sub)) it.sub = cat.subs[0];
      const sel = it.colors.map(c => c.n);
      body.innerHTML = `${photoHTML}
        ${opts.queue ? `<p class="small muted" style="text-align:center;margin:8px 0 0">Revisando ${esc(opts.queue)}</p>` : ''}
        ${it.ai ? `<p class="ai-note" style="margin:10px 0 0">${ic('spark')} Sugerido por la IA${it.aiConf ? ` (${it.aiConf}% segura)` : ''}. Corregí lo que no cierre.</p>` : ''}
        ${it.ai && it.aiConf < 70 && (it.aiAlts || []).length && !it.edited ? `<div class="row" style="margin-top:8px;gap:6px;flex-wrap:wrap"><span class="small muted">¿O es…</span>${it.aiAlts.filter(a => a[0] !== it.cat).map(a => `<button class="chip" data-k="cat" data-v="${a[0]}">${P.CAT[a[0]].one}?</button>`).join('')}</div>` : ''}
        ${!isNew ? `<div class="row" style="margin-top:12px"><span class="badge">${hist.length ? `Usada ${hist.length} ${hist.length === 1 ? 'vez' : 'veces'}` : 'Sin usar todavía'}</span>${hist.length ? `<span class="small muted">última: ${esc(U.fmtDate(hist[hist.length - 1], false))}</span>` : ''}</div>
          ${it.uncat ? "" : `<button class="btn block" id="edCombo" style="margin-top:10px">${ic('spark')}Armar outfits con esta prenda</button>`}` : ''}
        ${it.uncat ? `<div class="banner" style="margin-top:12px"><span>${aiMsg()}</span></div>` : ''}
        ${it.dupOf && U.itemById(it.dupOf) ? `<div class="banner dup" style="margin-top:12px"><span class="mini">${U.img(it.dupOf)}</span><span><b>¿Repetida?</b> Se parece mucho a ${E.art(U.itemById(it.dupOf))} que ya cargaste.${isNew ? ' Si es la misma, tocá Descartar.' : ' Si es la misma, podés borrar esta.'}</span><button class="btn sm" id="notDup">Es otra</button></div>` : ''}
        ${it.boca == null && P.C.looksBoca(it) ? `<div class="banner boca-q" style="margin-top:12px"><span><b>¿Es de Boca?</b> Azul y oro… tiene toda la pinta.</span><div class="row" style="flex-wrap:nowrap;gap:6px"><button class="btn sm pri" data-boca="1">¡Sí!</button><button class="btn sm" data-boca="0">No</button></div></div>` : ''}
        ${it.boca ? `<div class="boca-ok" style="margin-top:12px"><span class="boca-dot"></span><b>Prenda oficial de Boca</b><span class="small muted">Aguante</span></div>` : ''}
        <label class="f">Categoría${it.uncat ? ' <span style="color:var(--acc)">· elegí una</span>' : ''}</label>
        <div class="wrapchips" id="edCats">${P.CATS.map(c => `<button class="chip" data-k="cat" data-v="${c.id}" aria-pressed="${!it.uncat && c.id === it.cat}">${c.one}</button>`).join('')}</div>
        ${it.uncat ? '' : `<label class="f">Tipo</label>
        <div class="wrapchips">${cat.subs.map(s => `<button class="chip" data-k="sub" data-v="${esc(s)}" aria-pressed="${s === it.sub}">${esc(P.cap(s))}</button>`).join('')}</div>`}
        <label class="f">Colores <span style="font-weight:400">(el 1 es el principal; hasta 3)</span></label>
        <div class="colorpick">${P.COLORS.map(c => { const i = sel.indexOf(c.n); return `<button data-col="${esc(c.n)}" style="background:${c.hex}" aria-pressed="${i >= 0}" data-n="${i + 1}" aria-label="${esc(c.n)}" title="${esc(c.n)}"></button>`; }).join('')}</div>
        <p class="small muted" style="margin:8px 0 0">${sel.length ? esc(sel.join(' · ')) : 'Elegí al menos un color'}</p>
        <label class="f">Estampado</label>
        <div class="wrapchips">${P.PATTERNS.map(p => `<button class="chip" data-k="pattern" data-v="${esc(p)}" aria-pressed="${p === (it.pattern || 'liso')}">${esc(P.cap(p))}</button>`).join('')}</div>
        <label class="f">Temporada <span style="font-weight:400">(ninguna = todo el año)</span></label>
        <div class="wrapchips">${P.SEASONS.map(s => `<button class="chip" data-m="seasons" data-v="${s.id}" aria-pressed="${it.seasons.includes(s.id)}">${s.n}</button>`).join('')}</div>
        <label class="f">Ocasiones <span style="font-weight:400">(ninguna = sirve para cualquiera menos pilates)</span></label>
        <div class="wrapchips">${P.OCCASIONS.map(o => `<button class="chip" data-m="occasions" data-v="${o.id}" aria-pressed="${it.occasions.includes(o.id)}">${o.n}</button>`).join('')}</div>
        <label class="f" for="edForm">Formalidad: <b style="color:var(--ink)">${P.FORMALITY[it.formality]}</b></label>
        <input type="range" id="edForm" min="1" max="5" step="1" value="${it.formality}" style="width:100%">
        <div class="toggle" style="margin-top:10px"><span><span class="boca-dot"></span> Prenda de Boca</span><input type="checkbox" id="edBoca" ${it.boca ? 'checked' : ''} aria-label="Prenda de Boca"></div>
        <div class="toggle"><span>${ic('heart')} Favorita</span><input type="checkbox" id="edFav" ${it.fav ? 'checked' : ''} aria-label="Favorita"></div>
        <div class="toggle"><span>Para lavar <span class="small muted">(no la sugiere por 3 días)</span></span><input type="checkbox" id="edWash" ${P.isLaundry(it) ? 'checked' : ''} aria-label="Para lavar"></div>
        <div class="toggle"><span>Archivada <span class="small muted">(guardada o fuera de temporada: no aparece en sugerencias)</span></span><input type="checkbox" id="edArch" ${it.archived ? 'checked' : ''} aria-label="Archivada"></div>
        <label class="f" for="edNotes">Notas</label>
        <input type="text" id="edNotes" value="${esc(it.notes)}" placeholder="Marca, talle, de quién es…">
        ${!isNew ? `<button class="btn block ghost" id="edDel" style="margin-top:22px;color:var(--acc)">${ic('trash')}Borrar prenda</button>` : ''}`;
      if (ph) { const im = $('#edPhoto', body); im.src = URL.createObjectURL(ph.thumb); }
      else U.hydrate(body);
      bind();
    };
    const bind = () => {
      $$('[data-k]', body).forEach(b => b.onclick = () => {
        const k = b.dataset.k; it[k] = b.dataset.v;
        if (k === 'cat') { it.uncat = false; it.sub = P.CAT[it.cat].subs[0]; it.formality = (P.SUB_DEFAULTS[it.sub] || {}).f || it.formality; }
        if (k === 'sub') { const d = P.SUB_DEFAULTS[it.sub]; if (d && d.f && !it.ai) it.formality = d.f; if (d && d.o && !it.occasions.length) it.occasions = d.o.slice(); }
        keepScroll(render);
      });
      $$('[data-m]', body).forEach(b => b.onclick = () => {
        const arr = it[b.dataset.m], v = b.dataset.v, i = arr.indexOf(v);
        if (i >= 0) arr.splice(i, 1); else arr.push(v);
        b.setAttribute('aria-pressed', i < 0);
      });
      $$('[data-col]', body).forEach(b => b.onclick = () => {
        const n = b.dataset.col, i = it.colors.findIndex(c => c.n === n);
        if (i >= 0) it.colors.splice(i, 1);
        else { if (it.colors.length >= 3) it.colors.pop(); it.colors.push({n, hex: P.COLOR[n].hex, pct: 0}); }
        normPct(it.colors); it.colorsEdited = true;
        keepScroll(render);
      });
      $('#edForm', body).oninput = e => { it.formality = +e.target.value; $('label[for=edForm] b', body).textContent = P.FORMALITY[it.formality]; };
      $('#edFav', body).onchange = e => { it.fav = e.target.checked; };
      const setBoca = v => { const was = it.boca; it.boca = v; if (v && !was) { P.C.celebrate(); toast('¡Prenda oficial de Boca! Dale Bo'); } keepScroll(render); };
      $('#edBoca', body).onchange = e => setBoca(e.target.checked);
      $$('[data-boca]', body).forEach(b => b.onclick = () => setBoca(b.dataset.boca === '1'));
      U.hydrate(body);
      $('#notDup', body) && ($('#notDup', body).onclick = e => { delete it.dupOf; e.target.closest('.banner').remove(); });
      $('#edArch', body).onchange = e => { it.archived = e.target.checked; };
      $('#edWash', body).onchange = e => { it.laundry = e.target.checked ? Date.now() + 3 * 864e5 : 0; };
      $('#edNotes', body).oninput = e => { it.notes = e.target.value; };
      $('#edDel', body) && ($('#edDel', body).onclick = async () => {
        if (!await U.confirm('¿Borrar esta prenda?', 'Se borra la foto y la prenda. Los looks del calendario que la usaban quedan sin ella.', 'Borrar', true)) return;
        P.S.items.splice(P.S.items.findIndex(x => x.id === it.id), 1);
        await P.DB.del('items', it.id); await P.delPhoto(it.id);
        A.hoy.list = null; sh.close(); A.render(); toast('Prenda borrada');
      });
      $('#edCombo', body) && ($('#edCombo', body).onclick = () => { save(true).then(() => A.comboWith(it.id)); });
    };
    const keepScroll = fn => { const sb = sh.body, y = sb.scrollTop; fn(); sb.scrollTop = y; };
    async function save(silent){
      if (it.uncat) { toast('Elegí qué prenda es'); const c = $('#edCats', body); c && c.scrollIntoView({block:'center', behavior:'smooth'}); return false; }
      if (!it.colors.length) { toast('Elegí al menos un color'); return false; }
      it.needsReview = false; delete it.dupOf;
      if (!isNew) it.edited = true;
      delete it._photo;
      if (isNew) {
        try { await P.savePhoto(it.id, ph.full, ph.thumb); }
        catch(e){ toast(/quota/i.test(e && (e.name + ' ' + e.message)) ? 'No hay espacio en el teléfono para guardar la foto' : 'No pude guardar la foto, probá de nuevo', 4000); return false; }
        P.S.items.unshift(it);
        isNew = false;
      } else {
        const i = P.S.items.findIndex(x => x.id === it.id);
        if (i >= 0) P.S.items[i] = it;
      }
      await P.saveItem(it);
      A.hoy.list = null;
      if (!silent) toast('Guardada');
      return true;
    }
    const sh = sheet({title: isNew ? 'Nueva prenda' : U.itemLabel(it), body,
      foot: isNew ? `<button class="btn" data-cancel>Descartar</button><button class="btn pri" data-save>Guardar</button>`
        : opts.onDone ? `<button class="btn" data-cancel>Saltar</button><button class="btn pri" data-save>Listo, siguiente</button>`
        : `<button class="btn pri" data-save>Guardar cambios</button>`,
      onclose: () => { if (!closingBySave && opts.onDone && skipping) opts.onDone(); }});
    let closingBySave = false, skipping = false;
    render();
    $('[data-save]', sh.el).onclick = async () => { if (await save()) { closingBySave = true; sh.close(); A.render(); opts.onDone && setTimeout(opts.onDone, 350); } };
    $('[data-cancel]', sh.el) && ($('[data-cancel]', sh.el).onclick = () => { skipping = !!opts.onDone; sh.close(); });
    return sh;
  }
  function normPct(cols){ const n = cols.length; cols.forEach((c, i) => c.pct = c.pct || +(n === 1 ? 1 : i === 0 ? 0.6 : 0.4 / (n - 1)).toFixed(2)); }

  // Outfits que incluyen una prenda
  A.pickItem = function(title, cb){
    let cat = 'all';
    const body = document.createElement('div');
    const draw = () => {
      body.innerHTML = `<div class="chips"><button class="chip" data-bc="all" aria-pressed="${cat === 'all'}">Todo</button>${P.CATS.map(c => `<button class="chip" data-bc="${c.id}" aria-pressed="${cat === c.id}">${c.n}</button>`).join('')}</div>
        <div class="grid" style="margin-top:6px">${P.S.items.filter(it => !it.archived && (cat === 'all' || it.cat === cat)).map(it => U.tile(it)).join('')}</div>`;
      U.hydrate(body);
    };
    const sh = sheet({title, body});
    draw();
    body.onclick = e => {
      const c = e.target.closest('[data-bc]'); if (c) { cat = c.dataset.bc; draw(); return; }
      const t = e.target.closest('[data-item]'); if (t) { sh.close(); setTimeout(() => cb(t.dataset.item), 320); }
    };
  };
  A.comboWith = function(id, occ0, day = 0){
    const it = U.itemById(id);
    const occ = occ0 || (it.occasions && it.occasions[0]) || 'diario';
    const ctx = Object.assign(A.ctxNow(day), {occ, must: id});
    const list = E.generate(ctx, 4, Date.now());
    const sh = sheet({title: 'Con tu ' + (it.sub || 'prenda'), body: list.length ? `<p class="muted small" style="margin-top:0">Para ${esc(P.OCC[occ].n.toLowerCase())}, con el clima de ${day ? 'mañana' : 'hoy'}.</p>` + list.map((o, i) => `
      <div class="card" style="padding:0;overflow:hidden;margin-bottom:14px">${U.collage(o.ids, {labels:true})}
      <div style="padding:12px 14px"><div class="row between"><span class="score">${o.pct}% match</span></div>
      <ul class="why" style="margin:6px 0 10px">${o.reasons.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
      <div class="row"><button class="btn sm" data-like="${i}">${ic('heart')}Me gusta</button><button class="btn sm" data-sv="${i}">${ic('bookmark')}Guardar</button><button class="btn sm pri" data-wr="${i}">${ic('check')}${day ? "Lo uso mañana" : "Me lo pongo hoy"}</button></div></div></div>`).join('')
      : '<div class="empty"><p>No encontré combinaciones con esta prenda todavía. Sumá más prendas que combinen.</p></div>'});
    U.hydrate(sh.el);
    sh.body.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      const o = list[+(b.dataset.like ?? b.dataset.sv ?? b.dataset.wr)]; if (!o) return;
      if (b.dataset.like != null) { o.vote = 1; await E.learn(o.ids, 1, o.ctx.occ); await A.persistOutfit(o); toast('¡Anotado!'); b.disabled = true; }
      if (b.dataset.sv != null) { o.saved = true; await E.learn(o.ids, 0.5); await A.persistOutfit(o); toast('Guardado en Looks'); b.disabled = true; }
      if (b.dataset.wr != null) { if (await A.logWear(o.ids, o.ctx.date, o.ctx.occ)) { sh.close(); A.render(); } }
    };
  };

  // ================= LOOKS =================
  A.renderLooks = function(v){
    const st = A.looksTab || 'saved';
    let list;
    const alive = o => o.ids.filter(id => U.itemById(id)).length >= 2;
    if (st === 'saved') list = P.S.outfits.filter(o => o.saved && alive(o)).map(o => ({o, ids: o.ids}));
    else if (st === 'liked') list = P.S.outfits.filter(o => o.vote > 0 && alive(o)).map(o => ({o, ids: o.ids}));
    else list = P.S.logs.map(l => ({l, ids: l.ids}));
    v.innerHTML = `<div class="fadein">
      <div class="row between" style="margin:6px 0 10px"><h1>Looks</h1><button class="btn sm pri" id="build">${ic('plus')}Armar uno</button></div>
      <div class="seg"><button data-lt="saved" aria-pressed="${st === 'saved'}">Guardados</button><button data-lt="liked" aria-pressed="${st === 'liked'}">Me gustaron</button><button data-lt="worn" aria-pressed="${st === 'worn'}">Usados</button></div>
      <div style="margin-top:14px">${list.length ? `<div class="looks">${list.map((x, i) => `<button class="look" data-look="${i}">${U.collage(x.ids)}
        <div class="m">${x.l ? `<b>${esc(P.cap(U.fmtDate(x.l.date, false)))}</b>${x.l.rating ? '★'.repeat(x.l.rating) : esc(P.OCC[x.l.occ] ? P.OCC[x.l.occ].n : '')}`
          : `<b>${esc(x.o.name || (P.OCC[x.o.occ] ? P.OCC[x.o.occ].n : 'Look'))}</b>${x.o.rating ? '★'.repeat(x.o.rating) : x.o.source === 'manual' ? 'armado por vos' : 'sugerido'}`}</div></button>`).join('')}</div>`
        : `<div class="empty">${P.C.loki(96, 'sleep')}<h3>${st === 'worn' ? 'Todavía no anotaste looks' : st === 'liked' ? 'Todavía no hay likes' : 'Sin looks guardados'}</h3><p>${st === 'worn' ? 'Tocá "Me lo pongo" en una sugerencia o anotá lo que te pusiste desde el calendario.' : 'Guardá sugerencias que te gusten con el marcador, o armá tus propios looks.'}</p></div>`}</div></div>`;
    $$('[data-lt]', v).forEach(b => b.onclick = () => { A.looksTab = b.dataset.lt; A.render(); });
    $('#build', v).onclick = () => A.builder({});
    $$('[data-look]', v).forEach(b => b.onclick = () => { const x = list[+b.dataset.look]; x.l ? A.openDay(x.l.date) : openLook(x.o); });
  };

  function openLook(o){
    const w = A.hoy.wx && A.hoy.wx[0];
    const ev = E.evaluate(o.ids, Object.assign(A.ctxNow(0), {occ: o.occ || 'diario'}));
    const ids = o.ids.filter(id => U.itemById(id));
    const sh = sheet({title: o.name || 'Look', body: `<div class="card" style="padding:0;overflow:hidden">${U.collage(ids, {labels:true})}</div>
      ${ev ? `<div class="row between" style="margin-top:12px"><span class="score">${ev.pct}% match hoy</span><span class="badge">${esc(P.OCC[o.occ] ? P.OCC[o.occ].n : '')}</span></div><ul class="why" style="margin-top:6px">${ev.reasons.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
      <label class="f">Nombre</label><input type="text" id="lkName" value="${esc(o.name || '')}" placeholder="Ej: el de la entrevista">
      <label class="f">¿Cuánto te gusta?</label>${U.stars(o.rating || 0, 'r')}
      <div class="row" style="margin-top:18px"><button class="btn" id="lkShare">${ic('share')}Compartir</button><button class="btn" id="lkEdit">${ic('edit')}Editar prendas</button><button class="btn ghost" id="lkDel" style="color:var(--acc)">${ic('trash')}Quitar</button></div>`,
      foot: `<button class="btn pri" id="lkWear">${ic('check')}Me lo pongo hoy</button>`});
    U.hydrate(sh.el);
    U.bindStars(sh.el, async r => { const old = o.rating || 0; o.rating = r; await E.learn(o.ids, ((r - 3) - (old ? old - 3 : 0)) / 2 * 0.8); await P.saveOutfit(o); toast('Puntaje guardado'); });
    $('#lkName', sh.el).onchange = async e => { o.name = e.target.value.trim(); await P.saveOutfit(o); A.render(); };
    $('#lkWear', sh.el).onclick = async () => { if (await A.logWear(o.ids, P.today(), o.occ || 'diario')) { sh.close(); A.render(); } };
    $('#lkShare', sh.el).onclick = () => A.shareLook(ids, {title: o.name || 'Mi look', sub: P.OCC[o.occ] ? P.OCC[o.occ].n : ''});
    $('#lkEdit', sh.el).onclick = () => { sh.close(); A.builder({ids: o.ids, look: o}); };
    $('#lkDel', sh.el).onclick = async () => {
      o.saved = false; if (o.vote > 0) { await E.learn(o.ids, -0.5); o.vote = 0; }
      await P.saveOutfit(o); sh.close(); A.render(); toast('Quitado de tus looks');
    };
  }

  // Armador manual de looks
  A.builder = function({ids = [], date = null, look = null, log = null, onSaved}){
    const sel = ids.filter(id => U.itemById(id));
    let cat = 'all';
    const body = document.createElement('div');
    const draw = () => {
      const ev = sel.length ? E.evaluate(sel, Object.assign(A.ctxNow(0), {occ: look && look.occ || 'diario', date: date || P.today()})) : null;
      const list = P.S.items.filter(it => cat === 'all' || it.cat === cat);
      body.innerHTML = `<div class="selbar">${sel.length ? `<div class="thumbs">${sel.map(id => `<button data-rm="${esc(id)}" aria-label="Quitar">${U.img(id)}</button>`).join('')}</div>
          <div class="small">${ev ? `<span class="score">${ev.pct}% match</span> <span class="muted">${esc(ev.reasons[0] || '')}</span>` : ''}</div>` : '<p class="muted small" style="margin:6px 0">Tocá prendas para sumarlas al look</p>'}</div>
        <div class="chips" style="margin-top:6px"><button class="chip" data-bc="all" aria-pressed="${cat === 'all'}">Todo</button>${P.CATS.map(c => `<button class="chip" data-bc="${c.id}" aria-pressed="${cat === c.id}">${c.n}</button>`).join('')}</div>
        <div class="grid" style="margin-top:6px">${list.map(it => U.tile(it, sel.includes(it.id) ? `<span class="ck">${ic('check')}</span>` : '').replace('class="tile"', `class="tile${sel.includes(it.id) ? ' sel' : ''}"`)).join('')}</div>`;
      U.hydrate(body);
    };
    body.onclick = e => {
      const c = e.target.closest('[data-bc]'); if (c) { cat = c.dataset.bc; keep(draw); return; }
      const rm = e.target.closest('[data-rm]'); if (rm) { sel.splice(sel.indexOf(rm.dataset.rm), 1); keep(draw); return; }
      const t = e.target.closest('[data-item]'); if (!t) return;
      const id = t.dataset.item, i = sel.indexOf(id);
      if (i >= 0) sel.splice(i, 1); else sel.push(id);
      keep(draw);
    };
    const keep = fn => { const y = sh.body.scrollTop; fn(); sh.body.scrollTop = y; };
    const sh = sheet({title: date ? 'Lo que me puse' : look ? 'Editar look' : 'Armar look', body,
      foot: date ? `<button class="btn pri" id="bWear">${ic('check')}Anotar en ${esc(U.fmtDate(date, false))}</button>`
        : `<button class="btn" id="bWear">Me lo pongo hoy</button><button class="btn pri" id="bSave">${ic('bookmark')}Guardar look</button>`});
    draw();
    const order = ['outer','top','dress','bottom','shoes','bag','acc','jewel'];
    const sorted = () => sel.slice().sort((a, b) => order.indexOf(P.CAT[U.itemById(a).cat].slot) - order.indexOf(P.CAT[U.itemById(b).cat].slot));
    $('#bWear', sh.el).onclick = async () => {
      if (!sel.length) return toast('Elegí al menos una prenda');
      const d = date || P.today();
      if (log) {
        await E.learn(log.ids, -0.6, log.occ);
        log.ids = sorted(); await P.saveLog(log); await E.learn(log.ids, 0.6, log.occ);
        sh.close(); A.render(); toast('Look actualizado'); return;
      }
      if (await A.logWear(sorted(), d, look && look.occ || 'diario')) { sh.close(); onSaved && onSaved(); A.render(); }
    };
    $('#bSave', sh.el) && ($('#bSave', sh.el).onclick = async () => {
      if (sel.length < 2) return toast('Elegí al menos dos prendas');
      const ids2 = sorted();
      if (look) { look.ids = ids2; look.key = ids2.slice().sort().join(','); look.saved = true; await P.saveOutfit(look); }
      else {
        const o = {id: P.uid(), key: ids2.slice().sort().join(','), ids: ids2, slots: ids2.map(id => P.CAT[U.itemById(id).cat].slot), created: Date.now(), occ: 'diario', source: 'manual', saved: true, vote: 0};
        P.S.outfits.unshift(o); await P.saveOutfit(o);
      }
      await E.learn(ids2, 0.6);
      sh.close(); A.looksTab = 'saved'; A.go('looks'); toast('Look guardado');
    });
  };

  // ================= CALENDARIO =================
  A.renderCal = function(v){
    const now = new Date();
    A.cal = A.cal || {y: now.getFullYear(), m: now.getMonth()};
    const {y, m} = A.cal;
    const first = new Date(y, m, 1), start = (first.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
    const byDate = new Map(P.S.logs.map(l => [l.date, l]));
    const cells = [];
    for (let i = 0; i < start; i++) cells.push('<span></span>');
    const today = P.today();
    for (let d = 1; d <= days; d++) {
      const ds = P.ymd(new Date(y, m, d)), l = byDate.get(ds);
      cells.push(`<button class="d ${ds === today ? 'today' : ''}" data-day="${ds}" aria-label="${d}${l ? ', con look' : ''}"><span class="n">${d}</span>
        ${l ? `<span class="mini">${l.ids.filter(id => U.itemById(id)).slice(0, 4).map(id => U.img(id)).join('')}</span>${l.rating ? `<span class="rt">${'★'.repeat(l.rating)}</span>` : ''}` : ''}</button>`);
    }
    const mlogs = P.S.logs.filter(l => l.date.startsWith(`${y}-${String(m + 1).padStart(2, '0')}`));
    const distinct = new Set(mlogs.flatMap(l => l.ids)).size;
    // racha de días seguidos anotando
    let streak = 0; { let d = new Date(); if (!byDate.has(P.ymd(d))) d.setDate(d.getDate() - 1); while (byDate.has(P.ymd(d))) { streak++; d.setDate(d.getDate() - 1); } }
    v.innerHTML = `<div class="fadein">
      <div class="row between" style="margin:6px 0 12px"><h1>${P.cap(P.MONTHS[m])} <span class="muted" style="font-weight:500">${y}</span></h1>
      <div class="row"><button class="ibtn" id="pm" aria-label="Mes anterior">${ic('back')}</button><button class="ibtn" id="nm" aria-label="Mes siguiente">${ic('fwd')}</button></div></div>
      <div class="cal">${['L','M','M','J','V','S','D'].map(d => `<span class="h">${d}</span>`).join('')}${cells.join('')}</div>
      <div class="kpis" style="margin-top:16px">
        <div class="kpi"><b>${mlogs.length}</b><span>looks este mes</span></div>
        <div class="kpi"><b>${distinct}</b><span>prendas distintas</span></div>
        <div class="kpi"><b>${streak}</b><span>${streak === 1 ? 'día seguido' : 'días seguidos'}</span></div>
      </div>
      <button class="btn block" id="logToday" style="margin-top:16px">${ic('plus')}Anotar lo que me puse hoy</button>
    </div>`;
    U.hydrate(v);
    $('#pm', v).onclick = () => { A.cal.m--; if (A.cal.m < 0) { A.cal.m = 11; A.cal.y--; } A.render(); };
    $('#nm', v).onclick = () => { A.cal.m++; if (A.cal.m > 11) { A.cal.m = 0; A.cal.y++; } A.render(); };
    $$('[data-day]', v).forEach(b => b.onclick = () => A.openDay(b.dataset.day));
    $('#logToday', v).onclick = () => A.openDay(today);
  };

  // Planear un día que viene: ideas para esa fecha (clima estimado con el pronóstico más cercano)
  A.planLook = function(date, occ){
    const sp = P.C.special(date), dow = P.parseYmd(date).getDay();
    if (!occ && !sp) { const cnt = {}; for (const l of P.S.logs.slice(0, 60)) if (l.occ && P.parseYmd(l.date).getDay() === dow) cnt[l.occ] = (cnt[l.occ] || 0) + 1; const top = Object.entries(cnt).sort((x, y) => y[1] - x[1])[0]; if (top) occ = top[0]; }
    occ = occ || (sp ? sp.occ : (dow === 0 || dow === 6) ? 'salida' : 'diario');
    const wx = A.hoy.wx, w = wx ? (date === P.today(1) && wx[1] ? wx[1] : wx[0]) : null, night = occ === 'salida' || occ === 'evento';
    const temp = w ? P.W.dressTemp(w, night) : (P.S.settings.manualTemp ?? 20);
    const list = E.generate({occ, temp, date, rain: date === P.today(1) && w ? P.W.isRain(w) : false}, 4, P.parseYmd(date).getTime() / 864e5 + occ.length);
    const sh = sheet({title: 'Plan para el ' + U.fmtDate(date, false), body: `<div class="chips" style="margin:0 0 10px">${Object.entries(P.OCC).map(([k, o]) => `<button class="chip" data-po="${k}" aria-pressed="${k === occ}">${esc(o.n)}</button>`).join('')}</div>
      <p class="small muted" style="margin:0 0 10px">${w ? `Con unos ${Math.round(temp)}°${date === P.today(1) ? ' (pronóstico de mañana)' : ' (estimado con el clima de estos días)'}` : `Con ${Math.round(temp)}° de referencia`}. Tocá el que más te guste.</p>
      ${list.length ? `<div class="looks">${list.map((o, i) => `<button class="look" data-pl="${i}">${U.collage(o.ids)}<div class="m"><b>${o.pct}% match</b>${esc((o.reasons || [])[0] || '')}</div></button>`).join('')}</div>` : '<p class="muted">No encontré combinaciones para esa ocasión.</p>'}`});
    U.hydrate(sh.el);
    $$('[data-po]', sh.el).forEach(b => b.onclick = () => { sh.close(); A.planLook(date, b.dataset.po); });
    $$('[data-pl]', sh.el).forEach(b => b.onclick = async () => { const o = list[+b.dataset.pl]; if (await A.logWear(o.ids, date, occ)) { sh.close(); toast('Planeado para el ' + U.fmtDate(date, false)); A.render(); } });
  };

  A.openDay = function(date){
    const l = P.S.logs.find(x => x.date === date);
    if (!l) {
      const saved = P.S.outfits.filter(o => o.saved || o.vote > 0);
      const sh = sheet({title: P.cap(U.fmtDate(date)), body: `<p class="muted" style="margin-top:0">${date > P.today() ? 'Planeá qué te vas a poner.' : 'No hay nada anotado este día.'}</p>
        ${date > P.today() ? `<button class="btn pri block" id="dSug" style="margin-bottom:8px">${ic('spark')}Sugerime un look</button>` : ''}
        <button class="btn block" id="dPick">${ic('hanger')}Elegir prendas</button>
        ${saved.length ? `<div class="sec"><h3>O usá un look guardado</h3></div><div class="looks">${saved.slice(0, 12).map((o, i) => `<button class="look" data-sv="${i}">${U.collage(o.ids)}<div class="m"><b>${esc(o.name || (P.OCC[o.occ] ? P.OCC[o.occ].n : 'Look'))}</b></div></button>`).join('')}</div>` : ''}`});
      U.hydrate(sh.el);
      $('#dPick', sh.el).onclick = () => { sh.close(); A.builder({date}); };
      $('#dSug', sh.el) && ($('#dSug', sh.el).onclick = () => { sh.close(); A.planLook(date); });
      $$('[data-sv]', sh.el).forEach(b => b.onclick = async () => { const o = saved[+b.dataset.sv]; if (await A.logWear(o.ids, date, o.occ || 'diario')) { sh.close(); A.render(); } });
      return;
    }
    const ids = l.ids.filter(id => U.itemById(id));
    const sh = sheet({title: P.cap(U.fmtDate(date)), body: `<div class="card" style="padding:0;overflow:hidden">${U.collage(ids, {labels:true})}</div>
      <label class="f">Ocasión</label>
      <div class="chips">${P.OCCASIONS.map(o => `<button class="chip" data-oc="${o.id}" aria-pressed="${l.occ === o.id}">${o.n}</button>`).join('')}</div>
      <label class="f">¿Cómo te sentiste con este look?</label>${U.stars(l.rating || 0, 'r')}
      <label class="f" for="dNote">Nota</label><input type="text" id="dNote" value="${esc(l.note || '')}" placeholder="Ej: cumple de Sofi, mucho frío">
      <div class="row" style="margin-top:18px"><button class="btn" id="dShare">${ic('share')}Compartir</button><button class="btn" id="dEdit">${ic('edit')}Cambiar prendas</button><button class="btn" id="dSave">${ic('bookmark')}Guardar como look</button><button class="btn ghost" id="dDel" style="color:var(--acc)">${ic('trash')}Borrar</button></div>`});
    U.hydrate(sh.el);
    U.bindStars(sh.el, async r => { const old = l.rating || 0; l.rating = r; await E.learn(l.ids, ((r - 3) - (old ? old - 3 : 0)) / 2 * 0.8, l.occ); await P.saveLog(l); toast('¡Gracias! Lo tengo en cuenta'); A.render(); });
    $$('[data-oc]', sh.el).forEach(b => b.onclick = async () => { E.learnOcc(l.ids, l.occ, -0.6); l.occ = b.dataset.oc; E.learnOcc(l.ids, l.occ, 0.6); $$('[data-oc]', sh.el).forEach(x => x.setAttribute('aria-pressed', x === b)); await P.saveLog(l); await P.savePrefs(); });
    $('#dNote', sh.el).onchange = async e => { l.note = e.target.value; await P.saveLog(l); };
    $('#dShare', sh.el).onclick = () => A.shareLook(l.ids, {title: 'Mi look', sub: `${P.cap(U.fmtDate(date))}${P.OCC[l.occ] ? ' · ' + P.OCC[l.occ].n : ''}`});
    $('#dEdit', sh.el).onclick = () => {
      sh.close();
      A.builder({ids: l.ids, date, log: l});
    };
    $('#dSave', sh.el).onclick = async () => {
      const key = l.ids.slice().sort().join(',');
      let o = P.S.outfits.find(x => x.key === key);
      if (!o) { o = {id: P.uid(), key, ids: l.ids.slice(), slots: l.ids.map(id => (P.CAT[(U.itemById(id) || {}).cat] || {}).slot), created: Date.now(), occ: l.occ, source: 'manual', vote: 0}; P.S.outfits.unshift(o); }
      o.saved = true; await P.saveOutfit(o); toast('Guardado en Looks');
    };
    $('#dDel', sh.el).onclick = async () => {
      if (!await U.confirm('¿Borrar este día?', 'Se quita el look del calendario.', 'Borrar', true)) return;
      P.S.logs.splice(P.S.logs.indexOf(l), 1); await P.DB.del('logs', l.id); await E.learn(l.ids, -0.6, l.occ);
      sh.close(); A.render();
    };
  };

  // ================= STATS =================
  A.renderStats = function(v){
    const items = P.S.items.filter(i => !i.archived), logs = P.S.logs, hist = E.history(), today = P.today();
    if (!items.length) { v.innerHTML = `<h1 style="margin:6px 0 12px">Stats</h1><div class="empty">${P.C.loki(96, 'sleep')}<h3>Sin datos todavía</h3><p>Cuando cargues prendas y anotes lo que usás, acá vas a ver qué te ponés más, qué quedó olvidado y tus colores.</p></div>`; return; }
    const uses = id => (hist.get(id) || []).length;
    const last30 = logs.filter(l => P.daysBetween(l.date, today) < 30 && l.date <= today);
    const used30 = new Set(last30.flatMap(l => l.ids));
    const pctUsed = Math.round(used30.size / items.length * 100);
    // categorías
    const cc = P.CATS.map(c => ({n: c.n, v: items.filter(i => i.cat === c.id).length})).filter(x => x.v);
    const cmax = Math.max(...cc.map(x => x.v));
    // colores
    const col = {}; for (const it of items) { const n = E.mainColor(it); col[n] = (col[n] || 0) + 1; }
    const colL = Object.entries(col).sort((a, b) => b[1] - a[1]);
    // más usadas / olvidadas
    const most = items.filter(i => uses(i.id)).sort((a, b) => uses(b.id) - uses(a.id)).slice(0, 10);
    const lastOf = id => { const h = hist.get(id); return h ? h[h.length - 1] : null; };
    const forgotten = items.filter(i => !['joyas','accesorios'].includes(i.cat)).map(i => ({i, d: lastOf(i.id) ? P.daysBetween(lastOf(i.id), today) : Infinity, age: Math.floor((Date.now() - i.created) / 86400000)})).filter(x => x.d !== Infinity || x.age >= 21)
      .sort((a, b) => b.d - a.d || a.i.created - b.i.created).filter(x => x.d >= 21).slice(0, 12);
    // semanas (últimas 12): días con outfit anotado
    const wk = []; const t0 = P.parseYmd(today);
    for (let k = 11; k >= 0; k--) {
      const end = new Date(t0); end.setDate(end.getDate() - k * 7); const start = new Date(end); start.setDate(start.getDate() - 6);
      const a = P.ymd(start), b2 = P.ymd(end);
      wk.push({n: new Set(logs.filter(l => l.date >= a && l.date <= b2).map(l => l.date)).size, lab: `${start.getDate()}/${start.getMonth() + 1}`});
    }
    // colores que se usan (prendas principales de lo anotado) vs. los que hay
    const worn = {}; let wornN = 0;
    for (const l of logs) for (const id of l.ids) { const it = P.S.items.find(x => x.id === id); if (!it || !['top','bottom','dress','outer'].includes((P.CAT[it.cat] || {}).slot)) continue; const n = E.mainColor(it); worn[n] = (worn[n] || 0) + 1; wornN++; }
    const wornL = Object.entries(worn).filter(([n]) => P.COLOR[n]).sort((a, b) => b[1] - a[1]);
    // ocasiones
    const oc = {}; for (const l of logs) if (l.occ) oc[l.occ] = (oc[l.occ] || 0) + 1;
    const ocL = Object.entries(oc).sort((a, b) => b[1] - a[1]); const omax = ocL.length ? ocL[0][1] : 1;
    // gustos aprendidos
    const pr = P.S.prefs;
    const prefCols = Object.entries(pr.color).filter(([n]) => P.COLOR[n]).sort((a, b) => b[1] - a[1]);
    const likeCols = prefCols.filter(x => x[1] > 0.05).slice(0, 5), disCols = prefCols.filter(x => x[1] < -0.05).slice(-3).reverse();
    const pairs = Object.entries(pr.colorPair).filter(([k, val]) => val > 0.15).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const rated = logs.filter(l => l.rating); const avg = rated.length ? (rated.reduce((a, l) => a + l.rating, 0) / rated.length).toFixed(1) : '–';
    const prefRow = ([n, w]) => `<div class="pref"><i class="sw" style="background:${P.COLOR[n].hex}"></i><span>${esc(P.cap(n))}</span><div class="pb"><i style="${w >= 0 ? `left:50%;width:${Math.min(50, w / 3 * 50)}%;background:var(--acc)` : `right:50%;width:${Math.min(50, -w / 3 * 50)}%;background:var(--mute)`}"></i></div></div>`;
    v.innerHTML = `<div class="fadein">
      <h1 style="margin:6px 0 14px">Stats</h1>
      <div class="kpis">
        <div class="kpi"><b>${items.length}</b><span>prendas</span></div>
        <div class="kpi"><b>${pctUsed}%</b><span>del placard usado en 30 días</span></div>
        <div class="kpi"><b>${avg}</b><span>puntaje promedio</span></div>
      </div>
      ${(() => { const nb = items.filter(i => i.boca).length; if (!nb) return ''; const wb = logs.filter(l => l.ids.some(id => (P.S.items.find(x => x.id === id) || {}).boca)).length; return `<div class="boca-ok" style="margin-top:12px"><span class="boca-dot"></span><b>${nb} ${nb === 1 ? 'prenda' : 'prendas'} de Boca</b><span class="small muted">${wb ? `usadas ${wb} ${wb === 1 ? 'vez' : 'veces'}` : 'Aguante'}</span></div>`; })()}
      <div class="sec"><h2>Lo que más usás</h2></div>
      ${most.length ? `<div class="hlist">${most.map(i => U.tile(i, `<span class="cnt">${uses(i.id)} ${uses(i.id) === 1 ? 'vez' : 'veces'}</span>`)).join('')}</div>` : '<p class="muted">Anotá en el calendario lo que te ponés y acá aparece tu top.</p>'}
      <div class="sec"><h2>Olvidadas</h2><span class="small muted">más de 3 semanas sin usar</span></div>
      ${forgotten.length ? `<div class="hlist">${forgotten.map(x => U.tile(x.i, `<span class="cnt">${x.d === Infinity ? 'nunca' : `hace ${x.d} días`}</span>`)).join('')}</div>
        <p class="small muted" style="margin:4px 0 0">Las sugerencias de Hoy les dan un empujoncito a estas prendas.</p>` : (P.S.logs.length ? '<p class="muted">¡Nada olvidado! Estás usando todo.</p>' : '<p class="muted">Cuando una prenda pase 3 semanas sin usarse, aparece acá.</p>')}
      <div class="sec"><h2>Colores del placard</h2></div>
      <div class="colorbar" role="img" aria-label="Colores del placard: ${esc(colL.slice(0, 5).map(([n, c]) => `${n} ${Math.round(c / items.length * 100)}%`).join(', '))}">${colL.map(([n, c]) => `<span style="flex:${c};background:${P.COLOR[n].hex}" title="${esc(n)}"></span>`).join('')}</div>
      <div class="legend">${colL.map(([n, c]) => `<span><i style="background:${P.COLOR[n].hex}"></i>${esc(n)} ${Math.round(c / items.length * 100)}%</span>`).join('')}</div>
      ${wornN >= 6 ? `<div class="sec"><h2>Lo que más te ponés</h2><span class="small muted">según el calendario</span></div>
      <div class="colorbar" role="img" aria-label="Colores que más usás: ${esc(wornL.slice(0, 5).map(([n, c]) => `${n} ${Math.round(c / wornN * 100)}%`).join(', '))}">${wornL.map(([n, c]) => `<span style="flex:${c};background:${P.COLOR[n].hex}"></span>`).join('')}</div>
      <div class="legend">${wornL.slice(0, 8).map(([n, c]) => `<span><i style="background:${P.COLOR[n].hex}"></i>${esc(n)} ${Math.round(c / wornN * 100)}%</span>`).join('')}</div>
      ${(() => { const top = colL.find(([n, c]) => c / items.length >= 0.08 && !(worn[n] > 0)); return top ? `<p class="small muted" style="margin:6px 0 0">Tenés varias prendas ${esc(top[0])} que todavía no aparecen en el calendario.</p>` : ''; })()}` : ''}
      ${logs.length ? `<div class="sec"><h2>Constancia</h2><span class="small muted">días anotados por semana</span></div>
      <div class="weeks" role="img" aria-label="Días anotados por semana en las últimas 12 semanas: ${wk.map(w => w.n).join(', ')}">${wk.map(w => `<div class="wk"><i style="height:${Math.max(4, w.n / 7 * 100)}%;${w.n ? '' : 'background:var(--line)'}"></i><span>${w.n || ''}</span></div>`).join('')}</div>
      <div class="row between small muted" style="margin-top:4px"><span>${wk[0].lab}</span><span>esta semana</span></div>` : ''}
      <div class="sec"><h2>Por categoría</h2></div>
      <div class="bars">${cc.map(x => `<div class="r"><span>${x.n}</span><div class="b"><i style="width:${x.v / cmax * 100}%"></i></div><span class="v">${x.v}</span></div>`).join('')}</div>
      ${ocL.length ? `<div class="sec"><h2>Para qué te vestís</h2></div><div class="bars">${ocL.map(([o, n]) => `<div class="r"><span>${P.OCC[o] ? P.OCC[o].n : o}</span><div class="b"><i style="width:${n / omax * 100}%;background:var(--ink)"></i></div><span class="v">${n}</span></div>`).join('')}</div>` : ''}
      <div class="sec"><h2>Tu estilo, según la app</h2></div>
      ${likeCols.length || disCols.length ? `<div class="card">
        ${likeCols.length ? `<h3 style="margin-bottom:6px">Colores que elegís</h3>${likeCols.map(prefRow).join('')}` : ''}
        ${disCols.length ? `<h3 style="margin:14px 0 6px">Colores que descartás</h3>${disCols.map(prefRow).join('')}` : ''}
        ${pairs.length ? `<h3 style="margin:14px 0 6px">Combinaciones favoritas</h3><div class="wrapchips">${pairs.map(([k]) => { const [a, b] = k.split('|'); return `<span class="chip"><i class="sw" style="background:${P.COLOR[a] ? P.COLOR[a].hex : '#ccc'}"></i><i class="sw" style="background:${P.COLOR[b] ? P.COLOR[b].hex : '#ccc'}"></i>${esc(a === b ? 'total ' + a : a + ' + ' + b)}</span>`; }).join('')}</div>` : ''}
        <p class="small muted" style="margin:12px 0 0">Aprendido de ${pr.events || 0} opiniones: likes, looks guardados, puntajes y lo que te pusiste.</p></div>`
        : '<p class="muted">Dale like o "no me gusta" a las sugerencias y puntuá tus looks: acá vas a ver lo que la app aprende de tu gusto.</p>'}
      ${(() => {
        const q = E.quiz(); if (!q.at) return `<button class="btn block" id="stsQuiz" style="margin-top:12px">${ic('spark')}Hacer el test de estilo</button>`;
        const ST = {neutro:'todo neutro', toque:'neutro con un toque de color', color:'mucho color', tierra:'tonos tierra', mono:'monocromo'};
        const bits = [];
        if (q.style) bits.push(`Combinás: <b>${ST[q.style]}</b>`);
        if ((q.love || []).length) bits.push(`Te encantan: ${q.love.map(n => `<i class="sw" style="background:${P.COLOR[n] ? P.COLOR[n].hex : '#ccc'}"></i>${esc(n)}`).join(', ')}`);
        if ((q.avoid || []).length) bits.push(`No usás: ${q.avoid.map(esc).join(', ')}`);
        if (q.thermal) bits.push(q.thermal < 0 ? 'Sos friolenta: te abriga un poco más' : 'Sos calurosa: te abriga un poco menos');
        return `<div class="card" style="margin-top:12px"><h3 style="margin-bottom:6px">Lo que me contaste</h3><ul class="why">${bits.map(x => `<li>${x}</li>`).join('') || '<li>Sin preferencias marcadas</li>'}</ul><button class="btn sm" id="stsQuiz" style="margin-top:8px">Cambiar</button></div>`;
      })()}
    </div>`;
    const qb = $('#stsQuiz', v); if (qb) qb.onclick = () => A.styleQuiz();
    U.hydrate(v);
    v.onclick = e => { const t = e.target.closest('[data-item]'); if (t) A.openItem(t.dataset.item); };
  };
})();
