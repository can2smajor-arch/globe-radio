// 지구본 라디오 서비스 워커
// 앱 화면과 지도는 저장해 두고 빠르게 열고, 방송 목록과 라디오 소리는 항상 인터넷에서 새로 받음
const CACHE = "globe-radio-v1";
const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "https://cdn.jsdelivr.net/npm/d3@7",
  "https://cdn.jsdelivr.net/npm/topojson-client@3",
  "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === location.origin;
  const isCdn = url.hostname === "cdn.jsdelivr.net";
  // 방송 목록(API)·라디오 소리·방송국 로고는 건드리지 않음
  if (!sameOrigin && !isCdn) return;

  if (sameOrigin && (req.mode === "navigate" || url.pathname.endsWith("/index.html"))) {
    // 앱 화면: 새 버전 먼저, 안 되면 저장본
    e.respondWith(
      fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; })
        .catch(() => caches.match(req).then(r => r || caches.match("./index.html")))
    );
    return;
  }
  // 아이콘·라이브러리·지도: 저장본 먼저
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }))
  );
});
