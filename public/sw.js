// Service worker: shell offline, notificações e abertura do aplicativo.
const CACHE = 'mural-v1';
const SHELL = ['/', '/index.html', '/estilo.css', '/app.js', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/badge.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(nomes => Promise.all(nomes.filter(n => n.startsWith('mural-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // A API é sempre consultada diretamente, nunca armazenamos dados dos estudantes em cache.
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.match('/'))); return;
  }
  if (SHELL.includes(url.pathname)) e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});
self.addEventListener('push', e => {
  let dados = {};
  try { dados = e.data?.json() || {}; } catch { dados = { texto: e.data?.text() }; }
  e.waitUntil(Promise.all([
    self.registration.showNotification(dados.titulo || 'Mural Universitário', {
      body: dados.texto || 'Uma nova publicação está disponível.', icon: '/icons/icon-192.png',
      badge: '/icons/badge.png', tag: dados.id ? 'mural-' + dados.id : 'mural', data: { url: '/' }
    }),
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientes => clientes.forEach(c => c.postMessage({ tipo: 'nova-publicacao' })))
  ]));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async clientes => {
    for (const c of clientes) { if (new URL(c.url).origin === self.location.origin) { await c.focus(); c.postMessage({ tipo: 'nova-publicacao' }); return; } }
    await self.clients.openWindow('/');
  }));
});
