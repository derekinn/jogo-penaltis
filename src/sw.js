// Guarda o jogo para abrir sem internet. Com internet, a versão nova sempre tem preferência.
const CACHE = 'na-gaveta-__VERSAO__', PAGINA = '/', FIXOS = ['/manifest.webmanifest', '/icone-192.png', '/icone-512.png', '/icone-180.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll([PAGINA, ...FIXOS].map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('na-gaveta-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate' && u.pathname === PAGINA) {
    const rede = fetch(r).then(async (x) => { if (x.ok && !x.redirected) await (await caches.open(CACHE)).put(PAGINA, x.clone()); return x; }); e.waitUntil(rede.catch(() => {}));
    const guardada = () => caches.match(PAGINA);
    e.respondWith(Promise.race([rede.then((x) => (x.ok ? x : guardada().then((g) => g || x))), new Promise((ok) => setTimeout(ok, 4000)).then(guardada).then((g) => g || rede)]).catch(() => guardada().then((g) => g || Response.error())));
  } else if (FIXOS.includes(u.pathname)) e.respondWith(caches.match(r).then((g) => g || fetch(r)));
});
// aviso no celular (src/avisos.js). O navegador exige mostrar algo a cada aviso que chega
self.addEventListener('push', (e) => { let d = {}; try { d = e.data.json(); } catch { /* aviso vazio */ } e.waitUntil(self.registration.showNotification(d.t || 'Na gaveta', { body: d.x || 'Tem novidade no jogo.', tag: d.k || 'jogo', data: { a: d.a || '' }, icon: '/icone-192.png', badge: '/icone-192.png', lang: 'pt-BR' })); });
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const a = e.notification.data?.a || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => { const c = l.find((x) => x.visibilityState === 'visible') || l[0]; if (!c) return self.clients.openWindow('/' + (a ? '#av=' + encodeURIComponent(a) : '')); c.postMessage({ av: a }); return c.focus(); }));
});
