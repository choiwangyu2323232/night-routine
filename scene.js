/* 자라는 첫 화면: 토끼가 달에서 같이 운동하고, 운동한 날만큼 별이 뜨고 살림과 친구가 는다.
   값을 받아 그리기만 하고 아무것도 저장하지 않는다. 그림은 낮빛·달빛·등불빛을 따로 찍은 것이라, 시각에 맞춰 더해 쓴다.
   움직임이 곧 재미라, 기기의 「애니메이션 줄이기」가 켜져 있어도 움직인다(완규가 원함). 화면에 안 보이면 쉰다.
   scene = mountScene(칸, 값, 그림)   값: {days 운동한 날 수, part 오늘 한 만큼 0~1, all, hour, dark, next 다음 동작}
   scene.update(값) · cheer() 하나 했을 때 · celebrate() 다 했을 때 · pause(참) */
function mountScene(el, first, art) {
  "use strict";
  var J = art.json, I = art.img, SC = J.scene.moon, W0 = 600, H0 = 420, GY = 92, U = 52, FS = J.fs;
  var st = {}, cv = document.createElement("canvas"), g = cv.getContext("2d"), N = mk(), F = mk(), X = mk(), Y = mk(), W = 0, H = 0, k = 1, D = 1, T = 0, last = 0, raf = 0, dead = false, rest = false, dirty = true;
  cv.style.cssText = "display:block;width:100%;height:100%;touch-action:pan-y;cursor:pointer"; el.appendChild(cv);
  function mk() { var c = document.createElement("canvas"); c.g = c.getContext("2d"); return c; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hash(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

  var GROW = mountScene.grow;
  // 친구: 그림, 생기는 날, 서는 자리, 노는 범위, 하는 일
  var MATES = [["rabbit2", 8, 2.42, 2.15, 3.0], ["shiba", 35, -.52, -.62, -.42]];
  var LEAD = ["rabbit", -1.75, -2.5, -1.35];

  // ----- 하늘과 빛은 맨 아래 mountScene.light에 있다 -----
  function sky() { return mountScene.light(st.hour, st.dark); }

  // 낮빛 그림에 색을 곱해 그 시각의 색으로 바꿔 둔다
  var toned = {};
  function tone(name, t) {
    var key = name + t.join(); if (toned[name] && toned[name].key === key) return toned[name];
    if (t[0] === 1 && t[1] === 1 && t[2] === 1) return toned[name] = { key: key, c: I[name] };
    var c = toned[name] && toned[name].c.g ? toned[name].c : mk(), im = I[name], x = c.g; c.width = im.width; c.height = im.height;
    x.globalCompositeOperation = "source-over"; x.drawImage(im, 0, 0); x.globalCompositeOperation = "multiply"; x.fillStyle = "rgb(" + t.map(function (v) { return Math.round(v * 255); }) + ")"; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = "destination-in"; x.drawImage(im, 0, 0); x.globalCompositeOperation = "source-over"; return toned[name] = { key: key, c: c };
  }

  // ----- 별: 하나가 운동한 날 하루 -----
  // 글자와 지구를 비켜서, 폭 390에 하늘 높이 SH인 화면을 기준으로 자리를 정해 둔다
  var SH = 196, STAR = [], tries = 0, KEEP = [[0, 14, 150, 40], [0, 40, 236, 80], [0, 80, 214, 106]], MX = 320, MY = 74, MR = 50;
  while (STAR.length < 150 && tries < 20000) {
    tries++; var p = [4 + hash(tries * 1.31 + 5) * 382, 6 + hash(tries * 2.17 + 9) * (SH - 8)], d = STAR.length < 45 ? 30 : tries < 9000 ? 13 : 8;
    if (Math.hypot(p[0] - MX, p[1] - MY) < MR || KEEP.some(function (r) { return p[0] < r[2] + 5 && p[1] > r[1] - 5 && p[1] < r[3] + 4; })) continue;
    if (!STAR.some(function (q) { return Math.hypot(q[0] - p[0], q[1] - p[1]) < d; })) STAR.push(p);
  }
  var DUST = []; for (var i = 0; i < 60; i++) DUST.push([hash(i * 7.7 + 1), hash(i * 3.3 + 2), .3 + hash(i) * .5, hash(i * 5.1) * 6]);

  // ----- 움직임: 장수, 한 바퀴 초, 오가기 -----
  var CLIP = { idle: [8, 1.3], walk: [8, 1.0], squat: [7, 2.7, 1], push: [10, 2.0], situp: [12, 2.6], sit: [8, 4], jump: [10, 1.1], cheer: [8, 1.5], wave: [8, 2.1], held: [3, .9], sleep: [6, 4.4, 1], pound: [12, 2.3] };
  var COUNT = ["하나", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟"], EX = ["push", "squat", "situp"];
  var folk = [], bits = [], pops = [], seen = null, party = 0, hold = null;
  function has(a, c) { return J.doll[a] && J.doll[a][c + "_00"]; }
  function add(def, i, lead) { var f = { a: def[0], home: lead ? def[1] : def[2], lo: lead ? def[2] : def[3], hi: lead ? def[3] : def[4], lead: lead, i: i, x: lead ? def[1] : def[2], d: lead || def[2] < 0 ? 1 : -1, back: !lead && i === 2, z: 0, vz: 0, m: "idle", t: 0, left: 1.5, n: 0, blink: rnd(1, 4), hop: 0, turn: i === 1 ? 3 : i }; folk.push(f); return f; }
  function set(f, m, left) { if (!has(f.a, m)) m = "idle"; f.m = m; f.t = 0; f.left = left; f.n = 0; }
  function resting() { return st.all && sky().moon; }

  // 무엇을 할지: 주인공은 오늘 다음 동작을 먼저 해 보인다
  function decide(f) {
    var e; f.turn++;
    if (party > 0) return set(f, f.turn % 2 ? "cheer" : "jump", f.turn % 2 ? 3 : 1.1);
    if (f.lead) {
      if (resting()) return set(f, "sleep", 1e9);
      e = f.turn % 4; if (e === 0) { f.d = 1; return set(f, st.next && has(f.a, st.next) ? st.next : EX[Math.floor(f.turn / 4) % 3], 1e9); }
      if (e === 1) return set(f, "sit", rnd(4, 6)); if (e === 2) return walk(f, rnd(f.lo, f.hi)); f.d = 1; return set(f, f.turn % 8 === 3 ? "wave" : "idle", f.turn % 8 === 3 ? 2.1 : rnd(2, 3));
    }
    if (f.back) { f.d = 1; return f.turn % 3 ? set(f, "sit", 7) : set(f, "wave", 2.1); }
    e = f.turn % 4;
    f.d = -1; if (e < 2) { if (Math.abs(f.x - f.home) > .05) return walk(f, f.home); return set(f, "pound", 2.3 * 6); } if (e === 2) return set(f, "squat", 1e9); return walk(f, rnd(f.lo, f.hi));
  }
  function walk(f, x) { f.to = cl(x, f.lo, f.hi); f.d = f.to > f.x ? 1 : -1; set(f, "walk", 99); }

  function build() {
    var d = st.days, fresh = seen !== null, now = {}, r;
    GROW.forEach(function (o) { if (d >= o[1]) { now[o[0]] = 1; if (fresh && !seen[o[0]]) pops.push({ n: o[0], t: -.25 * pops.length }); } });
    pops = pops.filter(function (p) { return now[p.n]; }); seen = now;
    if (!folk.length) { add(LEAD, 0, true); if (resting()) set(folk[0], "sleep", 1e9); else { folk[0].turn = 3; decide(folk[0]); } }
    MATES.forEach(function (m, i) { var f = folk.filter(function (o) { return o.i === i + 1; })[0]; if (d >= m[1] && !f) { f = add(m, i + 1); if (fresh) { set(f, "jump", 1.1); puff(f.x, 0); } else decide(f); } else if (d < m[1] && f) folk.splice(folk.indexOf(f), 1); });
    dirty = true;
  }

  // ----- 뒤 그림을 한 장으로 모아 둔다 -----
  function px(x) { return W / 2 + (x - W0 / 2) * k; }
  function py(y) { return H - (H0 - y) * k; }
  function blit(c, im, o, sc, s, by) { // o: 원본에서의 자리, s: 튀어나올 때 크기
    var q = o.s, w = q[2] / 2, h = q[3] / 2, X0 = o.x, Y0 = o.y; s = s || 1; var sy = by || s, bx = X0 + w / 2, b = Y0 + h - 6;
    c.drawImage(im, q[0] * sc, q[1] * sc, q[2] * sc, q[3] * sc, px(bx + (X0 - bx) * s), py(b + (Y0 - b) * sy), w * s * k, h * sy * k);
  }
  function bake() {
    var P = sky(), day = P.base, nt = tone("moon_base_" + day, P.t).c, it = tone("moon_items_" + day, P.t).c, n = N.g, f = F.g; dirty = false;
    [N, F, X].forEach(function (c) { c.width = Math.round(W * D); c.height = Math.round(H * D); });
    n.setTransform(D, 0, 0, D, 0, 0); f.setTransform(D, 0, 0, D, 0, 0); f.fillStyle = "#000"; f.fillRect(0, 0, W, H);
    n.drawImage(nt, px(0), py(0), W0 * k, H0 * k); f.drawImage(I["moon_base_fire"], px(0), py(0), W0 * k, H0 * k);
    GROW.filter(function (o) { return st.days >= o[1] && !pops.some(function (p) { return p.n === o[0]; }) && SC.items[o[0]]; }).sort(function (a, b) { return a[2] - b[2]; }).forEach(function (o) { blit(n, it, SC.items[o[0]], 1); blit(f, I["moon_items_fire"], SC.items[o[0]], FS); });
  }

  // ----- 인형 -----
  function foot(f) { return [px(300 + f.x * U), py(H0 - GY) + (f.back ? -10 : 5) * k - f.z * U * k]; }
  function frame(f) { if (!has(f.a, f.m)) return null;
    var c = CLIP[f.m], n = c[0], q = f.t / c[1] % 1, i = c[2] ? Math.round((1 - Math.cos(q * 6.2832)) / 2 * (n - 1)) : Math.floor(q * n) % n;
    if ((f.m === "idle" || f.m === "sit") && f.blink < .13 && has(f.a, f.m)) return J.doll[f.a][f.m + "_b"] || J.doll[f.a][f.m + "_00"];
    return J.doll[f.a][f.m + (i < 10 ? "_0" : "_") + i];
  }
  // 인형 그림은 커서 통째로 물들이지 않고, 지금 보일 한 장만 작은 칸에서 물들인다
  function dye(im, q, t) {
    if (t[0] === 1 && t[1] === 1 && t[2] === 1) return null; var x = Y.g, w = q[2], h = q[3]; if (Y.width < w || Y.height < h) { Y.width = Math.max(Y.width, w); Y.height = Math.max(Y.height, h); }
    x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, w, h); x.drawImage(im, q[0], q[1], w, h, 0, 0, w, h);
    x.globalCompositeOperation = "multiply"; x.fillStyle = "rgb(" + t.map(function (v) { return Math.round(v * 255); }) + ")"; x.fillRect(0, 0, w, h); x.globalCompositeOperation = "destination-in"; x.drawImage(im, q[0], q[1], w, h, 0, 0, w, h); return Y;
  }
  function doll(c, f, im, sc, tint) {
    var q = frame(f), p = foot(f), s = k * (f.back ? .95 : 1), d; if (!q) return; if (tint && (d = dye(im, q, tint))) { im = d; q = [0, 0, q[2], q[3], q[4], q[5]]; }
    c.save(); c.translate(p[0], p[1]); if (f.d < 0) c.scale(-1, 1); if (f.m === "held") c.rotate(Math.sin(T * 6) * .10);
    c.drawImage(im, q[0] * sc, q[1] * sc, q[2] * sc, q[3] * sc, q[4] * s, q[5] * s, q[2] / 2 * s, q[3] / 2 * s); c.restore();
  }
  function bit(o) { bits.push(o); if (bits.length > 220) bits.shift(); }
  function heart(f) { var p = foot(f); bit({ k: "heart", x: p[0] + rnd(-8, 8) * k, y: p[1] - 104 * k, vx: rnd(-5, 5), vy: -26, t: 0, L: 1.3, r: rnd(5, 7) * k }); }
  function puff(x, z) { for (var i = 0; i < 8; i++) bit({ k: "puff", x: px(300 + x * U) + rnd(-20, 20) * k, y: py(H0 - GY) + rnd(-2, 6) * k, vx: rnd(-16, 16), vy: rnd(-14, -4), t: 0, L: rnd(.5, .9), r: rnd(4, 8) * k }); }
  function hop(f, say) { if (f.m === "held") return; set(f, "jump", 1.1); f.hop = 1; heart(f); if (say) { f.say = say; f.sayT = 1.4; } }
  function fireAt() { return [px(SC.lamp[0][0]), py(SC.lamp[0][1])]; }
  function level() { return .62 + .62 * (1 - Math.exp(-st.days / 13)); }           // 날이 쌓일수록 커진다
  function size() { return level() * (.86 + .30 * (st.all ? 1 : st.part || 0)) + (party > 0 ? .25 : 0); }   // 오늘 한 만큼 더 커진다

  function step(dt) {
    T += dt; var i, f, b, c;
    if (party > 0) { party -= dt; if (Math.random() < dt * 9) confetti(1); if (Math.random() < dt * 3) confetti(2); if (party <= 0) folk.forEach(function (f) { if (f.m === "cheer" || f.m === "jump") f.left = Math.min(f.left, .6); }); }
    if (pops.length) { pops.forEach(function (p) { var a = p.t; p.t += dt; if (a < 0 && p.t >= 0) { var o = SC.items[p.n]; for (var i = 0; i < 9; i++) bit({ k: "puff", x: px(o.x + rnd(.15, .85) * o.s[2] / 2), y: py(o.y + o.s[3] / 2 - 14), vx: rnd(-20, 20), vy: rnd(-16, -4), t: 0, L: rnd(.5, 1), r: rnd(5, 9) * k }); } }); if (pops.some(function (p) { return p.t > .9; })) { pops = pops.filter(function (p) { return p.t <= .9; }); dirty = true; } }
    for (i = 0; i < folk.length; i++) {
      f = folk[i]; f.blink -= dt; if (f.blink < 0) f.blink = rnd(2.2, 5); if (f.sayT > 0) f.sayT -= dt;
      if (hold && hold.f === f && hold.on) { f.t += dt; continue; }
      if (f.z > 0) { f.vz -= 15 * dt; f.z += f.vz * dt; f.t += dt; if (f.z <= 0) { f.z = 0; f.vz = 0; puff(f.x, 0); set(f, "jump", 1.1); f.t = .55; f.left = .55; } continue; }
      c = CLIP[f.m]; b = Math.floor(f.t / c[1]); f.t += dt; f.left -= dt;
      if (Math.floor(f.t / c[1]) > b && EX.indexOf(f.m) >= 0) { f.say = COUNT[f.n % 8]; f.sayT = .95; f.n++; if (f.n >= 6) { f.left = -1; f.say = f.lead ? "좋아!" : COUNT[5]; f.sayT = 1.2; } }
      if (f.m === "pound" && Math.floor(f.t / c[1] + .55) > Math.floor((f.t - dt) / c[1] + .55)) { b = SC.items.mortar; if (b && st.days >= 6) for (var j = 0; j < 4; j++) bit({ k: "puff", x: px(300 + 1.42 * U) + rnd(-10, 10) * k, y: py(H0 - GY - 44), vx: rnd(-22, 22), vy: rnd(-26, -8), t: 0, L: .5, r: rnd(2, 3.4) * k }); }
      if (f.m === "sleep" && Math.random() < dt * .8) { b = foot(f); bit({ k: "z", x: b[0] + 20 * k * f.d, y: b[1] - 88 * k, vx: 6, vy: -13, t: 0, L: 2.6, r: rnd(9, 14) * k }); }
      if (f.m === "walk") { b = f.to - f.x; if (Math.abs(b) < .03) { f.left = -1; } else f.x += cl(b, -1, 1) / Math.abs(cl(b, -1, 1)) * Math.min(Math.abs(b), .62 * dt); }
      if (f.left <= 0) decide(f);
    }
    for (i = bits.length - 1; i >= 0; i--) { b = bits[i]; b.t += dt; b.x += b.vx * dt * k; b.y += b.vy * dt * k; if (b.k === "ember") b.x += Math.sin(b.t * 3 + b.w) * 9 * dt; if (b.k === "paper") { b.vy += 22 * dt; b.x += Math.sin(b.t * 4 + b.w) * 16 * dt; } if (b.t > b.L) bits.splice(i, 1); }
  }
  function confetti(n) { for (var i = 0; i < n * 3; i++) bit({ k: "paper", x: rnd(0, W), y: -6, vx: rnd(-8, 8), vy: rnd(30, 60), t: 0, L: 5, r: rnd(2.6, 4) * k, w: rnd(0, 6), c: pick(["#e9a64b", "#f3e6cf", "#d27c12", "#c9b9a0"]) }); }

  // ----- 그리기 -----
  function glow(x, y, r, c, a) { if (a <= 0 || r <= 0) return; var q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, "rgba(" + c + "," + a.toFixed(3) + ")"); q.addColorStop(.4, "rgba(" + c + "," + (a * .38).toFixed(3) + ")"); q.addColorStop(1, "rgba(" + c + ",0)"); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  function spark(x, y, r) { g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill(); }
  function draw() {
    if (dirty) bake();
    var P = sky(), q, i, o, a, x, y, r, top = Math.max(80, H - 168 * k), S = size(), fk = P.f * (.52 + .48 * S) * (1 + .02 * Math.sin(T * 2.1));
    g.setTransform(D, 0, 0, D, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    q = g.createLinearGradient(0, 0, 0, H - 80 * k); q.addColorStop(0, P.s[0]); q.addColorStop(.52, P.s[1]); q.addColorStop(1, P.s[2]); g.fillStyle = q; g.fillRect(0, 0, W, H);
    // 별
    if (P.moon) {
      DUST.forEach(function (s) { g.fillStyle = "rgba(236,222,200," + (.16 + .10 * Math.sin(T * .9 + s[3])).toFixed(3) + ")"; g.beginPath(); g.arc(s[0] * W, s[1] * top, s[2] * 1.2, 0, 6.3); g.fill(); });
      for (i = 0; i < Math.min(st.days, STAR.length); i++) { o = STAR[i]; a = .72 + .28 * Math.sin(T * 1.5 + i * 2.4); r = (2.8 + hash(i * 4.4) * 2.3) * (i === st.days - 1 && (st.part || st.all) ? 1.7 : 1); g.globalAlpha = a; g.fillStyle = i % 5 === 2 ? "#f3c98c" : "#fff3dc"; spark(o[0] < 262 ? o[0] : W - (390 - o[0]) * (W - 262) / 128, o[1] / SH * top, r * (.9 + .14 * a)); }
      g.globalAlpha = 1;
    }
    // 지구
    x = W - 70 * Math.min(1, k + .1); y = 74;
    r = 41; g.globalAlpha = P.moon ? 1 : st.dark ? .9 : .92; if (P.moon) glow(x, y, 96, "150,180,200", .16); g.drawImage(I.earth, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1;
    g.globalAlpha = 1; g.drawImage(N, 0, 0, W, H);
    pops.forEach(function (p) { pop(p, g, tone("moon_items_" + P.base, P.t).c, 1); });
    var L = folk.slice().sort(function (a, b) { return (b.back ? 1 : 0) - (a.back ? 1 : 0) || (a.lead ? 1 : 0) - (b.lead ? 1 : 0); });
    L.forEach(function (f) { if (f.z > .02) { a = foot(f); g.fillStyle = "rgba(40,28,18,.22)"; g.beginPath(); g.ellipse(a[0], py(H0 - GY) + 6 * k, 25 * k * cl(1 - f.z * .12, .4, 1), 6 * k, 0, 0, 6.3); g.fill(); } doll(g, f, I[f.a + "_day"], 1, P.d); });
    // 불빛을 더한다
    if (P.f > .02) {
      x = X.g; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "copy"; x.drawImage(F, 0, 0); x.globalCompositeOperation = "source-over"; x.setTransform(D, 0, 0, D, 0, 0);
      pops.forEach(function (p) { pop(p, x, I["moon_items_fire"], FS); }); L.forEach(function (f) { doll(x, f, I[f.a + "_fire"], FS); });
      g.globalCompositeOperation = "lighter"; g.globalAlpha = Math.min(1, fk); g.drawImage(X, 0, 0, W, H); if (fk > 1) { g.globalAlpha = fk - 1; g.drawImage(X, 0, 0, W, H); } g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    }
    var fp = fireAt();
    g.globalCompositeOperation = "lighter"; var lamp = Math.min(1, P.f * 1.05);
    glow(fp[0], fp[1], (46 + 80 * lamp) * (.7 + .4 * S) * k, "255,138,48", .10 + .28 * lamp);
    if (lamp > .15) GROW.forEach(function (o) {
      var it = SC.items[o[0]]; if (st.days < o[1] || !it || pops.some(function (p) { return p.n === o[0]; })) return;
      (it.bulb || []).forEach(function (b, j) { var tw = .8 + .2 * Math.sin(T * 1.7 + j * 1.9); glow(px(b[0]), py(b[1]), 20 * k, "255,140,44", lamp * .42 * tw); });
      (it.win || []).forEach(function (b, j) { glow(px(b[0]), py(b[1]), 22 * b[2] * k, "255,168,74", lamp * (.46 + .06 * Math.sin(T * 2.2 + j * 2))); });
    });
    bits.forEach(function (b) { if (b.k === "ember") { a = Math.sin(Math.min(1, b.t / b.L) * 3.14); g.fillStyle = "rgba(255,170,80," + (a * (.35 + .6 * lamp)).toFixed(3) + ")"; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 6.3); g.fill(); } });
    g.globalCompositeOperation = "source-over";
    var lite = P.ink === "light";
    bits.forEach(function (b) {
      var u = b.t / b.L; g.globalAlpha = cl((1 - u) * 2, 0, 1); r = b.r;
      if (b.k === "heart") { r *= 1 + .2 * Math.sin(b.t * 9); g.fillStyle = "#e58a4c"; g.beginPath(); g.moveTo(b.x, b.y + r); g.bezierCurveTo(b.x - r * 1.8, b.y - r * .1, b.x - r * .9, b.y - r * 1.4, b.x, b.y - r * .4); g.bezierCurveTo(b.x + r * .9, b.y - r * 1.4, b.x + r * 1.8, b.y - r * .1, b.x, b.y + r); g.fill(); }
      else if (b.k === "puff") { g.globalAlpha *= lite ? .32 : .75; g.fillStyle = lite ? "#d9c3a2" : "#fff8ec"; g.beginPath(); g.arc(b.x, b.y, r * (.6 + u * .8), 0, 6.3); g.fill(); }
      else if (b.k === "z") { g.strokeStyle = lite ? "#f3e6cf" : "#6d5a45"; g.lineWidth = Math.max(1.6, r * .17); g.lineCap = g.lineJoin = "round"; r *= .5 + u * .5; a = b.x + Math.sin(b.t * 2) * 4; g.beginPath(); g.moveTo(a - r / 2, b.y - r / 2); g.lineTo(a + r / 2, b.y - r / 2); g.lineTo(a - r / 2, b.y + r / 2); g.lineTo(a + r / 2, b.y + r / 2); g.stroke(); }
      else if (b.k === "paper") { g.save(); g.translate(b.x, b.y); g.rotate(b.w + b.t * 2.4); g.scale(1, Math.cos(b.t * 5 + b.w)); g.fillStyle = b.c; g.fillRect(-r, -r * .55, r * 2, r * 1.1); g.restore(); }
    }); g.globalAlpha = 1;
    folk.forEach(function (f) { if (f.sayT > 0) say(f, lite); });
  }
  function pop(p, c, im, sc) { if (p.t < 0) return; var u = cl(p.t / .8, 0, 1), s = 1 + Math.pow(2, -9 * u) * Math.sin((u * 7.5 - .75) * 2.0944); if (u < .02) return; blit(c, im, SC.items[p.n], sc, cl(.6 + .4 * s, .05, 1.1), cl(s, .05, 1.14)); }
  function say(f, lite) {
    var p = foot(f), low = f.m === "push" ? 78 : f.m === "situp" ? 92 : 116, a = cl(f.sayT * 5, 0, 1), y = p[1] - low * k - (f.a.indexOf("rabbit") === 0 ? (low > 100 ? 34 : 14) : 0) * k, w; g.globalAlpha = a; g.font = '700 13px "Night Routine Sans", Pretendard, "Noto Sans KR", sans-serif'; w = g.measureText(f.say).width + 18;
    var x = cl(p[0] + (f.m === "push" ? 22 * f.d * k : 0) - w / 2, 6, W - w - 6); y = Math.max(8, y - 24);
    g.fillStyle = lite ? "#f3e6cf" : "#2b2622"; g.beginPath(); g.moveTo(x + 12, y); g.arcTo(x + w, y, x + w, y + 24, 12); g.arcTo(x + w, y + 24, x, y + 24, 12); g.arcTo(x, y + 24, x, y, 12); g.arcTo(x, y, x + w, y, 12); g.fill();
    g.fillStyle = lite ? "#231b14" : "#fff8ec"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(f.say, x + w / 2, y + 12.5); g.globalAlpha = 1;
  }

  // ----- 크기, 손가락, 돌리기 -----
  // 낮은 화면에서는 나무 끝이 글자 밑에 오게 줄인다
  function fit() { var w = el.clientWidth, h = el.clientHeight; if (!w || !h || w === W && h === H) return; W = w; H = h; k = Math.max(w / W0, Math.min(w < 390 ? w / 390 : 1, (h - 98) / 282)); D = Math.min(window.devicePixelRatio || 1, 2.5); cv.width = Math.round(w * D); cv.height = Math.round(h * D); dirty = true; }
  function at(e) { var r = cv.getBoundingClientRect(), t = e.touches && e.touches[0] || e.changedTouches && e.changedTouches[0] || e; return [t.clientX - r.left, t.clientY - r.top]; }
  function who(p) { var b = null, bd = 1e9; folk.forEach(function (f) { var q = foot(f), low = f.m === "push", d = Math.hypot(p[0] - q[0], (p[1] - (q[1] - (low ? 26 : 50) * k)) / (low ? .9 : 1.35)); if (d < bd) { bd = d; b = f; } }); return bd < 46 * k ? b : null; }
  function down(e) { var p = at(e), f = who(p); if (f) { hold = { f: f, p: p, on: false }; if (e.type === "touchstart" && e.cancelable) e.preventDefault(); } else hold = { p: p, on: false }; }
  function move(e) {
    if (!hold || !hold.f) return; var p = at(e), f = hold.f; if (e.cancelable) e.preventDefault();
    if (!hold.on && Math.hypot(p[0] - hold.p[0], p[1] - hold.p[1]) > 7) { hold.on = true; set(f, "held", 1e9); f.sayT = 0; }
    if (hold.on) { f.x = cl((p[0] - W / 2) / k / U, -3.4, 3.4); f.z = cl((py(H0 - GY) - p[1]) / k / U - .75, .15, 5); f.vz = 0; }
  }
  function up() {
    if (!hold) return; var h = hold, f = h.f, p; hold = null;
    if (f && h.on) { f.vz = 0; if (f.z < .05) f.z = .05; f.lo = Math.min(f.lo, f.x); f.hi = Math.max(f.hi, f.x); return; }
    if (f) return hop(f, f.m === "sleep" ? "음냐" : pick(["영차!", "좋아!", "하나 더!", "안녕!"]));
    p = fireAt(); if (Math.hypot(h.p[0] - p[0], h.p[1] - p[1]) < 40 * k) { for (var i = 0; i < 6; i++) bit({ k: "ember", x: p[0] + rnd(-14, 14), y: p[1], vx: rnd(-14, 14), vy: rnd(-20, 14), t: 0, L: 1.4, r: 1.6, w: i }); return; }
    GROW.slice().sort(function (a, b) { return b[2] - a[2]; }).some(function (o) { var it = SC.items[o[0]]; if (!it || st.days < o[1] || o[0] === "lights") return false; var X0 = px(it.x), Y0 = py(it.y); if (h.p[0] > X0 + 8 && h.p[0] < X0 + it.s[2] / 2 * k - 8 && h.p[1] > Y0 && h.p[1] < Y0 + it.s[3] / 2 * k) { if (!pops.length) { pops.push({ n: o[0], t: .22 }); dirty = true; } return true; } return false; });
  }
  var lastTouch = 0; // 손가락으로 누르면 뒤따라오는 가짜 마우스 신호를 거른다
  function byTouch(fn) { return function (e) { lastTouch = Date.now(); fn(e); }; } function byMouse(fn) { return function (e) { if (Date.now() - lastTouch > 900) fn(e); }; }
  cv.addEventListener("touchstart", byTouch(down), { passive: false }); cv.addEventListener("touchmove", byTouch(move), { passive: false }); cv.addEventListener("touchend", byTouch(up)); cv.addEventListener("touchcancel", byTouch(up));
  var mm = byMouse(move), mu = byMouse(up); cv.addEventListener("mousedown", byMouse(down)); window.addEventListener("mousemove", mm); window.addEventListener("mouseup", mu);
  function loop(now) {
    if (dead) return; raf = requestAnimationFrame(loop); if (rest || document.hidden || !el.isConnected) { last = now; return; }
    if (now - last < 31) return; var dt = Math.min(.1, (now - last) / 1000); last = now; fit(); if (!W) return; step(dt); draw();
  }
  function update(v) {
    var was = st, key; st = {}; for (key in was) st[key] = was[key]; for (key in v) st[key] = v[key]; st.days = Math.max(0, st.days | 0);
    if (was.hour !== st.hour || was.dark !== st.dark || was.days !== st.days) dirty = true;
    build(); if (folk[0]) { if (resting() && folk[0].m !== "sleep" && party <= 0) { folk[0].left = Math.min(folk[0].left, 2); if (folk[0].left > 1e6) folk[0].left = .1; } if (!resting() && folk[0].m === "sleep") set(folk[0], "jump", 1.1); }
  }
  update(first); fit(); raf = requestAnimationFrame(function (n) { last = n; loop(n); });
  return {
    update: update, 
    cheer: function () { folk.forEach(function (f, i) { if (f.m !== "held") { hop(f); f.left = 1.1; } }); },
    celebrate: function () { party = 6; folk.forEach(function (f) { set(f, "cheer", 3 + Math.random()); }); confetti(14); },
    pause: function (on) { rest = on; }, off: function () { dead = true; cancelAnimationFrame(raf); window.removeEventListener("mousemove", mm); window.removeEventListener("mouseup", mu); if (cv.parentNode) cv.parentNode.removeChild(cv); },
    _: { step: step, draw: draw, fit: fit, cv: cv, folk: folk, st: function () { return st; } }
  };
}
// 생기는 차례: 그림 이름, 운동한 날, 뒤에서부터 그리는 순서, 부르는 이름
mountScene.grow = [["house1", 2, 4, "토끼집"], ["mortar", 6, 9, "떡 절구"], ["lights", 11, 8, "알전구"], ["carrots", 14, 6, "당근밭"], ["flag", 18, 7, "깃발"], ["house2", 23, 3, "이웃집"], ["rocket", 40, 2, "로켓"]];
mountScene.guest = [["rabbit2", 8, 0, "떡 찧는 친구"], ["shiba", 35, 0, "강아지 손님"]];
// 다음에 생길 것: {day, name}. 다 생겼으면 null
mountScene.next = function (days) {
  var l = mountScene.grow.concat(mountScene.guest).filter(function (o) { return o[1] > days; }).sort(function (a, b) { return a[1] - b[1]; })[0];
  return l ? { day: l[1], name: l[3] } : null;
};
// 하늘과 빛: 아침 6시, 낮 10시, 노을 17시, 밤 19시. s 하늘색 위에서 아래로, base 쓸 그림, t 물건에 곱할 색, d 인형에 곱할 색, f 등불 세기, ink 글자색
mountScene.light = (function () {
  var SKY = {
    light: {
      morning: { s: ["#ffffff", "#fff4e4", "#fbdcb4"], base: "day", t: [1, .97, .92], d: [1, .97, .92], f: .10, ink: "dark" },
      day: { s: ["#ffffff", "#fffaf2", "#fdeed6"], base: "day", t: [1, 1, 1], d: [1, 1, 1], f: 0, ink: "dark" },
      dusk: { s: ["#fbe0ba", "#f5b571", "#e88e46"], base: "day", t: [.88, .68, .54], d: [.90, .72, .60], f: .60, ink: "dark" }
    },
    dark: {
      morning: { s: ["#171512", "#4a3a2c", "#b98a5a"], base: "day", t: [.72, .64, .57], d: [.76, .69, .62], f: .35, ink: "light" },
      day: { s: ["#171512", "#463a30", "#a58a6c"], base: "day", t: [.76, .70, .64], d: [.80, .74, .68], f: .25, ink: "light" },
      dusk: { s: ["#171512", "#55361f", "#cf7a34"], base: "day", t: [.66, .49, .39], d: [.70, .54, .45], f: .70, ink: "light" }
    },
    night: { s: ["#14110f", "#2a2019", "#553922"], base: "moon", t: [.84, .82, .90], d: [.36, .345, .42], f: 1.0, moon: 1, ink: "light" }
  };
  return function (h, dark) { return h >= 19 || h < 6 ? SKY.night : SKY[dark ? "dark" : "light"][h < 10 ? "morning" : h < 17 ? "day" : "dusk"]; };
})();
// 그림을 받아 온다. 하나라도 못 받으면 부르지 않으므로, 화면은 하늘만 있는 채로 그대로 쓸 수 있다.
mountScene.load = function (base, done, fail) {
  fetch(base + "moon.json").then(function (r) { return r.json(); }).then(function (J) {
    var left = J.files.length, img = {};
    J.files.forEach(function (n) { var i = new Image(); i.onload = function () { img[n] = i; if (!--left) done({ json: J, img: img }); }; i.onerror = fail; i.src = base + n + ".webp"; });
  }).catch(fail);
};
if (typeof module !== "undefined") module.exports = mountScene;
