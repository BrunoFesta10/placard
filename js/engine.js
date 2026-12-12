// Motor de outfits por reglas: armonía de color, ocasión/formalidad, clima, frescura y gustos aprendidos.
(function(){
  const E = P.E = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mainColor = it => (it.colors && it.colors[0] && it.colors[0].n) || 'gris';
  E.mainColor = mainColor;

  E.warmth = function(it){
    const s = it.seasons || [];
    if (s.length) { const m = {verano:1.3, media:3, invierno:4.6}; return s.reduce((a, x) => a + (m[x] || 3), 0) / s.length; }
    const d = P.SUB_DEFAULTS[it.sub]; return d && d.w ? d.w : 3;
  };
  const targetWarm = t => t >= 28 ? 1 : t >= 23 ? 1.8 : t >= 18 ? 2.7 : t >= 13 ? 3.5 : t >= 8 ? 4.3 : 5;
  E.targetWarm = targetWarm;

  // Historial de uso por prenda
  E.history = function(){
    const h = new Map();
    for (const l of P.S.logs) for (const id of l.ids) { if (!h.has(id)) h.set(id, []); h.get(id).push(l.date); }
    for (const v of h.values()) v.sort();
    return h;
  };
  E.lastWornBefore = function(hist, id, date){
    const v = hist.get(id); if (!v) return null;
    let last = null; for (const d of v) if (d < date) last = d;
    return last;
  };

  const COLD_BAN = new Set(['short','pollera mini','short pollera','musculosa','ojotas','sandalias']);
  const HOT_BAN = new Set(['botas','tapado','campera inflable','bufanda','gorro','polera','sweater','buzo']);
  const GYM_OK = new Set(['remera','musculosa','top','buzo','jogging','calza','short','zapatillas','mochila','riñonera','campera','campera inflable']);

  // Puntaje de una prenda en un contexto. Devuelve null si no corresponde.
  function itemScore(it, ctx, strict){
    const cat = P.CAT[it.cat]; if (!cat || it.archived || P.isLaundry(it) || it.uncat || (it.needsReview && !it.ai)) return null;
    const slot = cat.slot, occ = ctx.occ, notes = [];
    let s = 0;
    const occs = it.occasions || [], q = E.quiz();
    if (occ === 'gym') {
      if (!(occs.includes('gym') || (!occs.length && GYM_OK.has(it.sub)))) return null;
      if (slot === 'dress' || slot === 'jewel') return null;
      if (!occs.includes('gym') && mainColor(it) === 'jean') return null; // nada de jean para pilates
      // pilates: calza y tops ajustados van mejor que jogging o buzo (salvo con frío)
      if (['calza','top','musculosa'].includes(it.sub)) s += 0.35;
      else if (['jogging','buzo'].includes(it.sub) && ctx.temp > 15) s -= ctx.temp > 24 ? 0.45 : 0.2;
    } else {
      if (occs.length === 1 && occs[0] === 'gym') return null;
      if (occs.length && !occs.includes(occ)) { if (strict) return null; s -= 0.7; }
    }
    // formalidad
    const f = it.formality || (P.SUB_DEFAULTS[it.sub] || {}).f || 3, ft = P.OCC[occ].f + (occ === 'gym' ? 0 : (q.dress || 0) * 0.4);
    const fd = Math.abs(f - ft);
    const fw = slot === 'acc' || slot === 'jewel' ? 0.15 : slot === 'bag' ? 0.3 : 0.45;
    if (strict && ((fd > 2.2 && fw > 0.2) || ((slot === 'bag' || slot === 'acc') && fd >= 1.9))) return null; // nada de gorra o riñonera para una salida
    s -= fd * fw;
    // clima
    const t = ctx.temp + (q.thermal || 0), tw = targetWarm(t), w = E.warmth(it);
    if (t < 17 && COLD_BAN.has(it.sub)) return null;
    if (t > 22 && HOT_BAN.has(it.sub)) { if (strict) return null; s -= 1; }
    if ((it.sub === 'bufanda' || it.sub === 'gorro') && t > 15) return null;
    if (ctx.rain && (it.sub === 'sandalias' || it.sub === 'ojotas' || it.sub === 'sobre')) s -= 0.8;
    if (ctx.rain && (it.sub === 'botas' || it.sub === 'botinetas' || it.sub === 'piloto')) { s += 0.35; notes.push('rain'); }
    if (slot === 'top') s -= w > tw ? (w - tw) * 0.55 : (tw - w) * 0.18;
    else if (slot === 'bottom') s -= Math.abs(w - tw) * 0.35;
    else if (slot === 'dress') s -= w > tw ? (w - tw) * 0.5 : (tw - w) * 0.45;
    if (strict && (slot === 'top' || slot === 'bottom' || slot === 'dress') && w - tw >= 2.6) return null;
    if (strict && (slot === 'bottom' || slot === 'dress') && tw - w >= 3) return null;
    if (slot === 'shoes' && it.seasons && it.seasons.length) s -= Math.max(0, Math.abs(w - tw) - 1) * 0.35;
    if (slot === 'shoes' && (it.sub === 'botinetas' || it.sub === 'botas') && !ctx.rain) {
      // botas con calor no: suave desde 20°, fuerte desde 26°
      if (t > 26) s -= 0.8; else if (t > 20) s -= (it.sub === 'botas' ? 0.5 : 0.3) * Math.min(1, (t - 20) / 4);
    }
    // frescura (para no repetir)
    const last = E.lastWornBefore(ctx.hist, it.id, ctx.date);
    const k = slot === 'shoes' || slot === 'bag' || slot === 'jewel' || slot === 'acc' ? 0.3 : slot === 'outer' ? 0.5 : 1;
    if (last) {
      const d = P.daysBetween(last, ctx.date);
      if (d <= 1) { s -= 1.3 * k; notes.push('recent'); }
      else if (d <= 3) s -= 0.75 * k;
      else if (d <= 6) s -= 0.3 * k;
      else if (d >= 30 && k === 1) { s += 0.25; notes.push('rescue:' + d); }
    } else if (k === 1 && ctx.hasHistory) { s += 0.25; notes.push('never'); }
    // preferencias aprendidas
    const pr = P.S.prefs;
    s += clamp(pr.item[it.id] || 0, -3, 3) * 0.45;
    if (pr.itemOcc) s += clamp(pr.itemOcc[it.id + '|' + occ] || 0, -3, 3) * 0.3;
    for (const c of it.colors || []) s += clamp(pr.color[c.n] || 0, -3, 3) * c.pct * 0.35;
    s += clamp(pr.pattern[it.pattern || 'liso'] || 0, -3, 3) * 0.15;
    if (it.fav) s += 0.35;
    // test de estilo (no se olvida con el tiempo; se edita en Ajustes)
    for (const c of it.colors || []) { if (q.love && q.love.includes(c.n)) s += 0.5 * c.pct; else if (q.avoid && q.avoid.includes(c.n)) s -= 0.9 * c.pct; }
    const pt = it.pattern || 'liso';
    if (pt !== 'liso') { if (q.patLove && q.patLove.includes(pt)) s += 0.25; else if (q.patAvoid && q.patAvoid.includes(pt)) s -= 0.6; }
    return {it, s, notes, slot};
  }
  E.itemScore = itemScore;
  // respuestas del test de estilo: {love, avoid, patLove, patAvoid, style, dress (-1..1), thermal (-3..3 °C)}
  E.quiz = () => (P.S.settings && P.S.settings.quiz) || {};

  // Compatibilidad entre dos colores con nombre
  const PAT_PH = {rayas:['Las rayas de','se llevan'], cuadros:['Los cuadros de','se llevan'], floral:['Las flores de','se llevan'], lunares:['Los lunares de','se llevan'],
    'animal print':['El animal print de','se lleva'], estampado:['El estampado de','se lleva'], brillos:['Los brillos de','se llevan']};
  const PASTEL = new Set(['celeste','rosa','lila','verde claro','crema','amarillo']);
  function pairCompat(a, b){
    if (a === b) return P.COLOR[a] && P.COLOR[a].neutral ? 0.45 : 0.5;
    const A = P.COLOR[a] || {}, B = P.COLOR[b] || {};
    const pair = [a, b].sort().join('|');
    if (pair === 'azul marino|negro') return 0.15;
    if (pair === 'marrón|negro') return 0.2;
    if (A.neutral && B.neutral) return 0.5;
    if (A.neutral || B.neutral) return 0.6;
    if (A.earthy && B.earthy) return 0.4;
    if (PASTEL.has(a) && PASTEL.has(b)) return 0.35;
    let dh = Math.abs(A.h - B.h); if (dh > 180) dh = 360 - dh;
    if (dh <= 35) return 0.45;
    if (dh <= 70) return -0.05;
    if (dh <= 100) return -0.3;
    if (dh <= 140) return (A.earthy || B.earthy) ? 0.15 : 0.02;
    return 0.35;
  }
  E.pairCompat = pairCompat;

  // Puntaje del outfit completo + razones
  E.scoreOutfit = function(parts, ctx){
    const pr = P.S.prefs, reasons = [];
    const items = parts.map(p => p.it);
    let s = parts.reduce((a, p) => a + p.s, 0) / parts.length;
    const clothes = parts.filter(p => ['top','bottom','dress','outer','shoes'].includes(p.slot));
    const cols = clothes.map(p => mainColor(p.it));
    let hs = 0, hn = 0;
    for (let i = 0; i < clothes.length; i++) for (let j = i + 1; j < clothes.length; j++) {
      const w = (clothes[i].slot === 'shoes' || clothes[j].slot === 'shoes') ? 0.6 : 1;
      hs += pairCompat(cols[i], cols[j]) * w; hn += w;
    }
    if (hn) s += (hs / hn) * 1.6;
    const chrom = [...new Set(cols.filter(c => !(P.COLOR[c] || {}).neutral))];
    const earthy = chrom.length >= 2 && chrom.every(c => P.COLOR[c].earthy);
    if (chrom.length === 0) { s += 0.3; reasons.push('Paleta neutra: ' + [...new Set(cols)].slice(0, 3).join(', ') + '. Siempre funciona'); }
    else if (chrom.length === 1) {
      const n = cols.filter(c => c === chrom[0]).length;
      if (n >= 2 && n === cols.length) { s += 0.4; reasons.push(`Total look ${chrom[0]}`); }
      else { s += 0.35; reasons.push(`Base neutra con un toque de ${chrom[0]}`); }
    } else if (chrom.length === 2) {
      const [a, b] = chrom, A = P.COLOR[a], B = P.COLOR[b];
      let dh = Math.abs(A.h - B.h); if (dh > 180) dh = 360 - dh;
      if (earthy) reasons.push(`Paleta tierra: ${a} y ${b}`);
      else if (PASTEL.has(a) && PASTEL.has(b)) reasons.push(`Pasteles que se llevan bien: ${a} y ${b}`);
      else if (dh <= 35) reasons.push(`${P.cap(a)} y ${b}: colores vecinos, combinan suave`);
      else if (dh > 140) reasons.push(`${P.cap(a)} y ${b}: complementarios, contraste con onda`);
      else s -= 0.15;
    } else { s -= 0.55 * (chrom.length - 2); }
    // coherencia de formalidad: un blazer con jogging o tacos con buzo no suelen ir
    const fOf = p => p.it.formality || (P.SUB_DEFAULTS[p.it.sub] || {}).f || 3;
    const fs = clothes.filter(p => p.slot !== 'shoes').map(fOf);
    if (fs.length >= 2) { const spread = Math.max(...fs) - Math.min(...fs); if (spread > 2) s -= (spread - 2) * 0.45; }
    const shP = parts.find(p => p.slot === 'shoes');
    if (shP && fs.length) { const fsh = fOf(shP), d = Math.max(Math.abs(fsh - Math.max(...fs)), Math.abs(fsh - Math.min(...fs))); if (d > 3) s -= (d - 3) * 0.4; }
    // joyas: un solo metal
    const jw = parts.filter(p => p.slot === 'jewel');
    if (jw.length >= 2) {
      const subs = new Set(jw.map(p => p.it.sub)), mets = new Set(jw.map(p => mainColor(p.it)));
      if (subs.size < jw.length) s -= 0.8; // dos collares no
      if (mets.size === 1) { s += 0.15; if ([...mets][0] === 'dorado' || [...mets][0] === 'plateado') reasons.push(`Joyas en ${[...mets][0]}, todo al tono`); }
      else if (mets.has('dorado') && mets.has('plateado')) s -= 0.4;
    }
    // estilo declarado en el test
    const st = E.quiz().style;
    if (st === 'neutro') s += chrom.length === 0 ? 0.3 : chrom.length === 1 ? 0 : -0.3;
    else if (st === 'toque') s += chrom.length === 1 ? 0.25 : chrom.length >= 3 ? -0.2 : 0;
    else if (st === 'color') s += chrom.length >= 2 ? 0.3 : chrom.length === 0 ? -0.25 : 0.05;
    else if (st === 'tierra') s += cols.filter(c => (P.COLOR[c] || {}).earthy || ['camel','marrón','beige','crema'].includes(c)).length >= 2 ? 0.3 : 0;
    else if (st === 'mono') { const u = new Set(cols).size; s += u <= 2 ? 0.3 : u >= 4 ? -0.2 : 0; }
    // estampados
    const pats = parts.filter(p => ['top','bottom','dress','outer'].includes(p.slot) && (p.it.pattern || 'liso') !== 'liso');
    if (pats.length === 1) { s += 0.15; const ph = PAT_PH[pats[0].it.pattern]; if (ph) reasons.push(`${ph[0]} ${art(pats[0].it)} ${ph[1]} toda la atención`); }
    else if (pats.length === 2) s -= pats.some(p => p.it.pattern === 'tejido' || p.it.pattern === 'brillos') ? 0.25 : 0.65;
    else if (pats.length > 2) s -= 1.2;
    // cartera al tono del calzado
    const bag = parts.find(p => p.slot === 'bag'), shoes = parts.find(p => p.slot === 'shoes');
    if (bag && shoes && mainColor(bag.it) === mainColor(shoes.it)) { s += 0.15; reasons.push('Cartera al tono del calzado'); }
    // cinturón: mismo tono de cuero que el calzado (marrón con negro no suele quedar bien)
    const belt = parts.find(p => p.slot === 'acc' && /cintur/.test(p.it.sub || ''));
    if (belt && shoes) {
      const bc = mainColor(belt.it), sc = mainColor(shoes.it), LEATHER = /^(negro|marrón|camel|suela|chocolate)$/;
      if (bc === sc) s += 0.08;
      else if (LEATHER.test(bc) && LEATHER.test(sc) && (bc === 'negro') !== (sc === 'negro')) s -= 0.3;
      if (bag) { const gc = mainColor(bag.it); if (LEATHER.test(bc) && LEATHER.test(gc) && (bc === 'negro') !== (gc === 'negro')) s -= 0.15; }
    }
    // aprendido: pares de prendas y de colores
    let learned = 0, ln = 0;
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      learned += clamp(pr.itemPair[pk(items[i].id, items[j].id)] || 0, -3, 3) * 0.5;
      const ca = mainColor(items[i]), cb = mainColor(items[j]);
      if (ca !== cb || true) learned += clamp(pr.colorPair[pk(ca, cb)] || 0, -3, 3) * 0.3;
      ln++;
    }
    const itemLearn = items.reduce((a, it) => a + clamp(pr.item[it.id] || 0, -3, 3), 0);
    if (ln) { learned = learned / Math.sqrt(ln); s += learned; }
    if (learned + itemLearn * 0.2 > 0.35) reasons.push('Se parece a combinaciones que te gustaron');
    // clima y frescura
    const outer = parts.find(p => p.slot === 'outer');
    // capas: con frío, la parte de arriba y el abrigo juntos tienen que alcanzar
    const te = ctx.temp + (E.quiz().thermal || 0);
    if (te < 13 && ctx.occ !== 'gym' && ctx.hasOuter !== false) {
      const core = parts.find(p => p.slot === 'top' || p.slot === 'dress');
      const need = te < 8 ? 7.4 : 6.4, have = (core ? E.warmth(core.it) : 3) + (outer ? E.warmth(outer.it) * 0.8 : 0);
      if (have < need) s -= Math.min(1.2, (need - have) * 0.35);
    }
    const swingy = ctx.swing >= 9 && ctx.minT != null && ctx.minT + (E.quiz().thermal || 0) < 15 && te >= 15;
    if (swingy) s += outer ? (E.warmth(outer.it) <= 3.4 ? 0.4 : 0.15) : -0.3;
    if (outer && swingy) reasons.push(`Arranca a ${Math.round(ctx.minT)}° y sube: ${art(outer.it)} para el rato fresco`);
    else if (outer && te < 17) reasons.push(`Con ${Math.round(ctx.temp)}°${ctx.night ? ' a la noche' : ''} suma ${art(outer.it)}`);
    else if (outer) reasons.push(`${P.cap(art(outer.it))} por si refresca`);
    if (parts.some(p => p.notes.includes('rain'))) reasons.push('Preparado para la lluvia');
    else if (ctx.rain) reasons.push('Hay pronóstico de lluvia: llevá paraguas');
    const rescue = parts.find(p => p.notes.some(n => n.startsWith('rescue')));
    const never = parts.find(p => p.notes.includes('never'));
    if (rescue) reasons.push(`Rescata ${art(rescue.it)}: hace ${rescue.notes.find(n => n.startsWith('rescue')).split(':')[1]} días que no lo usás`);
    else if (never) reasons.push(`Estrena ${art(never.it)} en el calendario`);
    const boca = items.find(it => it.boca);
    if (boca) reasons.unshift(`Con ${art(boca)} de Boca. Aguante`);
    return {score: s, learned: learned + itemLearn * 0.2, reasons: reasons.slice(0, 4)};
  };
  function art(it){ return `tu ${it.sub || P.CAT[it.cat].one.toLowerCase()}`; }
  E.art = art;
  const pk = (a, b) => a < b ? a + '|' + b : b + '|' + a;
  E.pk = pk;

  // Plantillas y slots
  function plan(ctx, pools, rnd){
    const slots = [];
    const canDress = pools.dress.length && ctx.occ !== 'gym';
    const canTB = pools.top.length && pools.bottom.length;
    if (!canDress && !canTB) return null;
    let dressP = canDress ? (canTB ? (ctx.occ === 'evento' ? 0.55 : ctx.temp >= 22 ? 0.35 : 0.2) : 1) : 0;
    if (ctx.mustSlot === 'dress') dressP = 1; else if (ctx.mustSlot === 'top' || ctx.mustSlot === 'bottom') dressP = 0;
    if (rnd() < dressP) slots.push('dress'); else slots.push('top', 'bottom');
    if (pools.shoes.length) slots.push('shoes');
    const t = ctx.temp + (E.quiz().thermal || 0);
    if (pools.outer.length) {
      if (t < 16) slots.push('outer');
      else if (ctx.swing >= 9 && ctx.minT != null && ctx.minT + (E.quiz().thermal || 0) < 16 && rnd() < 0.85) slots.push('outer');
      else if (t < 21 && rnd() < 0.55) slots.push('outer');
      else if ((ctx.occ === 'trabajo' || ctx.occ === 'evento') && t < 27 && rnd() < 0.3) slots.push('outer');
    }
    if (pools.bag.length && ctx.occ !== 'gym' && rnd() < 0.85) slots.push('bag');
    if (pools.acc.length && rnd() < (t < 12 ? 0.6 : 0.35)) slots.push('acc');
    if (pools.jewel.length && ctx.occ !== 'gym' && rnd() < 0.6) {
      slots.push('jewel');
      // para salir: a veces dos joyas (aros + collar), del mismo metal
      if ((ctx.occ === 'salida' || ctx.occ === 'evento') && pools.jewel.length >= 2 && rnd() < 0.45) slots.push('jewel');
    }
    if (ctx.mustSlot && !slots.includes(ctx.mustSlot)) slots.push(ctx.mustSlot);
    // como mucho 6 piezas: se suelta primero el accesorio, después la joya
    const cap = slots.filter(x => x === 'jewel').length > 1 ? 7 : 6;
    while (slots.length > cap) { const i = slots.lastIndexOf(slots.includes('acc') && ctx.mustSlot !== 'acc' ? 'acc' : 'jewel'); if (i < 0) break; slots.splice(i, 1); }
    return slots;
  }
  function outerFit(p, t){
    const w = E.warmth(p.it), tw = t < 8 ? 5 : t < 12 ? 4.2 : t < 16 ? 3.2 : t < 21 ? 2.4 : 2;
    return p.s - Math.abs(w - tw) * 0.5;
  }

  E.context = function(o){
    const hist = E.history();
    return Object.assign({occ:'diario', temp:20, rain:false, date:P.today(), hist, hasHistory: P.S.logs.length >= 3}, o, {hist, hasHistory: P.S.logs.length >= 3});
  };
  E.pools = function(ctx){
    const pools = {top:[], bottom:[], dress:[], outer:[], shoes:[], bag:[], acc:[], jewel:[]};
    for (const it of P.S.items) {
      const slot = (P.CAT[it.cat] || {}).slot; if (!slot) continue;
      const r = itemScore(it, ctx, true); if (r) pools[slot].push(r);
    }
    // si un slot quedó vacío en modo estricto, se completa en modo flexible
    for (const k in pools) if (!pools[k].length) for (const it of P.S.items) {
      if ((P.CAT[it.cat] || {}).slot !== k) continue;
      const r = itemScore(it, ctx, false); if (r) pools[k].push(r);
    }
    if (ctx.must) {
      const it = P.S.items.find(x => x.id === ctx.must);
      if (it) { const sl = P.CAT[it.cat].slot; ctx.mustSlot = sl; pools[sl] = [itemScore(it, ctx, false) || {it, s:0, notes:[], slot:sl}]; }
    }
    ctx.hasOuter = pools.outer.length > 0;
    for (const k in pools) if (k === 'outer') pools[k].forEach(p => p.s = outerFit(p, ctx.temp + (E.quiz().thermal || 0)));
    return pools;
  };

  function rng(seed){ let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function pickW(list, rnd, temp, exclude){
    const L = exclude ? list.filter(p => !exclude.has(p.it.id)) : list;
    if (!L.length) return null;
    const m = Math.max(...L.map(p => p.s));
    const w = L.map(p => Math.exp((p.s - m) / temp));
    let r = rnd() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < L.length; i++) { r -= w[i]; if (r <= 0) return L[i]; }
    return L[L.length - 1];
  }

  // Genera n outfits diversos
  E.generate = function(o, n = 6, seed){
    const ctx = E.context(o);
    const pools = E.pools(ctx);
    const rnd = rng(seed || Date.now());
    const seen = new Map();
    const block = new Set([...(o.exclude || []), ...P.S.outfits.filter(x => x.vote < 0).map(x => x.key)]);
    // el mismo look exacto usado hace menos de 2 semanas baja bastante
    const recentKeys = new Set(P.S.logs.filter(l => l.date < ctx.date && P.daysBetween(l.date, ctx.date) <= 14).map(l => l.ids.slice().sort().join(',')));
    for (let k = 0; k < 420; k++) {
      const slots = plan(ctx, pools, rnd); if (!slots) break;
      const parts = [];
      const got = new Set();
      for (const sl of slots) { const p = pickW(pools[sl], rnd, 0.55, got); if (p) { parts.push(p); got.add(p.it.id); } }
      if (!parts.some(p => p.slot === 'top' || p.slot === 'dress')) continue;
      const key = parts.map(p => p.it.id).sort().join(',');
      if (seen.has(key) || block.has(key)) continue;
      const sc = E.scoreOutfit(parts, ctx);
      if (recentKeys.has(key)) sc.score -= 0.8;
      seen.set(key, {key, parts, ...sc});
    }
    const all = [...seen.values()].sort((a, b) => b.score - a.score);
    // selección con diversidad: penaliza repetir prendas principales
    const out = [], used = new Map();
    const explore = (P.S.prefs.events || 0) >= 10 && n >= 4;
    while (out.length < (explore ? n - 1 : n) && all.length) {
      let bi = 0, bv = -1e9;
      for (let i = 0; i < Math.min(all.length, 160); i++) {
        const c = all[i];
        let pen = 0;
        for (const p of c.parts) pen += (used.get(p.it.id) || 0) * (['top','bottom','dress'].includes(p.slot) ? 0.9 : 0.25);
        if (c.score - pen > bv) { bv = c.score - pen; bi = i; }
      }
      const c = all.splice(bi, 1)[0];
      out.push(c);
      for (const p of c.parts) used.set(p.it.id, (used.get(p.it.id) || 0) + 1);
    }
    if (explore && all.length) {
      // una idea para variar: buena armonía, poco parecida a lo que ya aprendió y sin repetir prendas
      let best = null, bv = -1e9;
      for (const c of all.slice(0, 250)) {
        const overlap = c.parts.filter(p => used.has(p.it.id) && ['top','bottom','dress'].includes(p.slot)).length;
        const v = c.score - c.learned * 1.5 - overlap * 1.2;
        if (v > bv) { bv = v; best = c; }
      }
      if (best) { best.reasons = ['Una idea distinta, para variar', ...best.reasons.filter(r => !r.startsWith('Se parece'))].slice(0, 4); out.push(best); }
    }
    return out.map(c => finalize(c, ctx));
  };
  function finalize(c, ctx){
    const order = ['outer','top','dress','bottom','shoes','bag','acc','jewel'];
    c.parts.sort((a, b) => order.indexOf(a.slot) - order.indexOf(b.slot));
    return {key:c.key, ids:c.parts.map(p => p.it.id), slots:c.parts.map(p => p.slot), score:c.score,
      pct: Math.round(100 / (1 + Math.exp(-(c.score - 0.1) * 1.6))), reasons:c.reasons, ctx:{occ:ctx.occ, temp:ctx.temp, rain:ctx.rain, night:ctx.night, date:ctx.date, swing:ctx.swing, minT:ctx.minT}, vote:0, saved:false};
  }

  // Cambia una prenda del outfit por la mejor alternativa no vista
  E.swap = function(outfit, idx, tried){
    const ctx = E.context(outfit.ctx);
    const pools = E.pools(ctx);
    const slot = outfit.slots[idx];
    const cur = outfit.ids.map(id => P.S.items.find(x => x.id === id));
    if (cur.some(x => !x)) return null;
    const parts = cur.map((it, i) => itemScore(it, ctx, false) || {it, s:0, notes:[], slot:outfit.slots[i]});
    let best = null;
    for (const cand of pools[slot] || []) {
      if (tried.has(cand.it.id) || outfit.ids.includes(cand.it.id)) continue;
      const trial = parts.slice(); trial[idx] = cand;
      const sc = E.scoreOutfit(trial, ctx);
      if (!best || sc.score > best.sc.score) best = {cand, sc, trial};
    }
    if (!best) return null;
    return finalize({key: best.trial.map(p => p.it.id).sort().join(','), parts: best.trial, ...best.sc}, ctx);
  };
  // Re-evalúa un outfit armado a mano
  E.evaluate = function(ids, o){
    const ctx = E.context(o);
    const parts = ids.map(id => P.S.items.find(x => x.id === id)).filter(Boolean).map(it => itemScore(it, ctx, false) || {it, s:0, notes:[], slot:P.CAT[it.cat].slot});
    if (!parts.length) return null;
    return finalize({key: ids.slice().sort().join(','), parts, ...E.scoreOutfit(parts, ctx)}, ctx);
  };

  // Cambiar una prenda es una señal suave: esa prenda no iba con el resto
  E.learnSwap = function(removedId, otherIds){
    const pr = P.S.prefs;
    for (const id of otherIds) { const k = pk(removedId, id); pr.itemPair[k] = clamp((pr.itemPair[k] || 0) - 0.1, -3, 3); }
    return P.savePrefs();
  };
  // Aprendizaje: v positivo = le gustó
  E.learnOcc = function(ids, occ, v){
    if (!occ) return;
    const pr = P.S.prefs; pr.itemOcc = pr.itemOcc || {};
    for (const id of ids) { const k = id + '|' + occ; pr.itemOcc[k] = clamp((pr.itemOcc[k] || 0) + 0.3 * v, -3, 3); if (Math.abs(pr.itemOcc[k]) < 1e-3) delete pr.itemOcc[k]; }
  };
  E.learn = function(ids, v, occ){
    const pr = P.S.prefs, items = ids.map(id => P.S.items.find(x => x.id === id)).filter(Boolean);
    E.learnOcc(ids, occ, v);
    // olvido suave: los gustos de color/estampado viejos pierden peso de a poco, así la app sigue cambios de estilo
    if (v !== 0) for (const o of [pr.color, pr.colorPair, pr.pattern]) for (const k in o) { o[k] *= 0.993; if (Math.abs(o[k]) < 1e-3) delete o[k]; }
    const lr = 0.35, add = (o, k, d) => { o[k] = clamp((o[k] || 0) + d, -3, 3); if (Math.abs(o[k]) < 1e-3) delete o[k]; };
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      add(pr.item, it.id, lr * v * (v > 0 ? 0.4 : 0.2));
      add(pr.color, mainColor(it), lr * v * 0.25);
      add(pr.pattern, it.pattern || 'liso', lr * v * 0.15);
      for (let j = i + 1; j < items.length; j++) {
        add(pr.itemPair, pk(it.id, items[j].id), lr * v);
        const a = mainColor(it), b = mainColor(items[j]);
        add(pr.colorPair, pk(a, b), lr * v * 0.6);
      }
    }
    pr.events = (pr.events || 0) + 1;
    return P.savePrefs();
  };
})();
