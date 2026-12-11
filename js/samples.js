// Prendas de ejemplo dibujadas en canvas, para probar la app antes de cargar fotos reales.
(function(){
  const A = P.A;
  const S = [
    ['remeras','remera','blanco','liso',[],2],['remeras','remera','negro','liso',[],2],['remeras','musculosa','rosa','liso',['verano'],2],
    ['remeras','sweater','beige','tejido',['invierno'],3],['remeras','buzo','gris','liso',['invierno','media'],2],
    ['camisas','camisa','celeste','liso',[],3],['camisas','blusa','blanco','floral',['verano','media'],3],['camisas','camisa','blanco','rayas',[],3],
    ['pantalones','jean','jean','liso',[],2],['pantalones','pantalón de vestir','negro','liso',[],4],['pantalones','jogging','gris','liso',[],1,['gym','diario']],
    ['pantalones','calza','negro','liso',[],1,['gym']],['pantalones','short','jean','liso',['verano'],2],
    ['polleras','pollera midi','verde oliva','liso',[],3],['polleras','pollera mini','negro','liso',[],3],
    ['vestidos','vestido midi','bordó','liso',['media','invierno'],4],['vestidos','vestido corto','amarillo','floral',['verano'],3],
    ['abrigos','tapado','camel','liso',['invierno'],4],['abrigos','campera de jean','jean','liso',['media'],2],['abrigos','blazer','negro','liso',[],4],
    ['abrigos','campera de cuero','negro','liso',['media','invierno'],3],
    ['calzado','zapatillas','blanco','liso',[],2],['calzado','botinetas','negro','liso',['media','invierno'],3],['calzado','sandalias','camel','liso',['verano'],3],
    ['calzado','tacos','rojo','liso',[],5],
    ['carteras','cartera','negro','liso',[],3],['carteras','tote','beige','liso',[],2],
    ['accesorios','cinturón','marrón','liso',[],3],['accesorios','bufanda','gris','tejido',['invierno'],2],
    ['joyas','collar','dorado','liso',[],3],['joyas','aros','plateado','liso',[],3],['joyas','aros','dorado','liso',[],3]
  ];
  function shade(hex, k){ const [r,g,b] = P.hex2rgb(hex).map(v => Math.max(0, Math.min(255, Math.round(v + k)))); return P.rgb2hex(r,g,b); }
  function shapes(x, sub, cat){
    const p = new Path2D();
    const poly = pts => { p.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) p.lineTo(pts[i], pts[i+1]); p.closePath(); };
    if (cat === 'remeras' || cat === 'camisas') {
      const long = ['sweater','buzo','polera','camisa','blusa'].includes(sub);
      if (sub === 'musculosa') poly([110,70,130,70,150,95,170,70,190,70,200,140,210,330,90,330,100,140]);
      else if (long) poly([115,70,150,88,185,70,245,100,275,300,245,308,215,170,215,330,85,330,85,170,55,308,25,300,55,100]);
      else poly([115,70,150,88,185,70,250,105,232,160,208,145,212,330,88,330,92,145,68,160,50,105]);
    } else if (cat === 'pantalones') {
      if (sub === 'short') poly([90,90,210,90,225,220,160,220,150,150,140,220,75,220]);
      else poly([95,60,205,60,215,350,165,350,150,140,135,350,85,350]);
    } else if (cat === 'polleras') {
      sub === 'pollera mini' ? poly([105,100,195,100,225,250,75,250]) : poly([110,70,190,70,240,330,60,330]);
    } else if (cat === 'vestidos') {
      sub === 'vestido corto' ? poly([120,50,135,50,150,70,165,50,180,50,185,140,235,290,65,290,115,140]) : poly([120,40,135,40,150,60,165,40,180,40,185,140,240,355,60,355,115,140]);
    } else if (cat === 'abrigos') {
      const len = sub === 'tapado' ? 360 : sub === 'blazer' ? 300 : 270;
      poly([110,55,150,75,190,55,248,90,280,len - 20,250,len - 12,222,170,222,len,78,len,78,170,50,len - 12,20,len - 20,52,90]);
    } else if (cat === 'calzado') {
      if (sub === 'botinetas' || sub === 'botas') { poly([60,140,110,140,112,250,150,265,150,290,60,290]); poly([170,130,220,130,222,240,260,255,260,280,170,280]); }
      else if (sub === 'tacos') { poly([50,250,90,200,150,250,150,265,140,265,135,300,128,300,125,265,50,265]); poly([160,240,200,190,260,240,260,255,250,255,245,290,238,290,235,255,160,255]); }
      else { p.roundRect(45, 215, 110, 55, 22); p.roundRect(160, 200, 110, 55, 22); }
    } else if (cat === 'carteras') {
      p.roundRect(70, 150, 160, 140, 18);
      p.moveTo(105, 155); p.arc(150, 155, 45, Math.PI, 0); p.lineTo(185, 155); p.arc(150, 155, 37, 0, Math.PI, true); p.closePath();
    } else if (cat === 'accesorios') {
      if (sub === 'bufanda') { p.roundRect(110, 40, 70, 320, 20); }
      else { p.roundRect(30, 180, 240, 34, 8); }
    } else {
      if (sub === 'aros') { p.arc(110, 200, 34, 0, Math.PI * 2); p.moveTo(224, 200); p.arc(190, 200, 34, 0, Math.PI * 2); }
      else { for (let i = 0; i <= 16; i++) { const a = Math.PI * (0.15 + 0.7 * i / 16); p.moveTo(150 + Math.cos(a) * 95 + 7, 120 + Math.sin(a) * 95); p.arc(150 + Math.cos(a) * 95, 120 + Math.sin(a) * 95, 7, 0, Math.PI * 2); } p.moveTo(165, 240); p.arc(150, 240, 15, 0, Math.PI * 2); }
    }
    return p;
  }
  function drawItem(cat, sub, color, pattern){
    const c = document.createElement('canvas'); c.width = 300; c.height = 400;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, '#efebe7'); g.addColorStop(1, '#e2ddd8');
    x.fillStyle = g; x.fillRect(0, 0, 300, 400);
    const hex = P.COLOR[color].hex;
    const sh = shapes(x, sub, cat);
    x.save(); x.shadowColor = 'rgba(0,0,0,.18)'; x.shadowBlur = 14; x.shadowOffsetY = 6;
    x.fillStyle = hex; x.fill(sh, 'evenodd'); x.restore();
    x.save(); x.clip(sh, 'evenodd');
    if (pattern === 'rayas') { x.fillStyle = '#2456b8'; for (let y = 0; y < 400; y += 22) x.fillRect(0, y, 300, 7); }
    if (pattern === 'floral') { const fc = color === 'amarillo' ? '#c7222d' : '#f2a9c0'; for (let i = 0; i < 40; i++) { const fx = (i * 73) % 300, fy = (i * 131) % 400; x.fillStyle = fc; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(fx + Math.cos(k * 1.256) * 6, fy + Math.sin(k * 1.256) * 6, 5, 0, 7); x.fill(); } x.fillStyle = '#f1d03c'; x.beginPath(); x.arc(fx, fy, 3, 0, 7); x.fill(); } }
    if (pattern === 'tejido') { x.strokeStyle = shade(hex, -25); x.lineWidth = 2; for (let xx = 0; xx < 300; xx += 14) { x.beginPath(); for (let y = 0; y < 400; y += 10) x.lineTo(xx + (y / 10 % 2 ? 4 : -4), y); x.stroke(); } }
    const lg = x.createLinearGradient(0, 0, 300, 400); lg.addColorStop(0, 'rgba(255,255,255,.18)'); lg.addColorStop(.6, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(0,0,0,.14)');
    x.fillStyle = lg; x.fillRect(0, 0, 300, 400);
    x.restore();
    if (cat === 'abrigos' || cat === 'camisas') { x.strokeStyle = shade(hex, -40); x.lineWidth = 2; x.beginPath(); x.moveTo(150, 85); x.lineTo(150, 330); x.stroke(); }
    if (sub === 'cinturón') { x.strokeStyle = '#c8a44c'; x.lineWidth = 5; x.strokeRect(130, 172, 36, 50); }
    return c;
  }
  const toBlob = (c, q) => new Promise(r => c.toBlob(r, 'image/jpeg', q));
  A.loadSamples = async function(){
    P.U.toast('Creando prendas de ejemplo…', 20000);
    const t0 = Date.now();
    for (let i = 0; i < S.length; i++) {
      const [cat, sub, color, pattern, seasons, f, occ] = S[i];
      const c = drawItem(cat, sub, color, pattern);
      const full = await toBlob(c, 0.85);
      const it = {id: P.uid(), created: t0 - i * 1000, cat, sub, colors: [{n: color, hex: P.COLOR[color].hex, pct: 1}], pattern, seasons: seasons.slice(), occasions: (occ || []).slice(),
        formality: f, fav: false, notes: 'ejemplo', needsReview: false, archived: false, sample: true};
      if (pattern === 'floral') it.colors.push({n: color === 'amarillo' ? 'rojo' : 'rosa', hex: color === 'amarillo' ? '#c7222d' : '#f2a9c0', pct: 0.2});
      if (pattern === 'rayas') it.colors.push({n: 'azul', hex: '#2456b8', pct: 0.3});
      await P.savePhoto(it.id, full, full);
      P.S.items.push(it); await P.saveItem(it);
    }
    P.S.items.sort((a, b) => b.created - a.created);
    A.hoy.list = null;
    P.U.toast(`${S.length} prendas de ejemplo listas. Las podés borrar desde Ajustes`, 3500);
  };
  A.removeSamples = async function(){
    const ids = P.S.items.filter(i => i.sample).map(i => i.id);
    for (const id of ids) { await P.DB.del('items', id); await P.delPhoto(id); }
    P.S.items = P.S.items.filter(i => !i.sample);
    A.hoy.list = null;
    return ids.length;
  };
  P.drawSample = drawItem;
})();
