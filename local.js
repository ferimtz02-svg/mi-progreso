// Guarda los datos en este dispositivo con la misma interfaz que usa index.html.
{
  const PRE = 'mi-progreso:', subs = [];
  const docs = () => Object.keys(localStorage).filter(k => k.startsWith(PRE))
    .map(k => ({ id: k.slice(PRE.length), data: () => JSON.parse(localStorage.getItem(k)) }));
  const snap = () => ({ docs: docs(), metadata: { fromCache: false } });
  const tell = () => subs.forEach(f => f(snap()));
  const db = { collection: () => ({
    onSnapshot(f) { subs.push(f); queueMicrotask(() => f(snap())); },
    doc: id => ({ async set(v) { localStorage.setItem(PRE + id, JSON.stringify(v)); tell(); } }),
  }) };
  addEventListener('storage', e => { if (e.key?.startsWith(PRE)) tell(); });
  const downloads = { async save({ filename, data }) {
    const file = new File([data], filename, { type: filename.endsWith('.json') ? 'application/json' : 'text/csv' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: filename });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
  } };
  let ok = false;
  try { localStorage.setItem('mi-progreso-prueba', '1'); localStorage.removeItem('mi-progreso-prueba'); ok = true; } catch {}
  window.APP_LOCAL = true;
  window.claude = { use: async n => !ok ? null : { db, user: { id: async () => 'local' }, downloads }[n] ?? null };
  navigator.storage?.persist?.().catch(() => {});
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js'));
  // Al abrir o volver a la app, si hay una versión nueva se recarga (nunca con algo escrito sin guardar).
  const VER = /<meta name="version" content="(\w+)">/, mine = document.querySelector('meta[name=version]')?.content;
  let busy = false;
  const typing = () => document.querySelector('dialog[open]') || /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName) ||
    [...document.querySelectorAll('main input:not([type=checkbox]):not([type=radio])')].some(x => x.value !== x.defaultValue);
  const check = async () => {
    if (busy || document.hidden || !mine) return;
    busy = true;
    try {
      const v = (await (await fetch('index.html', { cache: 'no-store' })).text()).match(VER)?.[1];
      if (v && v !== mine && sessionStorage.getItem('mi-progreso-ver') !== v && !typing()) {
        sessionStorage.setItem('mi-progreso-ver', v);
        location.reload();
      }
    } catch {} finally { busy = false; }
  };
  addEventListener('load', () => setTimeout(check, 1500));
  document.addEventListener('visibilitychange', check);
  addEventListener('pageshow', e => e.persisted && check());
}
