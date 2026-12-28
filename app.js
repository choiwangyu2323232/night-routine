// 화면. 계산은 core.js, 동작 자료와 그림은 moves.js.
(function () {
  "use strict";
  var M = window.NRM, C = window.NRC, $ = function (id) { return document.getElementById(id); };
  var Q = new URLSearchParams(location.search), DEMO = Q.has("demo"); // ?demo: 폰 기록을 읽지도 쓰지도 않는 구경용
  var STILL = Q.has("still"); // 그림을 멈춰 두고 찍을 때
  var ok = true, S;

  function load() {
    if (DEMO) return demo();
    try { var v = localStorage.getItem(C.KEY); return v ? JSON.parse(v) : null; } catch (e) { ok = false; return null; }
  }
  function save() { if (DEMO) return; try { localStorage.setItem(C.KEY, JSON.stringify(S)); } catch (e) { ok = false; } }
  function demo() {
    var t = C.today(), h = [], off = [1, 3, 6, 8, 10, 13, 15, 16, 20, 22, 24, 27, 29, 31, 34];
    off.forEach(function (n) { h.push(C.add(t, -n)); });
    var l = {}; l[C.add(t, -4)] = { n: 5, of: 10, mode: "full" }; l[C.add(t, -18)] = { n: 4, of: 10, mode: "full" };
    return { levels: { squat: 1, pushup: 1, bridge: 1, row: 0 }, topDays: { pushup: [C.add(t, -3)] }, history: h, date: t, counts: {}, v3: { log: l, set: {} } };
  }
  S = C.open(load());
  ["theme", "layout", "mode"].forEach(function (k) { if (DEMO && Q.get(k)) S.v3.set[k] = Q.get(k); });
  function set(k) { return S.v3.set[k]; }

  /* ───── 화면 밝기 ───── */
  var mq = window.matchMedia ? matchMedia("(prefers-color-scheme: light)") : null;
  function theme() {
    var t = set("theme"); if (t === "auto") t = mq && mq.matches ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", t);
    document.querySelector('meta[name="theme-color"]').content = t === "light" ? "#ffffff" : "#171512";
  }
  if (mq && mq.addEventListener) mq.addEventListener("change", theme);

  /* ───── 그림 움직이기: 동작마다 정한 박자로 오간다 ─────
     움직임이 곧 설명이라, 기기의 「애니메이션 줄이기」가 켜져 있어도 이 그림은 움직인다. 화면 전환 효과는 그 설정대로 끈다(index.html). */
  var figs = [], raf = 0, last = 0;
  function ease(x) { return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  function phase(T, ms) {
    var c = (T[0] + T[1] + T[2] + T[3]) * 1000, x = ms % c / 1000;
    if (x < T[0]) return ease(x / T[0]); x -= T[0];
    if (x < T[1]) return 1; x -= T[1];
    if (x < T[2]) return 1 - ease(x / T[2]);
    return 0;
  }
  // 그림이 실제로 차지하는 자리. 누운 동작은 위가 비어서 그만큼 잘라 크게 보이고, 발판에 선 동작은 머리가 넘쳐서 위를 넓힌다.
  var boxes = {};
  function box(name) {
    if (boxes[name]) return boxes[name];
    var x0 = 240, x1 = 0, y0 = 160;
    [0, .5, 1].forEach(function (t) {
      M.draw(M.FIG[name], t).replace(/<path class="fl"[^>]*>/g, "").replace(/ d="([^"]+)"/g, function (_, d) {
        var n = d.match(/-?[\d.]+/g).map(Number), i; for (i = 0; i + 1 < n.length; i += 2) { x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]); y0 = Math.min(y0, n[i + 1]); }
      }).replace(/<circle[^>]*cx="([-\d.]+)"[^>]*cy="([-\d.]+)"[^>]*r="([-\d.]+)"/g, function (_, x, y, r) { x0 = Math.min(x0, +x - r); x1 = Math.max(x1, +x + +r); y0 = Math.min(y0, +y - r); }).replace(/<rect[^>]*x="([-\d.]+)" y="([-\d.]+)" width="([-\d.]+)"/g, function (_, x, y, w) { x0 = Math.min(x0, +x); x1 = Math.max(x1, +x + +w); y0 = Math.min(y0, +y); });
    });
    return boxes[name] = { x: x0, w: x1 - x0, y: y0 < 6 ? Math.min(0, y0 - 3) : y0 - 6 };
  }
  function svg(name, t, live, cls) {
    var b = box(name), w = live ? Math.min(240, Math.max(170, b.w + 36)) : 240, x = live ? Math.max(0, Math.min(240 - w, b.x + b.w / 2 - w / 2)) : 0;
    return '<svg class="fig' + (cls ? " " + cls : "") + '" viewBox="' + [x, b.y, w, 160 - b.y].map(Math.round).join(" ") + '" aria-hidden="true"' + (live ? ' data-fig="' + name + '"' : "") + ">" + M.draw(M.FIG[name], t) + "</svg>";
  }
  function animate() {
    figs = [].slice.call(document.querySelectorAll("[data-fig]")).filter(function (e) { return e.offsetParent !== null || e.getBoundingClientRect().width; });
    figs.forEach(function (e) { e._f = M.FIG[e.dataset.fig]; e._t0 = performance.now(); if (STILL) e.innerHTML = M.draw(e._f, 1); });
    cancelAnimationFrame(raf); if (figs.length && !STILL) raf = requestAnimationFrame(tickFig);
  }
  function tickFig(now) {
    if (now - last > 32) { last = now; figs.forEach(function (e) { e.innerHTML = M.draw(e._f, phase(e._f.tempo, now - e._t0)); }); }
    raf = requestAnimationFrame(tickFig);
  }

  /* ───── 화면 옮기기와 뒤로가기 ───── */
  var at = { tab: "home", move: null }, calM = null, pick = null; // pick: 달력에서 고른 날
  function go(v, push) {
    at = v; pick = null; if (push) history.pushState(v, "");
    render(); window.scrollTo(0, 0);
    var h = document.querySelector("#view h1"); if (h) h.focus({ preventScroll: true });
  }
  window.addEventListener("popstate", function (e) {
    if (P) leave(true);
    at = e.state || { tab: "home" }; if (at.play || at.fin) at = { tab: "home" };
    render();
  });
  function render() {
    C.roll(S);
    var v = at.fin ? vFin() : at.move ? vMove(at.move) : at.tab === "moves" ? vMoves() : at.tab === "log" ? vLog() : vHome();
    $("view").innerHTML = v;
    $("tabs").hidden = !!at.fin;
    document.querySelectorAll("#tabs button").forEach(function (b) { if (b.dataset.tab === at.tab) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    animate();
  }
  function redraw() { var y = window.scrollY; render(); window.scrollTo(0, y); }
  var IC = {
    ck: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>', ch: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    bk: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>', x: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    on: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6L8 10zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/></svg>', off: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6L8 10zM17 9.5l5 5M22 9.5l-5 5"/></svg>'
  };
  var WD = ["월", "화", "수", "목", "금", "토", "일"];
  function dstr(k) { var d = C.parse(k); return (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + WD[(d.getDay() + 6) % 7] + "요일"; }

  // 기록 지우기와 되돌리기는 같은 자리에 나온다. 오늘 것은 홈과 끝 화면에, 지난 날은 달력에 있다.
  function dayName(k) { return k === S.date ? "오늘" : dstr(k).replace(/ .요일$/, ""); }
  function eraser(k) {
    var u = S.v3.undo, v = C.day(S, k), l = S.v3.log[k] || {}, t = k === S.date;
    if (!v && C.canUndo(S) && u.k === k) return '<div class="er"><span>' + dayName(k) + " 기록을 지웠습니다." + (u.lv.length ? " 이날 올린 단계도 되돌렸습니다." : "") + '</span><button type="button" data-act="undo">되돌리기</button></div>';
    if (!v) return "";
    return '<div class="er"><span>' + (t ? "오늘 " : "<b>" + dstr(k) + "</b>") + (v === 2 ? "끝까지 했습니다" : l.n ? l.n + "개 했습니다" : "시작만 했습니다") + '</span><button type="button" data-act="clear" data-v="' + k + '">' + (t ? "오늘" : "이날") + " 기록 지우기</button></div>";
  }

  function vHome() {
    var t = S.date, mon = C.monday(t), w = C.week(S, mon), n = w.filter(Boolean).length, st = C.streak(S, t), run = S.v3.run, all = C.allDone(S);
    var h = '<div class="wrap dock"><div class="date">' + dstr(t) + '</div><h1 tabindex="-1">' + (all ? "오늘 운동을 마쳤습니다" : "오늘 운동") + "</h1>";
    h += '<div class="week"><div class="wk-t"><b>이번 주 ' + n + "회</b><span>" + (st ? "주 3회 넘긴 지 " + st + "주째" : "목표는 주 3~4회") + '</span></div><div class="wk-d">';
    w.forEach(function (v, i) {
      var k = C.add(mon, i), c = (v === 2 ? "on" : v === 1 ? "part" : "") + (k === t ? " now" : "");
      h += '<div class="' + c + '" role="img" aria-label="' + WD[i] + "요일 " + (v === 2 ? "다 함" : v ? "일부 함" : "없음") + '">' + WD[i] + "<i>" + (v ? IC.ck : "") + "</i></div>";
    });
    h += "</div>" + eraser(t) + "</div>";
    var m0 = set("mode"), mins = {}; ["full", "short"].forEach(function (m) { S.v3.set.mode = m; mins[m] = C.minutes(S); }); S.v3.set.mode = m0;
    h += '<div class="seg" role="group" aria-label="길이"><button type="button" data-act="mode" data-v="full" aria-pressed="' + (m0 === "full") + '">전체 약 ' + mins.full + '분</button><button type="button" data-act="mode" data-v="short" aria-pressed="' + (m0 === "short") + '">짧게 약 ' + mins.short + "분</button></div>";
    var names = { catcow: "준비", squat: "근력 1", bridge: "근력 2", plank: "몸통", calf: "종아리", dumbbell: "선택", ham: "유연성", breath: "마무리" };
    M.BLOCKS.forEach(function (b) {
      b = b.filter(function (id) { return !M.MOVES[id].optional || set("opt"); }); if (!b.length) return;
      var head = names[b[0]], s = C.setsOf(S, b[0]);
      if (head) h += (h.indexOf('class="blk"') > 0 ? "</div>" : "") + '<div class="blk"><div class="blk-h"><b>' + head + "</b><span>" + (b.length > 1 ? (s > 1 ? "둘을 번갈아 " : "") + s + "세트씩" : s > 1 ? s + "세트" : "") + "</span></div>";
      b.forEach(function (id) {
        var x = C.at(S, id), d = C.done(S, id), c = C.count(S, id);
        h += '<button type="button" class="row' + (d ? " done" : "") + '" data-act="move" data-v="' + id + '"><span class="th">' + (x.fig ? svg(x.fig, 1) : '<div class="brth"></div>') + '</span><span class="tx"><span class="nm">' + x.name + '</span><span class="am">' +
          C.amt(x, C.rounds(S)) + (C.ready(S, id) ? ' · <span class="up">다음 단계로 올릴 때</span>' : "") + '</span></span><span class="st">' + (d ? IC.ck : c ? c + "/" + C.setsOf(S, id) : IC.ch) + "</span></button>";
      });
    });
    h += '</div><div class="dockbar"><button type="button" class="btn' + (all ? " soft" : "") + '" data-act="start">' + (all ? "한 번 더 하기" : run || C.ids(S).some(function (i) { return C.count(S, i); }) ? "이어서 하기 <small>약 " + C.minutes(S, true) + "분 남음</small>" : "운동 시작") + "</button></div></div>";
    return h;
  }

  function vMoves() {
    var h = '<div class="wrap"><h1 tabindex="-1">동작과 단계</h1><p class="cap">이틀 동안 모든 세트에서 가장 많은 횟수를 채우면 다음 단계를 권합니다.</p><div class="blk">';
    M.BLOCKS.forEach(function (b) { b.forEach(function (id) {
      var x = C.at(S, id), m = M.MOVES[id];
      h += '<button type="button" class="row" data-act="move" data-v="' + id + '"><span class="th">' + (x.fig ? svg(x.fig, 1) : '<div class="brth"></div>') + '</span><span class="tx"><span class="nm">' + x.name + '</span><span class="am">' +
        (m.levels ? (C.lv(S, id) + 1) + "단계 / " + m.levels.length + "단계" + (C.ready(S, id) ? ' · <span class="up">올릴 때</span>' : "") : m.part) + '</span></span><span class="st">' + IC.ch + "</span></button>";
    }); });
    return h + "</div></div>";
  }
  function vMove(id) {
    var x = C.at(S, id), m = M.MOVES[id], h = '<div class="wrap"><button type="button" class="back" data-act="back">' + IC.bk + "뒤로</button>";
    h += '<div class="date">' + m.part + (m.area ? " · " + m.area : "") + '</div><h1 tabindex="-1">' + x.name + "</h1>";
    if (x.fig) h += '<div class="mv-fig">' + svg(x.fig, 0, true) + "</div>";
    if (m.levels) {
      h += '<h2>단계</h2><p class="cap">가장 많은 횟수를 채운 날 ' + Math.min((S.topDays[id] || []).length, 2) + ' / 2</p><ol class="lad">';
      m.levels.forEach(function (l, i) { h += '<li><button type="button" data-act="level" data-v="' + id + '" data-n="' + i + '" aria-pressed="' + (i === C.lv(S, id)) + '"><span class="no">' + (i + 1) + '</span><span class="nm">' + l.name + '</span><span class="am">' + C.amt(C.at(S, id, i)) + "</span></button></li>"; });
      h += "</ol>";
    } else h += '<p class="cap" style="margin-top:12px">' + C.amt(x, C.rounds(S)) + "</p>";
    h += '<h2>하는 법</h2><ul class="cues">' + m.cue.map(function (c) { return "<li>" + c + "</li>"; }).join("") + "<li>아프면 멈추고 쉬운 단계로 내립니다.</li></ul>";
    h += '<h2>고른 까닭</h2><div class="why">' + m.why + (m.ref ? "<small>" + m.ref + "</small>" : "") + "</div></div>";
    return h;
  }

  function opts(k, list) { return '<select data-set="' + k + '" aria-label="' + k + '">' + list.map(function (o) { return '<option value="' + o[0] + '"' + (String(set(k)) === String(o[0]) ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>"; }
  function vLog() {
    var t = S.date, all = C.days(S), cur = calM || t.slice(0, 7), y = +cur.slice(0, 4), mo = +cur.slice(5), first = cur + "-01", lead = (C.parse(first).getDay() + 6) % 7, nd = new Date(y, mo, 0).getDate();
    var h = '<div class="wrap"><h1 tabindex="-1">기록</h1><div class="stats"><div><span>이번 달</span><b>' + all.filter(function (k) { return k.slice(0, 7) === t.slice(0, 7); }).length + "일</b></div><div><span>모두</span><b>" + all.length + "일</b></div><div><span>주 3회 넘긴 주</span><b>" + C.streak(S, t) + "주째</b></div></div>";
    h += '<div class="cal-h"><button type="button" data-act="cal" data-v="-1" aria-label="지난달">' + IC.bk + "</button><b>" + y + "년 " + mo + '월</b><button type="button" data-act="cal" data-v="1" aria-label="다음 달"' + (cur >= t.slice(0, 7) ? " disabled" : "") + ">" + IC.ch + '</button></div><div class="cal">';
    WD.forEach(function (d) { h += '<span class="d">' + d + "</span>"; });
    for (var i = 0; i < lead; i++) h += "<span></span>";
    for (i = 1; i <= nd; i++) { var k = cur + "-" + (i < 10 ? "0" : "") + i, v = C.day(S, k), c = '<i class="' + (v === 2 ? "on" : v ? "part" : "") + (k === t && !v ? " now" : "") + '">' + i + "</i>"; h += v ? '<button type="button" data-act="day" data-v="' + k + '" aria-pressed="' + (k === pick) + '" aria-label="' + dstr(k) + (v === 2 ? " 끝까지 함" : " 일부 함") + '">' + c + "</button>" : c; }
    h += '</div><div class="key"><span><i class="f"></i>끝까지 한 날</span><span><i></i>일부만 한 날</span></div><p class="cap" style="margin-top:8px">새벽 4시까지는 전날로 셉니다.' + (all.length ? " 표시된 날을 누르면 그날 기록을 지울 수 있습니다." : "") + "</p>" + eraser(pick || (C.canUndo(S) ? S.v3.undo.k : ""));
    h += "<h2>설정</h2>";
    h += '<label class="set"><span>화면</span>' + opts("theme", [["light", "밝게"], ["dark", "어둡게"], ["auto", "폰 설정대로"]]) + "</label>";
    h += '<label class="set"><span>쉬는 시간</span>' + opts("rest", [[30, "30초"], [45, "45초"], [60, "60초"], [90, "90초"]]) + "</label>";
    h += '<label class="set"><span>운동 화면<small>동작 그림과 숫자 중 크게 볼 것</small></span>' + opts("layout", [["fig", "그림 크게"], ["num", "숫자 크게"]]) + "</label>";
    h += '<label class="set"><span>덤벨 옆으로 들기<small>여유 있는 날에 더하는 어깨 운동</small></span>' + opts("opt", [[false, "빼기"], [true, "넣기"]]) + "</label>";
    h += '<h2>백업</h2><p class="cap">기록은 이 폰에만 있습니다. 폰을 바꾸기 전에 파일로 내려받아 두세요.</p><div class="two"><button type="button" class="btn ghost" data-act="export">내려받기</button><button type="button" class="btn ghost" data-act="import">불러오기</button></div><input type="file" id="file" accept="application/json,.json" hidden>';
    if (!ok) h += '<p class="cap" style="margin-top:12px">이 브라우저에서는 저장이 막혀 있어 화면을 닫으면 기록이 사라집니다.</p>';
    return h + "</div>";
  }

  function vFin() {
    var f = at.fin, w = C.wcount(S, C.monday(S.date)), up = C.ids(S).filter(function (id) { return C.ready(S, id); });
    var h = '<div class="wrap fin"><h1 tabindex="-1">' + (f.all ? "끝까지 하셨습니다" : "여기까지 하셨습니다") + '</h1><div class="stats"><div><span>걸린 시간</span><b>' + Math.max(1, Math.round(f.sec / 60)) + "분</b></div><div><span>동작</span><b>" + f.n + " / " + f.of + "</b></div><div><span>이번 주</span><b>" + w + "회</b></div></div>";
    up.forEach(function (id) {
      h += '<div class="lvl"><b>' + C.at(S, id).name + '</b><p>이틀 동안 횟수를 다 채웠습니다. 다음에는 「' + C.at(S, id, C.lv(S, id) + 1).name + '」로 올릴까요?</p><div class="two"><button type="button" class="btn ghost" data-act="stay" data-v="' + id + '">그대로</button><button type="button" class="btn soft" data-act="up" data-v="' + id + '">올리기</button></div></div>';
    });
    return h + '<div class="grow"></div><p class="cap" style="text-align:center;margin:24px 0 12px">' + (f.all ? "이제 불을 끄고 주무셔도 됩니다." : "남은 동작은 오늘 안에 이어서 할 수 있습니다.") + '</p><button type="button" class="btn" data-act="home">닫기</button><button type="button" class="lnk" data-act="clear" data-v="' + S.date + '">오늘 기록 지우기</button></div>';
  }

  /* ───── 운동 화면 ───── */
  var P = null, iv = 0, audio = null, wake = null;
  function tone(f, len) { if (!set("sound") || !audio) return; try { var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.12, t + .02); g.gain.linearRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(audio.destination); o.start(); o.stop(t + len); } catch (e) {} }
  function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  function awake() { try { if (navigator.wakeLock && !wake) navigator.wakeLock.request("screen").then(function (w) { wake = w; w.addEventListener("release", function () { wake = null; }); }).catch(function () {}); } catch (e) {} }
  function say(t) { $("say").textContent = t; }

  function start() {
    C.roll(S);
    if (C.allDone(S)) { S.counts = {}; S.v3.run = null; }
    var st = C.steps(S), i = C.next(st, 0);
    if (!S.v3.run) S.v3.run = { date: S.date, t0: Date.now() };
    P = { st: st, i: i, ph: "work", ans: {} };
    try { var AC = window.AudioContext || window.webkitAudioContext; if (AC && !audio) audio = new AC(); if (audio && audio.state === "suspended") audio.resume(); } catch (e) {}
    history.pushState({ play: 1 }, ""); $("player").hidden = false; document.body.style.overflow = "hidden";
    awake(); save(); work(); clearInterval(iv); iv = setInterval(tick, 200);
  }
  function leave(popped) {
    clearInterval(iv); P = null; $("player").hidden = true; document.body.style.overflow = "";
    try { if (wake) wake.release(); } catch (e) {} wake = null; buzz(0); save();
    if (!popped) history.back(); else render();
  }
  function cur() { return P.st[P.i]; }
  function work() {
    var s = cur(); if (!s) return finish();
    P.ph = "work"; P.x = C.at(S, s.id); P.g = C.segs(S, s.id); P.k = 0; P.paused = false;
    if (P.g.length) P.end = Date.now() + P.g[0].sec * 1000;
    draw(); say(P.x.name + " " + C.amt(P.x));
  }
  function stepDone(full) {
    var s = cur(); C.mark(S, s.id); save();
    if (P.x.kind === "hold" && full && s.set === s.of) C.top(S, s.id, true);
    tone(660, .3); buzz(200);
    var n = C.next(P.st, P.i + 1), nx = P.st[n];
    if (!nx) { P.i = n; return finish(); }
    P.again = 0;
    if (C.resting(s)) { P.ph = "rest"; P.from = s; P.i = n; P.tot = +set("rest"); P.end = Date.now() + P.tot * 1000; draw(); say("쉬는 시간. 다음은 " + C.at(S, nx.id).name); }
    else { P.i = n; if (nx.id === s.id) P.again = Date.now(); work(); }
  }
  function skip() { P.i = C.next(P.st, P.i + 1); if (P.i >= P.st.length) finish(); else work(); }
  function finish() {
    var L = C.ids(S), r = S.v3.run || { t0: Date.now() }, f = { n: L.filter(function (id) { return C.done(S, id); }).length, of: L.length, sec: (Date.now() - r.t0) / 1000, all: C.allDone(S) };
    if (f.all) S.v3.run = null;
    clearInterval(iv); P = null; $("player").hidden = true; document.body.style.overflow = ""; try { if (wake) wake.release(); } catch (e) {} wake = null;
    save(); buzz([200, 120, 200]); at = { tab: "home", fin: f }; history.replaceState(at, ""); render(); window.scrollTo(0, 0);
  }

  function tick() {
    if (!P || P.paused || !P.end) return;
    var left = (P.end - Date.now()) / 1000;
    if (P.ph === "rest") {
      var c = Math.ceil(left);
      if (c !== P.c) { P.c = c; if (c <= 3 && c > 0) { tone(440, .1); buzz(40); } if (left > 0) { $("pbn").textContent = c; $("pbr").style.width = Math.max(0, left / P.tot * 100) + "%"; } }
      if (left <= 0) { tone(660, .3); buzz(300); work(); }
      return;
    }
    if (!P.g.length) return;
    if (left <= 0) {
      if (P.k + 1 >= P.g.length) return stepDone(true);
      P.k++; P.end = Date.now() + P.g[P.k].sec * 1000; tone(P.g[P.k].k === "prep" ? 440 : 600, .15); buzz(120); draw(); return;
    }
    var g = P.g[P.k], el = g.sec - left;
    $("pbn").textContent = Math.ceil(left);
    if ($("pbr")) $("pbr").style.width = el / g.sec * 100 + "%";
    if (g.lo && !P.lo && el >= g.lo) { P.lo = P.k + 1; tone(520, .12); buzz(80); if (P.k === P.g.length - 1) { $("plo").textContent = g.lo + "초를 넘겼습니다. 멈춰도 한 세트로 셉니다."; document.querySelector('[data-p="tskip"]').textContent = "여기서 세트 끝"; } }
    if ($("orb")) $("orb").style.transform = "scale(" + (g.k === "in" ? .45 + .55 * ease(el / g.sec) : g.k === "out" ? 1 - .55 * ease(el / g.sec) : .45) + ")";
  }

  function draw() {
    var p = $("player"), s, x, h, big = "", i;
    p.className = (P.ph === "rest" ? "rest " : "") + (set("layout") === "num" ? "num" : ""); P.lo = 0; P.c = null;
    h = '<div class="pt"><button type="button" data-p="close" aria-label="나가기">' + IC.x + '</button><div class="ticks" role="img" aria-label="' + P.st.length + "개 중 " + (P.i + 1) + '번째">';
    P.st.forEach(function (_, j) { h += '<i class="' + (j < P.i ? "d" : j === P.i && P.ph !== "rest" ? "c" : "") + '"></i>'; });
    h += '</div><button type="button" data-p="sound" aria-label="소리 ' + (set("sound") ? "끄기" : "켜기") + '">' + (set("sound") ? IC.on : IC.off) + "</button></div>";
    s = cur(); x = C.at(S, s.id);
    var tag = s.of > 1 ? s.set + "세트 / " + s.of + "세트" : M.MOVES[s.id].part;
    if (P.ph === "rest") {
      var fr = P.from, fx = C.at(S, fr.id), ask = fr.set === fr.of && fx.kind === "reps" && M.MOVES[fr.id].levels;
      h += '<div class="pmid"><div class="pl">쉬는 시간</div><div class="pb" id="pbn" role="timer">' + Math.max(0, Math.ceil((P.end - Date.now()) / 1000)) + '</div><div class="pbar"><i id="pbr" style="width:100%"></i></div>';
      h += '<div class="nx">' + (x.fig ? svg(x.fig, 0, true) : "") + "<div><small>다음 · " + tag + "</small><b>" + x.name + "</b><small>" + C.amt(x, C.rounds(S)) + "</small></div></div>";
      if (ask) h += '<div class="ask"><p>' + fx.name + (fr.of > 1 ? ", " + ["", "", "두", "세"][fr.of] + " 세트 모두 " : ", ") + fx.hi + '회까지 하셨습니까?</p><div class="r2" style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button type="button" data-p="no" aria-pressed="' + (P.ans[fr.id] === false) + '">아직입니다</button><button type="button" data-p="yes" aria-pressed="' + (P.ans[fr.id] === true) + '">다 채웠습니다</button></div></div>';
      h += '</div><div class="pa"><div class="r2"><button type="button" class="btn ghost" data-p="m15">15초 줄이기</button><button type="button" class="btn ghost" data-p="p15">15초 늘리기</button></div><button type="button" class="btn big" data-p="next">바로 시작</button></div>';
    } else {
      var g = P.g[P.k];
      h += '<div class="pmid"><div class="pl">' + tag + '</div><div class="pn">' + x.name + "</div>";
      if (x.kind === "breath") h += '<div class="orb"><i id="orb"></i></div><div class="ps">' + g.t + '</div><div class="pc"><span id="pbn">' + g.sec + "</span>초 · " + Math.max(1, Math.ceil(P.k / 2)) + "번째 / " + x.rep + "번</div>";
      else {
        h += '<div class="pf">' + svg(x.fig, 0, true) + "</div>";
        if (x.kind === "reps") h += '<div><div class="pb">' + (x.lo === x.hi ? x.hi : x.lo + "~" + x.hi) + "<small>회</small></div>" + (x.side ? '<div class="ps">왼쪽 다 하고 오른쪽</div>' : "") + '<div class="pc" style="margin-top:12px">' + M.MOVES[s.id].cue[0] + "</div></div>";
        else h += '<div><div class="pb" id="pbn" role="timer">' + g.sec + '</div><div class="ps">' + g.t + '</div><div class="pbar"><i id="pbr"></i></div><div class="pc" id="plo" style="margin-top:12px">' + M.MOVES[s.id].cue[0] + "</div></div>";
      }
      h += '</div><div class="pa">';
      if (x.kind === "reps") h += '<button type="button" class="btn big" data-p="done">세트 끝</button><button type="button" class="lnk" data-p="skip">이 동작 건너뛰기</button>';
      else h += '<button type="button" class="btn big ghost" data-p="pause">' + (P.paused ? "계속하기" : "멈추기") + '</button><button type="button" class="lnk" data-p="tskip">' + "이 동작 건너뛰기" + "</button>";
      h += "</div>";
    }
    p.innerHTML = h; animate();
  }

  $("player").addEventListener("click", function (e) {
    var b = e.target.closest("[data-p]"); if (!b || !P) return; var a = b.dataset.p;
    if (a === "close") leave();
    else if (a === "sound") { S.v3.set.sound = !set("sound"); save(); b.innerHTML = set("sound") ? IC.on : IC.off; b.setAttribute("aria-label", "소리 " + (set("sound") ? "끄기" : "켜기")); }
    else if (a === "done") { if (Date.now() - (P.again || 0) > 600) stepDone(true); } // 같은 동작이 바로 이어질 때 두 번 눌려 두 세트로 세지 않게
    else if (a === "skip") skip();
    else if (a === "tskip") { if (P.x.kind === "hold" && P.lo && P.k === P.g.length - 1) stepDone(false); else skip(); }
    else if (a === "next") work();
    else if (a === "p15" || a === "m15") { var d = a === "p15" ? 15 : -15; P.end += d * 1000; P.tot = Math.max(5, P.tot + d); if (P.end <= Date.now()) work(); else { P.c = null; tick(); } }
    else if (a === "yes" || a === "no") { var id = P.from.id; P.ans[id] = a === "yes"; C.top(S, id, a === "yes"); save(); b.parentNode.querySelectorAll("button").forEach(function (q) { q.setAttribute("aria-pressed", String(q === b)); }); }
    else if (a === "pause") hold(!P.paused);
  });
  function hold(on) {
    if (!P || P.paused === on || P.ph === "rest") return;
    if (on) P.left = P.end - Date.now(); else P.end = Date.now() + P.left;
    P.paused = on; var b = document.querySelector('[data-p="pause"]'); if (b) b.textContent = on ? "계속하기" : "멈추기";
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-tab]"); if (t) return go({ tab: t.dataset.tab }, t.dataset.tab !== at.tab || !!at.move);
    var b = e.target.closest("[data-act]"); if (!b) return; var a = b.dataset.act, v = b.dataset.v;
    if (a === "start") start();
    else if (a === "mode") { S.v3.set.mode = v; save(); render(); }
    else if (a === "move") go({ tab: at.tab, move: v }, true);
    else if (a === "back") history.back();
    else if (a === "level") { if (+b.dataset.n !== C.lv(S, v)) { C.level(S, v, +b.dataset.n); save(); redraw(); } }
    else if (a === "day") { pick = pick === v ? null : v; redraw(); }
    else if (a === "clear") { C.clear(S, v); save(); pick = null; if (at.fin) go({ tab: "home" }); else redraw(); say(dayName(v) + " 기록을 지웠습니다. 되돌릴 수 있습니다."); }
    else if (a === "undo") { v = S.v3.undo.k; C.undo(S); save(); redraw(); say(dayName(v) + " 기록을 되돌렸습니다."); }
    else if (a === "cal") { pick = null; var c = (calM || S.date.slice(0, 7)) + "-01", d = C.parse(c); d.setMonth(d.getMonth() + +v); calM = C.key(d).slice(0, 7); render(); }
    else if (a === "up") { C.level(S, v, C.lv(S, v) + 1); save(); render(); }
    else if (a === "stay") { S.topDays[v] = []; save(); render(); }
    else if (a === "home") go({ tab: "home" });
    else if (a === "export") { var l = document.createElement("a"); l.href = URL.createObjectURL(new Blob([C.backup(S)], { type: "application/json" })); l.download = "나이트루틴-백업-" + S.date + ".json"; l.click(); setTimeout(function () { URL.revokeObjectURL(l.href); }, 5000); }
    else if (a === "import") $("file").click();
  });
  document.addEventListener("change", function (e) {
    var k = e.target.dataset && e.target.dataset.set, v = e.target.value;
    if (k) { S.v3.set[k] = k === "rest" ? +v : k === "opt" ? v === "true" : v; save(); theme(); return; }
    if (e.target.id === "file" && e.target.files[0]) e.target.files[0].text().then(function (t) {
      var d = C.restore(t); if (!d) return alert("이 앱의 백업 파일이 아닙니다.");
      if (confirm("백업에 든 " + C.days(C.open(JSON.parse(JSON.stringify(d)))).length + "일 기록으로 바꿉니다. 지금 폰에 있는 기록은 지워집니다.")) { S = C.open(d); save(); theme(); render(); }
    });
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { if (P && P.g && P.g.length && P.ph === "work") hold(true); return; }
    if (P) { awake(); tick(); } else { if (!DEMO && ok) S = C.open(load()); render(); } // 다른 창에서 바뀐 기록을 덮어쓰지 않게 다시 읽는다
  });

  theme(); save(); history.replaceState(at, ""); render();
  window.NR = { start: start, go: go, state: function () { return S; }, show: function (id, setN, ph) { // 시안 그림을 찍을 때만 쓴다
    if (!DEMO) return; start(); clearInterval(iv); P.st.forEach(function (s) { s.skip = false; }); P.i = P.st.findIndex(function (s) { return s.id === id && s.set === (setN || 1); });
    if (ph === "rest") { P.i--; P.x = C.at(S, cur().id); stepDone(true); clearInterval(iv); P.end = Date.now() + 32000; draw(); $("pbn").textContent = 32; $("pbr").style.width = "71%"; } else work();
    clearInterval(iv); if (ph === "go") { P.k = 1; draw(); if ($("pbr")) { $("pbn").textContent = 28; $("pbr").style.width = "38%"; } }
  } };
  if (!DEMO && "serviceWorker" in navigator) window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
})();
