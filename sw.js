// 오프라인에서도 열리도록 앱 파일을 저장해 둔다. 앱을 고칠 때마다 VERSION을 올리면 폰에 새 판이 반영된다.
var VERSION = "v3-13";
var CACHE = "night-routine-" + VERSION;
var FILES = ["./", "index.html", "moves.js", "core.js", "scene.js", "app.js", "manifest.webmanifest", "pwa-192.png", "pwa-512.png", "pwa-maskable.png", "fonts/NightRoutineSans.woff2",
  // 자라는 첫 화면의 그림. 그림을 바꿀 때는 파일 이름도 바꾼다
  "scene/moon2.json", "scene/earth.webp", "scene/moon_base_day.webp", "scene/moon_base_fire.webp", "scene/moon_base_moon.webp", "scene/moon_items_day.webp", "scene/moon_items_fire.webp", "scene/moon_items_moon.webp", "scene/rabbit-idle.webp", "scene/rabbit-walk.webp", "scene/rabbit-squat.webp", "scene/rabbit-push.webp", "scene/rabbit-situp.webp", "scene/rabbit-sit.webp", "scene/rabbit-jump.webp", "scene/rabbit-cheer.webp", "scene/rabbit-wave.webp", "scene/rabbit-held.webp", "scene/rabbit-sleep.webp", "scene/rabbit2-idle.webp", "scene/rabbit2-walk.webp", "scene/rabbit2-squat.webp", "scene/rabbit2-pound.webp", "scene/rabbit2-jump.webp", "scene/rabbit2-cheer.webp", "scene/rabbit2-held.webp", "scene/shiba-idle.webp", "scene/shiba-sit.webp", "scene/shiba-wave.webp", "scene/shiba-jump.webp", "scene/shiba-cheer.webp", "scene/shiba-held.webp"];

self.addEventListener("install", function (e) {
  // 앱을 여는 순간에 몰리지 않게 셋씩 차례로 받는다. 하나라도 못 받으면 다음에 열 때 처음부터 다시 받고, 그동안은 옛 판이 남는다
  function some(c, i) { return i < FILES.length ? c.addAll(FILES.slice(i, i + 3).map(function (u) { return new Request(u, { cache: "no-cache" }); })).then(function () { return some(c, i + 3); }) : self.skipWaiting(); }
  e.waitUntil(caches.open(CACHE).then(function (c) { return some(c, 0); }));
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
