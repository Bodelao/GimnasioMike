/* ==========================================================================
   Carmaikel Fitness · Apple Salud (vía Atajos de iOS)
   Una app web no puede escribir en Apple Salud directamente (HealthKit solo
   está disponible para apps nativas). Por eso, al terminar el entrenamiento,
   la app abre un atajo de la app Atajos y le pasa los datos en JSON; el atajo
   usa la acción «Registrar entrenamiento» para guardarlo en Salud.
   ========================================================================== */
window.GM = window.GM || {};

GM.health = (() => {
  const MET_FUERZA = 5; // entrenamiento de fuerza intenso (Compendium of Physical Activities)
  const DEFAULT_KG = 75;

  const cfg = () => Object.assign({ enabled: false, shortcut: 'Carmaikel Salud' }, (GM.store && GM.store.state.profile.health) || {});
  const isIOS = () => (GM.pwa && GM.pwa.isIOS) || /iphone|ipad|ipod/i.test(navigator.userAgent);

  const pad = n => String(n).padStart(2, '0');
  // Fecha local en formato que Atajos reconoce: 2026-11-30 18:30
  const fmt = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;

  function kcal(session) {
    const kg = Number(GM.store.state.profile.bodyweight) || DEFAULT_KG;
    return Math.round(MET_FUERZA * kg * (Math.max(1, session.duration) / 60));
  }

  function payload(session) {
    const start = new Date(session.date);
    const minutes = Math.max(1, session.duration);
    const end = new Date(start.getTime() + minutes * 60000);
    return {
      tipo: 'Entrenamiento de fuerza tradicional',
      nombre: session.dayName,
      inicio: fmt(start),
      fin: fmt(end),
      minutos: minutes,
      kcal: kcal(session),
      series: session.totalSets,
      volumen_kg: session.volume
    };
  }

  function url(session, name = cfg().shortcut) {
    const text = JSON.stringify(payload(session));
    return `shortcuts://run-shortcut?name=${encodeURIComponent(name)}&input=text&text=${encodeURIComponent(text)}`;
  }

  /* Abre Atajos con los datos. Debe llamarse desde un toque del usuario. */
  function send(session) {
    if (!session) return false;
    session.healthSent = new Date().toISOString();
    const stored = GM.store.state.sessions.find(s => s.id === session.id);
    if (stored) stored.healthSent = session.healthSent;
    GM.store.save();
    window.location.href = url(session);
    return true;
  }

  return { cfg, isIOS, payload, url, send, kcal, DEFAULT_KG };
})();
