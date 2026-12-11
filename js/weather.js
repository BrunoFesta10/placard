// Clima gratis con Open-Meteo (sin clave). Si no hay red, se usa la temperatura manual.
(function(){
  const W = P.W = {};
  const CODES = {0:['Despejado','sun'],1:['Mayormente despejado','sun'],2:['Parcialmente nublado','partly'],3:['Nublado','cloud'],
    45:['Niebla','fog'],48:['Niebla','fog'],51:['Llovizna','rain'],53:['Llovizna','rain'],55:['Llovizna','rain'],56:['Llovizna helada','rain'],57:['Llovizna helada','rain'],
    61:['Lluvia leve','rain'],63:['Lluvia','rain'],65:['Lluvia fuerte','rain'],66:['Lluvia helada','rain'],67:['Lluvia helada','rain'],
    71:['Nieve','snow'],73:['Nieve','snow'],75:['Nieve','snow'],77:['Nieve','snow'],80:['Chaparrones','rain'],81:['Chaparrones','rain'],82:['Chaparrones fuertes','rain'],
    85:['Nieve','snow'],86:['Nieve','snow'],95:['Tormenta','storm'],96:['Tormenta','storm'],99:['Tormenta','storm']};
  W.desc = c => CODES[c] || ['—','cloud'];

  async function getJSON(url, ms = 7000){
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
    try { const r = await fetch(url, {signal: ctl.signal}); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); }
    finally { clearTimeout(t); }
  }
  W.search = async function(q){
    const j = await getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=es&format=json`);
    return (j.results || []).map(r => ({name: r.name, label: [r.name, r.admin1, r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude}));
  };
  // Devuelve [{date, max, min, feelMax, feelMin, code, rainProb, rain}] para hoy y mañana
  W.forecast = async function(force){
    const s = P.S.settings;
    const key = `wx:${s.lat.toFixed(2)},${s.lon.toFixed(2)}`;
    try {
      const c = JSON.parse(localStorage.getItem(key) || 'null');
      if (!force && c && Date.now() - c.t < 45 * 60000 && c.days[0].date === P.today()) return c.days;
    } catch(e){}
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${s.lat}&longitude=${s.lon}` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_probability_max,precipitation_sum` +
      `&current=temperature_2m,apparent_temperature,weather_code&timezone=auto&forecast_days=3`;
    const j = await getJSON(url);
    const d = j.daily;
    const days = d.time.map((date, i) => ({date, max:d.temperature_2m_max[i], min:d.temperature_2m_min[i],
      feelMax:d.apparent_temperature_max[i], feelMin:d.apparent_temperature_min[i], code:d.weather_code[i],
      rainProb:d.precipitation_probability_max[i] ?? 0, rainMm:d.precipitation_sum[i] ?? 0}));
    if (j.current) Object.assign(days[0], {now: j.current.temperature_2m, nowFeel: j.current.apparent_temperature, nowCode: j.current.weather_code});
    try { localStorage.setItem(key, JSON.stringify({t: Date.now(), days})); } catch(e){}
    return days;
  };
  // Temperatura "de vestir": sensación térmica ponderada hacia la máxima del día
  W.dressTemp = (d, night) => { const a = night ? 0.3 : 0.6; return Math.round((a * (d.feelMax ?? d.max) + (1 - a) * (d.feelMin ?? d.min)) * 10) / 10; };
  W.isRain = d => (d.rainProb >= 55 && d.rainMm >= 1) || [61,63,65,80,81,82,95,96,99].includes(d.code) && d.rainProb >= 40;
})();
