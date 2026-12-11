// Utilidades de interfaz: hojas, diálogos, toasts, imágenes y collages.
(function(){
  const U = P.U = {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  U.$ = $; U.$$ = $$;
  U.ic = (n, cls = 'icon') => `<svg class="${cls}"><use href="#i-${n}"/></svg>`;

  let tt;
  U.toast = function(msg, ms = 2200, action){
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    t.classList.toggle('act', !!action);
    if (action) {
      const b = document.createElement('button'); b.textContent = action.label;
      b.onclick = () => { t.classList.remove('on'); clearTimeout(tt); action.fn(); };
      t.append(' ', b); ms = Math.max(ms, 4500);
    }
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms);
  };

  // Hojas que suben desde abajo (apilables)
  const stack = [];
  U.sheet = function({title, body, foot, onclose, cls = ''}){
    const layer = $('#layer');
    const scrim = document.createElement('div'); scrim.className = 'scrim';
    const sh = document.createElement('section'); sh.className = 'sheet ' + cls; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true');
    sh.innerHTML = `<div class="grab"></div><div class="sh"><h2></h2><button class="ibtn" data-close aria-label="Cerrar">${U.ic('x')}</button></div><div class="sb"></div>${foot ? '<div class="sf"></div>' : ''}`;
    $('h2', sh).textContent = title || '';
    const sb = $('.sb', sh);
    if (typeof body === 'string') sb.innerHTML = body; else if (body) sb.append(body);
    if (foot) $('.sf', sh).innerHTML = foot;
    layer.append(scrim, sh);
    const ctl = {el: sh, body: sb, close};
    stack.push(ctl);
    requestAnimationFrame(() => { scrim.classList.add('on'); sh.classList.add('on'); });
    scrim.onclick = close; $('[data-close]', sh).onclick = close;
    // deslizar hacia abajo desde la manija para cerrar
    let y0 = null;
    $('.sh', sh).addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, {passive:true});
    $('.sh', sh).addEventListener('touchmove', e => { if (y0 != null) { const dy = Math.max(0, e.touches[0].clientY - y0); sh.style.transform = `translateY(${dy}px)`; } }, {passive:true});
    $('.sh', sh).addEventListener('touchend', e => { const dy = parseFloat((sh.style.transform.match(/[\d.]+/) || [0])[0]); sh.style.transform = ''; if (dy > 110) close(); y0 = null; });
    let closed = false;
    function close(){
      if (closed) return; closed = true;
      scrim.classList.remove('on'); sh.classList.remove('on');
      const i = stack.indexOf(ctl); if (i >= 0) stack.splice(i, 1);
      setTimeout(() => { scrim.remove(); sh.remove(); }, 320);
      onclose && onclose();
    }
    return ctl;
  };
  U.closeAll = () => [...stack].forEach(s => s.close());

  // Diálogo de confirmación propio (confirm() está bloqueado en algunas vistas)
  U.confirm = function(title, text, okLabel = 'Aceptar', danger = false){
    return new Promise(res => {
      const d = document.createElement('div'); d.className = 'dialog';
      d.innerHTML = `<div class="card fadein"><h3></h3><p></p><div class="row" style="justify-content:flex-end"><button class="btn ghost" data-n>Cancelar</button><button class="btn ${danger ? 'dark' : 'pri'}" data-y></button></div></div>`;
      $('h3', d).textContent = title; $('p', d).textContent = text; $('[data-y]', d).textContent = okLabel;
      document.body.append(d);
      const done = v => { d.remove(); res(v); };
      $('[data-n]', d).onclick = () => done(false); $('[data-y]', d).onclick = () => done(true);
      d.onclick = e => { if (e.target === d) done(false); };
    });
  };

  // Imágenes: <img data-pid="id"> se completa en forma asíncrona
  U.hydrate = function(root = document){
    for (const img of $$('img[data-pid]:not([src])', root)) {
      const id = img.dataset.pid;
      (img.dataset.full ? P.fullURL(id) : P.thumbURL(id)).then(u => { if (u) img.src = u; });
    }
  };
  U.img = (id, alt = '', full = false) => `<img data-pid="${P.esc(id)}" ${full ? 'data-full="1"' : ''} alt="${P.esc(alt)}" loading="lazy" decoding="async">`;

  U.itemById = id => P.S.items.find(x => x.id === id);
  U.itemLabel = it => it ? (it.uncat ? 'Sin categoría' : P.cap(it.sub || P.CAT[it.cat].one)) : '';
  U.tile = (it, extra = '') => `<button class="tile" data-item="${P.esc(it.id)}" aria-label="${P.esc(U.itemLabel(it))}">${U.img(it.id, U.itemLabel(it))}
    ${it.fav ? `<span class="fav">${U.ic('heart')}</span>` : ''}
    <span class="cs">${(it.colors || []).map(c => `<i style="background:${P.esc(c.hex)}"></i>`).join('')}</span>
    ${it.needsReview ? '<span class="flag">revisar</span>' : P.isLaundry(it) ? '<span class="flag wash">a lavar</span>' : it.boca ? '<span class="flag boca" title="Prenda de Boca">CABJ</span>' : ''}${extra}</button>`;

  U.collage = function(ids, opts = {}){
    const its = ids.map(U.itemById).filter(Boolean);
    const n = Math.min(its.length, 7);
    return `<div class="collage l${n || 1}">${its.slice(0, 7).map((it, i) => `<div class="it" data-idx="${i}">${U.img(it.id, U.itemLabel(it))}
      ${opts.labels ? `<span class="lab">${P.esc(U.itemLabel(it))}</span>` : ''}
      ${opts.swap ? `<button class="swap" data-swap="${i}" aria-label="Cambiar ${P.esc(U.itemLabel(it))}">${U.ic('swap')}</button>` : ''}</div>`).join('')}</div>`;
  };
  U.palette = ids => `<div class="palette">${ids.map(U.itemById).filter(Boolean).map(it => `<span style="background:${P.esc((it.colors[0] || {}).hex || '#ccc')}"></span>`).join('')}</div>`;

  U.stars = (val, name) => `<div class="stars" data-stars="${name}">${[1,2,3,4,5].map(i => `<button type="button" data-v="${i}" class="${i <= val ? 'on' : ''}" aria-label="${i} estrellas">${U.ic('star', '')}</button>`).join('')}</div>`;
  U.bindStars = function(root, cb){
    for (const s of $$('[data-stars]', root)) s.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const v = +b.dataset.v;
      $$('button', s).forEach(x => x.classList.toggle('on', +x.dataset.v <= v));
      cb(v, s.dataset.stars);
    };
  };
  U.fmtDate = (ymd, withWday = true) => {
    const d = P.parseYmd(ymd);
    return (withWday ? P.WDAYS[d.getDay()] + ' ' : '') + d.getDate() + ' de ' + P.MONTHS[d.getMonth()];
  };
  U.wxIcon = code => U.ic(P.W.desc(code)[1], '');
})();
