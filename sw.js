// تطبيق مدرسة جبل طارق الأساسية - المنصة الرقمية
// خدمة الإشعارات (OneSignal)
try { importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js'); } catch (e) {}
// الفتح فوري من النسخة المحفوظة على الجهاز، ثم يُفحص الإنترنت في الخلفية:
// إن وُجدت نسخة أحدث تُحفظ ويظهر للمستخدم زر «تحديث».
const CACHE = 'jbt-v4';
const CORE = ['./', './manifest.json', './icon-192.png', './icon-512.png', './logo.webp', './hero-01.webp'];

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
    return caches.open(CACHE).then(c => c.put(key, copy)).then(() => res, () => res);
  }
  return Promise.resolve(res);
}
const sig = r => r ? (r.headers.get('etag') || '') + '|' + (r.headers.get('last-modified') || '') + '|' + (r.headers.get('content-length') || '') : '';

async function tell(type) {
  const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  cs.forEach(c => c.postMessage({ type }));
}

self.addEventListener('message', e => {
  if (e.data === 'jbt-check') e.waitUntil(refresh());
});

async function refresh() {
  const old = await caches.match('./');
  try {
    const res = await fetch('./', { cache: 'no-cache' });
    if (!res.ok) return;
    const changed = old && sig(old) !== sig(res);
    await save('./', res);
    if (changed) await tell('jbt-update');
  } catch (e) {}
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(caches.match('./').then(hit => {
      if (hit) { e.waitUntil(refresh()); return hit; }
      return fetch(req).then(res => save('./', res)).catch(() => Response.error());
    }));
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
