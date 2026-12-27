// 오프라인에서도 열리도록 앱 파일을 저장해 둔다. 앱을 고칠 때마다 VERSION을 올리면 폰에 새 판이 반영된다.
var VERSION = "v3-1";
var CACHE = "night-routine-" + VERSION;
var FILES = ["./", "index.html", "moves.js", "core.js", "app.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "fonts/PretendardVariable.woff2"];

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
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var mine = function () { return caches.open(CACHE); };
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request.url, { cache: "no-cache" }).catch(function () { return mine().then(function (c) { return c.match("./"); }); }));
    return;
  }
  e.respondWith(mine().then(function (c) { return c.match(e.request, { ignoreSearch: true }); }).then(function (r) { return r || fetch(e.request); }));
});
