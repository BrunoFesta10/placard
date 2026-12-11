// Constantes del dominio: categorías, colores, ocasiones.
var P = window.P || {};
window.P = P;

P.CATS = [
  {id:'remeras', n:'Remeras', one:'Remera', slot:'top',
   subs:['remera','musculosa','top','body','sweater','buzo','polera']},
  {id:'camisas', n:'Camisas', one:'Camisa', slot:'top',
   subs:['camisa','blusa','camisa de jean']},
  {id:'pantalones', n:'Pantalones', one:'Pantalón', slot:'bottom',
   subs:['jean','pantalón de vestir','jogging','calza','short','cargo','palazzo']},
  {id:'polleras', n:'Polleras', one:'Pollera', slot:'bottom',
   subs:['pollera mini','pollera midi','pollera larga','pollera de jean','short pollera']},
  {id:'vestidos', n:'Vestidos', one:'Vestido', slot:'dress',
   subs:['vestido corto','vestido midi','vestido largo','enterito','mono']},
  {id:'abrigos', n:'Abrigos', one:'Abrigo', slot:'outer',
   subs:['campera','campera de jean','campera de cuero','tapado','blazer','cardigan','piloto','campera inflable','chaleco']},
  {id:'calzado', n:'Calzado', one:'Calzado', slot:'shoes',
   subs:['zapatillas','botas','botinetas','sandalias','tacos','chatitas','mocasines','ojotas']},
  {id:'carteras', n:'Carteras', one:'Cartera', slot:'bag',
   subs:['cartera','mochila','bandolera','tote','sobre','riñonera']},
  {id:'accesorios', n:'Accesorios', one:'Accesorio', slot:'acc',
   subs:['cinturón','bufanda','pañuelo','gorro','gorra','anteojos de sol','otro']},
  {id:'joyas', n:'Joyas', one:'Joya', slot:'jewel',
   subs:['collar','aros','pulsera','anillo','reloj']}
];
P.CAT = Object.fromEntries(P.CATS.map(c => [c.id, c]));

// Colores con nombre. neutral: combina con todo. h: tono (0-360) para armonías.
P.COLORS = [
  {n:'negro', hex:'#1b1b1d', neutral:true},
  {n:'blanco', hex:'#f4f4f1', neutral:true},
  {n:'gris', hex:'#8c8c8e', neutral:true, alt:['#bdbdbd','#55565a']},
  {n:'beige', hex:'#d8c3a2', neutral:true, alt:['#cbb89a']},
  {n:'crema', hex:'#eee5cf', neutral:true},
  {n:'camel', hex:'#b88a58', neutral:true},
  {n:'marrón', hex:'#6a4630', neutral:true, alt:['#4a3022','#8a5d3b']},
  {n:'azul marino', hex:'#1f2940', neutral:true, alt:['#26324f']},
  {n:'jean', hex:'#4f6f96', neutral:true, alt:['#6c8bb0','#3b5577','#8ea7c4']},
  {n:'azul', hex:'#2456b8', h:222},
  {n:'celeste', hex:'#93c6ea', h:203},
  {n:'turquesa', hex:'#2bb3ad', h:177},
  {n:'verde', hex:'#2f8a57', h:146},
  {n:'verde oliva', hex:'#6b6d38', h:62, earthy:true},
  {n:'verde claro', hex:'#a3d6a0', h:116},
  {n:'verde salvia', hex:'#9aa68f', h:95, earthy:true, alt:['#8a9a7b','#b3bda8']},
  {n:'amarillo', hex:'#f1d03c', h:50},
  {n:'mostaza', hex:'#c79f2a', h:44, earthy:true},
  {n:'naranja', hex:'#ec7a2c', h:25},
  {n:'terracota', hex:'#b75a3c', h:15, earthy:true},
  {n:'coral', hex:'#f27b6b', h:7},
  {n:'rojo', hex:'#c7222d', h:356},
  {n:'bordó', hex:'#6b1a2b', h:347, earthy:true},
  {n:'rosa', hex:'#f2a9c0', h:340, alt:['#f6c9d6']},
  {n:'fucsia', hex:'#d42a80', h:328},
  {n:'violeta', hex:'#6a3e9a', h:272},
  {n:'lila', hex:'#bba5d8', h:268},
  {n:'dorado', hex:'#c8a44c', neutral:true, metal:true},
  {n:'plateado', hex:'#c3c4cb', neutral:true, metal:true}
];
P.COLOR = Object.fromEntries(P.COLORS.map(c => [c.n, c]));

P.PATTERNS = ['liso','rayas','cuadros','floral','lunares','animal print','estampado','tejido','brillos'];
P.SEASONS = [
  {id:'verano', n:'Verano'}, {id:'media', n:'Media estación'}, {id:'invierno', n:'Invierno'}
];
P.OCCASIONS = [
  {id:'diario', n:'Día a día', f:2.3},
  {id:'trabajo', n:'Trabajo', f:3.0},
  {id:'facu', n:'Facu', f:2.2},
  {id:'salida', n:'Salida', f:3.4},
  {id:'evento', n:'Evento', f:4.5},
  {id:'gym', n:'Pilates', f:1.5}
];
P.OCC = Object.fromEntries(P.OCCASIONS.map(o => [o.id, o]));
P.FORMALITY = ['', 'Deportivo', 'Casual', 'Arreglado casual', 'Elegante', 'De gala'];

// Valores por defecto según subtipo: formalidad, abrigo (1 liviano - 5 muy abrigado), ocasiones
P.SUB_DEFAULTS = {
  'remera':{f:2,w:2}, 'musculosa':{f:2,w:1}, 'top':{f:3,w:1}, 'body':{f:3,w:2}, 'sweater':{f:3,w:4}, 'buzo':{f:2,w:4}, 'polera':{f:3,w:3},
  'camisa':{f:3,w:2}, 'blusa':{f:3,w:2}, 'camisa de jean':{f:2,w:2},
  'jean':{f:2,w:3}, 'pantalón de vestir':{f:4,w:3}, 'jogging':{f:1,w:3,o:['gym','diario']}, 'calza':{f:1,w:2,o:['gym','diario']}, 'short':{f:2,w:1}, 'cargo':{f:2,w:3}, 'palazzo':{f:3,w:2},
  'pollera mini':{f:3,w:1}, 'pollera midi':{f:3,w:2}, 'pollera larga':{f:3,w:2}, 'pollera de jean':{f:2,w:2}, 'short pollera':{f:2,w:1},
  'vestido corto':{f:3,w:1}, 'vestido midi':{f:3,w:2}, 'vestido largo':{f:4,w:2}, 'enterito':{f:3,w:2}, 'mono':{f:3,w:2},
  'campera':{f:2,w:3}, 'campera de jean':{f:2,w:2}, 'campera de cuero':{f:3,w:3}, 'tapado':{f:4,w:5}, 'blazer':{f:4,w:2}, 'cardigan':{f:2,w:2}, 'piloto':{f:3,w:3}, 'campera inflable':{f:2,w:5}, 'chaleco':{f:2,w:3},
  'zapatillas':{f:2}, 'botas':{f:3}, 'botinetas':{f:3}, 'sandalias':{f:3}, 'tacos':{f:5}, 'chatitas':{f:3}, 'mocasines':{f:3}, 'ojotas':{f:1},
  'cartera':{f:3}, 'mochila':{f:2}, 'bandolera':{f:3}, 'tote':{f:2}, 'sobre':{f:5}, 'riñonera':{f:2}
};

P.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
P.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
P.today = (offset = 0) => { const d = new Date(); d.setDate(d.getDate() + offset); return P.ymd(d); };
P.ymd = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
P.parseYmd = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
P.daysBetween = (a, b) => Math.round((P.parseYmd(b) - P.parseYmd(a)) / 86400000);
P.MONTHS = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
P.WDAYS = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
P.cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;

// "Para lavar": no se sugiere hasta que pase la fecha
P.isLaundry = it => !!(it && it.laundry && it.laundry > Date.now());
