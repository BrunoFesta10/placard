// App: navegación y pantalla "Hoy".
(function(){
  const {$, $$, ic, toast, sheet} = P.U, U = P.U, E = P.E, esc = P.esc;
  const A = P.A = {
    tab: 'hoy',
    hoy: {occ: null, day: 0, list: null, key: '', gen: 0, tried: {}, wx: null, wxErr: null, wxLoading: false},
    placard: {cat: 'all', q: '', color: null},
    cal: null
  };
  const view = () => $('#view');

  A.go = function(tab, push = true){
    A.tab = tab;
    for (const b of $$('nav.tabs button')) b.setAttribute('aria-selected', b.dataset.tab === tab);
    if (push) { try { history.replaceState(null, '', tab === 'hoy' ? location.pathname : '#' + tab); } catch(e){} }
    A.render();
    window.scrollTo(0, 0);
  };
  A.render = function(){
    const v = view();
    const fn = {hoy: renderHoy, placard: A.renderPlacard, looks: A.renderLooks, calendario: A.renderCal, stats: A.renderStats}[A.tab] || renderHoy;
    v.onclick = null;
    $('#fabWrap') && $('#fabWrap').remove();
    $('#selBar') && $('#selBar').remove();
    if (A.tab !== 'placard') A.placard.sel = null;
    fn(v);
    U.hydrate(v);
    if (A.tab === 'placard' && !A.placard.sel) {
      const f = document.createElement('div'); f.id = 'fabWrap';
      f.innerHTML = `<button class="fab" id="fab">${ic('plus')}Agregar</button>`;
      document.body.append(f); $('#fab').onclick = () => A.openAdd();
    }
  };
  A.refresh = () => A.render();

  // ---------- HOY ----------
  function defaultOcc(){
    const sp = P.C.special(P.today(A.hoy.day)); if (sp) return sp.occ;
    const d = P.parseYmd(P.today(A.hoy.day)).getDay();
    // prendas usadas recientemente por ocasión: la ocasión más común ese día de la semana
    const cnt = {};
    for (const l of P.S.logs.slice(0, 60)) if (l.occ && P.parseYmd(l.date).getDay() === d) cnt[l.occ] = (cnt[l.occ] || 0) + 1;
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
    return top ? top[0] : (d === 0 || d === 6 ? 'salida' : 'diario');
  }
  function dayWx(){ const w = A.hoy.wx; return w ? w[A.hoy.day] : null; }
  A.ctxNow = day => { const d = A.hoy.day; A.hoy.day = day; const c = ctxNow(); A.hoy.day = d; return c; };
  function ctxNow(){
    const w = dayWx(), s = P.S.settings;
    const night = A.hoy.occ === 'salida' || A.hoy.occ === 'evento';
    const temp = w ? P.W.dressTemp(w, night) : (s.manualTemp ?? 20);
    const lo = w ? (w.feelMin ?? w.min) : null, hi = w ? (w.feelMax ?? w.max) : null;
    return {occ: A.hoy.occ, temp, night: !!(w && night), rain: w ? P.W.isRain(w) : false, date: P.today(A.hoy.day), swing: w ? hi - lo : 0, minT: lo};
  }
  function hash(str){ let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

  async function loadWx(force){
    if (A.hoy.wxLoading) return;
    A.hoy.wxLoading = true;
    try { A.hoy.wx = await P.W.forecast(force); A.hoy.wxErr = null; }
    catch(e){ A.hoy.wxErr = e.message || 'sin conexión'; }
    A.hoy.wxLoading = false;
    A.hoy.list = null;
    if (A.tab === 'hoy') A.render();
  }
  A.loadWx = loadWx;

  function canDress(){
    const c = {};
    for (const it of P.S.items) if (!it.archived && !it.uncat && !(it.needsReview && !it.ai)) c[P.CAT[it.cat].slot] = (c[P.CAT[it.cat].slot] || 0) + 1;
    return (c.top && c.bottom) || c.dress;
  }

  function renderHoy(v){
    if (!A.hoy.occ) A.hoy.occ = defaultOcc();
    const s = P.S.settings, w = dayWx(), ctx = ctxNow();
    const date = P.today(A.hoy.day);
    const hello = s.name ? `Hola, ${esc(s.name)}` : 'Hola';
    let wx;
    if (w) {
      const [txt, icon] = P.W.desc(w.code);
      const t = A.hoy.day === 0 && w.now != null ? Math.round(w.now) : Math.round(w.max);
      wx = `<div class="wx">${U.wxIcon(w.code)}<div class="t">${t}°</div>
        <div class="d"><b>${esc(txt)}</b><br>${Math.round(w.min)}° a ${Math.round(w.max)}°, lluvia ${Math.round(w.rainProb)}%<br><span style="opacity:.75">${esc(s.city)}</span></div>
        <button id="wxCity" aria-label="Cambiar ciudad">${ic('pin', 'icon')}</button></div>`;
    } else {
      wx = `<div class="wx"><svg class="" style="width:40px;height:40px"><use href="#i-partly"/></svg>
        <div class="d"><b>${A.hoy.wxLoading ? 'Buscando el clima…' : 'Sin clima automático'}</b><br>
        ${A.hoy.wxLoading ? esc(s.city) : `Uso ${Math.round(ctx.temp)}° como referencia`}</div>
        ${A.hoy.wxLoading ? '<span class="loader"></span>' : '<button id="wxManual">Ajustar</button>'}</div>`;
    }
    const occChips = P.OCCASIONS.map(o => `<button class="chip" data-occ="${o.id}" aria-pressed="${o.id === A.hoy.occ}">${o.n}</button>`).join('');
    let body = '';
    if (!P.S.items.length) {
      body = `<div class="empty card fadein">${P.C.loki(110)}<h3>Tu placard está vacío</h3><p class="small muted" style="margin:-4px 0 8px">Loki ya está listo para ayudarte a ordenar.</p>
        <p>Sacale una foto a cada prenda y la app detecta sus colores. Con unas pocas remeras, pantalones y un calzado ya puede armar outfits.</p>
        <div class="stack"><button class="btn pri block" id="goAdd">${ic('camera')}Agregar mis prendas</button>
        <button class="btn block" id="goDemo">Probar con prendas de ejemplo</button>
        <button class="btn block ghost" id="goHelp">¿Cómo funciona?</button></div></div>`;
    } else if (!canDress()) {
      body = `<div class="empty card">${P.C.loki(90, 'curious')}<h3>Faltan prendas para armar un outfit</h3><p>Necesito al menos una parte de arriba y una de abajo, o un vestido.${P.S.items.some(i => i.needsReview) ? ' Las prendas sin revisar no se usan hasta que confirmes su categoría.' : ''}</p><button class="btn pri" id="goAdd">${ic('plus')}Agregar prendas</button></div>`;
    } else {
      const key = `${date}|${A.hoy.occ}|${Math.round(ctx.temp)}|${ctx.rain}|${A.hoy.gen}`;
      const byId = new Map(P.S.items.map(i => [i.id, i]));
      const stale = A.hoy.list && A.hoy.list.some(o => o.ids.some(id => { const it = byId.get(id); return !it || it.archived; }));
      if (!A.hoy.list || A.hoy.key !== key || stale) {
        A.hoy.key = key;
        A.hoy.list = E.generate(Object.assign({}, ctx, {exclude: A.hoy.shownKeys || []}), 6, hash(key));
        A.hoy.tried = {};
        // marcar votos/guardados previos
        for (const o of A.hoy.list) {
          const prev = P.S.outfits.find(x => x.key === o.key);
          if (prev) { o.vote = prev.vote || 0; o.saved = !!prev.saved; o.id = prev.id; }
        }
      }
      const L = A.hoy.list;
      const worn = P.S.logs.find(l => l.date === date);
      body = (worn ? `<div class="banner"><div class="row" style="gap:4px;flex-wrap:nowrap">${worn.ids.filter(id => U.itemById(id)).slice(0, 4).map(id => `<span style="width:34px;height:42px;border-radius:8px;overflow:hidden;display:block;flex:none">${U.img(id)}</span>`).join('')}</div><span>${A.hoy.day ? 'Ya planeaste' : 'Ya anotaste'} lo de ${A.hoy.day ? 'mañana' : 'hoy'}.</span><button class="btn sm" id="seeWorn">Ver</button></div>` : '') +
        (L.length ? `<div class="carousel" id="car">${L.map((o, i) => outfitCard(o, i)).join('')}</div>
        <div class="dots" id="dots">${L.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>
        <div class="row" style="justify-content:center;margin-top:14px"><button class="btn" id="regen">${ic('spark')}Otras ideas</button><button class="btn" id="around">${ic('hanger')}Con una prenda en especial</button></div>`
        : `<div class="empty card"><h3>No encontré combinaciones para ${esc(P.OCC[A.hoy.occ].n.toLowerCase())}</h3><p>Probá otra ocasión o etiquetá más prendas con esa ocasión.</p></div>`);
    }
    const review = P.S.items.filter(i => i.needsReview).length;
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
    let tipOff = false; try { tipOff = localStorage.getItem('placard:installTip') === 'off'; } catch(e){}
    const installTip = ios && !standalone && !tipOff && window.self === window.top && location.protocol === 'https:' && !location.hostname.endsWith('claude.ai') && !location.hostname.includes('claudeusercontent')
      ? `<div class="banner"><span><b>Instalala en el inicio</b>: tocá Compartir y después "Agregar a pantalla de inicio". Usala siempre desde el ícono: Safari y la app instalada guardan datos por separado.</span><button class="btn sm" id="tipOff">Listo</button></div>` : '';
    let quizOff = false; try { quizOff = localStorage.getItem('placard:quizTip') === 'off'; } catch(e){}
    const quizTip = canDress() && !A.quizDone() && !quizOff
      ? `<div class="banner" style="margin-top:18px"><span><b>Contame tu estilo</b>: colores, estampados y si sos friolenta. Toma un minuto y mejora las ideas desde hoy.</span><div class="row" style="flex-wrap:nowrap;gap:6px"><button class="btn sm pri" id="goQuiz">Dale</button><button class="ibtn" id="quizOff" aria-label="Ahora no">${ic('x')}</button></div></div>` : '';
    // ¿qué tal el look de ayer? (solo si lo anotó y no lo puntuó)
    const yd = P.today(-1); let rateSkip = ''; try { rateSkip = localStorage.getItem('placande:rateSkip') || ''; } catch(e){}
    const yLog = A.hoy.day === 0 && rateSkip !== yd ? P.S.logs.find(l => l.date === yd && !l.rating && l.ids.some(id => U.itemById(id))) : null;
    const rateTip = yLog ? `<div class="banner rate" id="rateY" style="margin-top:12px"><span class="mini">${yLog.ids.filter(id => U.itemById(id)).slice(0, 3).map(id => U.img(id)).join('')}</span><span><b>¿Qué tal el look de ayer?</b>${U.stars(0, 'y')}</span><button class="ibtn" id="rateNo" aria-label="Ahora no">${ic('x')}</button></div>` : '';
    const sp = P.C.special(date);
    const special = sp ? `<div class="special">${P.C.loki(56)}<div><b>${esc(sp.title)}</b><span>${esc(sp.text)}</span></div></div>` : '';
    if (sp && A.hoy.day === 0) P.C.celebrateDay();
    v.innerHTML = `<div class="fadein">${installTip}
      <div class="row between" style="margin:6px 0 2px"><div><h1>${hello}</h1><div class="muted">${esc(P.cap(U.fmtDate(date)))}</div></div></div>
      ${special}
      ${rateTip}
      <div class="seg" style="margin:12px 0 0"><button data-day="0" aria-pressed="${A.hoy.day === 0}">Hoy</button><button data-day="1" aria-pressed="${A.hoy.day === 1}">Mañana</button></div>
      ${wx}
      <div class="sec"><h3>¿Para qué es?</h3></div>
      <div class="chips">${occChips}</div>
      <div style="margin-top:10px">${body}</div>
      ${quizTip}
      ${A.backupDue() ? `<div class="banner" style="margin-top:18px"><span><b>¿Hacemos un backup?</b> Tus prendas y looks viven solo en este teléfono. Guardá una copia en Archivos o iCloud.</span><div class="row" style="flex-wrap:nowrap;gap:6px"><button class="btn sm pri" id="bkNow">Guardar</button><button class="ibtn" id="bkLater" aria-label="Más tarde">${ic('x')}</button></div></div>` : ''}
      ${review ? `<div class="banner" style="margin-top:18px"><span>Tenés <b>${review}</b> ${review === 1 ? 'prenda' : 'prendas'} sin revisar. Revisarlas mejora las sugerencias.</span><button class="btn sm" id="goReview">Revisar</button></div>` : ''}
    </div>`;
    // eventos
    $$('[data-occ]', v).forEach(b => b.onclick = () => { A.hoy.occ = b.dataset.occ; A.hoy.shownKeys = []; A.render(); });
    $$('[data-day]', v).forEach(b => b.onclick = () => { A.hoy.day = +b.dataset.day; A.hoy.occ = null; A.hoy.shownKeys = []; A.render(); });
    $('#wxCity', v) && ($('#wxCity', v).onclick = () => A.openSettings('city'));
    $('#wxManual', v) && ($('#wxManual', v).onclick = openManualTemp);
    $('#goAdd', v) && ($('#goAdd', v).onclick = () => { A.go('placard'); A.openAdd(); });
    $('#goDemo', v) && ($('#goDemo', v).onclick = async () => { await A.loadSamples(); A.render(); });
    $('#goHelp', v) && ($('#goHelp', v).onclick = () => A.openHelp());
    $('#bkNow', v) && ($('#bkNow', v).onclick = async () => { await A.exportBackup(); A.render(); });
    $('#bkLater', v) && ($('#bkLater', v).onclick = () => { try { localStorage.setItem('placande:bkSnooze', Date.now() + 7 * 864e5); } catch(e){} A.render(); });
    $('#goQuiz', v) && ($('#goQuiz', v).onclick = () => A.styleQuiz());
    $('#quizOff', v) && ($('#quizOff', v).onclick = () => { try { localStorage.setItem('placard:quizTip', 'off'); } catch(e){} A.render(); });
    if ($('#rateY', v)) {
      U.bindStars($('#rateY', v), async r => { yLog.rating = r; await E.learn(yLog.ids, (r - 3) / 2 * 0.8, yLog.occ); await P.saveLog(yLog); toast(r >= 4 ? '¡Bien ahí! Lo tengo en cuenta' : 'Anotado, lo tengo en cuenta'); setTimeout(() => A.render(), 400); });
      $('#rateNo', v).onclick = () => { try { localStorage.setItem('placande:rateSkip', yd); } catch(e){} A.render(); };
    }
    $('#tipOff', v) && ($('#tipOff', v).onclick = () => { try { localStorage.setItem('placard:installTip', 'off'); } catch(e){} A.render(); });
    $('#goReview', v) && ($('#goReview', v).onclick = () => A.reviewQueue());
    $('#seeWorn', v) && ($('#seeWorn', v).onclick = () => A.openDay(date));
    $('#regen', v) && ($('#regen', v).onclick = () => {
      A.hoy.shownKeys = [...(A.hoy.shownKeys || []), ...A.hoy.list.map(o => o.key)].slice(-60);
      A.hoy.gen++; A.render();
    });
    $('#around', v) && ($('#around', v).onclick = () => A.pickItem('¿Qué querés usar sí o sí?', id => A.comboWith(id, A.hoy.occ, A.hoy.day)));
    const car = $('#car', v);
    if (car) {
      car.addEventListener('scroll', () => {
        const i = Math.round(car.scrollLeft / (car.firstElementChild.offsetWidth + 12));
        $$('#dots i', v).forEach((d, j) => d.classList.toggle('on', j === i));
      }, {passive:true});
      car.onclick = e => onCardClick(e);
    }
  }

  function outfitCard(o, i){
    return `<article class="oc" data-o="${i}">
      ${U.collage(o.ids, {labels:true, swap:true})}
      <div class="body">
        <div class="row between"><span class="score">${o.pct}% match</span><span class="badge">${esc(P.OCC[o.ctx.occ].n)}</span></div>
        ${U.palette(o.ids)}
        <ul class="why">${o.reasons.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
        <div class="acts">
          <button class="ibtn dis ${o.vote < 0 ? 'on' : ''}" data-act="dis" aria-pressed="${o.vote < 0}" aria-label="No me gusta">${ic('down')}</button>
          <button class="ibtn like ${o.vote > 0 ? 'on' : ''}" data-act="like" aria-pressed="${o.vote > 0}" aria-label="Me gusta">${ic('heart')}</button>
          <button class="btn pri" data-act="wear">${ic('check')}${A.hoy.day ? 'Lo uso' : 'Me lo pongo'}</button>
          <button class="ibtn save ${o.saved ? 'on' : ''}" data-act="save" aria-pressed="${!!o.saved}" aria-label="Guardar look">${ic('bookmark')}</button>
          <button class="ibtn share" data-act="share" aria-label="Compartir look">${ic('share')}</button>
        </div>
      </div></article>`;
  }

  async function onCardClick(e){
    const card = e.target.closest('.oc'); if (!card) return;
    const i = +card.dataset.o, o = A.hoy.list[i];
    const sw = e.target.closest('[data-swap]');
    if (sw) {
      const idx = +sw.dataset.swap;
      const tried = A.hoy.tried[i] = A.hoy.tried[i] || new Set();
      tried.add(o.ids[idx]);
      const n = E.swap(o, idx, tried);
      if (!n) { toast('No hay otra opción para esa prenda'); return; }
      E.learnSwap(o.ids[idx], o.ids.filter((_, j) => j !== idx));
      A.hoy.list[i] = n;
      replaceCard(card, n, i);
      return;
    }
    const act = e.target.closest('[data-act]');
    if (act) {
      const a = act.dataset.act;
      if (a === 'like' || a === 'dis') {
        const nv = a === 'like' ? 1 : -1;
        const old = o.vote || 0;
        const v = old === nv ? 0 : nv;
        if (old) await E.learn(o.ids, -old * (old < 0 ? 0.8 : 1), o.ctx.occ);
        if (v) await E.learn(o.ids, v * (v < 0 ? 0.8 : 1), o.ctx.occ);
        o.vote = v;
        await persistOutfit(o);
        if (v < 0) {
          // reemplazar por otra idea, con opción de deshacer
          const more = E.generate(Object.assign({}, o.ctx, {exclude: [...A.hoy.list.map(x => x.key), ...(A.hoy.shownKeys || [])]}), 1, Date.now());
          const undo = async () => {
            await E.learn(o.ids, 0.8, o.ctx.occ); o.vote = 0; await persistOutfit(o);
            A.hoy.list[i] = o; const cur = $(`.oc[data-o="${i}"]`); if (cur) replaceCard(cur, o, i);
          };
          toast('Anotado, no te lo muestro más', 4500, {label: 'Deshacer', fn: undo});
          if (more[0]) { A.hoy.list[i] = more[0]; replaceCard(card, more[0], i); return; }
        } else if (v > 0) toast('¡Lo tengo en cuenta!');
        replaceCard(card, o, i);
      } else if (a === 'save') {
        o.saved = !o.saved;
        if (o.saved) await E.learn(o.ids, 0.5); else await E.learn(o.ids, -0.5);
        await persistOutfit(o);
        toast(o.saved ? 'Guardado en Looks' : 'Quitado de Looks');
        replaceCard(card, o, i);
      } else if (a === 'share') {
        A.shareLook(o.ids, {title: A.hoy.day ? 'Mi look de mañana' : 'Mi look de hoy', sub: `${P.cap(U.fmtDate(o.ctx.date))} · ${P.OCC[o.ctx.occ].n}`});
      } else if (a === 'wear') {
        await A.logWear(o.ids, o.ctx.date, o.ctx.occ, o);
        A.render();
      }
      return;
    }
    const it = e.target.closest('.it');
    if (it) A.openItem(o.ids[+it.dataset.idx]);
  }
  function replaceCard(card, o, i){
    const tmp = document.createElement('div'); tmp.innerHTML = outfitCard(o, i);
    const n = tmp.firstElementChild; card.replaceWith(n); U.hydrate(n);
  }
  async function persistOutfit(o){
    let rec = o.id && P.S.outfits.find(x => x.id === o.id);
    if (!rec) rec = P.S.outfits.find(x => x.key === o.key);
    if (!rec) {
      if (!o.vote && !o.saved) return;
      rec = {id: P.uid(), key: o.key, ids: o.ids, slots: o.slots, created: Date.now(), occ: o.ctx.occ, source: 'sugerido'};
      P.S.outfits.unshift(rec);
    }
    o.id = rec.id; rec.vote = o.vote; rec.saved = o.saved;
    await P.saveOutfit(rec);
  }
  A.persistOutfit = persistOutfit;

  // Registrar lo que se puso
  A.logWear = async function(ids, date, occ, o){
    const prev = P.S.logs.find(l => l.date === date);
    if (prev) {
      const ok = await U.confirm('Ya hay un look ese día', `¿Reemplazar lo anotado el ${U.fmtDate(date, false)}?`, 'Reemplazar');
      if (!ok) return false;
      await E.learn(prev.ids, -0.6, prev.occ);
      P.S.logs.splice(P.S.logs.indexOf(prev), 1);
      await P.DB.del('logs', prev.id);
    }
    const l = {id: P.uid(), date, ids: ids.slice(), occ, created: Date.now(), rating: 0, note: ''};
    P.S.logs.push(l); P.S.logs.sort((a, b) => a.date < b.date ? 1 : -1);
    await P.saveLog(l);
    await E.learn(ids, 0.6, occ);
    if (o) { o.saved = o.saved || false; }
    const undo = async () => {
      const i = P.S.logs.indexOf(l); if (i < 0) return;
      P.S.logs.splice(i, 1); await P.DB.del('logs', l.id); await E.learn(ids, -0.6, occ);
      if (prev) { P.S.logs.push(prev); P.S.logs.sort((a, b) => a.date < b.date ? 1 : -1); await P.saveLog(prev); await E.learn(prev.ids, 0.6, prev.occ); }
      toast('Listo, lo saqué del calendario', 1800); A.render();
    };
    toast(date === P.today() ? 'Anotado en el calendario. ¡A brillar!' : 'Anotado para ' + U.fmtDate(date, false), 4500, {label: 'Deshacer', fn: undo});
    return true;
  };

  function openManualTemp(){
    const s = P.S.settings;
    const sh = sheet({title: 'Temperatura de referencia', body: `<p class="muted">Sin conexión al servicio de clima uso esta temperatura para elegir qué tan abrigada vas.</p>
      <div class="row between"><b style="font-size:40px;font-family:Outfit" id="mtv">${s.manualTemp ?? 20}°</b></div>
      <input type="range" min="-5" max="40" step="1" value="${s.manualTemp ?? 20}" id="mt" style="width:100%">
      <div class="row" style="margin-top:14px"><button class="btn" id="mtRetry">Reintentar clima automático</button></div>`,
      foot: `<button class="btn pri" id="mtOk">Listo</button>`});
    const r = $('#mt', sh.el);
    r.oninput = () => $('#mtv', sh.el).textContent = r.value + '°';
    $('#mtOk', sh.el).onclick = async () => { s.manualTemp = +r.value; await P.saveSettings(); A.hoy.list = null; sh.close(); A.render(); };
    $('#mtRetry', sh.el).onclick = () => { sh.close(); loadWx(true); A.render(); };
  }

  // ---------- AJUSTES ----------
  A.openSettings = function(focus){
    const s = P.S.settings;
    const ai = P.AI.status();
    const sh = sheet({title: 'Ajustes', body: `
      <button class="btn block" id="stHelp" style="margin-bottom:6px">${ic('spark')}Cómo usar Placande</button>
      <label class="f" for="stName">Tu nombre (para el saludo)</label>
      <input type="text" id="stName" value="${esc(s.name)}" placeholder="Opcional" autocomplete="given-name">
      <label class="f" for="stCity">Ciudad para el clima</label>
      <div class="row" style="flex-wrap:nowrap"><input type="search" id="stCity" value="${esc(s.city)}" placeholder="Ej: Buenos Aires"><button class="btn" id="stFind">Buscar</button></div>
      <div id="stRes" class="stack" style="margin-top:8px"></div>
      <button class="btn sm ghost" id="stGeo" style="margin-top:6px">${ic('pin')}Usar mi ubicación</button>

      <div class="card" style="margin-top:20px">
        <div class="toggle"><div><b>Etiquetado con IA</b><div class="small muted">Detecta tipo de prenda, estampado, abrigo y formalidad desde la foto. Funciona en el teléfono, gratis. Descarga unos 150 MB la primera vez: mejor con WiFi.</div></div>
        <input type="checkbox" id="stAI" ${s.ai ? 'checked' : ''} aria-label="Etiquetado con IA"></div>
        <div id="aiStat" class="ai-note" style="margin-top:8px"></div>
        <div class="row" style="margin-top:10px"><button class="btn sm" id="stRetag" ${s.ai ? '' : 'disabled'}>Etiquetar con IA las prendas existentes</button></div>
      </div>

      <div class="card" style="margin-top:14px">
        <h3>Tu estilo</h3>
        <p class="small muted">${A.quizDone() ? 'Colores, estampados, cómo combinás y si sos friolenta o calurosa.' : 'Todavía no lo completaste. Toma un minuto y mejora las sugerencias desde el primer día.'}</p>
        <button class="btn sm" id="stQuiz">${A.quizDone() ? 'Cambiar mis respuestas' : 'Hacer el test de estilo'}</button>
      </div>

      <div class="card" style="margin-top:14px">
        <h3>Copia de seguridad</h3>
        <p class="small muted">Todo se guarda solo en este teléfono. Exportá un backup de vez en cuando (incluye las fotos) y guardalo en Archivos o iCloud.${(() => { const lb = P.S.settings.lastBackup; if (!lb) return P.S.items.length ? ' <b>Todavía no hiciste ninguno.</b>' : ''; const d = Math.floor((Date.now() - lb) / 864e5); return ` Último backup: ${d === 0 ? 'hoy' : d === 1 ? 'ayer' : 'hace ' + d + ' días'}.`; })()}</p>
        <div class="row"><button class="btn" id="stExp">Exportar backup</button><button class="btn" id="stImp">Importar backup</button></div>
        <div class="prog hide" id="bkProg" style="margin-top:10px"><i></i></div>
        <p class="small muted" id="stStore" style="margin:10px 0 0"></p>
      </div>

      <div class="card" style="margin-top:14px">
        <h3>Instalar en el iPhone</h3>
        <p class="small muted" style="margin-bottom:0">Abrí esta página en Safari, tocá el botón Compartir y elegí <b>Agregar a pantalla de inicio</b>. Queda con su ícono y se abre a pantalla completa.</p>
      </div>

      <details class="card" id="stHow" style="margin-top:14px"><summary><b>Cómo elige los outfits</b></summary>
        <ul class="why" style="margin-top:10px">
          <li>Colores: los neutros (negro, blanco, gris, beige, jean, camel, marrón, azul marino) van con todo; suma puntos un solo color fuerte, colores vecinos, complementarios o paleta tierra, y resta si hay más de dos colores fuertes.</li>
          <li>Estampados: uno es protagonista; dos juntos restan.</li>
          <li>Detalles: cartera al tono del calzado y cinturón del mismo cuero que los zapatos.</li>
          <li>Ocasión: compara la formalidad de cada prenda con la ocasión y respeta las ocasiones que le marcaste.</li>
          <li>Clima: usa la sensación térmica del día (de la noche para salida y evento), suma abrigo con frío y evita sandalias con lluvia. Con frío, la parte de arriba y el abrigo juntos tienen que alcanzar; si el día arranca fresco y después sube, suma algo liviano para la mañana. Si sos friolenta o calurosa (test de estilo), corre la temperatura 3°.</li>
          <li>Frescura: baja lo que usaste en los últimos días y rescata lo olvidado.</li>
          <li>Tu gusto: los likes, "no me gusta", looks guardados, puntajes y lo que anotás en el calendario ajustan pesos para prendas, colores y combinaciones. Lo más reciente pesa más, así acompaña si cambia de estilo. Siempre deja una idea distinta para variar.</li>
        </ul></details>
      <div class="card" style="margin-top:14px">
        <h3>Lo que aprendió</h3>
        <p class="small muted">${P.S.prefs.events || 0} opiniones registradas.</p>
        <button class="btn sm" id="stResetPrefs">Olvidar gustos aprendidos</button>
      </div>
      <button class="btn block" id="stLoadSamples" style="margin-top:14px">${P.S.items.some(i => i.sample) ? 'Renovar' : 'Cargar'} prendas de ejemplo (${A.sampleCount || ''} de muchos estilos)</button>
      ${P.S.items.some(i => i.sample) ? `<button class="btn block" id="stSamples" style="margin-top:8px">Quitar las prendas de ejemplo</button>` : ''}
      <div style="margin:22px 0 8px"><button class="btn block ghost" id="stWipe" style="color:var(--acc)">${ic('trash')}Borrar todo el placard</button></div>
      <p class="small muted" style="text-align:center">Placande · hecha para Cande · clima de Open-Meteo</p>`});
    const el = sh.el;
    const renderAI = st => {
      const box = $('#aiStat', el); if (!box) return;
      if (st.state === 'loading') box.innerHTML = (st.progress >= 0.99 ? `<span class="loader"></span> Preparando la IA…` : `<span class="loader"></span> Descargando modelo… ${Math.round(st.progress * 100)}%`);
      else if (st.state === 'ready') box.innerHTML = `${ic('check')} IA lista en este teléfono`;
      else if (st.state === 'error') box.innerHTML = `No se pudo cargar la IA (${/fetch|network|import/i.test(st.err)?'revisá la conexión a internet y volvé a intentar':esc(st.err.slice(0, 60))}). Las prendas se etiquetan por color y las corregís a mano.`;
      else box.textContent = s.ai ? 'Se carga al agregar la próxima prenda.' : '';
    };
    renderAI(ai); P.AI.onchange = renderAI;
    $('#stQuiz', el).onclick = () => A.styleQuiz();
    $('#stHelp', el).onclick = () => A.openHelp();
    $('#stName', el).onchange = async e => { s.name = e.target.value.trim(); s.nameSet = true; await P.saveSettings(); A.render(); };
    const find = async () => {
      const q = $('#stCity', el).value.trim(); if (!q) return;
      const box = $('#stRes', el); box.innerHTML = '<span class="loader"></span>';
      try {
        const res = await P.W.search(q);
        box.innerHTML = res.length ? res.map((r, i) => `<button class="btn block" data-r="${i}" style="justify-content:flex-start">${ic('pin')}${esc(r.label)}</button>`).join('') : '<p class="muted small">No encontré esa ciudad.</p>';
        $$('[data-r]', box).forEach(b => b.onclick = async () => {
          const r = res[+b.dataset.r];
          Object.assign(s, {city: r.name, lat: r.lat, lon: r.lon}); await P.saveSettings();
          box.innerHTML = `<p class="small">${ic('check')} Listo: ${esc(r.label)}</p>`;
          A.hoy.wx = null; loadWx(true);
        });
      } catch(e) { box.innerHTML = '<p class="muted small">No pude conectarme al servicio de clima.</p>'; }
    };
    $('#stFind', el).onclick = find;
    $('#stCity', el).onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); find(); } };
    $('#stGeo', el).onclick = () => {
      if (!navigator.geolocation) return toast('Este navegador no da ubicación');
      navigator.geolocation.getCurrentPosition(async p => {
        Object.assign(s, {city: 'Mi ubicación', lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3)});
        await P.saveSettings(); $('#stCity', el).value = s.city; toast('Ubicación guardada'); A.hoy.wx = null; loadWx(true);
      }, () => toast('No se pudo obtener la ubicación'), {timeout: 10000});
    };
    $('#stAI', el).onchange = async e => {
      s.ai = e.target.checked; await P.saveSettings();
      $('#stRetag', el).disabled = !s.ai;
      if (s.ai) P.AI.load().catch(() => {});
      renderAI(P.AI.status());
    };
    $('#stRetag', el).onclick = () => { sh.close(); A.retagAll(); };
    $('#stExp', el).onclick = () => A.exportBackup($('#bkProg', el));
    $('#stImp', el).onclick = () => $('#backupPick').click();
    $('#stResetPrefs', el).onclick = async () => {
      if (!await U.confirm('¿Olvidar los gustos?', 'Se borran los likes y pesos aprendidos. Las prendas y el calendario quedan.', 'Olvidar', true)) return;
      P.S.prefs = P.newPrefs(); await P.savePrefs(); for (const o of P.S.outfits) o.vote = 0; A.hoy.list = null; toast('Listo, empezamos de cero'); sh.close();
    };
    $('#stLoadSamples', el) && ($('#stLoadSamples', el).onclick = async () => { sh.close(); await A.loadSamples(); A.render(); });
    $('#stSamples', el) && ($('#stSamples', el).onclick = async () => { const n = await A.removeSamples(); sh.close(); A.render(); toast(`${n} prendas de ejemplo borradas`); });
    $('#stWipe', el).onclick = async () => {
      if (!await U.confirm('¿Borrar todo?', 'Se eliminan todas las prendas, fotos, looks y el calendario de este teléfono. No se puede deshacer.', 'Borrar todo', true)) return;
      await P.wipeAll(); A.hoy.list = null; sh.close(); A.go('hoy'); toast('Placard vacío');
    };
    P.DB.estimate().then(e => {
      const t = $('#stStore', el); if (!t) return;
      const mb = e && e.usage ? (e.usage / 1048576).toFixed(1) + ' MB usados' : '';
      t.textContent = [P.S.items.length + ' prendas', mb, P.DB.persistent ? (P.DB.granted ? 'almacenamiento persistente' : 'guardado en el teléfono') : 'atención: este navegador no guarda datos, exportá un backup'].filter(Boolean).join(' · ');
    });
    if (focus === 'how') { const d = $('#stHow', el); d.open = true; setTimeout(() => d.scrollIntoView({block:'start', behavior:'smooth'}), 350); }
    if (focus === 'city') setTimeout(() => { $('#stCity', el).focus(); $('#stCity', el).select(); }, 350);
  };

  function markBackup(){ P.S.settings.lastBackup = Date.now(); P.saveSettings(); }
  // recordatorio: los datos viven solo en el teléfono
  A.backupDue = function(){
    const items = P.S.items.filter(i => !i.sample);
    if (items.length < 15) return false;
    let off = 0; try { off = +localStorage.getItem('placande:bkSnooze') || 0; } catch(e){}
    if (Date.now() < off) return false;
    const last = P.S.settings.lastBackup || 0, first = Math.min(...items.map(i => i.created || Date.now()));
    return last ? Date.now() - last > 30 * 864e5 : Date.now() - first > 10 * 864e5;
  };
  A.exportBackup = async function(prog){
    try {
      prog && prog.classList.remove('hide');
      const json = await P.exportBackup(p => { if (prog) prog.firstElementChild.style.width = (p * 100) + '%'; });
      const name = `placande-backup-${P.today()}.json`;
      // dentro del visor de Claude: usar su capacidad de descargas
      if (window.claude && window.claude.use) {
        const dl = await Promise.race([window.claude.use('downloads').catch(() => null), new Promise(r => setTimeout(() => r(null), 5000))]);
        if (dl) {
          try { await dl.save({filename: name, data: json}); markBackup(); toast('Backup listo'); return; }
          catch(e){ toast('No se guardó el backup'); return; }
        }
      }
      const file = new File([json], name, {type: 'application/json'});
      if (navigator.canShare && navigator.canShare({files: [file]})) {
        try { await navigator.share({files: [file], title: 'Backup de Placande'}); markBackup(); toast('Backup listo'); return; }
        catch(e){ if (e.name === 'AbortError') return; }
      }
      const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      markBackup(); toast('Backup descargado');
    } catch(e){ toast('No se pudo exportar: ' + e.message); }
    finally { prog && setTimeout(() => prog.classList.add('hide'), 800); }
  };

  // ---------- inicio ----------
  async function boot(){
    await P.load();
    setTimeout(() => P.backfillHashes && P.backfillHashes(), 5000);
    for (const b of $$('nav.tabs button')) b.onclick = () => A.go(b.dataset.tab);
    $('#btnSettings').onclick = () => A.openSettings();
    $('#title').onclick = () => A.go('hoy');
    $('#filePick').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) A.addFiles(f); };
    $('#cameraPick').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) A.addFiles(f); };
    $('#backupPick').onchange = async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      if (!await U.confirm('¿Importar backup?', 'Reemplaza todo lo que hay ahora en la app por el contenido del backup.', 'Importar', true)) return;
      U.closeAll(); toast('Importando…', 60000);
      try { await P.importBackup(await f.text()); A.hoy.list = null; toast(`Listo: ${P.S.items.length} prendas`); A.go('placard'); }
      catch(err){ toast('Backup inválido: ' + err.message, 4000); }
    };
    const h = location.hash.slice(1);
    A.go(['placard','looks','calendario','stats'].includes(h) ? h : 'hoy', false);
    loadWx(false);
    if (P.S.settings.ai) setTimeout(() => P.AI.load().catch(() => {}), 2500);
    window.addEventListener('hashchange', () => { const t = location.hash.slice(1); if (t && t !== A.tab && ['hoy','placard','looks','calendario','stats'].includes(t)) A.go(t, false); });
    // registro del service worker (solo cuando la app está alojada como PWA)
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    if (!P.DB.persistent) setTimeout(() => toast('Ojo: este navegador no guarda datos entre visitas', 4000), 1500);
  }
  window.addEventListener('DOMContentLoaded', boot);
})();
