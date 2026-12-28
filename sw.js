// تطبيق مدرسة جبل طارق الأساسية - المنصة الرقمية
// خدمة الإشعارات (OneSignal)
try { importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js'); } catch (e) {}
// الصفحة: أحدث نسخة من الإنترنت (مع التحقق السريع من التغيير)، وإن تأخرت الشبكة تُعرض آخر نسخة محفوظة فوراً.
// الصور والأيقونات: من الذاكرة مباشرة، وتُحدَّث في الخلفية.
const CACHE = 'jbt-v3';
const CORE = ['./', './manifest.json', './icon-192.png', './icon-512.png'];
const WAIT = 3500;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

function save(key, res) {
  if (res && res.ok && res.type === 'basic') {
    const copy = res.clone();
    caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {});
  }
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    const net = fetch(req, { cache: 'no-cache' }).then(res => save('./', res));
    const cached = caches.match('./');
    e.respondWith(new Promise(resolve => {
      let done = false;
      const fin = r => { if (!done && r) { done = true; resolve(r); } };
      net.then(fin).catch(() => cached.then(r => fin(r || Response.error())));
      setTimeout(() => cached.then(r => { if (r) fin(r); }), WAIT);
    }));
    e.waitUntil(net.catch(() => {}));
    return;
  }

  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => save(req, res)).catch(() => hit);
      if (hit) { e.waitUntil(net); return hit; }
      return net;
    })
  );
});
