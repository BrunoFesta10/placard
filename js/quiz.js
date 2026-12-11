// Test de estilo: siembra los gustos desde el primer día. Se guarda en settings.quiz y el motor lo usa siempre.
(function(){
  const {$, $$, ic, toast, sheet} = P.U, A = P.A, esc = P.esc;
  const COLS = P.COLORS.filter(c => !c.metal).map(c => c.n);
  const PATS = ['rayas','cuadros','floral','lunares','animal print','estampado','brillos'];
  const STYLES = [
    {id:'neutro', n:'Todo neutro', d:'Negro, blanco, beige, jean'},
    {id:'toque', n:'Neutro con un toque de color', d:'Una prenda que resalta'},
    {id:'color', n:'Me encanta el color', d:'Dos o más colores juntos'},
    {id:'tierra', n:'Tonos tierra', d:'Camel, oliva, terracota, marrón'},
    {id:'mono', n:'Monocromo', d:'Todo en la misma gama'}
  ];
  const DRESS = [{v:-1, n:'Siempre cómoda'}, {v:0, n:'Depende el día'}, {v:1, n:'Me gusta arreglarme'}];
  const THERMAL = [{v:-3, n:'Friolenta'}, {v:0, n:'Normal'}, {v:3, n:'Calurosa'}];

  A.quizDone = () => !!(P.S.settings.quiz && P.S.settings.quiz.at);

  A.styleQuiz = function(){
    const q = Object.assign({love:[], avoid:[], patLove:[], patAvoid:[], style:'', dress:0, thermal:0}, P.S.settings.quiz || {});
    const sw = n => `<i class="sw" style="background:${P.COLOR[n].hex}"></i>`;
    const multi = (key, list, withSw) => `<div class="wrapchips" data-multi="${key}" role="group">${list.map(n =>
      `<button class="chip" data-v="${esc(n)}" aria-pressed="${q[key].includes(n)}">${withSw ? sw(n) : ''}${esc(n)}</button>`).join('')}</div>`;
    const single = (key, list) => `<div class="wrapchips" data-single="${key}" role="radiogroup">${list.map(o =>
      `<button class="chip" role="radio" data-v="${o.v}" aria-checked="${q[key] === o.v}" aria-pressed="${q[key] === o.v}">${esc(o.n)}</button>`).join('')}</div>`;
    const sh = sheet({title: 'Tu estilo', body: `
      <p class="muted small" style="margin-top:0">Un minuto y las sugerencias arrancan más cerca de lo que te gusta. Después la app sigue aprendiendo con tus likes y el calendario. Podés cambiarlo cuando quieras desde Ajustes.</p>
      <h3 class="qh">¿Qué colores te encantan?</h3>${multi('love', COLS, true)}
      <h3 class="qh">¿Alguno que no uses nunca?</h3>${multi('avoid', COLS, true)}
      <h3 class="qh">¿Cómo te gusta combinar?</h3>
      <div class="stack" data-style role="radiogroup">${STYLES.map(s => `<button class="opt" role="radio" data-v="${s.id}" aria-checked="${q.style === s.id}"><b>${esc(s.n)}</b><span class="small muted">${esc(s.d)}</span></button>`).join('')}</div>
      <h3 class="qh">Estampados que te gustan</h3>${multi('patLove', PATS)}
      <h3 class="qh">Estampados que no van con vos</h3>${multi('patAvoid', PATS)}
      <h3 class="qh">En general, ¿cómo te vestís?</h3>${single('dress', DRESS)}
      <h3 class="qh">Con el clima, sos…</h3>${single('thermal', THERMAL)}
      <p class="small muted">Si sos friolenta, la app te abriga como si hiciera 3° menos; si sos calurosa, 3° más.</p>`,
      foot: `<button class="btn pri block" id="qSave">${ic('check')}Listo</button>`});
    const el = sh.el;
    $$('[data-multi]', el).forEach(g => {
      const key = g.dataset.multi, other = {love:'avoid', avoid:'love', patLove:'patAvoid', patAvoid:'patLove'}[key];
      g.onclick = e => {
        const b = e.target.closest('[data-v]'); if (!b) return;
        const v = b.dataset.v, on = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', on);
        q[key] = on ? [...q[key], v] : q[key].filter(x => x !== v);
        // un color no puede estar en "me encanta" y "no uso" a la vez
        if (on && q[other].includes(v)) {
          q[other] = q[other].filter(x => x !== v);
          const ob = $(`[data-multi="${other}"] [data-v="${CSS.escape(v)}"]`, el); ob && ob.setAttribute('aria-pressed', 'false');
        }
      };
    });
    $$('[data-single]', el).forEach(g => g.onclick = e => {
      const b = e.target.closest('[data-v]'); if (!b) return;
      q[g.dataset.single] = +b.dataset.v;
      $$('[data-v]', g).forEach(x => { const on = x === b; x.setAttribute('aria-pressed', on); x.setAttribute('aria-checked', on); });
    });
    $('[data-style]', el).onclick = e => {
      const b = e.target.closest('[data-v]'); if (!b) return;
      q.style = q.style === b.dataset.v ? '' : b.dataset.v;
      $$('[data-v]', $('[data-style]', el)).forEach(x => x.setAttribute('aria-checked', x.dataset.v === q.style));
    };
    $('#qSave', el).onclick = async () => {
      q.at = Date.now();
      P.S.settings.quiz = q; await P.saveSettings();
      A.hoy.list = null; sh.close(); toast('¡Listo! Ya tengo en cuenta tu estilo'); A.render();
    };
  };
})();
