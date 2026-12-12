// Prendas de ejemplo dibujadas en canvas, para probar la app antes de cargar fotos reales.
// Cubren muchos estilos: básico, oficina, romántico, boho, rockero, deportivo, urbano, preppy, fiesta y algo bostero.
(function(){
  const A = P.A;
  // [categoría, tipo, color, estampado, temporadas, formalidad, ocasiones, color del estampado, extras]
  const V = ['verano'], M = ['media'], I = ['invierno'], VM = ['verano','media'], MI = ['media','invierno'];
  const S = [
    // básicos
    ['remeras','remera','blanco','liso',[],2],['remeras','remera','negro','liso',[],2],['remeras','remera','gris','liso',[],2],
    ['remeras','remera','beige','liso',[],2],['remeras','musculosa','blanco','liso',V,2],['remeras','musculosa','rosa','liso',V,2],
    ['remeras','top','negro','liso',V,2],['remeras','body','negro','liso',[],3],['remeras','polera','negro','liso',I,3],
    ['remeras','polera','crema','liso',MI,3],['remeras','sweater','beige','tejido',I,3],['remeras','sweater','gris','tejido',I,3],
    ['remeras','sweater','bordó','tejido',I,3],['remeras','buzo','gris','liso',MI,2],['remeras','buzo','azul marino','liso',MI,1],
    // urbano y rockero
    ['remeras','remera','blanco','estampado',[],1,null,'negro'],['remeras','remera','negro','estampado',[],1,null,'blanco'],
    ['remeras','remera','camel','animal print',[],3,null,'negro'],['remeras','top','plateado','brillos',VM,4,['salida','evento']],
    ['remeras','remera','blanco','rayas',[],2,null,'azul marino'],
    // Boca
    ['remeras','remera','azul','rayas',[],1,['diario','salida'],'amarillo',{boca:true, band:true}],
    // pilates
    ['remeras','top','negro','liso',V,1,['gym']],['remeras','musculosa','gris','liso',V,1,['gym']],['remeras','top','lila','liso',V,1,['gym']],
    // camisas y blusas
    ['camisas','camisa','blanco','liso',[],3],['camisas','camisa','celeste','liso',[],3],['camisas','camisa','celeste','rayas',[],3,null,'blanco'],
    ['camisas','camisa de jean','jean','liso',[],2],['camisas','camisa','rojo','cuadros',MI,2,null,'negro'],
    ['camisas','blusa','blanco','floral',VM,3,null,'rosa'],['camisas','blusa','negro','liso',[],4],['camisas','blusa','rosa','liso',VM,3],
    ['camisas','blusa','blanco','lunares',VM,3,null,'negro'],['camisas','blusa','verde salvia','liso',VM,3],['camisas','blusa','fucsia','liso',V,4],
    // pantalones
    ['pantalones','jean','jean','liso',[],2],['pantalones','jean','negro','liso',[],2],['pantalones','jean','celeste','liso',VM,2],
    ['pantalones','pantalón de vestir','negro','liso',[],4],['pantalones','pantalón de vestir','beige','liso',[],4],
    ['pantalones','pantalón de vestir','gris','cuadros',MI,4,null,'negro'],['pantalones','palazzo','crema','liso',VM,4],
    ['pantalones','palazzo','negro','liso',[],4],['pantalones','cargo','verde oliva','liso',[],1],['pantalones','cargo','beige','liso',[],1],
    ['pantalones','jogging','gris','liso',MI,1,['gym','diario']],['pantalones','calza','negro','liso',[],1,['gym']],
    ['pantalones','calza','bordó','liso',[],1,['gym']],['pantalones','short','jean','liso',V,2],['pantalones','short','blanco','liso',V,2],
    // polleras
    ['polleras','pollera midi','verde oliva','liso',[],3],['polleras','pollera midi','negro','brillos',[],5,['salida','evento']],
    ['polleras','pollera midi','camel','animal print',[],3,null,'negro'],['polleras','pollera mini','negro','liso',[],3],
    ['polleras','pollera mini','gris','cuadros',MI,3,null,'bordó'],['polleras','pollera larga','terracota','estampado',VM,3,null,'mostaza'],
    ['polleras','pollera larga','blanco','liso',V,3],['polleras','pollera de jean','jean','liso',[],2],['polleras','short pollera','rosa','liso',V,2],
    // vestidos
    ['vestidos','vestido midi','bordó','liso',MI,4],['vestidos','vestido corto','amarillo','floral',V,3,null,'rojo'],
    ['vestidos','vestido largo','azul marino','liso',[],5,['evento','salida']],['vestidos','vestido largo','verde salvia','floral',VM,3,null,'blanco'],
    ['vestidos','vestido corto','negro','liso',[],4],['vestidos','vestido corto','rojo','liso',VM,4,['salida','evento']],
    ['vestidos','vestido midi','blanco','lunares',VM,3,null,'negro'],['vestidos','vestido corto','plateado','brillos',[],5,['evento','salida']],
    ['vestidos','vestido midi','azul','liso',VM,4],['vestidos','enterito','jean','liso',VM,2],['vestidos','mono','negro','liso',[],4],
    // abrigos
    ['abrigos','tapado','camel','liso',I,4],['abrigos','tapado','negro','liso',I,4],['abrigos','tapado','gris','cuadros',I,4,null,'negro'],
    ['abrigos','campera de jean','jean','liso',M,2],['abrigos','blazer','negro','liso',[],4],['abrigos','blazer','beige','liso',[],4],
    ['abrigos','blazer','gris','cuadros',MI,4,null,'negro'],['abrigos','campera de cuero','negro','liso',MI,3],
    ['abrigos','cardigan','beige','tejido',M,3],['abrigos','cardigan','lila','tejido',M,2],['abrigos','piloto','beige','liso',M,3],
    ['abrigos','campera inflable','negro','liso',I,1],['abrigos','campera inflable','azul marino','liso',I,1],
    ['abrigos','chaleco','crema','tejido',MI,2],['abrigos','campera','verde salvia','liso',M,2],
    // calzado
    ['calzado','zapatillas','blanco','liso',[],2],['calzado','zapatillas','negro','liso',[],1],['calzado','botinetas','negro','liso',MI,3],
    ['calzado','botas','marrón','liso',I,3],['calzado','botas','negro','liso',I,4],['calzado','sandalias','camel','liso',V,3],
    ['calzado','sandalias','negro','liso',V,4],['calzado','tacos','rojo','liso',[],5],['calzado','tacos','negro','liso',[],5],
    ['calzado','chatitas','negro','liso',[],3],['calzado','chatitas','beige','liso',VM,3],['calzado','mocasines','marrón','liso',MI,3],
    ['calzado','ojotas','negro','liso',V,1],
    // carteras
    ['carteras','cartera','negro','liso',[],3],['carteras','cartera','camel','liso',[],3],['carteras','tote','beige','liso',[],2],
    ['carteras','mochila','negro','liso',[],1],['carteras','bandolera','marrón','liso',[],2],['carteras','sobre','plateado','brillos',[],5,['salida','evento']],
    ['carteras','sobre','negro','liso',[],5],['carteras','riñonera','negro','liso',[],1],
    // accesorios
    ['accesorios','cinturón','marrón','liso',[],3],['accesorios','cinturón','negro','liso',[],3],['accesorios','bufanda','gris','tejido',I,2],
    ['accesorios','bufanda','bordó','cuadros',I,2,null,'negro'],['accesorios','pañuelo','celeste','estampado',VM,3,null,'blanco'],
    ['accesorios','gorro','crema','tejido',I,1],['accesorios','gorra','azul marino','liso',VM,1],['accesorios','anteojos de sol','negro','liso',VM,2],
    // joyas
    ['joyas','collar','dorado','liso',[],3],['joyas','collar','plateado','liso',[],3],['joyas','aros','plateado','liso',[],3],
    ['joyas','aros','dorado','liso',[],3],['joyas','pulsera','dorado','liso',[],3],['joyas','anillo','plateado','liso',[],3],
    ['joyas','reloj','plateado','liso',[],3]
  ];
  function shade(hex, k){ const [r,g,b] = P.hex2rgb(hex).map(v => Math.max(0, Math.min(255, Math.round(v + k)))); return P.rgb2hex(r,g,b); }
  function shapes(sub, cat){
    const p = new Path2D();
    const poly = pts => { p.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) p.lineTo(pts[i], pts[i+1]); p.closePath(); };
    const ring = (cx, cy, r1, r2) => { p.moveTo(cx + r1, cy); p.arc(cx, cy, r1, 0, Math.PI * 2); p.moveTo(cx + r2, cy); p.arc(cx, cy, r2, 0, Math.PI * 2, true); };
    if (cat === 'remeras' || cat === 'camisas') {
      const long = ['sweater','buzo','polera','camisa','blusa','camisa de jean'].includes(sub);
      if (sub === 'musculosa') poly([110,70,130,70,150,95,170,70,190,70,200,140,210,330,90,330,100,140]);
      else if (sub === 'top') poly([108,100,128,100,150,118,172,100,192,100,205,150,208,230,92,230,95,150]);
      else if (sub === 'body') poly([110,60,130,60,150,85,170,60,190,60,200,140,205,270,170,320,130,320,95,270,100,140]);
      else if (long) { poly([115,70,150,88,185,70,245,100,275,300,245,308,215,170,215,330,85,330,85,170,55,308,25,300,55,100]); if (sub === 'polera') p.roundRect(122, 40, 56, 42, 10); }
      else poly([115,70,150,88,185,70,250,105,232,160,208,145,212,330,88,330,92,145,68,160,50,105]);
    } else if (cat === 'pantalones') {
      if (sub === 'short') poly([90,90,210,90,225,220,160,220,150,150,140,220,75,220]);
      else if (sub === 'palazzo') poly([100,60,200,60,250,355,160,355,150,150,140,355,50,355]);
      else if (sub === 'cargo') poly([90,60,210,60,228,350,165,350,150,140,135,350,72,350]);
      else if (sub === 'calza') poly([100,60,200,60,198,350,162,350,150,140,138,350,102,350]);
      else poly([95,60,205,60,215,350,165,350,150,140,135,350,85,350]);
    } else if (cat === 'polleras') {
      if (sub === 'pollera mini' || sub === 'pollera de jean') poly([105,100,195,100,225,250,75,250]);
      else if (sub === 'short pollera') poly([100,100,200,100,222,235,78,235]);
      else if (sub === 'pollera larga') poly([115,45,185,45,240,375,60,375]);
      else poly([110,70,190,70,240,330,60,330]);
    } else if (cat === 'vestidos') {
      if (sub === 'vestido corto') poly([120,50,135,50,150,70,165,50,180,50,185,140,235,290,65,290,115,140]);
      else if (sub === 'vestido largo') poly([120,25,135,25,150,45,165,25,180,25,185,130,245,385,55,385,115,130]);
      else if (sub === 'enterito') poly([112,40,124,40,128,110,172,110,176,40,188,40,195,170,215,360,165,360,150,220,135,360,85,360,105,170]);
      else if (sub === 'mono') poly([115,40,135,40,150,62,165,40,185,40,192,160,240,360,160,360,150,215,140,360,60,360,108,160]);
      else poly([120,40,135,40,150,60,165,40,180,40,185,140,240,355,60,355,115,140]);
    } else if (cat === 'abrigos') {
      if (sub === 'chaleco') poly([110,60,150,82,190,60,218,90,222,280,78,280,82,90]);
      else {
        const len = sub === 'tapado' || sub === 'piloto' ? 360 : sub === 'blazer' || sub === 'cardigan' ? 300 : 270;
        poly([110,55,150,75,190,55,248,90,280,len - 20,250,len - 12,222,170,222,len,78,len,78,170,50,len - 12,20,len - 20,52,90]);
      }
    } else if (cat === 'calzado') {
      if (sub === 'botas') { poly([62,40,110,40,112,250,150,265,150,290,60,290]); poly([172,30,220,30,222,240,260,255,260,280,170,280]); }
      else if (sub === 'botinetas') { poly([60,140,110,140,112,250,150,265,150,290,60,290]); poly([170,130,220,130,222,240,260,255,260,280,170,280]); }
      else if (sub === 'tacos') { poly([50,250,90,200,150,250,150,265,140,265,135,300,128,300,125,265,50,265]); poly([160,240,200,190,260,240,260,255,250,255,245,290,238,290,235,255,160,255]); }
      else if (sub === 'chatitas') { p.roundRect(45, 235, 110, 34, 17); p.roundRect(160, 220, 110, 34, 17); }
      else if (sub === 'mocasines') { p.roundRect(45, 225, 110, 44, 20); p.roundRect(160, 210, 110, 44, 20); }
      else if (sub === 'ojotas') { p.ellipse(100, 220, 38, 95, 0, 0, Math.PI * 2); p.ellipse(205, 215, 38, 95, 0, 0, Math.PI * 2); }
      else { p.roundRect(45, 215, 110, 55, 22); p.roundRect(160, 200, 110, 55, 22); }
    } else if (cat === 'carteras') {
      if (sub === 'mochila') { p.roundRect(80, 110, 140, 210, 42); p.moveTo(120, 115); p.arc(150, 115, 30, Math.PI, 0); p.lineTo(172, 115); p.arc(150, 115, 22, 0, Math.PI, true); p.closePath(); }
      else if (sub === 'bandolera') p.roundRect(85, 210, 130, 95, 14);
      else if (sub === 'sobre') p.roundRect(55, 190, 190, 95, 10);
      else if (sub === 'riñonera') p.roundRect(60, 200, 180, 72, 36);
      else if (sub === 'tote') { p.roundRect(60, 160, 180, 170, 8); p.moveTo(95, 165); p.arc(150, 165, 55, Math.PI, 0); p.lineTo(197, 165); p.arc(150, 165, 47, 0, Math.PI, true); p.closePath(); }
      else { p.roundRect(70, 150, 160, 140, 18); p.moveTo(105, 155); p.arc(150, 155, 45, Math.PI, 0); p.lineTo(185, 155); p.arc(150, 155, 37, 0, Math.PI, true); p.closePath(); }
    } else if (cat === 'accesorios') {
      if (sub === 'bufanda') p.roundRect(110, 40, 70, 320, 20);
      else if (sub === 'pañuelo') poly([150,80,270,200,150,320,30,200]);
      else if (sub === 'gorro') { p.moveTo(70, 250); p.arc(150, 250, 80, Math.PI, 0); p.closePath(); p.roundRect(64, 240, 172, 42, 12); p.moveTo(166, 160); p.arc(150, 160, 16, 0, Math.PI * 2); }
      else if (sub === 'gorra') { p.moveTo(75, 240); p.arc(150, 240, 75, Math.PI, 0); p.closePath(); p.ellipse(205, 244, 75, 16, 0, 0, Math.PI * 2); }
      else if (sub === 'anteojos de sol') { p.roundRect(45, 175, 95, 70, 28); p.roundRect(160, 175, 95, 70, 28); p.rect(135, 185, 30, 8); }
      else p.roundRect(30, 180, 240, 34, 8);
    } else {
      if (sub === 'aros') { p.arc(110, 200, 34, 0, Math.PI * 2); p.moveTo(224, 200); p.arc(190, 200, 34, 0, Math.PI * 2); }
      else if (sub === 'pulsera') ring(150, 200, 78, 62);
      else if (sub === 'anillo') { ring(150, 220, 48, 38); p.moveTo(168, 168); p.arc(150, 168, 18, 0, Math.PI * 2); }
      else if (sub === 'reloj') { p.roundRect(128, 60, 44, 280, 12); p.moveTo(200, 200); p.arc(150, 200, 50, 0, Math.PI * 2); }
      else { for (let i = 0; i <= 16; i++) { const a = Math.PI * (0.15 + 0.7 * i / 16); p.moveTo(150 + Math.cos(a) * 95 + 7, 120 + Math.sin(a) * 95); p.arc(150 + Math.cos(a) * 95, 120 + Math.sin(a) * 95, 7, 0, Math.PI * 2); } }
    }
    return p;
  }
  const ACC_DEF = {rayas:'azul', floral:'rosa', lunares:'negro', cuadros:'negro', 'animal print':'negro', estampado:'negro', brillos:'blanco'};
  function drawItem(cat, sub, color, pattern, accent, ex = {}){
    const c = document.createElement('canvas'); c.width = 300; c.height = 400;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, '#efebe7'); g.addColorStop(1, '#e2ddd8');
    x.fillStyle = g; x.fillRect(0, 0, 300, 400);
    const hex = P.COLOR[color].hex, ah = P.COLOR[accent || ACC_DEF[pattern] || 'negro'].hex;
    const sh = shapes(sub, cat);
    x.save(); x.shadowColor = 'rgba(0,0,0,.18)'; x.shadowBlur = 14; x.shadowOffsetY = 6;
    x.fillStyle = hex; x.fill(sh, 'evenodd'); x.restore();
    x.save(); x.clip(sh, 'evenodd');
    if (pattern === 'rayas') { x.fillStyle = ah; if (ex.band) x.fillRect(0, 175, 300, 60); else for (let y = 0; y < 400; y += 22) x.fillRect(0, y, 300, 7); }
    if (pattern === 'floral') { for (let i = 0; i < 40; i++) { const fx = (i * 73) % 300, fy = (i * 131) % 400; x.fillStyle = ah; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(fx + Math.cos(k * 1.256) * 6, fy + Math.sin(k * 1.256) * 6, 4.5, 0, Math.PI * 2); x.fill(); } x.fillStyle = '#f2b705'; x.beginPath(); x.arc(fx, fy, 3, 0, Math.PI * 2); x.fill(); } }
    if (pattern === 'lunares') { x.fillStyle = ah; for (let y = 10, r = 0; y < 400; y += 30, r++) for (let xx = r % 2 ? 15 : 0; xx < 300; xx += 30) { x.beginPath(); x.arc(xx, y, 5, 0, Math.PI * 2); x.fill(); } }
    if (pattern === 'cuadros') { x.globalAlpha = .55; x.fillStyle = ah; for (let k = 0; k < 400; k += 40) { x.fillRect(0, k, 300, 14); x.fillRect(k, 0, 14, 400); } x.globalAlpha = .9; x.fillStyle = shade(ah, 10); for (let k = 0; k < 400; k += 40) { x.fillRect(0, k + 24, 300, 2); x.fillRect(k + 24, 0, 2, 400); } x.globalAlpha = 1; }
    if (pattern === 'animal print') { x.fillStyle = ah; for (let i = 0; i < 70; i++) { const fx = (i * 97) % 300, fy = (i * 61 + (i % 7) * 13) % 400; x.beginPath(); x.ellipse(fx, fy, 9, 6, i, 0, Math.PI * 1.4); x.lineWidth = 3; x.strokeStyle = ah; x.stroke(); x.beginPath(); x.ellipse(fx + 3, fy + 1, 3, 2, i, 0, Math.PI * 2); x.fillStyle = shade(hex, -30); x.fill(); x.fillStyle = ah; } }
    if (pattern === 'estampado') { x.fillStyle = ah; if (cat === 'remeras') { x.beginPath(); x.arc(150, 190, 38, 0, Math.PI * 2); x.fill(); x.fillStyle = hex; x.beginPath(); x.arc(150, 190, 24, 0, Math.PI * 2); x.fill(); x.fillStyle = ah; x.fillRect(110, 240, 80, 8); } else for (let r = 0; r < 12; r++) for (let k = 0; k < 9; k++) { const fx = k * 36 + (r % 2) * 18, fy = r * 34 + 10; x.beginPath(); x.moveTo(fx, fy - 12); x.lineTo(fx + 11, fy + 8); x.lineTo(fx - 11, fy + 8); x.closePath(); x.fill(); } }
    if (pattern === 'brillos') { let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 320; i++) { const fx = rnd() * 300, fy = rnd() * 400; x.fillStyle = i % 3 ? 'rgba(255,255,255,.75)' : shade(hex, -45); x.fillRect(fx, fy, 3, 3); } }
    if (pattern === 'tejido') { x.strokeStyle = shade(hex, -25); x.lineWidth = 2; for (let xx = 0; xx < 300; xx += 14) { x.beginPath(); for (let y = 0; y < 400; y += 10) x.lineTo(xx + (y / 10 % 2 ? 4 : -4), y); x.stroke(); } }
    if (sub === 'campera inflable') { x.strokeStyle = shade(hex, -35); x.lineWidth = 3; for (let y = 110; y < 270; y += 30) { x.beginPath(); x.moveTo(0, y); x.lineTo(300, y); x.stroke(); } }
    const lg = x.createLinearGradient(0, 0, 300, 400); lg.addColorStop(0, 'rgba(255,255,255,.18)'); lg.addColorStop(.6, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(0,0,0,.14)');
    x.fillStyle = lg; x.fillRect(0, 0, 300, 400);
    x.restore();
    // detalles
    x.strokeStyle = shade(hex, -40); x.lineWidth = 2;
    const line = (a, b, c2, d) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c2, d); x.stroke(); };
    if ((cat === 'abrigos' && sub !== 'chaleco') || sub === 'camisa' || sub === 'camisa de jean' || sub === 'cardigan') line(150, 85, 150, sub === 'tapado' || sub === 'piloto' ? 355 : 325);
    if (sub === 'chaleco') line(150, 82, 150, 278);
    if (sub === 'cardigan' || sub === 'camisa' || sub === 'camisa de jean') { x.fillStyle = shade(hex, -50); for (let y = 110; y < 320; y += 40) { x.beginPath(); x.arc(158, y, 3.5, 0, Math.PI * 2); x.fill(); } }
    if (sub === 'piloto') { x.fillStyle = shade(hex, -30); x.fillRect(78, 200, 144, 14); }
    if (sub === 'cargo') { x.strokeRect(80, 190, 40, 45); x.strokeRect(180, 190, 40, 45); }
    if (cat === 'pantalones' && (sub === 'jean' || sub === 'short')) { x.strokeStyle = '#c8a44c'; x.setLineDash([4, 4]); line(110, 75, 125, 120); line(190, 75, 175, 120); x.setLineDash([]); }
    if (sub === 'cinturón') { x.strokeStyle = '#c8a44c'; x.lineWidth = 5; x.strokeRect(130, 172, 36, 50); }
    if (sub === 'mocasines') { x.strokeStyle = '#c8a44c'; x.lineWidth = 3; line(80, 232, 120, 232); line(195, 217, 235, 217); }
    if (sub === 'ojotas') { x.strokeStyle = shade(hex, 60); x.lineWidth = 6; line(70, 190, 100, 160); line(130, 190, 100, 160); line(175, 185, 205, 155); line(235, 185, 205, 155); }
    if (sub === 'bandolera' || sub === 'riñonera') { x.strokeStyle = hex; x.lineWidth = 7; line(sub === 'bandolera' ? 95 : 60, sub === 'bandolera' ? 215 : 236, sub === 'bandolera' ? 230 : 20, sub === 'bandolera' ? 30 : 160); }
    if (sub === 'sobre') { x.strokeStyle = shade(hex, -40); line(55, 195, 150, 245); line(245, 195, 150, 245); }
    if (sub === 'anteojos de sol') { x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(55, 185, 30, 12); x.fillRect(170, 185, 30, 12); }
    if (sub === 'reloj') { x.fillStyle = '#f5f2ea'; x.beginPath(); x.arc(150, 200, 40, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#222'; x.lineWidth = 3; line(150, 200, 150, 172); line(150, 200, 170, 210); }
    if (sub === 'anillo') { x.fillStyle = '#9fd7ff'; x.beginPath(); x.arc(150, 168, 11, 0, Math.PI * 2); x.fill(); }
    return c;
  }
  const toBlob = (c, q) => new Promise(r => c.toBlob(r, 'image/jpeg', q));
  A.sampleCount = S.length;
  // Carga todas las prendas de ejemplo; si ya había, las reemplaza (las fotos reales no se tocan)
  A.loadSamples = async function(){
    P.U.toast('Creando prendas de ejemplo…', 30000);
    if (P.S.items.some(i => i.sample)) await A.removeSamples();
    const t0 = Date.now();
    for (let i = 0; i < S.length; i++) {
      const [cat, sub, color, pattern, seasons, f, occ, accent, ex = {}] = S[i];
      const c = drawItem(cat, sub, color, pattern, accent, ex);
      const full = await toBlob(c, 0.85);
      const it = {id: P.uid(), created: t0 - i * 1000, cat, sub, colors: [{n: color, hex: P.COLOR[color].hex, pct: pattern === 'liso' || pattern === 'tejido' ? 1 : 0.75}], pattern, seasons: seasons.slice(), occasions: (occ || []).slice(),
        formality: f, fav: false, notes: 'ejemplo', needsReview: false, archived: false, sample: true};
      if (pattern !== 'liso' && pattern !== 'tejido' && pattern !== 'brillos') { const an = accent || ACC_DEF[pattern]; if (an && an !== color) it.colors.push({n: an, hex: P.COLOR[an].hex, pct: ex.band ? 0.2 : 0.25}); }
      if (ex.boca) it.boca = true;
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
