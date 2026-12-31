/* 자라는 첫 화면: 토끼가 달에서 같이 운동하고, 운동한 날만큼 별이 뜨고 살림과 친구가 는다.
   값을 받아 그리기만 하고 아무것도 저장하지 않는다.
   달이라서: 하늘은 언제나 까맣고(공기가 없다), 해가 떠 있으면 하얀 해가 그대로 보이고 별은 안 보인다. 시각은 해의 자리로 안다: 아침은 왼쪽 낮게, 낮은 높이, 저녁은 오른쪽 낮게. 밤에는 별이 뜬다. 뛰면 높이 떠서 천천히 내려온다.
   비워 두기: 인형과 살림은 작게 한 줄로 두고 하늘을 넓게 비운다.
   움직임이 곧 재미라, 기기의 「애니메이션 줄이기」가 켜져 있어도 움직인다(완규가 원함). 화면에 안 보이면 쉰다.
   폰에서 가볍게: 안 움직이는 것은 한 장(BG)으로 모아 두고, 장마다 인형과 흔들리는 것만 그 위에 그린다.
   인형 그림은 「고르게 비춘 색 한 장」에 「빛 방향별 그늘(반 크기 흑백)」을 곱하고 등불빛을 더해 쓴다. 그래서 어느 쪽을 보아도 해 쪽이 밝다.
   눈과 입은 그림에 없고 여기서 그린다. 자리는 그림표(e)에 장마다 적혀 있다.
   scene = mountScene(칸, 값, 그림)   값: {days 운동한 날 수, part 오늘 한 만큼 0~1, all, hour, dark, next 다음 동작, dates 운동한 날짜들}
   scene.update(값) · cheer() 하나 했을 때 · celebrate() 다 했을 때 · pause(참) */
function mountScene(el, first, art) {
  "use strict";
  var J = art.json, I = art.img, SC = J.scene.moon, W0 = SC.W, H0 = SC.H, CX = W0 / 2, U = 52, V = 50, DEEP = 14.3, Z = J.z, ZI = J.zi, FS = J.fs, G = 5.5; // CX: 가운데, Z·ZI: 인형·살림 그림의 촘촘함, U, V: 1단위의 가로·세로, DEEP: 앞뒤 1단위가 화면에서 오르는 높이, G: 달의 무게
  var st = {}, cv = document.createElement("canvas"), g = cv.getContext("2d"), BG = mk(), GM = mk(), SH = mk(), W = 0, H = 0, k = 1, D = 1, T = 0, last = 0, raf = 0, dead = false, rest = false, dirty = true, shown = false, look = null, open = [], pend = null, steps = null;
  cv.style.cssText = "display:block;width:100%;height:100%;touch-action:pan-y;cursor:pointer;opacity:0;transition:opacity .35s"; el.appendChild(cv);
  function mk() { var c = document.createElement("canvas"); c.g = c.getContext("2d"); return c; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hash(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function shuffle(a) { for (var i = a.length - 1, j, t; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function px(x) { return W / 2 + (x - W0 / 2) * k; }
  function py(y) { return H - (H0 - y) * k; }
  function drop(c) { if (c) c.width = c.height = 0; }
  function sky() { return mountScene.light(st.hour, st.dark); }

  var GROW = mountScene.grow, BACK = mountScene.extra;
  function shows(o, d) { return !!SC.items[o[0]] && mountScene.shows(o, d); }
  // 주인공과 친구: 그림, 생기는 날, 서는 자리(x), 노는 범위, 발 높이(화면), 크기, 보는 쪽
  var CAST = [["rabbit", 0, -1.75, -2.6, -0.9, 183, 1.06, 1], ["rabbit2", 8, 2.42, 2.15, 2.95, 185, 1, -1], ["shiba", 35, -0.35, -0.5, 0.1, 160, .84, 1]];
  function arc(x) { return .2 * Math.pow(Math.max(0, Math.abs(x) - 3), 2); }

  // ----- 그림 받기 -----
  var SRC = {}, use = 0, busy = 0; // 인형 그림: 이름 -> {im, free, use}
  function need(id) { // 있으면 돌려주고, 없으면 받기 시작한다
    var h = SRC[id] || (SRC[id] = {}); h.use = ++use; if (h.im) return h.im; if (h.want || h.no > Date.now() - 5000) return null;
    h.want = true; busy++; art.sheet(id, function (im, free) { busy--; h.want = false; if (dead || SRC[id] !== h) return free && free(); h.im = im; h.free = free; }, function () { busy--; h.want = false; h.no = Date.now(); }); return null;
  }
  function side(P, d) { return P.side === "l" || P.side === "r" ? (d > 0) === (P.side === "l") ? "l" : "r" : P.side; } // 뒤집어 그리는 인형은 반대쪽 빛을 받은 것을 쓴다
  function has(a, c) { return J.doll[a] && J.doll[a][c]; }
  function clip(a, c, d) { // 동작 하나에 드는 그림 세 장: 색, 그늘, 등불빛
    if (!has(a, c)) return null; var P = look || sky(), id = a + "-" + c, x = need(id), y = need(id + "-" + side(P, d)), z = P.f > .02 ? need(id + "-f") : true; return x && y && z ? { a: x, s: y, f: z === true ? null : z } : null;
  }
  function gone(a, c) { var h = SRC[a + "-" + c]; return h && h.no; }
  function tidy() { // 지금 쓰는 것과 바로 다음에 쓸 것 말고는 오래된 것부터 치운다
    var L = Object.keys(SRC).filter(function (i) { return SRC[i].im; }), max = folk.length * 8 + 4; if (L.length <= max) return;
    L.sort(function (a, b) { return SRC[a].use - SRC[b].use; }).slice(0, L.length - max).forEach(function (i) { if (use - SRC[i].use < 400) return; if (SRC[i].free) SRC[i].free(); delete SRC[i]; });
  }
  var WAIT = {};
  function backs(P) {
    var L = ["bits", "globe", "land-" + P.base, "home-" + P.base, "home-" + P.base + "-sh"].concat(BACK.milky ? ["sky"] : [], BACK.bloom ? ["bloom-" + P.base] : []), far = GROW.some(function (o) { return shows(o, st.days) && SC.items[o[0]].g === "far"; });
    if (far) L.push("far-" + P.base, "far-" + P.base + "-sh"); if (P.f > .02) { L.push("land-fire", "home-fire", "home-fire-sh"); if (far) L.push("far-fire", "far-fire-sh"); } return L;
  }
  function backed(P) { // 지금 시각에 쓸 뒤 그림이 다 왔는지. 안 왔으면 받는다
    return backs(P).filter(function (n) { if (I[n]) return false; if (WAIT[n] > Date.now()) return true; WAIT[n] = Infinity; art.sheet(n, function (im) { I[n] = im; }, function () { WAIT[n] = Date.now() + 5000; }); return true; }).length === 0;
  }

  // ----- 하늘 -----
  var STARS = 150, TINY = [], i; // 별 하나가 운동한 날 하루(STAR), 뒤에 깔린 잔별(TINY)
  for (i = 0; i < 26; i++) TINY.push([hash(i * 7.7 + 1), hash(i * 3.3 + 2), hash(i * 1.9 + 5), hash(i * 5.1)]);
  // 운동한 날의 별 자리. 날수만큼 다 보여야 하므로 언덕과 살림(앞으로 생길 것까지), 글자, 지구에 안 가리는 데만 고르게 흩는다. 화면 크기가 같으면 늘 같은 자리다
  var spots = [];
  function starAt(n) {
    if (spots.W !== W || spots.H !== H) {
      var e = earthAt(), t = SC.top, low = 0, r, i, x, y, c, ok; spots = []; spots.W = W; spots.H = H; for (x = 0; x < W; x += 4) low = Math.max(low, py(t[cl(Math.round(((x - W / 2) / k + CX) / 2), 0, t.length - 1)]));
      for (r = 34; spots.length < STARS && r > 2; r *= .8) for (i = 0; i < 1500 && spots.length < STARS; i++) { // 자리가 모자라면 조금씩 촘촘히
        x = 9 + (.5 + i * .7548777 + hash(i) * .05) % 1 * (W - 18); y = 9 + (.5 + i * .5698403 + hash(i * 3.7) * .05) % 1 * (low - 12); if (!i) { x = W * .60; y = 106; }
        if (x < 232 && y < 114 || Math.hypot(x - e[0], y - e[1]) < e[2] + 14) continue; c = ((x - W / 2) / k + CX) / 2; if (y > py(Math.min(t[cl(Math.round(c - 2), 0, t.length - 1)], t[cl(Math.round(c), 0, t.length - 1)], t[cl(Math.round(c + 2), 0, t.length - 1)])) - 5) continue;
        ok = true; for (c = 0; c < spots.length && ok; c++) ok = Math.hypot(x - spots[c][0], y - spots[c][1]) >= r; if (ok) spots.push([x, y]);
      }
    }
    return spots[n % spots.length] || [W * .6, 106];
  }

  // 지구: 지도를 공에 입혀 천천히 돌린다. 작아서(지름 82) 한 점씩 셈해도 가볍고, 한 번에 다 하지 않고 넷으로 나눠 새로 그린다
  var E = { c: mk(), a: 1.2, v: .035, row: 0, n: 0 };
  function earthAt() { var r = 36 * cl(W / 400, .88, 1.1); return [W - 30 - r, 36 + r, r]; }
  // 해: 화면에 보이는 자리가 곧 시각이다. 아침은 왼쪽 땅 가까이, 낮은 글자와 지구 사이 높이, 저녁은 오른쪽 땅 가까이
  function sunAt(P) { if (!P.sol) return null; var low = py(SC.sky); return [W * P.sol[0], P.sol[1] < 0 ? 54 : 104 + (low - 104) * P.sol[1], 13.5 * cl(W / 400, .9, 1.15)]; }
  function sun(c, P) { // 공기가 없어 물들지 않는 하얀 해. 눈부심만 살짝 번진다
    var p = sunAt(P), q, i; if (!p) return; c.globalCompositeOperation = "lighter"; halo(c, p[0], p[1], p[2] * 6.4, "255,250,240", .27); halo(c, p[0], p[1], p[2] * 2.6, "255,252,246", .75); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.fillStyle = "#fffdf6"; c.beginPath(); c.arc(p[0], p[1], p[2], 0, 6.3); c.fill();
  }
  function globe() {
    if (E.map || !I.globe) return !!E.map; var im = I.globe, c = mk(), x; c.width = E.w = im.width; c.height = im.height; E.h = im.height / 2; x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0); try { E.map = x.getImageData(0, 0, c.width, c.height).data; } catch (e) { return false; } drop(c); return true;
  }
  function lay(P, n) { // 자리마다 바뀌지 않는 셈(지도의 어디를 볼지, 얼마나 밝은지)은 한 번만 해 둔다
    var r = earthAt()[2] * D, R = n / 2, x, y, X, Y, X2, Y2, q, z, p = 0, l, v, a, b, rim, s = P.earth, ct = Math.cos(.36), sn = Math.sin(.36), o = E.d.data; E.g = new Float32Array(n * n * 5); E.lit = P.earth;
    for (y = 0; y < n; y++) for (x = 0; x < n; x++, p++) {
      X = (x + .5 - R) / r; Y = (R - y - .5) / r; q = X * X + Y * Y; b = p * 5; E.g[b] = -9; o[p * 4 + 3] = 0; if (q > 1.24) continue; l = X * s[0] + Y * s[1];
      if (q > 1) { z = (Math.sqrt(q) - 1) / .115; rim = Math.max(0, 1 - z); o[p * 4] = 120; o[p * 4 + 1] = 178; o[p * 4 + 2] = 255; o[p * 4 + 3] = 190 * rim * rim * cl(.35 + l * .9, .10, 1); continue; } // 푸른 공기 테
      z = Math.sqrt(1 - q); l += z * s[2]; X2 = X * ct + Y * sn; Y2 = Y * ct - X * sn; a = cl((1 - Math.sqrt(q)) * r + .5, 0, 1); v = 190 * cl(.35 + l * .9, .10, 1); o[p * 4 + 3] = 255 * a + v * (1 - a);
      rim = Math.pow(1 - z, 2.2) * cl(l + .5, 0, 1) * .75; rim = 1 - (1 - rim) * a; E.g[b] = Math.atan2(X2, z) / 6.28319 + 2; E.g[b + 1] = cl((.5 - Math.asin(Y2) / Math.PI) * E.h - .5, 0, E.h - 1.01); E.g[b + 2] = cl(l * 1.5 + .10, .035, 1.08) * (1 - rim); E.g[b + 3] = rim; // 밝은 쪽은 해가 있는 쪽, 가장자리는 푸르게
    }
  }
  function sphere(P) { var R = Math.round(earthAt()[2] * 1.122 * D), n = R * 2; if (E.R === R && E.lit === P.earth) return; if (E.R !== R) { E.R = R; E.c.width = E.c.height = n; E.d = E.c.g.createImageData(n, n); } lay(P, n); E.full = true; }
  function turn(P) { // 네 번에 한 바퀴씩 새로 셈한다
    if (!globe()) return; sphere(P); var n = E.R * 2, w = E.w, h = E.h, w4 = w * 4, M = E.map, G, o, p, e, q, m, v, b, y, t, u, c, d, rim, f0, f1, f2, f3, k0, k1;
    if (E.full) E.row = 0; if (!E.row) { E.a0 = E.a / 6.28319; E.b0 = E.a * 1.25 / 6.28319; }
    G = E.g; o = E.d.data; p = n * n * E.row / 4 | 0; e = E.full ? n * n : n * n * (E.row + 1) / 4 | 0;
    for (; p < e; p++) {
      q = p * 5; if (G[q] < 0) continue; y = G[q + 1]; v = y | 0; y -= v; d = G[q + 2]; rim = G[q + 3];
      t = (G[q] + E.a0) % 1 * w; m = t | 0; b = t - m; u = (m + 1) % w; k0 = (v * w + m) * 4; k1 = (v * w + u) * 4; f0 = (1 - b) * (1 - y); f1 = b * (1 - y); f2 = (1 - b) * y; f3 = b * y;
      t = (G[q] + E.b0) % 1 * w; m = t | 0; b = t - m; u = ((v + h) * w + (m + 1) % w) * 4; m = ((v + h) * w + m) * 4; c = ((M[m] * (1 - b) + M[u] * b) * (1 - y) + (M[m + w4] * (1 - b) + M[u + w4] * b) * y) / 255; b = (1 - c) * d; c = 250 * c * d; q = p * 4;
      o[q] = (M[k0] * f0 + M[k1] * f1 + M[k0 + w4] * f2 + M[k1 + w4] * f3) * b + c + 120 * rim; o[q + 1] = (M[k0 + 1] * f0 + M[k1 + 1] * f1 + M[k0 + w4 + 1] * f2 + M[k1 + w4 + 1] * f3) * b + c + 178 * rim; o[q + 2] = (M[k0 + 2] * f0 + M[k1 + 2] * f1 + M[k0 + w4 + 2] * f2 + M[k1 + w4 + 2] * f3) * b + c + 250 * rim;
    }
    if (E.full || E.row === 3) E.c.g.putImageData(E.d, 0, 0); E.row = E.full ? 0 : (E.row + 1) % 4; E.full = false;
  }

  // ----- 뒤 그림을 한 장으로 모은다. 몇 장에 나눠 하고, 다 되면 한꺼번에 바꾼다 -----
  function sheetOf(o, L) { return I[SC.items[o].g + "-" + L]; }
  function living() { return GROW.filter(function (o) { return shows(o, st.days) && !pops.some(function (p) { return p.n === o[0]; }); }).sort(function (a, b) { return a[2] - b[2]; }); }
  function shades(c, L, a) { c.globalAlpha = a; living().forEach(function (o) { var q = SC.items[o[0]].sh[L]; if (q) c.drawImage(sheetOf(o[0], L + "-sh"), q[0], q[1], q[2], q[3], px(q[4]), py(q[5]), q[2] * k, q[3] * k); }); c.globalAlpha = 1; }
  function thing(c, o, L, s, by) { // 살림 하나. s: 튀어나올 때 크기
    var it = SC.items[o], q = it.s, z = L === "fire" ? FS : 1, w = q[2] / ZI, h = q[3] / ZI, im = sheetOf(o, L); s = s || 1; by = by || s; c.drawImage(im, q[0] * z, q[1] * z, q[2] * z, q[3] * z, px(it.x + w / 2 * (1 - s)), py(it.y + (h - 4) * (1 - by)), w * s * k, h * by * k);
  }
  function land(c, L) { var im = I["land-" + L]; c.drawImage(im, 0, 0, im.width, im.height, px(0), py(SC.land), W0 * k, im.height * W0 / im.width * k); im = I["bloom-" + L]; if (BACK.bloom && im) c.drawImage(im, px(0), py(0), W0 * k, H0 * k); }
  function size(c, z) { c.width = Math.round(W * z); c.height = Math.round(H * z); c.g.setTransform(z, 0, 0, z, 0, 0); return c.g; }
  function level() { return cl(P0().fire * (.78 + .22 * (1 - Math.exp(-st.days / 13)) + .22 * (st.all ? 1 : st.part || 0)), 0, 1.25); } // 날이 쌓이고 오늘 할수록 등불이 밝아진다
  function P0() { return look || sky(); }
  function plan() { // 할 일을 잘게 나눈다
    var P = sky(), B = mk(), M = mk(), F, c, S = [];
    S.push(function () {
      look = P; c = size(B, D); var q = c.createLinearGradient(0, 0, 0, H); P.s.forEach(function (s, i) { q.addColorStop(i / 2, s); }); c.fillStyle = q; c.fillRect(0, 0, W, H);
    });
    S.push(function () {
      if (BACK.milky && I.sky) { c.globalCompositeOperation = "lighter"; c.globalAlpha = P.haze; c.drawImage(I.sky, 0, 0, W, py(SC.sky - 20)); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; } if (P.star) tiny(c, P); sun(c, P);
    });
    S.push(function () { globe(); });
    S.push(function () { if (E.map) { sphere(P); E.full = false; E.row = 0; } }); // 지구는 나눠서 미리 셈해 둔다
    S.push(function () { if (P.star) eachStar(function (n, p, old) { if (old) { c.fillStyle = "rgba(255,240,214,.62)"; c.beginPath(); c.arc(p[0], p[1], 1.05, 0, 6.3); c.fill(); } else spark(c, p[0], p[1], starR(n), n, .80); }); turn(P); });
    S.push(function () { land(c, P.base); prints(c, P); shades(c, P.base, P.shade); turn(P); });
    S.push(function () { living().forEach(function (o) { thing(c, o[0], P.base); }); turn(P); });
    S.push(function () { // 땅만 남긴 틀: 인형 그림자는 땅에만 진다. 별이 가렸는지도 이것으로 안다
      var m = size(M, .5), z, a, n, p; land(m, P.base); living().forEach(function (o) { thing(m, o[0], P.base); }); open = [];
      try { a = m.getImageData(0, 0, M.width, M.height).data; } catch (e) { a = null; }
      if (P.star) eachStar(function (n, p, old) { z = a ? a[((p[1] / 2 | 0) * M.width + (p[0] / 2 | 0)) * 4 + 3] : 0; if (!(z > 90)) open.push([n, p[0], p[1], old ? 1.6 : starR(n)]); });
      m = size(M, .5); living().forEach(function (o) { thing(m, o[0], P.base); }); m.fillStyle = "#000"; m.fillRect(px(SC.post[0] - 4), 0, 8 * k, py(SC.post[1])); a = I["land-" + P.base]; m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = "source-out"; m.drawImage(a, 0, 0, a.width, a.height, px(0) / 2, py(SC.land) / 2, W0 * k / 2, a.height * W0 / a.width / 2 * k); m.globalCompositeOperation = "source-over"; m.clearRect(0, 0, M.width, py(SC.sky + 14) / 2);
    });
    if (P.f > .02) S.push(function () { F = mk(); var f = size(F, 1), a = level(); f.fillStyle = "#000"; f.fillRect(0, 0, W, H); land(f, "fire"); shades(f, "fire", .5); });
    if (P.f > .02) S.push(function () { var f = F.g, a = level(); living().forEach(function (o) { thing(f, o[0], "fire"); }); c.globalCompositeOperation = "lighter"; c.globalAlpha = Math.min(1, a); c.drawImage(F, 0, 0, W, H); if (a > 1) { c.globalAlpha = a - 1; c.drawImage(F, 0, 0, W, H); } c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; drop(F); });
    folk.forEach(function (f) { S.push(function () { var q = frame(f); if (q) compose(f, q, P, Math.round(level() * 50) / 50); }); }); // 첫 장에 몰리지 않게 인형도 하나씩 미리
    S.push(function () { // 창과 등에서 번지는 빛
      c.globalCompositeOperation = "lighter"; living().forEach(function (o) { var it = SC.items[o[0]]; (it.win || []).forEach(function (b) { halo(c, px(b[0]), py(b[1]), 20 * b[2] * k, "255,168,74", .10 + P.f * .34); }); (it.lamp || []).forEach(function (b) { halo(c, px(b[0]), py(b[1]), 9 * k, "255,150,60", .5); }); }); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
      if (P.dim < 1) { c.fillStyle = "rgba(8,9,14," + (1 - P.dim) + ")"; c.fillRect(0, 0, W, H); } if (P.dim < 1 && P.sol) { var q = sunAt(P); c.fillStyle = "#f6f3ea"; c.beginPath(); c.arc(q[0], q[1], q[2], 0, 6.3); c.fill(); } // 어두운 화면에서도 해는 하얗게
      drop(BG); drop(GM); BG = B; GM = M; turn(P);
    }); return S;
  }
  function bake() { if (!steps) { if (!dirty || !backed(sky())) return; dirty = false; steps = plan(); steps.W = W; steps.H = H; } if (steps.W !== W || steps.H !== H) { steps = null; dirty = true; return; } steps.shift()(); if (!steps.length) { steps = null; baked = true; } }
  var baked = false, NEW = 24;
  function eachStar(fn) { var N = Math.min(st.days, STARS), n; for (n = 0; n < N; n++) fn(n, starAt(n), n < N - NEW); } // 최근 스물네 번은 또렷한 별, 그 전 것은 잔별로 잦아든다
  function starR(n) { return n % 9 === 4 || !n ? 5.6 : 2.7 + hash(n * 4.4) * 1.5; }
  function tiny(c, P) { // 잔별: 크기 셋, 색 셋. 낮에는 수를 줄인다
    var L = Math.round(TINY.length * P.tiny), top = py(SC.sky) - 10; TINY.slice(TINY.length - L).forEach(function (s) { if (s[0] * W < 224 && s[1] * top < 108) return; var b = s[2], r = b > .93 ? 1.25 : b > .62 ? .85 : .55, a = (b > .93 ? .7 : .22 + .34 * s[3]); c.fillStyle = "rgba(" + (s[3] > .72 ? "255,222,180," : s[3] < .28 ? "186,208,255," : "240,240,250,") + a.toFixed(2) + ")"; c.beginPath(); c.arc(s[0] * W, s[1] * top, r, 0, 6.3); c.fill(); });
  }

  // ----- 발자국: 집에서 매트로, 매트에서 절구로. 달에는 바람이 없어 지워지지 않는다. 새로 걸은 자리도 남는다 -----
  var FEET = [];
  function trail(a, b, n, s) { for (var j = 0, u; j < n; j++) { u = (j + .5) / n; FEET.push([a[0] + (b[0] - a[0]) * u + (hash(s + j) - .5) * 1.2, a[1] + (b[1] - a[1]) * u + Math.sin(u * 3.14 + s) * 1.6 + (j % 2 ? 2.1 : -2.1), b[0] > a[0] ? 1 : -1, 1]); } }
  function path() { // 날이 쌓일수록 길이 또렷해진다
    var d = st.days, n = FEET.mine || [], h = SC.items.house, m = SC.mat; FEET = []; if (d >= 2 && h) trail([h.x + h.s[2] / ZI * .55, h.y + h.s[3] / ZI + 3], [m[0] - 62, m[1] - 3], 4, 5); if (d >= 8) trail([m[0] + 66, m[1] + 6], [SC.mortar[0] - 32, m[1] + 8], 7, 21);
    FEET.mine = n;
  }
  function print(c, P, f) { // 우묵한 자리와 해 반대쪽의 밝은 턱
    if (Math.pow((f[0] - SC.mat[0]) / 65, 2) + Math.pow((f[1] - SC.mat[1]) / 19, 2) < 1) return; var x = px(f[0]), y = py(f[1]), r = 3.7 * k * f[3], o = P.sun[0] > 0 ? 1 : -1, q = c.createLinearGradient(x - r * o, 0, x + r * o, 0); q.addColorStop(0, "rgba(" + P.print + ")"); q.addColorStop(.45, "rgba(" + P.print.replace(/[^,]+$/, function (a) { return a * .6; }) + ")"); q.addColorStop(.72, "rgba(" + P.lip.replace(/[^,]+$/, "0") + ")"); q.addColorStop(1, "rgba(" + P.lip + ")"); c.fillStyle = q; c.beginPath(); c.ellipse(x, y, r, r * .46, 0, 0, 6.3); c.fill();
  }
  function prints(c, P) { path(); FEET.forEach(function (f) { print(c, P, f); }); FEET.mine.forEach(function (f) { print(c, P, f); }); }
  function tread(f, s) { var p = [CX + f.x * U + s * 5, f.fy + arc(f.x) + rnd(-1, 2.5), f.d, 1]; if (Math.abs(p[0] - SC.mat[0]) < 56 && Math.abs(p[1] - SC.mat[1]) < 14) return; FEET.mine.push(p); if (FEET.mine.length > 40) FEET.mine.shift(); if (baked) print(BG.g, look, p); }

  // ----- 인형 -----
  var COUNT = ["하나", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟"], EX = ["squat", "push", "situp"], folk = [], bits = [], pops = [], seen = null, party = 0, hold = null, duetIn = 16, flare = 0, X = mk();
  function ex(m) { return EX.indexOf(m) >= 0; }
  function add(i, fresh) { var c = CAST[i], f = { a: c[0], i: i, lead: !i, x: c[2], home: c[2], lo: c[3], hi: c[4], fy: c[5], sc: c[6], face: c[7], d: c[7], z: 0, vz: 0, m: "idle", mm: "idle", vis: null, t: rnd(0, 1), left: 1, n: 0, seg: "loop", base: 0, q: [], bag: [], cv: mk(), blink: rnd(1, 4), mood: "open", ix: 0 }; folk.push(f); return f; }
  function set(f, m, left) { f.m = f.mm = has(f.a, m) ? m : "idle"; f.t = 0; f.left = left; f.n = 0; f.seg = J.doll[f.a][f.m].pre ? "in" : "loop"; f.out = false; }
  function start(f, s) { f.s = s; set(f, s.m, s.s || (s.n || 1) * J.doll[f.a][has(f.a, s.m) ? s.m : "idle"].sec); f.reps = s.n || 0; f.fast = s.fast || 1; f.done = null; if (s.to != null) { f.to = cl(s.to, f.lo, f.hi); f.d = f.to > f.x ? 1 : -1; } if (s.say) say(f, s.say, 1.4); if (s.go) s.go(f); }
  function seat(f, m) { return has(f.a, m) && J.doll[f.a][m].seat; }
  function resting() { return st.all && !!P0().moon; }
  function next(f) { // 다음 동작으로. 앉고 서고 돌아서는 사이 동작을 끼워 넣는다
    var s, b, d; if (!f.q.length) choose(f); s = f.q[0]; if (!has(f.a, s.m)) s = f.q[0] = { m: "idle", s: 1 }; b = seat(f, s.m) ? 1 : 0; d = s.m === "walk" ? (Math.abs(cl(s.to, f.lo, f.hi) - f.x) < .05 ? 0 : cl(s.to, f.lo, f.hi) > f.x ? 1 : -1) : s.d;
    if (s.m === "walk" && !d) { f.q.shift(); return next(f); }
    if (d && d !== f.d) { if (f.base) return start(f, { m: "down", back: 1 }); return start(f, { m: "turn" }); }
    if (b !== f.base) return start(f, { m: "down", back: f.base }); f.q.shift(); start(f, s);
  }
  function act(f, L, now) { if (!now && f.q.some(function (s) { return s.m === "jump"; })) return; f.q = L; if (now && f.m !== "held" && f.z <= 0) { f.out = true; f.left = 0; f.hurry = 2.2; } } // 하던 것을 마무리하고 이 차례로. 눌러서 뛸 차례가 남아 있으면 저희끼리 노는 일은 끼어들지 않는다

  // 무엇을 할지. 주인공은 오늘 다음 동작을 먼저 해 보이고, 같은 순서가 되풀이되지 않게 섞는다
  function choose(f) {
    var b, x; if (party > 0) { f.q = [{ m: "jump" }, { m: "cheer", n: 2 }]; return; }
    if (f.lead) {
      if (resting()) { f.q = [{ m: "sleep", s: 1e9 }]; return; }
      if (Math.abs(f.x - f.home) > .05) { f.q = [{ m: "walk", to: f.home }]; return; } // 걷다가 눌려 멈췄으면 매트로 돌아간다
      if (!f.bag.length) f.bag = ["ex"].concat(shuffle(["sit", "look", "walk", "wave", "ex"])).concat("ex"); b = f.bag.shift(); if (b === "ex") { f.turn = (f.turn || 0) + 1; x = f.turn === 1 && st.next && has(f.a, st.next) ? st.next : EX[(EX.indexOf(st.next) + 3 + f.turn - 1) % 3]; f.q = [{ m: x, n: 6, d: 1 }]; clapAlong(x); return; }
      f.q = b === "walk" ? [{ m: "walk", to: f.lo }, { m: "idle", s: 1.5 }, { m: "look", n: 1 }, { m: "walk", to: f.home }] : b === "sit" ? [{ m: "sit", n: 1, d: 1 }] : b === "look" ? [{ m: "look", n: 3, d: 1 }] : [{ m: "wave", n: 1, d: 1 }]; return;
    }
    if (f.i === 2) { if (!f.bag.length) f.bag = shuffle(["sit", "sit", "clap", "wave", "sit"]); b = f.bag.shift(); f.q = [{ m: b, n: b === "sit" ? 2 : b === "clap" ? 6 : 1, d: 1 }]; return; }
    if (!f.bag.length) f.bag = ["pound"].concat(shuffle(["pound", "squat", "look", "walk", "eat"])); b = f.bag.shift(); if (Math.abs(f.x - f.home) > .05 && b !== "walk") f.q.push({ m: "walk", to: f.home });
    f.q.push(b === "pound" ? { m: "pound", n: 10, d: -1 } : b === "squat" ? { m: "squat", n: 6, d: -1 } : b === "walk" ? { m: "walk", to: rnd(0, 1) < .5 ? f.lo : f.hi } : b === "eat" ? { m: "eat", n: 3, d: -1 } : { m: "look", n: 2, d: -1 });
  }
  function clapAlong() { var f = folk[1], s = folk[2]; if (f && f.z <= 0 && Math.random() < .55 && f.m !== "held") { act(f, [{ m: "look", n: 1, d: -1 }, { m: "clap", n: 14, d: -1 }]); } if (s && Math.random() < .7 && s.m !== "held") act(s, [{ m: "clap", n: 14, d: 1 }]); }
  // 가끔 둘이 함께 하는 일: 인사, 떡 나눠 먹기, 같이 뛰기, 하늘 보기
  var DUET = [];
  function duet() {
    var a = folk[0], b = folk[1], c = folk[2], w; if (!b || party > 0 || resting() || hold || a.z > 0 || b.z > 0) return; if (!DUET.length) DUET = shuffle(["hi", "mochi", "jump"]); w = DUET.pop();
    if (w === "hi") { act(a, [{ m: "look", n: 1, d: 1 }, { m: "wave", n: 1, d: 1, say: "안녕!" }]); act(b, [{ m: "look", n: 2, d: -1 }, { m: "wave", n: 1, d: -1, say: "왔구나!" }]); }
    if (w === "mochi") { act(b, [{ m: "wave", n: 1, d: -1, say: "떡 먹자" }, { m: "eat", n: 4, d: -1 }]); act(a, [{ m: "look", n: 1, d: 1 }, { m: "eat", n: 4, d: 1, say: "냠냠" }]); if (c) act(c, [{ m: "sit", n: 2, d: 1 }]); }
    if (w === "jump") folk.forEach(function (f, n) { act(f, [{ m: "jump", d: f.face, say: n ? "" : "하나, 둘!" }, { m: "cheer", n: 2, d: f.face }]); });
  }

  function build() {
    var d = st.days, fresh = seen !== null, now = {};
    var before = seen ? seen.d : 0; now.d = d;
    GROW.forEach(function (o) { if (shows(o, d)) { now[o[0]] = 1; if (fresh && d > before && !seen[o[0]]) pops.push({ n: o[0], name: o[3], t: -.35 * pops.length - .1 }); } }); pops = pops.filter(function (p) { return now[p.n]; }); seen = now;
    CAST.forEach(function (c, i) { var f = folk.filter(function (o) { return o.i === i; })[0]; if (d >= c[1] && !f && J.doll[c[0]] && J.doll[c[0]].idle) { f = add(i); if (fresh && i) { f.q = [{ m: "jump", say: "안녕!" }, { m: "wave", n: 1 }]; dust(f.x, f.fy, 1); } next(f); } else if (d < c[1] && f) folk.splice(folk.indexOf(f), 1); }); folk.sort(function (a, b) { return a.i - b.i; });
    if (fresh && pops.length) folk.forEach(function (f) { act(f, [{ m: "look", n: 1 }, { m: "cheer", n: 2, d: f.face }], true); });
    dirty = true;
  }

  // 뛰기: 웅크렸다가(.28초) 떠올라(1.85초) 천천히 내려온다. 높이는 달의 무게로 셈한다
  var JT = [.28, 1.85, .36], JH = G * 1.85 * 1.85 / 8;
  function ceil(f) { return px(CX + f.x * U) - 44 * k < 226 ? Math.max(.4, (py(f.fy) - 132 * k * f.sc - 112) / V / k) : 9; } // 글자 밑까지만 오른다
  function jumpAt(f, n) { var t = f.t, u; if (t < JT[0]) { f.z = 0; return t / JT[0] * 5; } t -= JT[0]; if (t < JT[1]) { u = t / JT[1]; f.z = 4 * u * (1 - u) * Math.min(ceil(f), JH * (f.s && f.s.h || 1)); return 5 + u * 15.5; } f.z = 0; return Math.min(n - 1, 20.5 + (t - JT[1]) / JT[2] * (n - 21)); }
  function frame(f) { // 지금 보일 장: [그림들, 장 번호]. 그림을 아직 못 받았으면 하던 모습 그대로 둔다
    var m = f.m, h = clip(f.a, m, f.d), d, n, q, i, p; if (!h) { m = f.vis; if (!m) return null; h = clip(f.a, m, f.d); f.late = true; if (!h) return f.kept ? { keep: 1, d: J.doll[f.a][m], i: f.ix, m: m } : null; d = J.doll[f.a][m]; return { h: h, d: d, i: Math.min(f.ix, d.f.length - 1), m: m }; } f.late = false;
    d = J.doll[f.a][m]; p = d.pre; n = d.f.length - p; f.vis = m;
    if (m === "turn") { q = f.t / .34; i = q < .5 ? Math.floor(q * 2 * n) : n - 1 - Math.floor((q - .5) * 2 * n); i = cl(i, 0, n - 1); }
    else if (m === "down") { i = cl(Math.floor(f.t / .85 * n), 0, n - 1); if (f.s && f.s.back) i = n - 1 - i; }
    else if (m === "jump") i = cl(Math.round(jumpAt(f, n)), 0, n - 1);
    else if (f.seg === "in") i = cl(Math.floor(f.t / slot(m)), 0, p - 1) - p;
    else if (f.seg === "out") i = -1 - cl(Math.floor(f.t / slot(m)), 0, p - 1);
    else { q = f.t / d.sec % 1; i = d.mode === 0 ? Math.floor(q * n) % n : Math.round((d.mode === 1 ? (1 - Math.cos(q * 6.2832)) / 2 : q < d.mode ? ease(q / d.mode) : ease((1 - q) / (1 - d.mode))) * (n - 1)); }
    f.ix = i + p; return { h: h, d: d, i: f.ix, m: m };
  }
  function ease(x) { return x * x * (3 - 2 * x); }
  function slot(m) { return m === "push" ? .060 : m === "situp" ? .050 : m === "sleep" ? .12 : m === "eat" ? .07 : .055; }
  function foot(f) { return [px(CX + f.x * U), py(f.fy + arc(f.x)) - f.z * V * k]; }
  function glow(P) { var n = "glow" + P.id, c = STAMP[n], q, v, u; if (c) return c; c = STAMP[n] = mk(); c.width = c.height = 80; q = c.g.createRadialGradient(40, 40, 0, 40, 40, 40); v = Math.round(255 * P.key); u = P.fire > .3 ? .80 : 1; [[0, 1], [.45, .8], [.75, .3], [1, 0]].forEach(function (s) { q.addColorStop(s[0], "rgba(" + v + "," + Math.round(v * (1 + u) / 2) + "," + Math.round(v * u) + "," + s[1] + ")"); }); c.g.fillStyle = q; c.g.fillRect(0, 0, 80, 80); return c; }
  // 한 장을 만든다: 색 × 그늘 × 시각의 색 + 등불빛
  function compose(f, r, P, fk) {
    var a, q = r.d.f[r.i], id = r.m + r.i + side(P, f.d) + P.id + fk, c = f.cv, x = c.g, w = q[2], h = q[3], t = f.i === 2 ? P.d2 || P.d : P.d; if (r.keep || f.id === id) return q; f.id = id; f.kept = true;
    if (c.width < w || c.height < h) { c.width = Math.max(c.width, w + 8); c.height = Math.max(c.height, h + 8); } x.save(); x.beginPath(); x.rect(0, 0, w + 3, h + 3); x.clip(); x.clearRect(0, 0, w + 3, h + 3); x.drawImage(r.h.a, q[0], q[1], w, h, 0, 0, w, h);
    x.globalCompositeOperation = "multiply"; x.drawImage(r.h.s, q[0] / 2, q[1] / 2, w / 2, h / 2, 0, 0, w, h); if (t) { x.fillStyle = t; x.fillRect(0, 0, w, h); }
    if (P.key && r.d.e[r.i]) { a = r.d.e[r.i]; a = a[2] || a[0] || a[1]; if (a) { x.globalCompositeOperation = "color-dodge"; x.globalAlpha = f.lead ? 1 : .28; x.drawImage(glow(P), (a[0] / 10 - q[4]) * Z - 42 * Z, (a[1] / 10 - q[5]) * Z - 54 * Z, 80 * Z, 80 * Z); x.globalAlpha = 1; } } // 얼굴이 먼저 읽히게, 얼굴 둘레만 빛을 조금 더 준다
    if (r.h.f && fk > .02) { x.globalCompositeOperation = "lighter"; x.globalAlpha = Math.min(1, fk); x.drawImage(r.h.f, q[0] / 2, q[1] / 2, w / 2, h / 2, 0, 0, w, h); x.globalAlpha = 1; }
    x.globalCompositeOperation = "destination-in"; x.drawImage(r.h.a, q[0], q[1], w, h, 0, 0, w, h); x.restore();
    a = f.sh || (f.sh = mk()); w = Math.ceil(w / 2); h = Math.ceil(h / 2); if (a.width < w || a.height < h) { a.width = Math.max(a.width, w + 4); a.height = Math.max(a.height, h + 4); } a.g.imageSmoothingQuality = "high"; a.g.clearRect(0, 0, a.width, a.height); a.g.drawImage(c, 0, 0, q[2], q[3], 0, 0, q[2] / 2, q[3] / 2); return q; // 그림자에 쓸 작은 모양. 크게 눌러 눕혀도 가장자리가 계단지지 않는다
  }
  // 그림자: 인형 모양을 빛 반대쪽 땅에 눕힌다. 살림 위에는 지지 않게 땅 틀(GM)로 오려 낸다
  function shadows(A, P) {
    var y0 = py(SC.sky + 6), h = H - y0, z = .75 * D, s = SH.g, w2 = Math.ceil(W * z), h2 = Math.ceil(h * z), lg; if (h < 4) return; if (SH.width !== w2 || SH.height !== h2) { SH.width = w2; SH.height = h2; }
    P.cast.forEach(function (L) {
      var M = []; A.forEach(function (o) {
        var f = o.f, q = o.q, X0 = px(CX + f.x * U), Y0 = py(f.fy + arc(f.x)), sx = L[0], sy = L[1], ax = L[2], ay = L[3], e = k * f.sc, lx, n, m, b = [1e9, 1e9, -1, -1]; if (L[5]) { lx = (CX + f.x * U - SC.lamp[0][0]) / U; n = (f.fy - SC.post[1]) / DEEP; ax = Math.hypot(lx, n) || 1; lx /= ax; ax = n / ax; sx = cl(lx * 1.3, -1.05, 1.05); sy = -ax * .37; ay = -lx * .286; ax = Math.max(.3, ax); }
        m = [z * ax * f.d, z * ay * f.d, -z * sx, z * sy, z * (X0 + sx * f.z * V * k), z * (Y0 - y0 - sy * f.z * V * k), f.sh, q, q[4] * e, q[5] * e, q[2] / Z * e, q[3] / Z * e];
        [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (c) { var x = m[8] + c[0] * m[10], y = m[9] + c[1] * m[11], u = m[0] * x + m[2] * y + m[4], v = m[1] * x + m[3] * y + m[5]; b[0] = Math.min(b[0], u); b[1] = Math.min(b[1], v); b[2] = Math.max(b[2], u); b[3] = Math.max(b[3], v); });
        b[0] = Math.max(0, Math.floor(b[0]) - 1); b[1] = Math.max(0, Math.floor(b[1]) - 1); b[2] = Math.min(w2, Math.ceil(b[2]) + 1); b[3] = Math.min(h2, Math.ceil(b[3]) + 1); b.m = [m];
        for (n = M.length - 1; n >= 0; n--) if (M[n][0] < b[2] && b[0] < M[n][2] && M[n][1] < b[3] && b[1] < M[n][3]) { q = M.splice(n, 1)[0]; q.m = q.m.concat(b.m); q[0] = Math.min(b[0], q[0]); q[1] = Math.min(b[1], q[1]); q[2] = Math.max(b[2], q[2]); q[3] = Math.max(b[3], q[3]); b = q; } M.push(b); // 겹치는 것끼리만 한데 묶는다
      });
      if (L[5]) { lg = s.createRadialGradient(px(SC.lamp[0][0]) * z, (py(SC.post[1]) - y0) * z, 115 * k * z, px(SC.lamp[0][0]) * z, (py(SC.post[1]) - y0) * z, 265 * k * z); lg.addColorStop(0, "#05060a"); lg.addColorStop(1, "rgba(5,6,10,0)"); } else lg = "#05060a"; // 등불에서 멀수록 옅다
      M.forEach(function (b) { // 그림자가 드는 네모만 칠한다
        var x1 = b[0], y1 = b[1], bw = b[2] - x1, bh = b[3] - y1; if (bw < 1 || bh < 1) return;
        s.save(); s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = "source-over"; s.beginPath(); s.rect(x1, y1, bw, bh); s.clip(); s.clearRect(x1, y1, bw, bh);
        b.m.forEach(function (m) { s.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]); s.drawImage(m[6], 0, 0, m[7][2] / 2, m[7][3] / 2, m[8], m[9], m[10], m[11]); });
        s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = "source-in"; s.fillStyle = lg; s.fillRect(x1, y1, bw, bh); s.globalCompositeOperation = "destination-in"; s.drawImage(GM, x1 / z * .5, (y0 + y1 / z) * .5, bw / z * .5, bh / z * .5, x1, y1, bw, bh); s.restore(); g.globalAlpha = 1 - Math.sqrt(1 - L[4]); [-.3, .3].forEach(function (d) { g.drawImage(SH, x1, y1, bw, bh, x1 / z + d, y0 + y1 / z + d, bw / z, bh / z); });
      });
    });
    A.forEach(function (o) { var f = o.f; g.globalAlpha = .55 * cl(1 - f.z * .55, 0, 1); if (g.globalAlpha > .02) { var c = STAMP.foot || footDark(), r = (seat(f, f.vis) ? 36 : f.vis === "push" ? 44 : 25) * k; g.drawImage(c, px(CX + f.x * U) - r, py(f.fy + arc(f.x)) - r * .20, r * 2, r * .44); } }); g.globalAlpha = 1;
  }
  function footDark() { var c = STAMP.foot = mk(), q; c.width = 64; c.height = 64; q = c.g.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, "rgba(6,7,12,.95)"); q.addColorStop(.5, "rgba(6,7,12,.55)"); q.addColorStop(1, "rgba(6,7,12,0)"); c.g.fillStyle = q; c.g.fillRect(0, 0, 64, 64); return c; }

  // ----- 눈과 입: 표정을 여기서 바꾼다 -----
  function mood(f) {
    if (f.m === "sleep" && f.seg !== "in") return "sleep"; if (f.blink < .13) return "shut"; if (f.moodT > 0) return f.moodIs;
    if (ex(f.m) && f.seg === "loop") return f.n >= 5 ? "smile" : f.n >= 2 && f.t / J.doll[f.a][f.m].sec % 1 > .38 ? "push" : "open"; if (f.m === "cheer" || f.m === "jump" && f.z > .1 || f.m === "clap" || party > 0) return "smile"; if (f.m === "eat") return f.t / 1.9 % 1 > .35 && f.t / 1.9 % 1 < .8 ? "yum" : "open"; if (f.m === "held") return "wow"; return "open";
  }
  var FC = mk();
  function face(f, r, P) { // 눈과 입은 작은 칸에 그린 뒤 인형 모양대로 오려 붙인다. 옆얼굴에서 얼굴 밖으로 나가지 않는다
    var e = r.d.e[r.i], q = r.d.f[r.i], z = f.sc * k, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n, x; if (!e) return; e.forEach(function (a) { if (!a) return; var u = (Math.abs(a[2]) + Math.abs(a[4])) * .13 * z + 2, v = (Math.abs(a[3]) + Math.abs(a[5])) * .13 * z + 2; x0 = Math.min(x0, a[0] * z / 10 - u); x1 = Math.max(x1, a[0] * z / 10 + u); y0 = Math.min(y0, a[1] * z / 10 - v); y1 = Math.max(y1, a[1] * z / 10 + v); }); if (x1 < x0) return;
    x0 = Math.floor(x0); y0 = Math.floor(y0); x1 = Math.ceil(x1) - x0; y1 = Math.ceil(y1) - y0; n = [Math.ceil(x1 * D), Math.ceil(y1 * D)]; if (FC.width < n[0] || FC.height < n[1]) { FC.width = Math.max(FC.width, n[0] + 8); FC.height = Math.max(FC.height, n[1] + 8); }
    x = FC.g; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, n[0] + 2, n[1] + 2); x.setTransform(D, 0, 0, D, -x0 * D, -y0 * D); feature(x, f, e, P);
    x.save(); x.beginPath(); x.rect(x0, y0, x1, y1); x.clip(); x.globalAlpha = 1; x.globalCompositeOperation = "destination-in"; x.drawImage(f.cv, 0, 0, q[2], q[3], q[4] * z, q[5] * z, q[2] / Z * z, q[3] / Z * z); x.restore(); g.drawImage(FC, 0, 0, n[0], n[1], x0, y0, n[0] / D, n[1] / D);
  }
  function feature(g, f, e, P) {
    var m = mood(f), i, q, s = f.sc * k / 10, lamp = P.f; g.save(); g.lineCap = g.lineJoin = "round";
    for (i = 0; i < 3; i++) {
      q = e[i]; if (!q) continue; g.save(); g.transform(q[2] * s, q[3] * s, -q[4] * s, -q[5] * s, q[0] * s, q[1] * s); // 가로는 볼 쪽, 세로는 아래가 +
      if (i < 2) {
        if (m === "open" || m === "wow") { g.fillStyle = "#15100e"; g.beginPath(); g.ellipse(0, 0, 1.06, 1.06 * (m === "wow" ? 1.12 : 1), 0, 0, 6.3); g.fill(); g.fillStyle = lamp > .5 ? "#ffe2b8" : "#fffaf0"; g.beginPath(); g.arc(-.30, -.40, .32, 0, 6.3); g.fill(); g.globalAlpha = .55; g.beginPath(); g.arc(.34, .42, .16, 0, 6.3); g.fill(); g.globalAlpha = 1; }
        else { g.strokeStyle = "#2a1b15"; g.lineWidth = .42; g.beginPath(); if (m === "smile" || m === "yum") g.arc(0, .45, .85, 3.5, 5.92); else if (m === "push") { q = i ? -1 : 1; g.moveTo(.75 * q, -.62); g.lineTo(-.62 * q, 0); g.lineTo(.75 * q, .62); } else g.arc(0, -.35, .85, .38, 2.76); g.stroke(); }
      } else {
        g.strokeStyle = "#5b3427"; g.lineWidth = .24; g.beginPath();
        if (m === "smile" || m === "wow") { g.fillStyle = "#7a3a2c"; g.moveTo(-.62, -.18); g.quadraticCurveTo(0, .02, .62, -.18); g.quadraticCurveTo(.5, 1.0, 0, 1.0); g.quadraticCurveTo(-.5, 1.0, -.62, -.18); g.fill(); g.fillStyle = "#e58a74"; g.beginPath(); g.ellipse(0, .72, .30, .20, 0, 0, 6.3); g.fill(); }
        else if (m === "push") { g.moveTo(-.55, .18); g.quadraticCurveTo(-.28, -.12, 0, .14); g.quadraticCurveTo(.28, .40, .55, .10); g.stroke(); }
        else if (m === "yum") { g.fillStyle = "#7a3a2c"; g.ellipse(0, .18, .26, .22 + .14 * Math.sin(T * 13), 0, 0, 6.3); g.fill(); }
        else { g.moveTo(-.62, -.10); g.quadraticCurveTo(-.32, .40, 0, 0); g.quadraticCurveTo(.32, .40, .62, -.10); g.stroke(); }
      } g.restore();
    } g.restore();
  }

  // ----- 알갱이: 달에서는 먼지도 흩날리지 않고 포물선으로 떨어진다 -----
  function bit(o) { bits.push(o); if (bits.length > 200) bits.shift(); }
  function dust(x, fy, s, X0) { for (var i = 0, a, v, n = Math.round(9 * s); i < n; i++) { a = i / n * 6.283 + rnd(-.2, .2); v = rnd(16, 30) * (.6 + .4 * s); bit({ k: "dust", x: X0 != null ? X0 : px(CX + x * U) + Math.cos(a) * 9 * k, y: py(fy) + Math.sin(a) * 2.5 * k, g: py(fy) + Math.sin(a) * v * .30 * k, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .28, z: 0, vz: rnd(14, 30) * (.5 + .5 * s), t: 0, L: 2, r: rnd(.7, 1.7) * k }); } }
  function flour(n) { var p = SC.mortar; for (var i = 0; i < n; i++) bit({ k: "flour", x: px(p[0]) + rnd(-12, 12) * k, y: py(p[1]), vx: rnd(-26, 26), vy: 0, z: 0, vz: rnd(26, 58), t: 0, L: 3, r: rnd(.6, 1.5) * k }); }
  function heart(f) { var p = foot(f); bit({ k: "heart", x: p[0] + rnd(-8, 8) * k, y: p[1] - 112 * k, vx: rnd(-4, 4), vy: -15, t: 0, L: 1.7, r: rnd(5, 7) * k }); }
  function paper(n, x) { for (var i = 0; i < n; i++) bit({ k: "paper", x: x + rnd(-6, 6), y: py(182), vx: rnd(-46, 46), vy: 0, z: 0, vz: rnd(70, 142), t: 0, L: 9, r: rnd(2.2, 3.6) * k, w: rnd(0, 6), s: rnd(-2.2, 2.2), c: pick(["#e9a64b", "#f3e6cf", "#d27c12", "#b9cbe0"]) }); }

  // ----- 흔들리는 것: 초롱과 알전구 줄. 누가 뛰거나 누르면 흔들리다 천천히 멎는다 -----
  var lamp = { a: 0, v: 0 }, line = { y: 0, v: 0, y2: 0, v2: 0 }, mochi = { t: 9, a: 0 }, wink = { t: 5, on: false }, bulbs = 6;
  function thump(x, s) { lamp.v += (x > 0 ? -1 : 1) * .30 * s / (1 + Math.abs(x - .8) * .5); line.v += 26 * s; line.v2 += (x < 0 ? 1 : -1) * 20 * s; }
  function ropeAt(t) { var a = SC.rope[0], b = SC.rope[1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 4 * t * (1 - t) * (26 + line.y) + Math.sin(t * 6.283) * line.y2]; }
  function fireAt() { var p = SC.hook, l = SC.lamp[0][1] - p[1]; return [px(p[0] - Math.sin(lamp.a) * l), py(p[1] + Math.cos(lamp.a) * l)]; }

  // ----- 하늘을 지나가는 것: 인공위성과 작은 배 -----

  function step(dt) {
    T += dt; var i, f, b, d, was, n;
    if (party > 0) { was = party; party -= dt; if (Math.floor(was / 1.1) !== Math.floor(party / 1.1) && party > 1.5) paper(9, W * pick([.32, .5, .66, .88])); if (party <= 0) folk.forEach(function (f) { f.out = true; }); }
    if (flare > 0) flare = Math.max(0, flare - dt * .8);
    if (pops.length) { pops.forEach(function (p) { var a = p.t; p.t += dt; if (a < 0 && p.t >= 0) { var o = SC.items[p.n]; for (var i = 0; i < 3; i++) dust(0, o.y + o.s[3] / ZI - 3, .7, px(o.x + (.2 + i * .3) * o.s[2] / ZI)); if (p.name) { p.say = p.name; flare = 1; } } }); if (pops.some(function (p) { return p.t > (p.say ? 2.4 : .9); })) { pops = pops.filter(function (p) { return p.t <= (p.say ? 2.4 : .9); }); dirty = true; } }
    if (!resting()) { duetIn -= dt; if (duetIn < 0) { duetIn = rnd(34, 52); duet(); } }
    E.v += (.035 - E.v) * Math.min(1, dt * .8); E.a -= E.v * dt * 3; lamp.v += (-G / .62 * Math.sin(lamp.a) - lamp.v * .55) * dt; lamp.a += lamp.v * dt; line.v += (-150 * line.y - 2.2 * line.v) * dt; line.y += line.v * dt; line.v2 += (-210 * line.y2 - 2.6 * line.v2) * dt; line.y2 += line.v2 * dt; mochi.t += dt; wink.t -= dt; if (wink.t < 0) { wink.on = !wink.on; wink.t = wink.on ? rnd(1.5, 3) : rnd(12, 26); }
    for (i = 0; i < folk.length; i++) {
      f = folk[i]; f.blink -= dt; if (f.blink < 0) f.blink = rnd(2.2, 5); if (f.sayT > 0) f.sayT -= dt; if (f.moodT > 0) f.moodT -= dt; if (!has(f.a, f.m)) f.m = "idle"; d = J.doll[f.a][f.m];
      if (f.mm !== f.m) { f.mm = f.m; f.seg = "loop"; f.s = { m: f.m }; f.reps = 0; f.base = seat(f, f.m) ? 1 : 0; f.out = false; } // 밖에서 동작을 바꿔 준 때(시험용)
      if (hold && hold.f === f && hold.on) { f.t += dt; continue; }
      if (f.fall) { f.vz -= G * dt; f.z += f.vz * dt; f.t += dt; if (f.z <= 0) { f.z = 0; f.vz = 0; f.fall = false; dust(f.x, f.fy, 1); thump(f.x, .8); f.base = 0; start(f, { m: "jump" }); f.t = JT[0] + JT[1]; f.q = [{ m: "walk", to: f.home }, { m: "idle", s: .8, d: f.face }]; } continue; }
      if (f.late) continue; // 새 동작 그림이 올 때까지 그 자세로 기다린다
      was = f.t; f.t += dt * (f.hurry || 1) * (f.fast || 1);
      if (f.m === "turn") { if (was < .17 && f.t >= .17) f.d = -f.d; if (f.t >= .34) { f.hurry = 0; next(f); } continue; }
      if (f.m === "down") { if (f.t >= .85) { f.base = f.s.back ? 0 : 1; f.hurry = 0; next(f); } continue; }
      if (f.m === "jump") { b = JT[0] + JT[1]; if (was < JT[0] && f.t >= JT[0]) dust(f.x, f.fy, .5); if (was < b && f.t >= b) { f.z = 0; dust(f.x, f.fy, 1); thump(f.x, .6); tread(f, -1); tread(f, 1); } if (f.t >= b + JT[2]) { f.hurry = 0; next(f); } continue; }
      if (f.seg === "in") { if (f.t >= d.pre * slot(f.m)) { f.t -= d.pre * slot(f.m); f.seg = f.out ? "out" : "loop"; if (f.out) f.t = 0; } continue; }
      if (f.seg === "out") { if (f.t >= d.pre * slot(f.m)) { f.hurry = 0; next(f); } continue; }
      f.left -= dt; n = Math.floor(f.t / d.sec) > Math.floor(was / d.sec);
      if (n && ex(f.m)) { say(f, f.n >= 5 && f.lead ? "좋아!" : COUNT[f.n % 8], 1.15); f.n++; if (f.m === "situp") thump(f.x, .05); }
      if (f.m === "pound" && Math.floor(f.t / d.sec + .8) > Math.floor(was / d.sec + .8) && st.days >= 6) { mochi.t = 0; flour(4); lamp.v += .03; line.v += 3; }
      if (f.m === "walk") { b = f.to - f.x; n = false; f.z = .13 * Math.abs(Math.sin(f.t / d.sec * 6.283)); if (Math.floor(f.t / d.sec * 2) > Math.floor(was / d.sec * 2)) tread(f, Math.floor(f.t / d.sec * 2) % 2 ? 1 : -1); if (Math.abs(b) < .03 || b * f.d < 0) { f.z = 0; fin(f, d); } else f.x += f.d * Math.min(Math.abs(b), .60 * dt); continue; }
      if (f.m === "sleep" && Math.random() < dt * .5) { b = foot(f); bit({ k: "z", x: b[0] + 16 * k * f.d, y: b[1] - 84 * k, vx: 5, vy: -10, t: 0, L: 3, r: rnd(9, 14) * k }); }
      if (f.m === "eat" && n) heart(f);
      if (f.out && !(d.mode && f.t / d.sec % 1 > .12 && f.t / d.sec % 1 < .9) || (f.reps ? n && f.t / d.sec >= f.reps - .02 : f.left <= 0 && (n || d.mode === 0 && f.m === "idle"))) fin(f, d);
    }
    for (i = bits.length - 1; i >= 0; i--) { b = bits[i]; b.t += dt; b.x += b.vx * dt * k; b.y += b.vy * dt * k; if (b.vz != null) { b.vz -= (b.k === "paper" ? 34 : 62) * dt; b.z += b.vz * dt * k; if (b.z < 0) { b.z = 0; b.vx = b.vy = b.vz = 0; b.vz = null; b.L = Math.min(b.L, b.t + .5); } } if (b.t > b.L) bits.splice(i, 1); }
  }
  function fin(f, d) { if (ex(f.m)) { f.moodIs = "smile"; f.moodT = 1.6; } f.out = false; f.hurry = f.hurry || 0; if (d.pre && f.seg !== "out") { f.seg = "out"; f.t = 0; } else next(f); }

  // ----- 그리기 -----
  var STAMP = {}, HOME = SC.items.house || SC.items.house1;
  function halo(c, x, y, r, col, a) { if (a <= 0 || r <= 0) return; var s = STAMP[col], q; if (!s) { s = STAMP[col] = mk(); s.width = s.height = 128; q = s.g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, "rgba(" + col + ",1)"); q.addColorStop(.18, "rgba(" + col + ",.62)"); q.addColorStop(.45, "rgba(" + col + ",.20)"); q.addColorStop(.75, "rgba(" + col + ",.05)"); q.addColorStop(1, "rgba(" + col + ",0)"); s.g.fillStyle = q; s.g.fillRect(0, 0, 128, 128); } c.globalAlpha = Math.min(1, a); c.drawImage(s, x - r, y - r, r * 2, r * 2); }
  function star(col) { var c = STAMP[col], x; if (!c) { c = STAMP[col] = mk(); c.width = c.height = 48; x = c.g; x.fillStyle = col; x.beginPath(); x.moveTo(24, 0); x.quadraticCurveTo(24, 24, 48, 24); x.quadraticCurveTo(24, 24, 24, 48); x.quadraticCurveTo(24, 24, 0, 24); x.quadraticCurveTo(24, 24, 24, 0); x.fill(); x.beginPath(); x.arc(24, 24, 4.5, 0, 6.3); x.fill(); } return c; }
  function spark(c, x, y, r, n, a) { if (r > 6) halo(c, x, y, r * 2.2, "150,180,255", a * .30); c.globalAlpha = a; c.drawImage(star(n % 5 === 2 ? "#ffcf8f" : n % 7 === 3 ? "#cfe0ff" : "#fff6e2"), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; }
  function piece(b, x, y, a, s, flip) { var q = SC.bit[b]; g.save(); g.translate(x, y); if (a) g.rotate(a); if (flip) g.scale(-1, 1); s = (s || 1) * k; g.drawImage(I.bits, q[0], q[1], q[2], q[3], q[4] * s, q[5] * s, q[2] / ZI * s, q[3] / ZI * s); g.restore(); }
  // 하늘에 하나만: 인공위성이 천천히 건너간다. 날개가 해를 받아 가끔 반짝이고, 꼭지 등이 깜박인다
  var DR = Math.random() * .3;
  function drift(P) {
    var u = (T / 110 + .32 + DR) % 1, x = -50 + (W + 100) * u, y = 160 - 16 * Math.sin(u * 3.1416) + Math.sin(T * .4) * 1.5, a = .04 + Math.sin(T * .23) * .10, s = 1, n = P.star ? "2" : "", f, c = Math.cos(a), d = Math.sin(a);
    if (P.dim < 1) g.globalAlpha = .92; piece("station" + n, x, y, a, s); g.globalAlpha = 1; sat = [x, y]; g.globalCompositeOperation = "lighter";
    f = Math.max(0, Math.sin(T * .55) - .86) / .14; if (T - glint < 1.2) f = Math.sin((T - glint) / 1.2 * 3.14); if (f > 0) { var X = x + (c * 27 + d * 6) * k, Y = y + (d * 27 - c * 6) * k; halo(g, X, Y, 15 * k, "255,250,236", f * .8); g.drawImage(star("#fffaf0"), X - 11 * k * f, Y - 11 * k * f, 22 * k * f, 22 * k * f); }
    if (T * .8 % 1 < .22) halo(g, x + d * 23 * k, y - c * 23 * k, 9 * k, "255,120,60", .95); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  }
  var sat = null, glint = -9;
  function rope(P) {
    var n = 24, i, p, q, L = P.f, t; g.strokeStyle = L > .3 ? "#6d4a30" : "#4b3d33"; g.lineWidth = 1.3 * k; g.beginPath(); for (i = 0; i <= n; i++) { p = ropeAt(i / n); if (i) g.lineTo(px(p[0]), py(p[1])); else g.moveTo(px(p[0]), py(p[1])); } g.stroke();
    for (i = 0; i < bulbs; i++) { t = (i + .6) / (bulbs + .2); p = ropeAt(t); q = ropeAt(t + .01); piece(L > .3 ? "bulb2" : "bulb", px(p[0]), py(p[1]), cl((line.v2 * Math.cos(t * 6.283) + line.v * .5) * .004 * (i % 2 ? 1 : -1), -.5, .5), .92); }
    if (L > .02) { g.globalCompositeOperation = "lighter"; for (i = 0; i < bulbs; i++) { t = (i + .6) / (bulbs + .2); p = ropeAt(t); halo(g, px(p[0]), py(p[1] + 9), 17 * k, "255,140,44", L * (.40 + .14 * Math.sin(T * 1.7 + i * 1.9)) + flare * .3); } g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; }
  }
  function lip() { // 떡메가 절구 안으로 들어가게, 절구 앞턱을 떡메 위에 다시 그린다
    var c = SC.mortar, X = px(c[0]), Y = py(c[1]), e = k; g.save(); g.beginPath(); g.ellipse(X, Y, 20.5 * e, 6.2 * e, 0, 3.1416, 0, true);
    [[25.5, 0], [25.5, 7], [22.5, 14], [20, 22], [18, 34], [-18, 34], [-20, 22], [-22.5, 14], [-25.5, 7], [-25.5, 0]].forEach(function (q) { g.lineTo(X + q[0] * e, Y + q[1] * e); }); g.closePath(); g.clip();
    var x = (X - 27 * e) * D | 0, y = (Y - e) * D | 0, w = 54 * e * D | 0, h = 36 * e * D | 0; g.drawImage(BG, x, y, w, h, x / D, y / D, w / D, h / D); g.restore();
  }
  function draw() {
    if (dirty || steps) bake(); if (!baked) return; var P = look, a, q, r, s, fk = Math.round(level() * 50) / 50, A, i, p, u;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.drawImage(BG, 0, 0); g.setTransform(D, 0, 0, D, 0, 0);
    for (i = 0; i < open.length; i++) { s = open[i]; a = Math.sin(T * 1.1 + s[0] * 2.4); a = Math.max(0, a - .45) * 1.8; if (party > 0) a = cl(1.4 - Math.abs((6 - party) * 1.6 * W / 3.4 % (W * 1.3) - s[1]) / 60, 0, 1) || a; if (s[0] === st.days - 1 && (st.part || st.all)) a = 1; if (a > .03) spark(g, s[1], s[2], s[3] * (1 + a * .55), s[0], a); } // 반짝이는 별만 덧그린다. 축하할 때는 왼쪽부터 차례로 켜진다
    if (++E.n % 3 === 0 || E.full || E.v > .2) { turn(P); if (E.v > .2) { turn(P); turn(P); turn(P); } } p = earthAt(); if (E.R) { r = E.R / D; g.globalAlpha = P.dim < 1 ? .94 : 1; g.drawImage(E.c, p[0] - r, p[1] - r, r * 2, r * 2); g.globalAlpha = 1; }
    drift(P);
    pops.forEach(function (o) { if (o.t < 0) return; u = cl(o.t / .8, 0, 1); s = 1 + Math.pow(2, -9 * u) * Math.sin((u * 7.5 - .75) * 2.0944); if (u < .02) return; thing(g, o.n, P.base, cl(.6 + .4 * s, .05, 1.1), cl(s, .05, 1.14)); if (P.f > .02) { g.globalCompositeOperation = "lighter"; g.globalAlpha = Math.min(1, fk) * .8; thing(g, o.n, "fire", cl(.6 + .4 * s, .05, 1.1), cl(s, .05, 1.14)); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; } });
    if (st.days >= 11 && SC.rope) rope(P);
    p = SC.hook; piece("lantern", px(p[0]), py(p[1]), lamp.a); q = fireAt(); g.globalCompositeOperation = "lighter"; a = .10 + .5 * P.f; halo(g, q[0], q[1], (34 + 66 * P.f + 26 * flare) * k, "255,138,48", (a + flare * .3) * (1 + .03 * Math.sin(T * 2.1))); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    if (st.days >= 2 && wink.on && P.f > .3 && HOME && !pops.length) { q = (HOME.win || [])[1]; if (q) { g.fillStyle = "rgba(20,14,10,.72)"; g.beginPath(); g.ellipse(px(q[0]) - .5 * k, py(q[1]), 5.5 * k, 8 * k, 0, 0, 6.3); g.fill(); } } // 집 안에서 누가 창 앞을 지나간다
    if (st.days >= 6 && mochi.t < 1.1 && !pops.some(function (o) { return o.n === "mortar"; })) { u = mochi.t; s = Math.exp(-u * 4.2) * Math.cos(u * 17); p = SC.mortar; a = P.mochi; g.fillStyle = "rgba(" + a + ")"; g.beginPath(); var mx = px(p[0]), my = py(p[1]) - (3.5 - s * 5) * k, mw = (17.5 + s * 5) * k, mh = (6.4 - s * 4.4) * k; g.ellipse(mx, my, mw, mh, 0, 0, 6.3); g.fill(); g.fillStyle = "rgba(70,34,14,.13)"; g.beginPath(); g.ellipse(mx, my, mw, mh, 0, .1, 3.04); g.ellipse(mx, my - mh * .34, mw, mh * .8, 0, 3.04, .1, true); g.fill(); g.fillStyle = "rgba(255,255,255,.30)"; g.beginPath(); g.ellipse(mx - mw * .3, my - mh * .42, mw * .4, mh * .28, -.12, 0, 6.3); g.fill(); } // 떡은 아래가 살짝 그늘지고 위가 반들거린다
    A = []; folk.forEach(function (f) { var r = frame(f), q; if (!r) return; q = compose(f, r, P, fk); A.push({ f: f, r: r, q: q }); }); A.sort(function (a, b) { return a.f.fy - b.f.fy || b.f.i - a.f.i; }); if (GM.width > 1) shadows(A, P);
    A.forEach(function (o) { var f = o.f, q = o.q, e = k * f.sc, p = foot(f); g.save(); g.translate(p[0], p[1]); if (f.vis === "held") g.rotate(Math.sin(T * 3.2) * .09); if (f.d < 0) g.scale(-1, 1); g.drawImage(f.cv, 0, 0, q[2], q[3], q[4] * e, q[5] * e, q[2] / Z * e, q[3] / Z * e); face(f, o.r, P); g.restore(); f.top = p[1] + q[5] * e; if (f.vis === "pound") lip(); });
    bits.forEach(function (b) {
      u = b.t / b.L; r = b.r; s = b.y - (b.z || 0); if (b.k === "dust" || b.k === "flour") { g.globalAlpha = cl((b.L - b.t) * 3, 0, 1) * (b.k === "dust" ? .85 : .95); g.fillStyle = b.k === "dust" ? P.dust : "rgba(" + P.mochi + ")"; g.beginPath(); g.arc(b.x, s, r, 0, 6.3); g.fill(); return; }
      g.globalAlpha = cl((1 - u) * 3, 0, 1);
      if (b.k === "heart") { r *= 1 + .12 * Math.sin(b.t * 7); g.fillStyle = "#f0935a"; g.beginPath(); g.moveTo(b.x, b.y + r); g.bezierCurveTo(b.x - r * 1.8, b.y - r * .1, b.x - r * .9, b.y - r * 1.4, b.x, b.y - r * .4); g.bezierCurveTo(b.x + r * .9, b.y - r * 1.4, b.x + r * 1.8, b.y - r * .1, b.x, b.y + r); g.fill(); }
      else if (b.k === "leaf") { g.save(); g.translate(b.x, s); g.rotate(b.w + b.t * b.s); g.fillStyle = b.c; g.beginPath(); g.ellipse(0, 0, r, r * .62, 0, 0, 6.3); g.fill(); g.restore(); }
      else if (b.k === "ring") { g.strokeStyle = "rgba(255,190,110,.9)"; g.lineWidth = 1.6; g.beginPath(); g.arc(b.x, b.y, r + u * 26 * k, b.w - .75, b.w + .75); g.stroke(); }
      else if (b.k === "z") { g.strokeStyle = "#f3e6cf"; g.lineWidth = Math.max(1.6, r * .17); g.lineCap = g.lineJoin = "round"; r *= .5 + u * .5; a = b.x + Math.sin(b.t * 1.6) * 3; g.beginPath(); g.moveTo(a - r / 2, b.y - r / 2); g.lineTo(a + r / 2, b.y - r / 2); g.lineTo(a - r / 2, b.y + r / 2); g.lineTo(a + r / 2, b.y + r / 2); g.stroke(); }
      else if (b.k === "paper") { if (b.x < 236 && s < 118) return; g.save(); g.translate(b.x, s); g.rotate(b.w + b.t * b.s); g.scale(1, Math.cos(b.t * b.s * 1.4 + b.w)); g.fillStyle = b.c; g.fillRect(-r, -r * .55, r * 2, r * 1.1); g.restore(); }
    }); g.globalAlpha = 1;
    folk.forEach(function (f) { if (f.sayT > 0) bubble(f.say, px(CX + f.x * U), (f.top || foot(f)[1] - 120 * k) - 4, f.sayT); }); pops.forEach(function (o) { if (o.say && o.t > .3) { var t = SC.items[o.n]; bubble(o.say, px(t.x + t.s[2] / ZI / 2), py(t.y) - 3, 2.4 - o.t); } }); if (note) { if (T > note.t) note = null; else bubble(note.s, note.x, note.y, note.t - T); }
  }
  var FONT = '700 13px "Night Routine Sans", Pretendard, "Noto Sans KR", sans-serif', note = null;
  function say(f, t, s) { if (!t) return; f.say = t; f.sayT = s; }
  function tell(s, x, y) { note = { s: s, x: x, y: y, t: T + 1.8 }; }
  function talk(t) {
    var id = "say" + t, c = STAMP[id], x, w; if (c) return c; c = STAMP[id] = mk(); x = c.g; x.font = FONT; w = Math.ceil(x.measureText(t).width) + 18; c.width = w * 3; c.height = 87; x.setTransform(3, 0, 0, 3, 0, 0); x.font = FONT; c.w = w;
    x.fillStyle = "#f6ead5"; x.beginPath(); x.moveTo(12, 0); x.arcTo(w, 0, w, 24, 12); x.arcTo(w, 24, 0, 24, 12); x.arcTo(0, 24, 0, 0, 12); x.arcTo(0, 0, w, 0, 12); x.fill(); x.beginPath(); x.moveTo(w / 2 - 5, 23); x.lineTo(w / 2, 29); x.lineTo(w / 2 + 5, 23); x.fill(); x.fillStyle = "#231b14"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(t, w / 2, 12.5); return c;
  }
  function bubble(t, x, y, left) { if (!t) return; var c = talk(t), w = c.w, X0 = cl(x - w / 2, 6, W - w - 6), Y0 = Math.max(X0 < 214 ? 110 : 8, y - 29); g.globalAlpha = cl(left * 5, 0, 1); g.drawImage(c, X0, Y0, w, 29); g.globalAlpha = 1; }

  // ----- 크기, 손가락, 돌리기 -----
  function fit() { var w = el.clientWidth, h = el.clientHeight; if (!w || !h || w === W && h === H) return; W = w; H = h; k = Math.max(w / W0, SC.zoom * Math.min(w < 390 ? w / 390 : 1 + Math.max(0, w - 430) / 900, h / 400)); D = Math.min(window.devicePixelRatio || 1, 2); // 그림을 두 배로 찍어 두어서 그보다 촘촘해도 더 또렷해지지 않는다
    cv.width = Math.round(w * D); cv.height = Math.round(h * D); dirty = true; baked = false; E.R = 0; }
  function at(e) { var r = cv.getBoundingClientRect(), t = e.touches && e.touches[0] || e.changedTouches && e.changedTouches[0] || e; return [t.clientX - r.left, t.clientY - r.top]; }
  function who(p) { var b = null, bd = 1e9; folk.forEach(function (f) { var q = foot(f), low = f.m === "push" || seat(f, f.m), d = Math.hypot(p[0] - q[0], (p[1] - (q[1] - (low ? 34 : 52) * k)) / (low ? 1 : 1.45)); if (d < bd) { bd = d; b = f; } }); return bd < Math.max(36, 42 * k) ? b : null; }
  function down(e) { var p = at(e), f = who(p); if (f) { hold = { f: f, p: p, on: false }; if (e.type === "touchstart" && e.cancelable) e.preventDefault(); } else hold = { p: p, on: false }; }
  function move(e) {
    if (!hold || !hold.f) return; var p = at(e), f = hold.f; if (e.cancelable) e.preventDefault();
    if (!hold.on && Math.hypot(p[0] - hold.p[0], p[1] - hold.p[1]) > 7) { hold.on = true; f.base = 0; f.fall = false; start(f, { m: "held", s: 1e9 }); f.seg = "loop"; f.sayT = 0; }
    if (hold.on) { f.x = cl((p[0] - W / 2) / k / U, -5.2, 5.2); f.z = cl((py(f.fy) - p[1]) / k / V - .8, .05, Math.min(4.6, ceil(f))); f.vz = 0; }
  }
  function up() {
    if (!hold) return; var h = hold, f = h.f; hold = null; if (f && h.on) { f.vz = 0; f.fall = true; f.lo = Math.min(f.lo, f.x); f.hi = Math.max(f.hi, f.x); return; }
    if (f) { if (f.z > 0 && f.m !== "walk") return; heart(f); say(f, f.m === "sleep" ? "음냐" : pick(["영차!", "좋아!", "하나 더!", "안녕!", "높이 뛸게!"]), 1.4); f.moodIs = "smile"; f.moodT = 2; act(f, [{ m: "jump" }], true); return; } poke(h.p);
  }
  // 물건마다 저다운 반응
  var JOY = {
    house: function (x, y) { tell("똑똑", x, y); wink.on = true; wink.t = 1.6; }, crate: function (x, y) { tell("덤벨과 밴드", x, y); }, mortar: function (x, y) { mochi.t = 0; flour(16); tell("쫀득", x, y); }, carrots: function (x, y) { tell("쑥쑥", x, y); }, pole: function () { line.v += 90; line.v2 += 60; flare = Math.max(flare, .6); },
    flag: function (x, y) { tell("바람이 없어서 막대로 펴요", x, y); }, antenna: function (x, y, it) { for (var i = 0; i < 3; i++) bit({ k: "ring", x: px(it.x + 14), y: py(it.y + 26), vx: 0, vy: 0, t: -i * .35, L: 1.2, r: 5 * k, w: -2.5 }); tell("지구 나와라", x, y); }, greenhouse: function (x, y) { flare = 1; tell("당근이 잘 자라요", x, y); },
    rover: function (x, y, it) { dust(0, it.y + it.s[3] / ZI - 4, 1, px(it.x + 14)); tell("부릉", x, y); }, rocket: function (x, y, it) { for (var i = 0; i < 3; i++) dust(0, it.y + it.s[3] / ZI - 10, 1.2, px(it.x + it.s[2] / ZI / 2)); thump(3, .5); tell("셋, 둘, 하나!", x, y); }, house1: function (x, y) { tell("똑똑", x, y); wink.on = true; wink.t = 1.6; }, house2: function (x, y) { tell("이웃집이에요", x, y); }, lights: function () { line.v += 90; line.v2 += 60; flare = Math.max(flare, .6); }, tree: function (x, y, it) { for (var i = 0; i < 12; i++) bit({ k: "leaf", x: px(it.x + rnd(.15, .85) * it.s[2] / ZI), y: py(it.y + it.s[3] / ZI - 4), vx: rnd(-5, 5), vy: 0, z: rnd(20, 60) * k, vz: 0, t: 0, L: 9, r: rnd(2, 3.4) * k, w: rnd(0, 6), s: rnd(-1, 1), c: pick(["#eebb58", "#cf8420", "#e0a23a"]) }); tell("계수나무", x, y); },
    telescope: function (x, y) { tell("저기 봐!", x, y); glint = T; }, village: function (x, y) { tell("이웃집에 불이 켜졌네", x, y); }
  };
  function poke(p) {
    var sd = sat ? Math.hypot(p[0] - sat[0], p[1] - sat[1]) : 99; if (sd < 32 && !open.some(function (s) { return Math.hypot(p[0] - s[1], p[1] - s[2]) < sd; })) { glint = T; tell("인공위성이에요", sat[0], sat[1] + 44); return; }
    var q = fireAt(), e = earthAt(), b = null, bd = 16, n; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 30 * k) { lamp.v += p[0] < q[0] ? -1.5 : 1.5; flare = 1; return; }
    if (Math.hypot(p[0] - e[0], p[1] - e[1]) < e[2] + 6) { E.v = 2.4; tell("지구가 빙글", e[0], e[1] + 74); return; }
    if (st.days >= 11 && SC.rope && p[0] > px(SC.rope[0][0]) && p[0] < px(SC.rope[1][0])) { q = ropeAt((p[0] - px(SC.rope[0][0])) / (px(SC.rope[1][0]) - px(SC.rope[0][0]))); if (Math.abs(p[1] - py(q[1]) - 6) < 17) return JOY.pole(); }
    open.forEach(function (s) { var d = Math.hypot(p[0] - s[1], p[1] - s[2]); if (d < bd) { bd = d; b = s; } }); if (b) { n = st.dates && st.dates[b[0]]; tell(n ? +n.slice(5, 7) + "월 " + +n.slice(8, 10) + "일의 별" : b[0] + 1 + "번째 별", b[1], b[2] + 38); return; } // 별 하나가 운동한 날 하루
    living().reverse().some(function (o) { var it = SC.items[o[0]], X0 = px(it.x), Y0 = py(it.y), w = it.s[2] / ZI * k, h = it.s[3] / ZI * k; if (p[0] > X0 - 4 && p[0] < X0 + w + 4 && p[1] > Y0 - 4 && p[1] < Y0 + h + 4) { if (!pops.length) { pops.push({ n: o[0], t: .22 }); dirty = true; } if (JOY[o[0]]) JOY[o[0]](X0 + w / 2, Y0 - 3, it); return true; } return false; });
  }
  var lastTouch = 0; // 손가락으로 누르면 뒤따라오는 가짜 마우스 신호를 거른다
  function byTouch(fn) { return function (e) { lastTouch = Date.now(); fn(e); }; } function byMouse(fn) { return function (e) { if (Date.now() - lastTouch > 900) fn(e); }; }
  cv.addEventListener("touchstart", byTouch(down), { passive: false }); cv.addEventListener("touchmove", byTouch(move), { passive: false }); cv.addEventListener("touchend", byTouch(up)); cv.addEventListener("touchcancel", byTouch(up));
  var mm = byMouse(move), mu = byMouse(up); cv.addEventListener("mousedown", byMouse(down)); window.addEventListener("mousemove", mm); window.addEventListener("mouseup", mu);
  var seenAt = 0, away = false, tick = 0, lag = 16, slow = false;
  function ready() { if (dirty || steps) bake(); return folk.every(function (f) { return clip(f.a, f.m, f.d) || gone(f.a, f.m); }) && baked; }
  function ahead() { if (busy) return; folk.some(function (f) { var s = f.q[0]; return !clip(f.a, "idle", f.d) || s && has(f.a, s.m) && !clip(f.a, s.m, s.d || f.d) || !clip(f.a, "turn", f.d) && has(f.a, "turn") || has(f.a, "down") && !clip(f.a, "down", f.d) || f.lead && !clip(f.a, "jump", f.d); }); if (seenAt % 60 === 0) tidy(); } // 다음에 할 동작을 하나씩 미리 받는다
  function loop(now) {
    if (dead) return; raf = requestAnimationFrame(loop); if (rest || document.hidden || !el.isConnected) { last = now; return; }
    // 뛰거나 흔들릴 때만 촘촘히, 아니면 1초에 서른 번. 기기가 못 따라오면 늘 서른 번으로 고르게
    lag += (Math.min(100, now - tick) - lag) * .04; tick = now; if (lag > 24) slow = true;
    if (now - last < (!slow && (bits.length || hold || party > 0 || pops.length || Math.abs(line.v) + Math.abs(lamp.v) * 20 > 3 || folk.some(function (f) { return f.m === "walk" || f.m === "jump" || f.fall; })) ? 13 : 31)) return; var dt = Math.min(.1, (now - last) / 1000); last = now; fit(); if (!W) return;
    if (!shown) { if (!ready()) return; shown = true; cv.style.opacity = 1; } // 첫 그림이 다 오면 한꺼번에 보인다
    if (++seenAt % 20 === 0) away = cv.getBoundingClientRect().bottom < 0; if (away) return; // 위로 밀려 안 보이면 쉰다
    step(dt); draw(); if (T > 1) ahead();
  }
  function update(v) {
    var was = st, key; st = {}; for (key in was) st[key] = was[key]; for (key in v) st[key] = v[key]; st.days = Math.max(0, st.days | 0);
    if (was.hour !== st.hour || was.dark !== st.dark || was.days !== st.days || was.part !== st.part || was.all !== st.all) { if (!was.hour || mountScene.light(was.hour, was.dark) !== sky() || was.days !== st.days || sky().f > .02) dirty = true; }
    build(); var f = folk[0]; if (f) { if (resting() && f.m !== "sleep" && party <= 0 && !(f.q[0] && f.q[0].m === "sleep")) act(f, [{ m: "sleep", s: 1e9 }], true); if (!resting() && f.m === "sleep") act(f, [{ m: "jump" }], true); }
  }
  update(first); fit(); raf = requestAnimationFrame(function (n) { last = n; loop(n); });
  return {
    update: update,
    cheer: function () { flare = 1.4; line.v += 60; line.v2 += 40; folk.forEach(function (f) { if (f.m !== "held" && !f.fall) { f.moodIs = "smile"; f.moodT = 3; act(f, [{ m: "jump" }, { m: "cheer", n: 1 }], true); } }); }, // 하나 마치면 뛰고, 등불이 환해지고, 전구 줄이 출렁인다
    celebrate: function () { if (!P0().star) tell("오늘 밤 별이 하나 더 떠요", W * .5, py(SC.sky) - 40); party = 6; flare = 2; line.v += 90; folk.forEach(function (f) { if (f.m !== "held" && !f.fall) act(f, [{ m: "jump", h: 1.1 }, { m: "cheer", n: 1 }, { m: "jump", h: 1.1 }, { m: "cheer", n: 1 }], true); }); paper(12, W * .5); paper(9, W * .34); },
    pause: function (on) { rest = on; }, off: function () { dead = true; cancelAnimationFrame(raf); window.removeEventListener("mousemove", mm); window.removeEventListener("mouseup", mu); if (cv.parentNode) cv.parentNode.removeChild(cv); },
    _: { open: function () { return open; }, note: function () { return note; }, step: step, draw: draw, fit: fit, cv: cv, folk: folk, st: function () { return st; }, ready: ready, ahead: ahead, sheets: SRC, duet: duet, poke: poke, lamp: lamp, line: line, pops: function () { return pops; }, bits: function () { return bits; }, earth: E, pose: function () { var f = folk[0], r = f && frame(f); return r && r.m + r.i + ".1"; } }
  };
}
// 생기는 차례: 그림 이름, 운동한 날, 뒤에서부터 그리는 순서, 부르는 이름
// 켜고 끄는 배경. bloom(달맞이꽃)을 켜려면 bloom-*.webp 넷을 moon/에 넣고 sw.js FILES에도 적는다
mountScene.extra = { milky: 1, bloom: 0 };
// 이름, 생기는 날, 앞뒤 순서, 부르는 이름, 자리. 자리가 있는 것은 그 자리에 하나씩만 놓는다. 새것이 오면 바뀌고, 다 모이면 7일마다 돌아가며 놓인다
mountScene.grow = [["tree", 55, .2, "계수나무", "back"], ["rocket", 40, .3, "로켓", "back"], ["antenna", 4, .4, "안테나", "back"], ["pole", 11, .6, "알전구"], ["house", 2, 1, "토끼집"], ["flag", 18, 3, "깃발", "back"], ["mortar", 6, 5, "떡 절구", "yard"], ["crate", 0, 6, "짐 상자", "yard"], ["carrots", 14, 7, "당근밭", "front"], ["telescope", 70, 8, "망원경", "front"], ["rover", 29, 9, "월면차", "front"]];
mountScene.guest = [["rabbit2", 8, 0, "떡 찧는 친구"], ["shiba", 35, 0, "강아지 손님"]];
mountScene.shows = function (o, d) {
  if (d < o[1]) return false; if (!o[4]) return true; var L = mountScene.grow.filter(function (q) { return q[4] === o[4] && d >= q[1]; }).sort(function (a, b) { return a[1] - b[1]; }), n = L.length, all = { back: 55, front: 70 }[o[4]] || 1e9;
  return L[d < all ? n - 1 : (n - 1 + Math.floor((d - all) / 7)) % n] === o;
};
// 다음에 생길 것: {day, name}. 다 생겼으면 null
mountScene.next = function (days) {
  var l = mountScene.grow.concat(mountScene.guest).filter(function (o) { return o[1] > days; }).sort(function (a, b) { return a[1] - b[1]; })[0];
  return l ? { day: l[1], name: l[3] } : null;
};
// 빛: 아침 6시, 낮 10시, 저녁 17시, 밤 19시. 달에는 공기가 없어 하늘은 늘 까맣고, 해가 그대로 보인다. 별은 해가 진 밤에만 보인다.
// base 쓸 그림, sol 해의 자리[가로, 세로(글자와 땅 사이 몫, 음수면 맨 위)], side 인형의 밝은 쪽, d 인형에 곱할 색, f 등불 세기, earth 지구에 해가 드는 쪽, sun·cast 그림자가 눕는 쪽 [가로, 세로(위가 +), 넓이의 가로·세로, 진하기, 등불이면 1]
mountScene.light = (function () {
  var S = ["#04050d", "#0a0e24", "#1c2350"], LAMP = [0, 0, 0, 0, .42, 1];
  function L(o, dim) { var r = { s: S, ink: "light", moon: 0, star: 0, dim: dim }, n; for (n in o) r[n] = o[n]; r.id = o.base + dim; if (dim < 1) r.d = o.dd; return r; }
  var am = { base: "am", haze: 0.36, sol: [.18, .42], side: "l", d: null, dd: "rgb(214,214,220)", f: .10, fire: .05, key: .30, earth: [-.88, -.40, .24], sun: [1.5, -.2], cast: [[1.55, -.20, .42, -.22, .52]], shade: .62, tiny: 0, print: "60,54,50,.42", lip: "236,226,212,.30", dust: "#cfc7bb", mochi: "246,236,218,1" },
    noon = { base: "noon", haze: 0.31, sol: [.575, -1], side: "t", d: null, dd: "rgb(214,214,220)", f: 0, fire: 0, key: .10, earth: [-.88, .18, .44], sun: [-.1, -.1], cast: [[-.05, -.13, .95, .0, .50]], shade: .62, tiny: 0, print: "90,82,74,.40", lip: "255,252,245,.40", dust: "#e6ded2", mochi: "253,249,238,1" },
    pm = { base: "pm", haze: 0.4, sol: [.71, .46], side: "r", d: "rgb(214,208,208)", dd: "rgb(190,186,192)", f: .46, fire: .36, key: .22, earth: [-.34, -.80, .48], sun: [-1.6, -.2], cast: [[-1.9, -.19, .40, .23, .44], LAMP], shade: .58, tiny: 0, print: "30,27,30,.46", lip: "170,158,144,.26", dust: "#a89f95", mochi: "255,232,184,1" },
    night = { base: "night", haze: 0.6, side: "e", d: "rgb(118,128,166)", dd: "rgb(118,128,166)", d2: "rgb(158,154,182)", f: 1, fire: .92, key: .34, star: 1, earth: [.10, .22, .97], sun: [-1, .2], cast: [LAMP], shade: .55, tiny: 1, print: "20,20,30,.42", lip: "120,124,150,.22", dust: "#9a93a0", mochi: "255,203,162,1", moon: 1 };
  var T = { light: [am, noon, pm, night].map(function (o) { return L(o, 1); }), dark: [am, noon, pm, night].map(function (o) { return L(o, o === night ? 1 : .82); }) };
  return function (h, dark) { return T[dark ? "dark" : "light"][h >= 19 || h < 6 ? 3 : h < 10 ? 0 : h < 17 ? 1 : 2]; };
})();
// 그림표를 받아 온다. 못 받으면 부르지 않으므로, 화면은 하늘만 있는 채로 그대로 쓸 수 있다.
// 그림은 쓸 때 art.sheet로 받는다. 큰 그림을 푸는 일을 브라우저가 옆에서 해 주어(createImageBitmap) 앱을 열 때 화면이 멈칫하지 않는다.
mountScene.load = function (base, done, fail) {
  function sheet(id, ok, no) {
    fetch(base + id + ".webp").then(function (r) { if (!r.ok) throw r.status; return r.blob(); }).then(function (b) {
      function old() { var i = new Image(), u = URL.createObjectURL(b); i.onload = function () { ok(i, function () { URL.revokeObjectURL(u); }); }; i.onerror = no; i.src = u; }
      if (!window.createImageBitmap) return old(); return createImageBitmap(b).then(function (i) { return function () { ok(i, function () { if (i.close) i.close(); }); }; }, function () { return old; }).then(function (go) { go(); });
    }).catch(no);
  }
  fetch(base + "moon3.json").then(function (r) { return r.json(); }).then(function (J) { done({ json: J, img: {}, sheet: sheet }); }).catch(fail);
};
if (typeof module !== "undefined") module.exports = mountScene;
