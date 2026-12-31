/* 자라는 첫 화면: 토끼가 달에서 같이 운동하고, 운동한 날만큼 별이 뜨고 살림과 친구가 는다.
   값을 받아 그리기만 하고 아무것도 저장하지 않는다. 그림은 낮빛·달빛·등불빛을 따로 찍은 것이라, 시각에 맞춰 더해 쓴다.
   움직임이 곧 재미라, 기기의 「애니메이션 줄이기」가 켜져 있어도 움직인다(완규가 원함). 화면에 안 보이면 쉰다.
   폰에서 가볍게: 안 움직이는 것은 한 장(BG)으로 모아 두고, 장마다 인형 둘레만 다시 그린다.
   인형 그림은 동작마다 따로 받아 그때 쓰는 것만 펴 둔다(sheet).
   scene = mountScene(칸, 값, 그림)   값: {days 운동한 날 수, part 오늘 한 만큼 0~1, all, hour, dark, next 다음 동작}
   scene.update(값) · cheer() 하나 했을 때 · celebrate() 다 했을 때 · pause(참) */
function mountScene(el, first, art) {
  "use strict";
  var J = art.json, I = art.img, SC = J.scene.moon, W0 = 600, H0 = 420, GY = 92, U = 52, FS = J.fs;
  var st = {}, cv = document.createElement("canvas"), g = cv.getContext("2d"), BG = mk(), N = mk(), F = mk(), X = mk(), W = 0, H = 0, k = 1, D = 1, T = 0, last = 0, raf = 0, dead = false, rest = false, dirty = true, shown = false, baked = 0, look = null, fkNow = -1, open = [];
  cv.style.cssText = "display:block;width:100%;height:100%;touch-action:pan-y;cursor:pointer;opacity:0;transition:opacity .35s"; el.appendChild(cv);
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

  // 낮빛 그림에 색을 곱해 그 시각의 색으로 바꾼다. c의 (0, y)부터 w×h만큼, mask는 같은 모양의 그림
  function tint(x, t, mask, y, w, h) {
    if (t[0] === 1 && t[1] === 1 && t[2] === 1) return; x.globalCompositeOperation = "multiply"; x.fillStyle = "rgb(" + t.map(function (v) { return Math.round(v * 255); }) + ")"; x.fillRect(0, y, w, h);
    x.globalCompositeOperation = "destination-in"; x.beginPath(); x.save(); x.rect(0, y, w, h); x.clip(); x.drawImage(mask, 0, y, w, h, 0, y, w, h); x.restore(); x.globalCompositeOperation = "source-over";
  }

  // ----- 별: 하나가 운동한 날 하루 -----
  // 글자와 지구를 비켜서, 폭 390에 하늘 높이 SH인 화면을 기준으로 자리를 정해 둔다
  var SH = 196, STAR = J.star;
  var DUST = []; for (var i = 0; i < 60; i++) DUST.push([hash(i * 7.7 + 1), hash(i * 3.3 + 2), .3 + hash(i) * .5, hash(i * 5.1) * 6]);

  // ----- 움직임: 한 바퀴 초, 그리고 찍은 장들을 도는 법 -----
  // 0이면 차례로 한 바퀴, 1이면 부드럽게 오가기, 그 사이 값이면 그만큼의 때에 끝 장에 닿았다가 되돌아온다
  var CLIP = { idle: [1.3, 0], walk: [1.0, 0], squat: [2.7, 1], push: [2.0, .42], situp: [2.6, .54], sit: [4, .48], jump: [1.1, 0], cheer: [1.5, 0], wave: [2.1, .5], held: [.9, 0], sleep: [4.4, 1], pound: [2.3, 0] };
  var COUNT = ["하나", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟"], EX = ["push", "squat", "situp"];
  var folk = [], bits = [], pops = [], seen = null, party = 0, hold = null;
  function has(a, c) { return J.doll[a] && J.doll[a][c]; }

  // ----- 인형 그림: 동작 하나가 파일 하나. 받아서 지금 시각의 색으로 물들여 두고, 오래 안 쓴 것은 치운다 -----
  var SHEET = {}, WAIT = {}, jobs = [], use = 0, busy = 0;
  function ahead() { if (!busy && !jobs.length) folk.some(function (f) { return f.nx && !sheet(f.a, f.nx[0]); }) || sheet(folk[0].a, "jump"); } // 다음 동작과, 누르면 뛰는 그림을 하나씩 미리 받는다
  function sheet(a, c) { // 쓸 수 있으면 돌려주고, 없으면 받기 시작한다
    if (!has(a, c)) return null; var id = a + "-" + c, h = SHEET[id] || (SHEET[id] = {}), P = sky(), key = P.d.join() + (P.f > .02); h.use = ++use;
    if (h.key !== key && h.want !== key && !(h.no > Date.now() - 5000)) { // 못 받았으면 5초 뒤에 다시
      h.want = key; busy++; art.sheet(id, function (im, free) {
        busy--;
        if (dead || h.want !== key || !SHEET[id]) return free && free(); jobs.push({ h: h, im: im, free: free, key: key, y: J.doll[a][c].y, at: 0, t: P.d, fire: P.f > .02, day: mk() });
      }, function () { busy--; h.want = null; h.no = Date.now(); });
    }
    return h.day ? h : null;
  }
  // 받은 그림을 펴는 일은 몇 장에 나눠 한다(지금 할 동작이면 크게 나눠 서두른다). 한 번에 하면 그 순간 화면이 멈칫한다
  function work() {
    var o = jobs[0], x, d, w, n, now; if (!o) return; now = folk.some(function (f) { return SHEET[f.a + "-" + f.m] === o.h; }); w = o.im.width; d = o.day; x = d.g; if (!o.at) { d.width = w; d.height = o.y; }
    if (o.at < o.y) { n = Math.min(o.y - o.at, Math.ceil((shown && !now ? 5e5 : 1.2e6) / w)); x.drawImage(o.im, 0, o.at, w, n, 0, o.at, w, n); tint(x, o.t, o.im, o.at, w, n); o.at += n; return; }
    if (o.fire) { d = mk(); d.width = Math.ceil(w * FS); d.height = o.im.height - o.y; d.g.drawImage(o.im, 0, o.y, d.width, d.height, 0, 0, d.width, d.height); drop(o.h.fire); o.h.fire = d; }
    drop(o.h.day); o.h.day = o.day; o.h.key = o.key; o.h.n = (o.h.n || 0) + 1; if (o.free) o.free(); jobs.shift(); tidy();
  }
  function drop(c) { if (c) c.width = c.height = 0; }
  function tidy() { // 인형마다 두 동작과 여유 하나만 남긴다
    var L = Object.keys(SHEET).filter(function (id) { return SHEET[id].day; }), keep = {}, max = folk.length * 2 + 1; if (L.length <= max) return;
    folk.forEach(function (f) { keep[f.a + "-" + f.m] = keep[f.a + "-" + f.vis] = keep[f.a + "-" + (f.nx && f.nx[0])] = 1; });
    L.sort(function (a, b) { return SHEET[a].use - SHEET[b].use; }).forEach(function (id) { if (L.length - max > 0 && !keep[id]) { var h = SHEET[id]; drop(h.day); drop(h.fire); delete SHEET[id]; max++; } });
  }

  function add(def, i, lead) { var f = { a: def[0], home: lead ? def[1] : def[2], lo: lead ? def[2] : def[3], hi: lead ? def[3] : def[4], lead: lead, i: i, x: lead ? def[1] : def[2], d: lead || def[2] < 0 ? 1 : -1, back: !lead && i === 2, z: 0, vz: 0, m: "idle", t: 0, left: 1.5, n: 0, blink: rnd(1, 4), hop: 0, turn: i === 1 ? 3 : i }; folk.push(f); return f; }
  function set(f, m, left) { if (!has(f.a, m)) m = "idle"; if (f.vis === f.m) f.ot = f.t; f.wait = 0; f.m = m; f.t = 0; f.left = left; f.n = 0; f.nx = choose(f, f.turn + 1); sheet(f.a, m); }
  function resting() { return st.all && sky().moon; }

  // 무엇을 할지: 주인공은 오늘 다음 동작을 먼저 해 보인다. [동작, 몇 초, 보는 쪽, 걸어갈 자리]
  function choose(f, turn) {
    var e = turn % 4, x = f.m === "walk" ? f.to : f.x;
    if (party > 0) return turn % 2 ? ["cheer", 3] : ["jump", 1.1];
    if (f.lead) {
      if (resting()) return ["sleep", 1e9];
      if (e === 0) return [st.next && has(f.a, st.next) ? st.next : EX[Math.floor(turn / 4) % 3], 1e9, 1];
      if (e === 1) return ["sit", rnd(4, 6)]; if (e === 2) return ["walk", 99, 0, rnd(f.lo, f.hi)]; return turn % 8 === 3 ? ["wave", 2.1, 1] : ["idle", rnd(2, 3), 1];
    }
    if (f.back) return turn % 3 ? ["sit", 7, 1] : ["wave", 2.1, 1];
    if (e < 2) return Math.abs(x - f.home) > .05 ? ["walk", 99, 0, f.home] : ["pound", 2.3 * 6, -1]; return e === 2 ? ["squat", 1e9, -1] : ["walk", 99, 0, rnd(f.lo, f.hi)];
  }
  function decide(f) {
    f.turn++; var n = choose(f, f.turn), p = f.nx; if (p && p[0] === n[0]) n = p; // 미리 정해 둔 대로. 그새 형편이 바뀌었으면 새로 정한다
    if (n[0] === "walk") { f.to = cl(n[3], f.lo, f.hi); f.d = f.to > f.x ? 1 : -1; } else if (n[2]) f.d = n[2];
    set(f, n[0], n[1]);
  }

  function build() {
    var d = st.days, fresh = seen !== null, now = {}, r;
    GROW.forEach(function (o) { if (d >= o[1]) { now[o[0]] = 1; if (fresh && !seen[o[0]]) pops.push({ n: o[0], t: -.25 * pops.length }); } });
    pops = pops.filter(function (p) { return now[p.n]; }); seen = now;
    if (!folk.length) { add(LEAD, 0, true); if (resting()) set(folk[0], "sleep", 1e9); else { folk[0].turn = 3; folk[0].nx = null; decide(folk[0]); } }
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
  function backs(P) { return ["earth", "moon_base_" + P.base, "moon_items_" + P.base].concat(P.f > .02 ? ["moon_base_fire", "moon_items_fire"] : []); }
  function backed(P) { // 지금 시각에 쓸 뒤 그림이 다 왔는지. 안 왔으면 받는다
    return backs(P).filter(function (n) {
      if (I[n]) return false; if (WAIT[n] > Date.now()) return true; WAIT[n] = Infinity;
      art.sheet(n, function (im) { I[n] = im; }, function () { WAIT[n] = Date.now() + 5000; }); return true;
    }).length === 0;
  }
  function things(c, base, items, sc, t) { // 달과 살림을 뒤에서부터. t가 있으면 살림을 하나씩 물들인다
    if (base) c.drawImage(base, px(0), py(0), W0 * k, H0 * k);
    GROW.filter(function (o) { return st.days >= o[1] && !pops.some(function (p) { return p.n === o[0]; }) && SC.items[o[0]]; }).sort(function (a, b) { return a[2] - b[2]; }).forEach(function (o) { var q = t && piece(o[0], items, t); if (q) { blit(c, q.c, q.o, 1); drop(q.c); } else blit(c, items, SC.items[o[0]], sc); });
  }
  function piece(n, im, t) { // 살림 하나만 떼어 물들인 것
    if (t[0] === 1 && t[1] === 1 && t[2] === 1) return null; var o = SC.items[n], q = o.s, a = mk(); a.width = q[2]; a.height = q[3]; a.g.drawImage(im, q[0], q[1], q[2], q[3], 0, 0, q[2], q[3]);
    var b = mk(); b.width = q[2]; b.height = q[3]; b.g.drawImage(a, 0, 0); tint(a.g, t, b, 0, q[2], q[3]); drop(b); return { c: a, o: { x: o.x, y: o.y, s: [0, 0, q[2], q[3]] } };
  }
  function clear(c) { c.width = Math.round(W * D); c.height = Math.round(H * D); c.g.setTransform(D, 0, 0, D, 0, 0); }
  function bake() {
    var P = sky(), nt = I["moon_base_" + P.base], it = I["moon_items_" + P.base], n = N.g, f = F.g, top = Math.max(80, H - 168 * k), q, x, y, r, a; dirty = false; look = P; // 새 시각의 그림이 다 올 때까지는 앞의 빛으로 그린다
    clear(N); q = n.createLinearGradient(0, 0, 0, H - 80 * k); q.addColorStop(0, P.s[0]); q.addColorStop(.52, P.s[1]); q.addColorStop(1, P.s[2]); n.fillStyle = q; n.fillRect(0, 0, W, H);
    if (P.moon) DUST.forEach(function (s) { n.fillStyle = "rgba(236,222,200," + (.16 + .10 * Math.sin(s[3])).toFixed(3) + ")"; n.beginPath(); n.arc(s[0] * W, s[1] * top, s[2] * 1.2, 0, 6.3); n.fill(); });
    x = W - 70 * Math.min(1, k + .1); y = 74; r = 41; if (P.moon) glow(n, x, y, 96, "150,180,200", .16); n.globalAlpha = P.moon ? 1 : st.dark ? .9 : .92; n.drawImage(I.earth, x - r, y - r, r * 2, r * 2); n.globalAlpha = 1; // 지구
    if (P.t[0] === 1 && P.t[1] === 1 && P.t[2] === 1) things(n, nt, it, 1);
    else { clear(X); clear(F); X.g.drawImage(nt, px(0), py(0), W0 * k, H0 * k); X.g.setTransform(1, 0, 0, 1, 0, 0); F.g.setTransform(1, 0, 0, 1, 0, 0); F.g.drawImage(X, 0, 0); tint(X.g, P.t, F, 0, X.width, X.height); n.setTransform(1, 0, 0, 1, 0, 0); n.drawImage(X, 0, 0); n.setTransform(D, 0, 0, D, 0, 0); things(n, null, it, 1, P.t); }
    if (P.f > .02) { clear(F); f.fillStyle = "#000"; f.fillRect(0, 0, W, H); things(f, I.moon_base_fire, I.moon_items_fire, FS); }
    // 살림에 가린 별은 그리지 않는다. 가렸는지는 작게 그려 본 것으로 안다
    open = []; if (P.moon && st.days) {
      q = document.createElement("canvas"); q.width = Math.ceil(W / 2); q.height = Math.ceil(H / 2); a = q.getContext("2d", { willReadFrequently: true }); a.setTransform(.5, 0, 0, .5, 0, 0); things(a, nt, it, 1); try { a = a.getImageData(0, 0, q.width, q.height).data; } catch (e) { a = null; }
      for (var i = 0; i < Math.min(st.days, STAR.length); i++) { y = STAR[i]; x = y[0] < 262 ? y[0] : W - (390 - y[0]) * (W - 262) / 128; y = y[1] / SH * top; if (!a || !(a[((y / 2 | 0) * q.width + (x / 2 | 0)) * 4 + 3] > 128)) open.push([i, x, y, 2.8 + hash(i * 4.4) * 2.3]); }
    }
    fkNow = -1; baked++;
  }
  function add2(c, im, fk, X0, Y0, w, h) { // 불빛을 더한다
    c.globalCompositeOperation = "lighter"; c.globalAlpha = Math.min(1, fk); c.drawImage(im, X0, Y0, w, h, 0, 0, w, h); if (fk > 1) { c.globalAlpha = fk - 1; c.drawImage(im, X0, Y0, w, h, 0, 0, w, h); } c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  }
  function merge(fk) { fkNow = fk; baked++; BG.width = N.width; BG.height = N.height; BG.g.drawImage(N, 0, 0); if (fk) add2(BG.g, F, fk, 0, 0, N.width, N.height); }

  // ----- 인형 -----
  function foot(f) { return [px(300 + f.x * U), py(H0 - GY) + (f.back ? -10 : 5) * k - f.z * U * k]; }
  function frame(f) { // 지금 보일 장. 그림을 아직 못 받았으면 하던 동작을 이어 보인다
    var h = sheet(f.a, f.m), m = f.m, c, n, q, i, L; if (h) f.vis = m; else { m = f.vis; h = m && sheet(f.a, m); if (!h) return null; }
    L = J.doll[f.a][m].f; c = CLIP[m]; n = L.length; q = (m === f.m ? f.t : f.ot + f.t) / c[0] % 1;
    i = c[1] === 0 ? Math.floor(q * n) % n : Math.round((c[1] === 1 ? (1 - Math.cos(q * 6.2832)) / 2 : q < c[1] ? q / c[1] : (1 - q) / (1 - c[1])) * (n - 1));
    if (J.doll[f.a][m].b && (m === "idle" ? f.blink < .13 : i === 0)) return { h: h, q: J.doll[f.a][m].b, id: m + "b" + h.n }; // 눈 깜박임
    return { h: h, q: L[i], id: m + i + "." + h.n };
  }
  // 이번 장에 움직이는 것들: 튀어나오는 살림, 그 앞에 인형
  function actors(P) {
    var A = [], it = pops.length && I["moon_items_" + P.base];
    pops.forEach(function (p) { var o = SC.items[p.n], w = o.s[2] / 2 * k, h = o.s[3] / 2 * k; if (p.t < 0) return; A.push({ x: px(o.x) - w * .06, y: py(o.y) - h * .16, w: w * 1.12, h: h * 1.18, id: "p" + T, day: function (c) { var q = p.t < .8 || p.q ? p.q || (p.q = piece(p.n, it, P.t) || { c: it }) : { c: it }; pop(p, c, q.c, 1, q.o); }, fire: function (c) { pop(p, c, I.moon_items_fire, FS); } }); });
    folk.slice().sort(function (a, b) { return (b.back ? 1 : 0) - (a.back ? 1 : 0) || (a.lead ? 1 : 0) - (b.lead ? 1 : 0); }).forEach(function (f) {
      var r = frame(f), p, s, q, e; if (!r) return; q = r.q; p = foot(f); s = k * (f.back ? .95 : 1); e = f.vis === "held" ? 16 : 1;
      function put(c, im, sc) { c.save(); c.translate(p[0], p[1]); if (f.d < 0) c.scale(-1, 1); if (f.vis === "held") c.rotate(Math.sin(T * 6) * .10); c.drawImage(im, q[0] * sc, q[1] * sc, q[2] * sc, q[3] * sc, q[4] * s, q[5] * s, q[2] / 2 * s, q[3] / 2 * s); c.restore(); }
      A.push({ f: f, x: (f.d < 0 ? p[0] - (q[4] + q[2] / 2) * s : p[0] + q[4] * s) - e, y: p[1] + q[5] * s - e, w: q[2] / 2 * s + e * 2, h: q[3] / 2 * s + e * 2, id: r.id + "," + p + "," + f.d + (e > 1 ? T : ""), day: function (c) { if (f.z > .02) { c.fillStyle = "rgba(40,28,18,.22)"; c.beginPath(); c.ellipse(p[0], py(H0 - GY) + 6 * k, 25 * k * cl(1 - f.z * .12, .4, 1), 6 * k, 0, 0, 6.3); c.fill(); } put(c, r.h.day, 1); }, fire: function (c) { if (r.h.fire) put(c, r.h.fire, FS); } });
      if (f.z > .02) { e = A[A.length - 1]; e.h = Math.max(e.h, py(H0 - GY) + 14 * k - e.y); } // 들려 있을 때 땅에 남는 그림자까지
    });
    return A;
  }
  // 불빛이 있을 때: 인형 둘레만 작은 판에 달빛과 불빛을 따로 그려 더한 뒤 얹는다. 앞의 것과 겹치면 같이 그린다
  function patch(A, i, fk) {
    var a = A[i], x = Math.max(0, Math.floor(a.x * D)), y = Math.max(0, Math.floor(a.y * D)), w = Math.min(cv.width, Math.ceil((a.x + a.w) * D)) - x, h = Math.min(cv.height, Math.ceil((a.y + a.h) * D)) - y, L, key, c, b, z = a.f || SC; if (w < 2 || h < 2) return;
    L = A.slice(0, i + 1).filter(function (o) { return o.x < a.x + a.w && o.x + o.w > a.x && o.y < a.y + a.h && o.y + o.h > a.y; }); key = baked + "|" + L.map(function (o) { return o.id; }).join("|");
    b = z.T || (z.T = mk()); if (z.key !== key) {
      z.key = key; [b, X].forEach(function (e) { if (e.width < w || e.height < h) { e.width = Math.max(e.width, w + 16); e.height = Math.max(e.height, h + 16); } });
      c = b.g; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(N, x, y, w, h, 0, 0, w, h); c.setTransform(D, 0, 0, D, -x, -y); stars(c, a); L.forEach(function (o) { o.day(c); });
      c = X.g; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(F, x, y, w, h, 0, 0, w, h); c.setTransform(D, 0, 0, D, -x, -y); L.forEach(function (o) { o.fire(c); });
      c = b.g; c.setTransform(1, 0, 0, 1, 0, 0); add2(c, X, fk, 0, 0, w, h);
    }
    g.drawImage(b, 0, 0, w, h, x, y, w, h);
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
      if (f.vis && f.vis !== f.m && f.wait < .6) { f.wait += dt; f.ot += dt; continue; } // 새 동작 그림이 올 때까지 하던 동작을 잇는다
      c = CLIP[f.m]; b = Math.floor(f.t / c[0]); f.t += dt; f.left -= dt;
      if (Math.floor(f.t / c[0]) > b && EX.indexOf(f.m) >= 0) { f.say = COUNT[f.n % 8]; f.sayT = .95; f.n++; if (f.n >= 6) { f.left = -1; f.say = f.lead ? "좋아!" : COUNT[5]; f.sayT = 1.2; } }
      if (f.m === "pound" && Math.floor(f.t / c[0] + .55) > Math.floor((f.t - dt) / c[0] + .55)) { b = SC.items.mortar; if (b && st.days >= 6) for (var j = 0; j < 4; j++) bit({ k: "puff", x: px(300 + 1.42 * U) + rnd(-10, 10) * k, y: py(H0 - GY - 44), vx: rnd(-22, 22), vy: rnd(-26, -8), t: 0, L: .5, r: rnd(2, 3.4) * k }); }
      if (f.m === "sleep" && Math.random() < dt * .8) { b = foot(f); bit({ k: "z", x: b[0] + 20 * k * f.d, y: b[1] - 88 * k, vx: 6, vy: -13, t: 0, L: 2.6, r: rnd(9, 14) * k }); }
      if (f.m === "walk") { b = f.to - f.x; if (Math.abs(b) < .03) { f.left = -1; } else f.x += cl(b, -1, 1) / Math.abs(cl(b, -1, 1)) * Math.min(Math.abs(b), .62 * dt); }
      if (f.left <= 0) decide(f);
    }
    for (i = bits.length - 1; i >= 0; i--) { b = bits[i]; b.t += dt; b.x += b.vx * dt * k; b.y += b.vy * dt * k; if (b.k === "ember") b.x += Math.sin(b.t * 3 + b.w) * 9 * dt; if (b.k === "paper") { b.vy += 22 * dt; b.x += Math.sin(b.t * 4 + b.w) * 16 * dt; } if (b.t > b.L) bits.splice(i, 1); }
  }
  function confetti(n) { for (var i = 0; i < n * 3; i++) bit({ k: "paper", x: rnd(0, W), y: -6, vx: rnd(-8, 8), vy: rnd(30, 60), t: 0, L: 5, r: rnd(2.6, 4) * k, w: rnd(0, 6), c: pick(["#e9a64b", "#f3e6cf", "#d27c12", "#c9b9a0"]) }); }

  // ----- 그리기 -----
  function glow(c, x, y, r, col, a) { if (a <= 0 || r <= 0) return; var q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, "rgba(" + col + "," + a.toFixed(3) + ")"); q.addColorStop(.4, "rgba(" + col + "," + (a * .38).toFixed(3) + ")"); q.addColorStop(1, "rgba(" + col + ",0)"); c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); }
  // 번지는 빛과 별은 한 번만 그려 두고 찍어 쓴다
  var STAMP = {};
  function halo(x, y, r, col, a) { if (a <= 0 || r <= 0) return; var c = STAMP[col]; if (!c) { c = STAMP[col] = mk(); c.width = c.height = 128; glow(c.g, 64, 64, 64, col, 1); } g.globalAlpha = Math.min(1, a); g.drawImage(c, x - r, y - r, r * 2, r * 2); }
  function star(col) { var c = STAMP[col], x; if (!c) { c = STAMP[col] = mk(); c.width = c.height = 32; x = c.g; x.fillStyle = col; x.beginPath(); x.moveTo(16, 0); x.quadraticCurveTo(16, 16, 32, 16); x.quadraticCurveTo(16, 16, 16, 32); x.quadraticCurveTo(16, 16, 0, 16); x.quadraticCurveTo(16, 16, 16, 0); x.fill(); } return c; }
  function stars(c, box) { // box를 주면 그 안에 걸치는 별만
    open.forEach(function (o) {
      if (box && (o[1] + 9 < box.x || o[1] - 9 > box.x + box.w || o[2] + 9 < box.y || o[2] - 9 > box.y + box.h)) return;
      var i = o[0], a = .72 + .28 * Math.sin(T * 1.5 + i * 2.4), r = o[3] * (i === st.days - 1 && (st.part || st.all) ? 1.7 : 1) * (.9 + .14 * a); c.globalAlpha = a; c.drawImage(star(i % 5 === 2 ? "#f3c98c" : "#fff3dc"), o[1] - r, o[2] - r, r * 2, r * 2);
    }); c.globalAlpha = 1;
  }
  function draw() {
    if (dirty && backed(sky())) bake(); if (!baked) return;
    var P = look, a, r, S = size(), fk = P.f > .02 ? Math.round(P.f * (.52 + .48 * S) * 1000) / 1000 : 0, A = actors(P); if (fk !== fkNow) merge(fk);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.drawImage(BG, 0, 0);
    g.setTransform(D, 0, 0, D, 0, 0); stars(g);
    if (fk) { g.setTransform(1, 0, 0, 1, 0, 0); A.forEach(function (o, i) { patch(A, i, fk); }); g.setTransform(D, 0, 0, D, 0, 0); } else A.forEach(function (o) { o.day(g); });
    var fp = fireAt();
    g.globalCompositeOperation = "lighter"; var lamp = Math.min(1, P.f * 1.05);
    halo(fp[0], fp[1], (46 + 80 * lamp) * (.7 + .4 * S) * k, "255,138,48", (.10 + .28 * lamp) * (1 + .03 * Math.sin(T * 2.1)));
    if (lamp > .15) GROW.forEach(function (o) {
      var it = SC.items[o[0]]; if (st.days < o[1] || !it || pops.some(function (p) { return p.n === o[0]; })) return;
      (it.bulb || []).forEach(function (b, j) { var tw = .8 + .2 * Math.sin(T * 1.7 + j * 1.9); halo(px(b[0]), py(b[1]), 20 * k, "255,140,44", lamp * .42 * tw); });
      (it.win || []).forEach(function (b, j) { halo(px(b[0]), py(b[1]), 22 * b[2] * k, "255,168,74", lamp * (.46 + .06 * Math.sin(T * 2.2 + j * 2))); });
    });
    g.globalAlpha = 1; bits.forEach(function (b) { if (b.k === "ember") { a = Math.sin(Math.min(1, b.t / b.L) * 3.14); g.fillStyle = "rgba(255,170,80," + (a * (.35 + .6 * lamp)).toFixed(3) + ")"; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 6.3); g.fill(); } });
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
  function pop(p, c, im, sc, o) { if (p.t < 0) return; var u = cl(p.t / .8, 0, 1), s = 1 + Math.pow(2, -9 * u) * Math.sin((u * 7.5 - .75) * 2.0944); if (u < .02) return; blit(c, im, o || SC.items[p.n], sc, cl(.6 + .4 * s, .05, 1.1), cl(s, .05, 1.14)); }
  var FONT = '700 13px "Night Routine Sans", Pretendard, "Noto Sans KR", sans-serif';
  function bubble(t, lite) {
    var id = "say" + t + lite, c = STAMP[id], x, w; if (c) return c; c = STAMP[id] = mk(); x = c.g; x.font = FONT; w = Math.ceil(x.measureText(t).width) + 18; c.width = w * 3; c.height = 72; x.setTransform(3, 0, 0, 3, 0, 0); x.font = FONT; c.w = w;
    x.fillStyle = lite ? "#f3e6cf" : "#2b2622"; x.beginPath(); x.moveTo(12, 0); x.arcTo(w, 0, w, 24, 12); x.arcTo(w, 24, 0, 24, 12); x.arcTo(0, 24, 0, 0, 12); x.arcTo(0, 0, w, 0, 12); x.fill(); x.fillStyle = lite ? "#231b14" : "#fff8ec"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(t, w / 2, 12.5); return c;
  }
  function say(f, lite) {
    var p = foot(f), low = f.m === "push" ? 78 : f.m === "situp" ? 92 : 116, y = p[1] - low * k - (f.a.indexOf("rabbit") === 0 ? (low > 100 ? 34 : 14) : 0) * k, c = bubble(f.say, lite), w = c.w;
    g.globalAlpha = cl(f.sayT * 5, 0, 1); g.drawImage(c, cl(p[0] + (f.m === "push" ? 22 * f.d * k : 0) - w / 2, 6, W - w - 6), Math.max(8, y - 24), w, 24); g.globalAlpha = 1;
  }

  // ----- 크기, 손가락, 돌리기 -----
  // 낮은 화면에서는 나무 끝이 글자 밑에 오게 줄인다
  function fit() { var w = el.clientWidth, h = el.clientHeight; if (!w || !h || w === W && h === H) return; W = w; H = h; k = Math.max(w / W0, Math.min(w < 390 ? w / 390 : 1, (h - 98) / 282)); D = Math.min(window.devicePixelRatio || 1, 2); // 그림을 두 배로 찍어 두어서 그보다 촘촘해도 더 또렷해지지 않는다
    cv.width = Math.round(w * D); cv.height = Math.round(h * D); dirty = true; }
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
  var seenAt = 0, away = false, tick = 0, lag = 16, slow = false;
  function ready() { work(); return backed(sky()) & folk.every(function (f) { return sheet(f.a, f.m) || SHEET[f.a + "-" + f.m].no; }) ? true : false; }
  function loop(now) {
    if (dead) return; raf = requestAnimationFrame(loop); if (rest || document.hidden || !el.isConnected) { last = now; return; }
    // 걷거나 튀거나 흩날릴 때만 촘촘히, 아니면 1초에 서른 번. 기기가 못 따라오면 늘 서른 번으로 고르게
    lag += (Math.min(100, now - tick) - lag) * .04; tick = now; if (lag > 24) slow = true;
    if (shown) work();
    if (now - last < (!slow && (bits.length || hold || party > 0 || folk.some(function (f) { return f.m === "walk" || f.z > 0; })) ? 13 : 31)) return; var dt = Math.min(.1, (now - last) / 1000); last = now; fit(); if (!W) return;
    if (!shown) { if (!ready()) return; shown = true; cv.style.opacity = 1; } // 첫 그림이 다 오면 한꺼번에 보인다
    if (++seenAt % 20 === 0) away = cv.getBoundingClientRect().bottom < 0; if (away) return; // 위로 밀려 안 보이면 쉰다
    step(dt); draw(); if (T > 1) ahead();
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
    _: { step: step, draw: draw, fit: fit, cv: cv, folk: folk, st: function () { return st; }, ready: ready, ahead: ahead, work: work, sheets: SHEET, pose: function () { var r = folk[0] && frame(folk[0]); return r && r.id; } }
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
// 그림표를 받아 온다. 못 받으면 부르지 않으므로, 화면은 하늘만 있는 채로 그대로 쓸 수 있다.
// 그림은 쓸 때 art.sheet로 받는다. 큰 그림을 푸는 일을 브라우저가 옆에서 해 주어(createImageBitmap) 앱을 열 때 화면이 멈칫하지 않는다.
mountScene.load = function (base, done, fail) {
  function sheet(id, ok, no) {
    fetch(base + id + ".webp").then(function (r) { if (!r.ok) throw r.status; return r.blob(); }).then(function (b) {
      function old() { var i = new Image(), u = URL.createObjectURL(b); i.onload = function () { ok(i, function () { URL.revokeObjectURL(u); }); }; i.onerror = no; i.src = u; }
      if (!window.createImageBitmap) return old(); return createImageBitmap(b).then(function (i) { return function () { ok(i, function () { if (i.close) i.close(); }); }; }, function () { return old; }).then(function (go) { go(); });
    }).catch(no);
  }
  fetch(base + "moon2.json").then(function (r) { return r.json(); }).then(function (J) { done({ json: J, img: {}, sheet: sheet }); }).catch(fail);
};
if (typeof module !== "undefined") module.exports = mountScene;
