/* ==========================================================================
   Carmaikel Fitness · Apple Music (vía Atajos de iOS)
   Una app web no puede reproducir Apple Music sin una cuenta de desarrollador
   de Apple (MusicKit). Por eso usamos un atajo, «Carmaikel Música», que:
     - accion "crear":      crea en Apple Music la lista con sus canciones
     - accion "reproducir": busca la lista por nombre y la pone a sonar
   La app le pasa los datos en JSON con shortcuts://run-shortcut.
   ========================================================================== */
window.GM = window.GM || {};

GM.applemusic = (() => {
  const PREFIX = 'Carmaikel · ';

  const cfg = () => Object.assign({ shortcut: 'Carmaikel Música', created: {} }, (GM.store && GM.store.state.profile.applemusic) || {});
  const setCfg = patch => { GM.store.state.profile.applemusic = Object.assign(cfg(), patch); GM.store.save(); };
  const listName = key => PREFIX + GM.PLAYLISTS[key].name;
  const forDay = dayId => GM.DAY_PLAYLIST[dayId] || 'calentamiento';

  function run(payload) {
    const text = JSON.stringify(payload);
    api.lastUrl = `shortcuts://run-shortcut?name=${encodeURIComponent(cfg().shortcut)}&input=text&text=${encodeURIComponent(text)}`;
    window.location.href = api.lastUrl;
  }

  /* Crea la lista en Apple Music (una vez por lista) */
  function create(key) {
    const pl = GM.PLAYLISTS[key];
    run({ accion: 'crear', lista: listName(key), canciones: pl.songs.map(s => `${s.a} ${s.t}`) });
    setCfg({ created: Object.assign(cfg().created, { [key]: new Date().toISOString() }) });
  }

  /* Pone a sonar la lista en Apple Music */
  function play(key) { run({ accion: 'reproducir', lista: listName(key) }); }

  const api = { cfg, setCfg, listName, forDay, create, play, lastUrl: '' };
  return api;
})();
