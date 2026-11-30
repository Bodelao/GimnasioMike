/* ==========================================================================
   Carmaikel Fitness · Música para entrenar
   Reproductor propio con música libre (Kevin MacLeod, CC BY 4.0).
   - Lista en bucle, aleatoria si se quiere, controles en la pantalla de bloqueo
     (Media Session) y volumen propio.
   - Sin conexión: el service worker guarda cada canción la primera vez que suena
     (o todas con «Descargar»), y responde a las peticiones por rangos del audio.
   ========================================================================== */
window.GM = window.GM || {};

GM.music = (() => {
  const audio = new Audio();
  audio.preload = 'none';
  const listeners = new Set();
  const emit = () => listeners.forEach(fn => fn());
  let order = [];
  let pos = 0;

  const cfg = () => Object.assign({ autoplay: true, shuffle: true, volume: 0.8, source: 'app' }, (GM.store && GM.store.state.profile.music) || {});
  const setCfg = patch => { GM.store.state.profile.music = Object.assign(cfg(), patch); GM.store.save(); };
  const track = () => GM.MUSIC[order[pos]] || GM.MUSIC[0];

  function makeOrder() {
    order = GM.MUSIC.map((_, i) => i);
    if (cfg().shuffle) for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    pos = 0;
  }

  function load() {
    const t = track();
    audio.src = t.file;
    audio.volume = cfg().volume;
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: t.title, artist: 'Kevin MacLeod', album: 'Carmaikel Fitness · ' + t.mood,
        artwork: [{ src: 'img/coach.jpg', sizes: '256x256', type: 'image/jpeg' }, { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }]
      });
    }
  }

  async function play() {
    if (!order.length) makeOrder();
    if (!audio.src) load();
    try { await audio.play(); } catch (e) { console.warn('No se pudo reproducir', e); }
    emit();
  }
  function pause() { audio.pause(); emit(); }
  function toggle() { audio.paused ? play() : pause(); }
  function next() { if (!order.length) makeOrder(); pos = (pos + 1) % order.length; if (pos === 0 && cfg().shuffle) makeOrder(); load(); play(); }
  function prev() { if (!order.length) makeOrder(); if (audio.currentTime > 5) { audio.currentTime = 0; return; } pos = (pos - 1 + order.length) % order.length; load(); play(); }
  function setVolume(v) { audio.volume = v; setCfg({ volume: v }); }

  audio.addEventListener('ended', next);
  audio.addEventListener('play', emit);
  audio.addEventListener('pause', emit);
  audio.addEventListener('error', () => { console.warn('Pista no disponible', track().file); emit(); });

  if ('mediaSession' in navigator) {
    const h = (a, fn) => { try { navigator.mediaSession.setActionHandler(a, fn); } catch (e) { /* no soportado */ } };
    h('play', play); h('pause', pause); h('nexttrack', next); h('previoustrack', prev);
  }

  /* Descarga toda la música para usarla sin conexión (pasa por el service worker) */
  async function downloadAll(onProgress) {
    let done = 0;
    for (const t of GM.MUSIC) {
      try { await fetch(t.file, { cache: 'reload' }).then(r => r.arrayBuffer()); } catch (e) { /* sin conexión */ }
      onProgress && onProgress(++done, GM.MUSIC.length);
    }
    return cachedCount();
  }
  async function cachedCount() {
    if (!('caches' in window)) return 0;
    const c = await caches.open('gm-music-v1');
    let n = 0;
    for (const t of GM.MUSIC) if (await c.match(new URL(t.file, location.href).href)) n++;
    return n;
  }

  return {
    play, pause, toggle, next, prev, setVolume, downloadAll, cachedCount, cfg, setCfg,
    playing: () => !audio.paused, current: track, onChange: fn => listeners.add(fn)
  };
})();
