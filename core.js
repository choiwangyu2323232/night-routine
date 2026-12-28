// 기록과 차례를 다루는 계산. 화면은 app.js, 동작 자료는 moves.js.
// 저장 칸은 옛 판과 같은 "night-routine-v2"다. levels, topDays, history, date, counts는 뜻을 그대로 쓰고
// 새 판에만 있는 것은 v3 안에 둔다. 그래서 옛 판으로 되돌려도 기록이 읽힌다.
(function (root) {
  "use strict";
  var M = root.NRM || (typeof require !== "undefined" ? require("./moves.js") : null);
  var KEY = "night-routine-v2", DAY_START = 4; // 새벽 4시까지는 전날로 센다(자기 전 운동이라 자정을 넘긴다)

  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function key(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function parse(k) { var p = k.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function add(k, n) { var d = parse(k); d.setDate(d.getDate() + n); return key(d); }
  function today(now) { var d = new Date((now || new Date()).getTime()); d.setHours(d.getHours() - DAY_START); return key(d); }
  function isKey(k) { return typeof k === "string" && /^\d{4}-\d{2}-\d{2}$/.test(k); }

  var DEF = { theme: "light", sound: true, rest: 45, opt: false, mode: "full", layout: "fig" };

  // 저장된 것(옛 판 것 포함)을 새 판이 쓰는 꼴로 맞춘다. 모르는 칸은 지우지 않는다.
  function open(raw, now) {
    var S = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    S.levels = S.levels || {}; S.topDays = S.topDays || {};
    S.history = Array.isArray(S.history) ? S.history.filter(isKey) : [];
    var v = S.v3 = S.v3 && typeof S.v3 === "object" ? S.v3 : {};
    v.log = v.log || {}; v.set = v.set || {};
    Object.keys(DEF).forEach(function (k) { if (v.set[k] === undefined) v.set[k] = DEF[k]; });
    roll(S, now);
    // 옛 판에서 오늘 일부만 체크하고 넘어온 날도 달력에 남긴다
    if (!v.log[S.date] && Object.keys(S.counts).some(function (id) { return M.MOVES[id] && S.counts[id] > 0; })) note(S);
    return S;
  }
  // 날이 바뀌면 오늘 센 것을 비운다. 하던 운동이 있으면 시작한 날에 붙여 둔다.
  function roll(S, now) {
    now = now || new Date();
    var t = today(now), cal = key(now);
    if (S.v3.run && now.getTime() - S.v3.run.t0 > 6 * 3600e3) S.v3.run = null;
    if (S.v3.run) t = S.v3.run.date;
    if (S.date !== t) {
      if (!(S.date === cal && cal !== t)) S.counts = {}; // 자정과 4시 사이에 옛 판에서 넘어온 오늘 기록은 살린다
      S.date = t;
    }
    S.counts = S.counts || {};
    return t;
  }

  function lv(S, id) { var m = M.MOVES[id]; return m.levels ? Math.max(0, Math.min(S.levels[id] || 0, m.levels.length - 1)) : 0; }
  // 지금 단계의 이름·횟수·그림을 합친 것
  function at(S, id, L) {
    var m = M.MOVES[id], l = m.levels ? m.levels[L === undefined ? lv(S, id) : L] : m;
    return { id: id, kind: m.kind, part: m.part, area: m.area, name: l.name, lo: l.lo, hi: l.hi, side: !!l.side, fig: l.fig, sec: m.sec, rep: m.rep };
  }
  function amt(x, rounds) {
    if (x.kind === "reps") return (x.side ? "좌우 각 " : "") + (x.lo === x.hi ? x.hi : x.lo + "~" + x.hi) + "회";
    if (x.kind === "hold") return (x.side ? "좌우 각 " : "") + x.lo + "~" + x.hi + "초";
    if (x.kind === "stretch") return "좌우 " + x.sec + "초" + (rounds > 1 ? " × " + rounds + "번" : "");
    return "4초 들이마시고 6초 내쉬기 · " + x.rep + "번";
  }
  function setsOf(S, id) { return S.v3.set.mode === "short" ? 1 : M.MOVES[id].sets; }
  function rounds(S) { return S.v3.set.mode === "short" ? 1 : 2; }
  function ids(S) {
    var r = [];
    M.BLOCKS.forEach(function (b) { b.forEach(function (id) { if (!M.MOVES[id].optional || S.v3.set.opt) r.push(id); }); });
    return r;
  }
  function count(S, id) { return Math.min(S.counts[id] || 0, setsOf(S, id)); }
  function done(S, id) { return count(S, id) >= setsOf(S, id); }
  function allDone(S) { return ids(S).every(function (id) { return done(S, id); }); }

  // 한 판의 차례. 이미 한 세트는 건너뛴다.
  function steps(S) {
    var out = [];
    M.BLOCKS.forEach(function (b) {
      b = b.filter(function (id) { return !M.MOVES[id].optional || S.v3.set.opt; });
      var max = 0;
      b.forEach(function (id) { max = Math.max(max, setsOf(S, id)); });
      for (var r = 1; r <= max; r++) b.forEach(function (id) {
        if (r <= setsOf(S, id)) out.push({ id: id, set: r, of: setsOf(S, id), skip: r <= count(S, id) });
      });
    });
    return out;
  }
  // i번째부터 보아 아직 안 한 첫 세트의 자리. 다 했으면 st.length
  function next(st, i) { while (i < st.length && st[i].skip) i++; return i; }
  // 시간으로 재는 동작의 구간
  function segs(S, id) {
    var x = at(S, id), g = [], R = rounds(S), i;
    if (x.kind === "hold") {
      g.push({ k: "prep", sec: 5, t: "자세 잡기" });
      g.push({ k: "go", sec: x.hi, lo: x.lo, t: x.side ? "왼쪽" : "버티기" });
      if (x.side) { g.push({ k: "prep", sec: 5, t: "반대로 돌기" }); g.push({ k: "go", sec: x.hi, lo: x.lo, t: "오른쪽" }); }
    } else if (x.kind === "stretch") {
      g.push({ k: "prep", sec: 8, t: "자세 잡기" });
      for (i = 1; i <= R; i++) {
        g.push({ k: "go", sec: x.sec, t: "왼쪽" + (R > 1 ? " " + i + "번째" : "") });
        g.push({ k: "prep", sec: 5, t: "다리 바꾸기" });
        g.push({ k: "go", sec: x.sec, t: "오른쪽" + (R > 1 ? " " + i + "번째" : "") });
        if (i < R) g.push({ k: "prep", sec: 5, t: "다리 바꾸기" });
      }
      if (id === "chest") g.forEach(function (s) { if (s.t === "다리 바꾸기") s.t = "팔 바꾸기"; });
    } else if (x.kind === "breath") {
      g.push({ k: "prep", sec: 5, t: "편하게 눕기" });
      for (i = 1; i <= x.rep; i++) { g.push({ k: "in", sec: 4, t: "들이마시기" }); g.push({ k: "out", sec: 6, t: "내쉬기" }); }
    }
    return g;
  }
  function secOf(S, id) {
    var x = at(S, id);
    if (x.kind === "reps") {
      var T = M.FIG[x.fig].tempo, one = T[0] + T[1] + T[2] + T[3];
      return Math.round((x.lo + x.hi) / 2 * one * (x.side ? 2 : 1)) + 6;
    }
    return segs(S, id).reduce(function (a, s) { return a + s.sec; }, 0);
  }
  // 이 세트 뒤에 쉬는 시간을 두는지. 이어서 하는 동작(flow)은 마지막 세트 뒤에만 쉰다.
  function resting(s) { var m = M.MOVES[s.id]; return (m.part === "근력" || m.part === "선택") && !(m.flow && s.set < s.of); }
  function minutes(S, left) {
    return Math.max(1, Math.round(steps(S).filter(function (s) { return !left || !s.skip; }).reduce(function (a, s) { return a + secOf(S, s.id) + (resting(s) ? S.v3.set.rest : 0); }, 0) / 60));
  }

  // 세트 하나를 마쳤을 때. 하나라도 하면 그날이 남고, 다 하면 옛 판과 같은 history에도 넣는다.
  function mark(S, id, now) {
    S.counts[id] = Math.min((S.counts[id] || 0) + 1, M.MOVES[id].sets);
    delete S.v3.undo;
    note(S, now);
  }
  function note(S) {
    var L = ids(S), n = L.filter(function (id) { return done(S, id); }).length, all = n === L.length, d = S.date, old = S.v3.log[d] || {};
    S.v3.log[d] = { n: Math.max(n, old.n || 0), of: L.length, mode: S.v3.set.mode, full: all || !!old.full };
    if (all && S.history.indexOf(d) < 0) { S.history.push(d); S.history.sort(); S.history = S.history.slice(-400); }
  }
  function top(S, id, yes) {
    var t = (S.topDays[id] || []).slice(), i = t.indexOf(S.date);
    if (yes && i < 0) t.push(S.date); if (!yes && i >= 0) t.splice(i, 1);
    S.topDays[id] = t.slice(-10);
  }
  function ready(S, id) { var m = M.MOVES[id]; return !!m.levels && lv(S, id) < m.levels.length - 1 && (S.topDays[id] || []).length >= 2; }
  // 권하는 대로 올린 단계는 적어 둔다. 그날 기록을 지울 때 함께 되돌리기 위해서다.
  function level(S, id, L) {
    if (ready(S, id) && L === lv(S, id) + 1) S.v3.ups = (S.v3.ups || []).concat({ id: id, on: S.date, from: L - 1, to: L, top: S.topDays[id] }).slice(-20);
    S.levels[id] = Math.max(0, Math.min(L, M.MOVES[id].levels.length - 1)); S.topDays[id] = [];
  }

  // 하루 기록을 통째로 지운다: 달력, 횟수를 채운 날, 오늘 센 것, 하던 운동, 그날 권해서 올린 단계.
  // 지운 것은 v3.undo에 하나만 남겨 되돌릴 수 있게 한다. 되돌린 단계의 이름표를 돌려준다.
  function clear(S, k) {
    var v = S.v3, i = S.history.indexOf(k), now = k === S.date, u = { on: S.date, k: k, log: v.log[k], hist: i >= 0, top: [], lv: [], ups: [] };
    if (!day(S, k)) return [];
    delete v.log[k]; if (i >= 0) S.history.splice(i, 1);
    if (now) { u.counts = S.counts; S.counts = {}; }
    if (v.run && v.run.date === k) { u.run = v.run; v.run = null; }
    (v.ups || []).slice().reverse().forEach(function (p) {
      if (p.on !== k) return; u.ups.unshift(p);
      if (S.levels[p.id] !== p.to) return;
      u.lv.push({ id: p.id, to: p.to, top: S.topDays[p.id] }); S.levels[p.id] = p.from; S.topDays[p.id] = p.top.slice();
    });
    if (u.ups.length) v.ups = v.ups.filter(function (p) { return p.on !== k; });
    Object.keys(S.topDays).forEach(function (id) { var j = S.topDays[id].indexOf(k); if (j >= 0) { u.top.push(id); S.topDays[id] = S.topDays[id].filter(function (d) { return d !== k; }); } });
    v.undo = u;
    return u.lv.map(function (p) { return p.id; });
  }
  function canUndo(S) { var u = S.v3.undo; return !!u && u.on === S.date; }
  function undo(S) {
    if (!canUndo(S)) return;
    var v = S.v3, u = v.undo; delete v.undo;
    if (u.log) v.log[u.k] = u.log;
    if (u.hist) { S.history.push(u.k); S.history.sort(); }
    if (u.k === S.date) S.counts = u.counts || {};
    if (u.run) v.run = u.run;
    u.top.forEach(function (id) { S.topDays[id] = (S.topDays[id] || []).concat(u.k).sort(); });
    u.lv.slice().reverse().forEach(function (p) { S.levels[p.id] = p.to; S.topDays[p.id] = p.top; });
    if (u.ups.length) v.ups = (v.ups || []).concat(u.ups);
  }

  // 그날의 상태: 2 다 함, 1 일부, 0 없음
  function day(S, k) { if (S.history.indexOf(k) >= 0) return 2; var l = S.v3.log[k]; return l ? (l.full ? 2 : 1) : 0; }
  function monday(k) { return add(k, -((parse(k).getDay() + 6) % 7)); }
  function week(S, mon) { var r = [], i; for (i = 0; i < 7; i++) r.push(day(S, add(mon, i))); return r; }
  function wcount(S, mon) { return week(S, mon).filter(Boolean).length; }
  // 주 3회를 넘긴 주가 몇 주째 이어지는지. 이번 주는 아직 모자라도 끊긴 것으로 보지 않는다.
  function streak(S, k) {
    var m = monday(k), n = wcount(S, m) >= 3 ? 1 : 0;
    for (m = add(m, -7); wcount(S, m) >= 3; m = add(m, -7)) n++;
    return n;
  }
  function days(S) { var o = {}; S.history.forEach(function (k) { o[k] = 1; }); Object.keys(S.v3.log).forEach(function (k) { if (isKey(k)) o[k] = 1; }); return Object.keys(o).sort(); }

  // 백업 파일이 이 앱 것이 맞는지 보고 꺼낸다
  function restore(text) {
    var o; try { o = JSON.parse(text); } catch (e) { return null; }
    var d = o && o.app === "night-routine" ? o.data : null;
    return d && typeof d === "object" && Array.isArray(d.history) && d.levels ? d : null;
  }
  function backup(S, now) { return JSON.stringify({ app: "night-routine", saved: (now || new Date()).toISOString(), data: S }, null, 1); }

  var api = { KEY: KEY, key: key, parse: parse, add: add, today: today, open: open, roll: roll, lv: lv, at: at, amt: amt, setsOf: setsOf, rounds: rounds, ids: ids, count: count, done: done,
    allDone: allDone, steps: steps, next: next, segs: segs, secOf: secOf, resting: resting, minutes: minutes, mark: mark, top: top, ready: ready, level: level, clear: clear, undo: undo, canUndo: canUndo, day: day, monday: monday, week: week,
    wcount: wcount, streak: streak, days: days, restore: restore, backup: backup };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.NRC = api;
})(typeof window !== "undefined" ? window : this);
