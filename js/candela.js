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
  C.loki = (size = 120, mood = 'happy') => `<svg class="loki" width="${size}" height="${size}" viewBox="0 0 120 120" role="img" aria-label="Loki, el labrador">
    <ellipse cx="60" cy="108" rx="34" ry="6" fill="currentColor" opacity=".08"/>
    <path d="M30 40 C14 42 10 66 18 80 C22 86 30 82 32 74 Z" fill="#141416"/>
    <path d="M90 40 C106 42 110 66 102 80 C98 86 90 82 88 74 Z" fill="#141416"/>
    <path d="M60 22 C36 22 28 42 30 60 C32 82 44 98 60 98 C76 98 88 82 90 60 C92 42 84 22 60 22 Z" fill="#232326"/>
    <path d="M60 58 C48 58 42 68 44 78 C46 90 54 96 60 96 C66 96 74 90 76 78 C78 68 72 58 60 58 Z" fill="#2c2c30"/>
    <ellipse cx="46" cy="52" rx="5" ry="${mood === 'sleep' ? 1.2 : 5.5}" fill="#0b0b0c"/><ellipse cx="74" cy="52" rx="5" ry="${mood === 'sleep' ? 1.2 : 5.5}" fill="#0b0b0c"/>
    ${mood === 'sleep' ? '' : '<circle cx="47.6" cy="50.2" r="1.7" fill="#fff"/><circle cx="75.6" cy="50.2" r="1.7" fill="#fff"/>'}
    <ellipse cx="60" cy="70" rx="8" ry="5.5" fill="#0b0b0c"/><ellipse cx="57.5" cy="68.5" rx="2.2" ry="1.3" fill="#fff" opacity=".35"/>
    <path d="M60 75 V80 M60 80 C56 84 51 83 49 80 M60 80 C64 84 69 83 71 80" stroke="#0b0b0c" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    ${mood === 'happy' ? '<path d="M55 83 C55 92 65 92 65 83 Z" fill="#e8607d"/>' : ''}
    <path d="M40 96 C46 103 74 103 80 96" stroke="#1f4fc8" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="60" cy="104" r="4.2" fill="#f2b705"/>
  </svg>`;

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
