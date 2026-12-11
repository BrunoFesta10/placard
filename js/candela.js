// Detalles para Candela: prendas de Boca (azul y oro), Loki el labrador y fechas especiales.
(function(){
  const C = P.C = {};

  // ---------- Boca ----------
  const BLUE = new Set(['azul','azul marino']), GOLD = new Set(['amarillo','mostaza','dorado']);
  // azul + amarillo en la prenda, cada uno con presencia real
  C.looksBoca = it => {
    const cs = it.colors || [];
    return cs.some(c => BLUE.has(c.n) && c.pct >= 0.15) && cs.some(c => GOLD.has(c.n) && c.pct >= 0.12) && !['joyas'].includes(it.cat);
  };
  // festejo corto, sintetizado en el teléfono (melodía propia + "tribuna" de ruido filtrado)
  let ac = null;
  C.celebrate = function(){
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const t0 = ac.currentTime + 0.02, out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination);
      const note = (f, t, d, type = 'triangle', v = 0.35) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = type; o.frequency.value = f; o.connect(g); g.connect(out);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.start(t); o.stop(t + d + 0.05);
      };
      // arpegio ascendente y acorde final
      [[523.25, 0], [659.25, 0.12], [783.99, 0.24], [1046.5, 0.36]].forEach(([f, dt]) => note(f, t0 + dt, 0.28));
      [523.25, 659.25, 783.99, 1046.5].forEach(f => note(f, t0 + 0.52, 0.9, 'sawtooth', 0.08));
      // tribuna: ruido rosa filtrado que crece y se apaga
      const len = ac.sampleRate * 1.6, buf = ac.createBuffer(1, len, ac.sampleRate), ch = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0526; ch[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; }
      const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.7;
      src.connect(bp); bp.connect(g); g.connect(out);
      g.gain.setValueAtTime(0, t0 + 0.3); g.gain.linearRampToValueAtTime(0.5, t0 + 0.7); g.gain.exponentialRampToValueAtTime(0.001, t0 + 1.9);
      src.start(t0 + 0.3);
    } catch(e){}
    if (navigator.vibrate) try { navigator.vibrate([60, 40, 60]); } catch(e){}
    C.confetti(['#1f4fc8', '#f2b705']);
  };

  // ---------- confeti (para Boca, cumple y aniversario) ----------
  C.confetti = function(colors){
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = document.createElement('canvas'); cv.className = 'confetti'; cv.setAttribute('aria-hidden', 'true');
    const W = cv.width = innerWidth * devicePixelRatio, H = cv.height = innerHeight * devicePixelRatio;
    document.body.append(cv);
    const x = cv.getContext('2d'), ps = [];
    for (let i = 0; i < 90; i++) ps.push({x: W * (0.2 + Math.random() * 0.6), y: H * 0.35, vx: (Math.random() - 0.5) * 14 * devicePixelRatio, vy: (-Math.random() * 16 - 6) * devicePixelRatio, r: (4 + Math.random() * 5) * devicePixelRatio, c: colors[i % colors.length], a: Math.random() * 6});
    let f = 0;
    (function tick(){
      x.clearRect(0, 0, W, H);
      for (const p of ps) { p.vy += 0.5 * devicePixelRatio; p.x += p.vx; p.y += p.vy; p.a += 0.2; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); x.restore(); }
      if (++f < 110) requestAnimationFrame(tick); else cv.remove();
    })();
  };

  // ---------- Loki: labrador negro, dibujo propio en SVG ----------
  C.loki = (size = 120, mood = 'happy') => {
    const closed = mood === 'sleep';
    const eye = (cx) => closed
      ? `<path d="M${cx-6} 55 Q${cx} 59 ${cx+6} 55" stroke="#0b0b0d" stroke-width="2.2" fill="none" stroke-linecap="round"/>`
      : `<ellipse cx="${cx}" cy="55" rx="6.2" ry="6.6" fill="#1a0f0a"/><circle cx="${cx}" cy="55.3" r="4.9" fill="url(#lkIris)"/><circle cx="${cx}" cy="55.6" r="2.6" fill="#120806"/><circle cx="${cx+1.8}" cy="53.4" r="1.5" fill="#fff" opacity=".9"/><circle cx="${cx-1.6}" cy="57.2" r=".7" fill="#fff" opacity=".5"/>`;
    return `<svg class="loki" width="${size}" height="${size}" viewBox="0 0 120 120" role="img" aria-label="Loki, el labrador">
    <defs>
      <radialGradient id="lkHead" cx=".45" cy=".3" r=".75"><stop offset="0" stop-color="#3a3a41"/><stop offset=".55" stop-color="#1c1c20"/><stop offset="1" stop-color="#0e0e11"/></radialGradient>
      <radialGradient id="lkBody" cx=".5" cy=".2" r=".9"><stop offset="0" stop-color="#2c2c32"/><stop offset="1" stop-color="#0d0d10"/></radialGradient>
      <radialGradient id="lkIris" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#b0703a"/><stop offset="1" stop-color="#5a2f14"/></radialGradient>
      <linearGradient id="lkEar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#18181c"/><stop offset="1" stop-color="#070709"/></linearGradient>
    </defs>
    <ellipse cx="60" cy="117" rx="36" ry="3" fill="currentColor" opacity=".08"/>
    <path d="M24 120 C22 100 34 90 60 90 C86 90 98 100 96 120 Z" fill="url(#lkBody)" stroke="currentColor" stroke-opacity=".13" stroke-width="1.2"/>
    <path d="M60 12 C41 12 31 25 31 42 C31 52 34 58 39 64 C42 76 46 98 60 98 C74 98 78 76 81 64 C86 58 89 52 89 42 C89 25 79 12 60 12 Z" fill="url(#lkHead)" stroke="currentColor" stroke-opacity=".13" stroke-width="1.2"/>
    <path class="lk-ear l" d="M38 22 C29 22 23 30 22 42 C21 54 25 63 30 66 C34 68 37 64 38 58 C39 48 42 34 38 22 Z" fill="url(#lkEar)" stroke="currentColor" stroke-opacity=".13" stroke-width="1.2"/>
    <path class="lk-ear r" d="M82 22 C91 22 97 30 98 42 C99 54 95 63 90 66 C86 68 83 64 82 58 C81 48 78 34 82 22 Z" fill="url(#lkEar)" stroke="currentColor" stroke-opacity=".13" stroke-width="1.2"/>
    <path d="M48 22 C54 19 66 19 72 22 C68 26 52 26 48 22 Z" fill="#4a4a52" opacity=".55"/>
    <path d="M42 48 Q47 44 53 47" stroke="#45454d" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M78 48 Q73 44 67 47" stroke="#45454d" stroke-width="2" fill="none" stroke-linecap="round"/>
    <g class="${closed ? 'lk-zz' : 'lk-eyes'}">${eye(47)}${eye(73)}</g>
    <path d="M60 62 C58 66 57 72 57 76" stroke="#3a3a42" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".6"/>
    <path d="M60 66 C49 66 44 74 44 83 C44 93 51 98 60 98 C69 98 76 93 76 83 C76 74 71 66 60 66 Z" fill="#202025"/>
    <path d="M50 79 C50 73 70 73 70 79 C70 84 65 87 60 87 C55 87 50 84 50 79 Z" fill="#070708"/>
    <ellipse cx="55.5" cy="76.5" rx="3.4" ry="1.6" fill="#fff" opacity=".22"/>
    <ellipse cx="56" cy="81.5" rx="2" ry="1.2" fill="#2a2a2e"/><ellipse cx="64" cy="81.5" rx="2" ry="1.2" fill="#2a2a2e"/>
    <path d="M60 87 V90 M60 90 C57 93 52 93 49 90.5 M60 90 C63 93 68 93 71 90.5" stroke="#060607" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    ${mood === 'happy' ? '<path d="M56.8 92 C56.8 97 63.2 97 63.2 92 Z" fill="#c95a6c"/>' : ''}
    <path d="M37 99 C46 106 74 106 83 99" stroke="#9aa4b0" stroke-width="4.2" fill="none" stroke-linecap="round"/>
    <circle class="lk-tag" cx="60" cy="107" r="3.4" fill="#f2b705" stroke="#c69400" stroke-width=".8"/>
  </svg>`;
  };

  document.addEventListener('click', e => {
    const l = e.target.closest && e.target.closest('svg.loki'); if (!l) return;
    l.classList.remove('hop'); void l.getBoundingClientRect(); l.classList.add('hop');
    if (navigator.vibrate) try { navigator.vibrate(15); } catch(err){}
  });

  // ---------- fechas especiales ----------
  C.special = (date = P.today()) => {
    const md = date.slice(5);
    if (md === '01-21') return {kind:'aniv', title:'¡Feliz aniversario!', text:'Hoy es un día especial: te armé ideas para salir.', occ:'salida', colors:['#e8607d', '#f2b705', '#ffffff']};
    if (md === '09-21') return {kind:'cumple', title:`¡Feliz cumple, ${(P.S.settings.name || 'Cande')}!`, text:'Hoy elegí lo que más te gusta. Que lo disfrutes mucho.', occ:'salida', colors:['#1f4fc8', '#f2b705', '#e8607d', '#ffffff']};
    return null;
  };
  C.celebrateDay = function(){
    const sp = C.special(); if (!sp) return;
    const k = 'placande:fest:' + P.today();
    try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch(e){}
    setTimeout(() => C.confetti(sp.colors), 600);
  };
})();
