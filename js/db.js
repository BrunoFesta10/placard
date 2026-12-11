// Persistencia local: IndexedDB con respaldo en memoria si no está disponible.
(function(){
  const DBN = 'placard', VER = 1;
  const STORES = ['items','photos','outfits','logs','kv'];
  let db = null, mem = null;

  function open(){
    return new Promise((res) => {
      let req;
      try { req = indexedDB.open(DBN, VER); } catch(e){ return res(null); }
      req.onupgradeneeded = () => {
        const d = req.result;
        for (const s of STORES) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, s === 'kv' || s === 'photos' ? undefined : {keyPath:'id'});
      };
      req.onsuccess = () => res(req.result);
      req.onerror = () => res(null);
      req.onblocked = () => res(null);
      setTimeout(() => res(null), 4000);
    });
  }
  function tx(store, mode, fn){
    if (!db) {
      mem[store] = mem[store] || new Map();
      return Promise.resolve(fn(null, mem[store]));
    }
    return new Promise((res, rej) => {
      const t = db.transaction(store, mode), s = t.objectStore(store);
      let out; const r = fn(s);
      if (r && 'onsuccess' in r) r.onsuccess = () => { out = r.result; };
      t.oncomplete = () => res(out);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error || new Error('abort'));
    });
  }
  const DB = {
    persistent: false,
    async init(){
      db = await open();
      if (!db) { mem = {}; this.persistent = false; }
      else {
        this.persistent = true;
        try { if (navigator.storage && navigator.storage.persist) this.granted = await navigator.storage.persist(); } catch(e){}
      }
      return this.persistent;
    },
    all(store){ return tx(store, 'readonly', (s, m) => m ? [...m.values()] : s.getAll()); },
    get(store, key){ return tx(store, 'readonly', (s, m) => m ? m.get(key) : s.get(key)); },
    put(store, val, key){ return tx(store, 'readwrite', (s, m) => {
      if (m) { m.set(key ?? val.id, val); return; }
      return key === undefined ? s.put(val) : s.put(val, key);
    }); },
    del(store, key){ return tx(store, 'readwrite', (s, m) => m ? m.delete(key) : s.delete(key)); },
    clear(store){ return tx(store, 'readwrite', (s, m) => m ? m.clear() : s.clear()); },
    async putMany(store, vals){
      if (!db) { for (const v of vals) await this.put(store, v); return; }
      return new Promise((res, rej) => {
        const t = db.transaction(store, 'readwrite'), s = t.objectStore(store);
        for (const v of vals) s.put(v);
        t.oncomplete = res; t.onerror = () => rej(t.error);
      });
    },
    async estimate(){
      try { const e = await navigator.storage.estimate(); return e; } catch(e){ return null; }
    }
  };
  P.DB = DB;

  // Estado en memoria (todo menos las fotos)
  P.S = {items:[], outfits:[], logs:[], prefs:null, settings:null};
  P.DEFAULT_SETTINGS = {city:'Buenos Aires', lat:-34.6037, lon:-58.3816, ai:!/claude/.test(location.hostname), aiModel:'Xenova/clip-vit-base-patch32', name:'Cande', manualTemp:null};
  P.newPrefs = () => ({color:{}, colorPair:{}, itemPair:{}, item:{}, pattern:{}, itemOcc:{}, events:0});

  P.load = async function(){
    // Pide almacenamiento persistente para que el navegador no borre el placard si falta espacio
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(ok => ok || navigator.storage.persist()).catch(() => {}); } catch(e){}
    await DB.init();
    const [items, outfits, logs, prefs, settings] = await Promise.all([
      DB.all('items'), DB.all('outfits'), DB.all('logs'), DB.get('kv','prefs'), DB.get('kv','settings')
    ]);
    P.S.items = (items || []).sort((a,b) => b.created - a.created);
    P.S.outfits = (outfits || []).sort((a,b) => b.created - a.created);
    P.S.logs = (logs || []).sort((a,b) => a.date < b.date ? 1 : -1);
    P.S.prefs = Object.assign(P.newPrefs(), prefs || {});
    P.S.settings = Object.assign({}, P.DEFAULT_SETTINGS, settings || {});
    if (!P.S.settings.name && !P.S.settings.nameSet) P.S.settings.name = P.DEFAULT_SETTINGS.name;
  };
  P.saveItem = it => { if (P.metalize) P.metalize(it); return DB.put('items', it); };
  P.saveOutfit = o => DB.put('outfits', o);
  P.saveLog = l => DB.put('logs', l);
  P.savePrefs = () => DB.put('kv', P.S.prefs, 'prefs');
  P.saveSettings = () => DB.put('kv', P.S.settings, 'settings');

  // Fotos: {full: Blob, thumb: Blob}. URLs de objeto en caché.
  const urlCache = new Map();
  P.savePhoto = async (id, full, thumb) => {
    await DB.put('photos', {full, thumb}, id);
    const u = urlCache.get(id); if (u) { URL.revokeObjectURL(u.t); if (u.f) URL.revokeObjectURL(u.f); urlCache.delete(id); }
  };
  P.thumbURL = async id => {
    let u = urlCache.get(id);
    if (u) return u.t;
    const p = await DB.get('photos', id);
    if (!p) return '';
    u = {t: URL.createObjectURL(p.thumb || p.full), f: null, blob: p.full};
    urlCache.set(id, u);
    return u.t;
  };
  P.fullURL = async id => {
    await P.thumbURL(id);
    const u = urlCache.get(id); if (!u) return '';
    if (!u.f) { const p = await DB.get('photos', id); u.f = p ? URL.createObjectURL(p.full) : u.t; }
    return u.f;
  };
  P.photoBlob = async id => { const p = await DB.get('photos', id); return p && p.full; };
  P.delPhoto = async id => { await DB.del('photos', id); urlCache.delete(id); };

  // Backup: JSON con fotos en base64
  const blobToData = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
  const dataToBlob = async d => (await fetch(d)).blob();
  P.exportBackup = async function(progress){
    const photos = {};
    let i = 0;
    for (const it of P.S.items) {
      const p = await DB.get('photos', it.id);
      if (p) photos[it.id] = {full: await blobToData(p.full), thumb: p.thumb ? await blobToData(p.thumb) : null};
      progress && progress(++i / P.S.items.length);
    }
    return JSON.stringify({app:'placard', version:1, exported:new Date().toISOString(),
      items:P.S.items, outfits:P.S.outfits, logs:P.S.logs, prefs:P.S.prefs, settings:P.S.settings, photos});
  };
  P.importBackup = async function(text, progress){
    const data = JSON.parse(text);
    if (data.app !== 'placard') throw new Error('No es un backup de Placande');
    for (const s of ['items','outfits','logs','photos']) await DB.clear(s);
    const ids = Object.keys(data.photos || {});
    let i = 0;
    for (const id of ids) {
      const p = data.photos[id];
      const full = await dataToBlob(p.full);
      const thumb = p.thumb ? await dataToBlob(p.thumb) : full;
      await DB.put('photos', {full, thumb}, id);
      progress && progress(++i / ids.length);
    }
    await DB.putMany('items', data.items || []);
    await DB.putMany('outfits', data.outfits || []);
    await DB.putMany('logs', data.logs || []);
    await DB.put('kv', Object.assign(P.newPrefs(), data.prefs || {}), 'prefs');
    if (data.settings) await DB.put('kv', Object.assign({}, P.DEFAULT_SETTINGS, data.settings), 'settings');
    urlCache.clear();
    await P.load();
  };
  P.wipeAll = async function(){
    for (const s of STORES) await DB.clear(s);
    urlCache.clear();
    await P.load();
  };
})();
