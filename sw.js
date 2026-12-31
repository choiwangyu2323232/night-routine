// 오프라인에서도 열리도록 앱 파일을 저장해 둔다. 앱을 고칠 때마다 VERSION을 올리면 폰에 새 판이 반영된다.
var VERSION = "v3-12";
var CACHE = "night-routine-" + VERSION;
var FILES = ["./", "index.html", "moves.js", "core.js", "scene.js", "app.js", "manifest.webmanifest", "pwa-192.png", "pwa-512.png", "pwa-maskable.png", "fonts/NightRoutineSans.woff2",
  // 자라는 첫 화면의 그림. 그림을 바꿀 때는 파일 이름도 바꾼다
  "scene/moon.json", "scene/earth.webp", "scene/moon_base_day.webp", "scene/moon_base_fire.webp", "scene/moon_base_moon.webp", "scene/moon_items_day.webp", "scene/moon_items_fire.webp", "scene/moon_items_moon.webp", "scene/rabbit2_day.webp", "scene/rabbit2_fire.webp", "scene/rabbit_day.webp", "scene/rabbit_fire.webp", "scene/shiba_day.webp", "scene/shiba_fire.webp"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILES.map(function (u) { return new Request(u, { cache: "no-cache" }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  // 축산기사·아이엘츠 앱도 같은 주소를 쓴다. 이 앱의 옛 판만 지운다.
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf("night-routine-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// 화면과 코드는 인터넷이 되면 새 판을 확인해 받는다. 한꺼번에 새것이어야 옛 코드와 새 화면이 섞이지 않는다.
// 끊겼거나 4초 안에 답이 없으면 저장해 둔 것을 쓴다. 글꼴과 그림은 저장해 둔 것을 먼저 쓴다.
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  var page = e.request.mode === "navigate", code = /\.js$/.test(new URL(e.request.url).pathname);
  var kept = caches.open(CACHE).then(function (c) { return c.match(page ? "./" : e.request, { ignoreSearch: true }); });
  if (!page && !code) { e.respondWith(kept.then(function (r) { return r || fetch(e.request); })); return; }
  e.respondWith(kept.then(function (old) {
    var net = fetch(e.request.url, { cache: "no-cache" });
    if (!old) return net;
    return Promise.race([
      net.then(function (r) { return r.ok ? r : old; }, function () { return old; }),
      new Promise(function (ok) { setTimeout(function () { ok(old); }, 4000); })
    ]);
  }));
});
