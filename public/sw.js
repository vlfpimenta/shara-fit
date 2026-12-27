// Service Worker do PWA "Shara-EF" — network-only + Web Push (vlfp-hub)
// Não faz cache offline de dados operacionais (Regra 100% VPS).

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((chaves) => Promise.all(chaves.map((chave) => caches.delete(chave))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (evento) => {
  const { request } = evento;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  evento.respondWith(fetch(request));
});

// Recebe Web Push disparado pelo serviço compartilhado vlfp-hub
self.addEventListener('push', (evento) => {
  let dados = {
    title: 'Shara-EF',
    body: 'Hora de treinar! Confira sua ficha atualizada.',
    url: '/',
    tag: 'shara-fit-lembrete'
  };

  if (evento.data) {
    try {
      const json = evento.data.json();
      dados = { ...dados, ...json };
    } catch {
      dados.body = evento.data.text() || dados.body;
    }
  }

  evento.waitUntil(
    self.registration.showNotification(dados.title, {
      body: dados.body,
      icon: '/icone-192.png',
      badge: '/icone-192.png',
      tag: dados.tag,
      renotify: true,
      data: { url: dados.url || '/' }
    })
  );
});

// Ao tocar na notificação, foca o app aberto ou abre a URL de destino
self.addEventListener('notificationclick', (evento) => {
  evento.notification.close();
  const destino = evento.notification.data?.url || '/';

  evento.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((janelas) => {
      for (const janela of janelas) {
        if (janela.url.startsWith(self.location.origin) && 'focus' in janela) {
          janela.focus();
          if ('navigate' in janela) {
            return janela.navigate(destino);
          }
          return janela;
        }
      }
      return self.clients.openWindow(destino);
    })
  );
});
