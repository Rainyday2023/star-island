/* 启蒙星萌岛 Service Worker — 突破 GitHub Pages 10 分钟缓存限制 */
const SHELL_CACHE = 'star-island-shell-v33';
const MEDIA_CACHE = 'star-island-media-v33';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== SHELL_CACHE && k !== MEDIA_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }
  if (url.origin !== self.location.origin) return;

  const p = url.pathname;
  // 图片与晓晓老师语音 MP3：Cache-First 持久本地秒开
  if (p.includes('/images/') || p.includes('/audio/')) {
    event.respondWith(
      caches.open(MEDIA_CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          if (cached) return cached;
          return fetch(req).then((res) => {
            if (res && res.ok && res.status === 200) {
              cache.put(req, res.clone());
            }
            return res;
          });
        })
      )
    );
    return;
  }

  // 主页面 HTML：Network-First（带 no-cache）确保每次功能更新都能第一时间生效，弱网回退缓存
  if (req.mode === 'navigate' || p.endsWith('/') || p.endsWith('/index.html')) {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
  }
});
