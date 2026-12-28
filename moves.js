// 동작 자료와 동작 그림. 단계의 앞 세 칸은 옛 판(v2)과 순서가 같아 폰에 쌓인 단계가 그대로 이어진다.
(function (root) {
  "use strict";

  /* ───── 그림: 옆에서 본 사람을 관절 몇 개로 그린다 ─────
     sho 어깨, hip 골반, head 머리, hn/hf 가까운/먼 손, fn/ff 가까운/먼 발목.
     팔꿈치와 무릎은 길이를 맞춰 계산한다. 화면 크기 240×160, 바닥 y=150. */
  var UA = 24, FA = 23, TH = 36, SH = 36;

  function ik(a, b, l1, l2, dir) {
    var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.sqrt(dx * dx + dy * dy) || 0.01;
    var m = Math.min(d, l1 + l2 - 0.2), k = (l1 * l1 - l2 * l2 + m * m) / (2 * m);
    var h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), ux = dx / d, uy = dy / d;
    return { mid: [a[0] + ux * k + uy * h * dir, a[1] + uy * k - ux * h * dir], end: [a[0] + ux * m, a[1] + uy * m] };
  }
  function mix(p, q, t) {
    var o = {};
    Object.keys(p).forEach(function (k) {
      var a = p[k], b = q[k] === undefined ? a : q[k];
      o[k] = Array.isArray(a) ? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] : typeof a === "number" && k !== "eb" && k !== "ebf" && k !== "kb" && k !== "kbf" ? a + (b - a) * t : a;
    });
    return o;
  }
  function n(v) { return Math.round(v * 10) / 10; }
  function pt(p) { return n(p[0]) + " " + n(p[1]); }
  function limb(a, r, cls) { return '<path class="' + cls + '" d="M' + pt(a) + "L" + pt(r.mid) + "L" + pt(r.end) + '"/>'; }
  function foot(p, f, cls) {
    var a = (f === undefined ? 0 : f) * Math.PI / 180;
    return '<path class="' + cls + '" d="M' + pt(p) + "L" + n(p[0] + 11 * Math.cos(a)) + " " + n(p[1] + 11 * Math.sin(a)) + '"/>';
  }

  // hot: 힘이 들어가거나 늘어나는 곳(강조색)
  function draw(fig, t) {
    var p = mix(fig.a, fig.b || fig.a, t), hot = fig.hot || [], pr = fig.prop || {}, s = "";
    var is = function (k) { return hot.indexOf(k) >= 0 ? " hot" : ""; };
    // 까치발: 발끝은 발판에 붙어 있고 발목이 그 둘레로 오르내린다
    if (fig.toe) { var ta = p.tn * Math.PI / 180; p.fn = [fig.toe[0] - 11 * Math.cos(ta), fig.toe[1] - 11 * Math.sin(ta)]; }
    var ln = ik(p.hip, p.fn, TH, SH, p.kb || 1), lf = ik(p.hip, p.ff, TH, SH, p.kbf || p.kb || 1);
    var an = ik(p.sho, p.hn, UA, FA, p.eb || -1), af = ik(p.sho, p.hf, UA, FA, p.ebf || p.eb || -1);
    s += '<path class="fl" d="M8 152H232"/>';
    if (pr.box) s += '<rect class="bx" x="' + pr.box[0] + '" y="' + pr.box[1] + '" width="' + pr.box[2] + '" height="' + (151 - pr.box[1]) + '" rx="4"/>';
    if (pr.wall) s += '<rect class="bx" x="' + pr.wall + '" y="8" width="7" height="143" rx="2"/>';
    var far = fig.front ? "lb" : "lb far";
    s += limb(p.sho, af, far + " arm" + (fig.front ? is("arm") : is("armf"))) + limb(p.hip, lf, far + (fig.front ? "" : is("legf"))) + foot(lf.end, p.tf, far + " ft");
    if (pr.db && (fig.front || pr.db === 2 || pr.db === "far")) s += bell(af.end, true);
    var mx = (p.sho[0] + p.hip[0]) / 2, my = (p.sho[1] + p.hip[1]) / 2 + (p.arch || 0);
    s += '<path class="tr' + is("trunk") + '" d="M' + pt(p.sho) + "Q" + n(mx) + " " + n(my) + " " + pt(p.hip) + '"/>';
    s += '<circle class="hd" cx="' + n(p.head[0]) + '" cy="' + n(p.head[1]) + '" r="9.5"/>';
    s += limb(p.hip, ln, "lb" + is("leg")) + foot(ln.end, p.tn, "lb ft");
    if (is("thigh")) s += '<path class="lb hot" d="M' + pt(p.hip) + "L" + pt(ln.mid) + '"/>';
    if (is("calf")) s += '<path class="lb hot" d="M' + pt(ln.mid) + "L" + pt(ln.end) + '"/>';
    if (is("hipf")) s += '<path class="lb hot" d="M' + pt(p.hip) + "L" + pt(lf.mid) + '"/>';
    if (is("glute")) s += '<circle class="gl" cx="' + n(p.hip[0]) + '" cy="' + n(p.hip[1]) + '" r="8.5"/>';
    s += limb(p.sho, an, "halo") + limb(p.sho, an, "lb arm" + is("arm"));
    if (pr.band === "row" || pr.band === "row2") {
      var fx = ln.end[0] + 9, fy = ln.end[1] - 6;
      s += '<path class="bd" d="M' + n(fx) + " " + n(fy) + "L" + pt(an.end) + '"/>';
      if (pr.band === "row2") s += '<path class="bd" d="M' + n(fx) + " " + n(fy + 7) + "L" + n(an.end[0]) + " " + n(an.end[1] + 5) + '"/>';
    }
    if (pr.band === "back") s += '<path class="bd" d="M' + n(an.end[0] + 6) + " " + n(an.end[1]) + "Q" + n(p.sho[0] + 12) + " " + n(p.sho[1] + 4) + " " + n(p.sho[0] + 4) + " " + n(p.sho[1] - 8) + "Q" + n(p.sho[0] - 6) + " " + n(p.sho[1] - 13) + " " + n(p.sho[0] - 16) + " " + n(p.sho[1] - 4) + '"/>';
    if (pr.db && pr.db !== "far") s += bell(an.end, false);
    return s;
  }
  function bell(p, dim) {
    var x = p[0], y = p[1] + 2;
    return '<g class="db' + (dim ? " far" : "") + '"><path d="M' + n(x - 7) + " " + n(y) + "H" + n(x + 7) + '"/><path class="w" d="M' + n(x - 8) + " " + n(y - 4) + "V" + n(y + 4) + "M" + n(x + 8) + " " + n(y - 4) + "V" + n(y + 4) + '"/></g>';
  }

  var STAND = { sho: [120, 31], hip: [119, 75], head: [123, 13], hn: [122, 80], hf: [122, 80], fn: [118, 146], ff: [122, 146] };
  function P(base, o) { var r = {}, k; for (k in base) r[k] = base[k]; for (k in o) r[k] = o[k]; return r; }

  var splitA = { sho: [117, 38], hip: [116, 82], head: [120, 20], hn: [118, 84], hf: [118, 84], fn: [148, 146], ff: [82, 139], tf: 70 };
  var splitB = P(splitA, { sho: [118, 66], hip: [115, 110], head: [122, 48], hn: [120, 112], hf: [120, 112] });
  var bulgA = { sho: [120, 38], hip: [117, 82], head: [124, 20], hn: [121, 84], hf: [121, 84], fn: [140, 146], ff: [64, 108], tf: 190 };
  var bulgB = P(bulgA, { sho: [126, 65], hip: [110, 107], head: [133, 48], hn: [128, 111], hf: [128, 111] });
  var pushA = { sho: [158, 103], hip: [117, 119], head: [175, 97], hn: [160, 149], hf: [163, 149], fn: [46, 141], ff: [48, 141], tn: 80, tf: 80, eb: -1 };
  var pushB = P(pushA, { sho: [164, 133], hip: [121, 136], head: [181, 131] });
  var kneeA = { sho: [158, 105], hip: [119, 127], head: [175, 98], hn: [160, 149], hf: [163, 149], fn: [55, 127], ff: [57, 127], tn: 200, tf: 200, eb: -1 };
  var kneeB = P(kneeA, { sho: [167, 133], hip: [124, 139], head: [184, 130] });
  var highA = { sho: [157, 103], hip: [113, 107], head: [174, 99], hn: [158, 149], hf: [161, 149], fn: [39, 108], ff: [41, 108], tn: 60, tf: 60, eb: -1 };
  var highB = P(highA, { sho: [160, 134], hip: [112, 123], head: [177, 135] });
  var brA = { sho: [58, 142], hip: [102, 142], head: [41, 141], hn: [103, 147], hf: [104, 147], fn: [138, 146], ff: [141, 146], eb: 1 };
  var brB = P(brA, { hip: [98, 117] });
  var sbA = P(brA, { ff: [160, 104], tf: -80 }), sbB = P(brB, { ff: [156, 74], tf: -80 });
  var cbA = { sho: [48, 142], hip: [92, 142], head: [31, 141], hn: [93, 147], hf: [94, 147], fn: [140, 110], ff: [148, 98], tn: -70, tf: -70, eb: 1 };
  var cbB = P(cbA, { hip: [87, 118], ff: [140, 70] });
  var rowA = { sho: [82, 96], hip: [80, 139], head: [85, 78], hn: [126, 106], hf: [126, 106], fn: [150, 143], ff: [152, 143], tn: -80, tf: -80, eb: -1 };
  var rowB = P(rowA, { sho: [79, 96], head: [81, 78], hn: [92, 116], hf: [92, 116] });
  var plk = { sho: [158, 119], hip: [115, 128], head: [175, 112], hn: [181, 147], hf: [184, 147], fn: [42, 141], ff: [44, 141], tn: 80, tf: 80, eb: -1 };
  var spk = { sho: [156, 118], hip: [114, 129], head: [173, 109], hn: [180, 147], hf: [156, 74], fn: [41, 143], ff: [41, 139], tn: -60, tf: -60, eb: -1 };
  var spkn = { sho: [156, 118], hip: [118, 136], head: [173, 109], hn: [180, 147], hf: [156, 74], fn: [54, 136], ff: [55, 133], tn: 200, tf: 200, eb: -1 };

  // 발판 끝에서 한 발로: 뒤꿈치가 발판보다 낮은 데서 끝까지 올라간다
  var calfA = { sho: [120, 28], hip: [118, 72], head: [123, 10], hn: [157, 38], hf: [122, 76], fn: [117, 144], ff: [96, 126], tn: -38, tf: 120, eb: 1 };
  var calfB = P(calfA, { sho: [121, 13], hip: [119, 57], head: [124, -5], hf: [123, 61], ff: [97, 111], tn: 48 });

  var FIG = {
    cat: { a: { sho: [154, 103], hip: [110, 108], head: [169, 116], hn: [156, 149], hf: [159, 149], fn: [76, 146], ff: [78, 146], tn: 190, tf: 190, arch: -20 },
           b: { sho: [156, 104], hip: [110, 106], head: [173, 92], arch: 16 }, hot: ["trunk"], tempo: [2, .5, 2, .5] },
    squat: { a: STAND, b: P(STAND, { sho: [120, 78], hip: [90, 112], head: [130, 62], hn: [164, 84], hf: [164, 84] }), hot: ["thigh", "glute"], tempo: [3, .2, 1, .3] },
    split: { a: splitA, b: splitB, hot: ["thigh", "glute"], tempo: [3, .2, 1, .3] },
    splitdb: { a: splitA, b: splitB, hot: ["thigh", "glute"], prop: { db: 2 }, tempo: [3, .2, 1, .3] },
    bulg: { a: bulgA, b: bulgB, hot: ["thigh", "glute"], prop: { box: [36, 114, 42] }, tempo: [3, .2, 1, .3] },
    bulgdb: { a: bulgA, b: bulgB, hot: ["thigh", "glute"], prop: { box: [36, 114, 42], db: 2 }, tempo: [3, .2, 1, .3] },
    knee: { a: kneeA, b: kneeB, hot: ["arm"], tempo: [2, .1, 1, .3] },
    push: { a: pushA, b: pushB, hot: ["arm"], tempo: [2, .1, 1, .3] },
    pushslow: { a: pushA, b: pushB, hot: ["arm"], tempo: [3, .2, 1, .3] },
    pushhigh: { a: highA, b: highB, hot: ["arm"], prop: { box: [20, 116, 40] }, tempo: [2, .1, 1, .3] },
    pushband: { a: pushA, b: pushB, hot: ["arm"], prop: { band: "back" }, tempo: [2, .1, 1, .3] },
    bridge: { a: brA, b: brB, hot: ["glute"], tempo: [1, .5, 2, .2] },
    sbridge: { a: sbA, b: sbB, hot: ["glute", "thigh"], tempo: [1, .5, 2, .2] },
    shold: { a: sbA, b: sbB, hot: ["glute", "thigh"], tempo: [1, 2, 2, .2] },
    cbridge: { a: cbA, b: cbB, hot: ["glute", "thigh"], prop: { box: [128, 116, 44] }, tempo: [1, .5, 2, .2] },
    row: { a: rowA, b: rowB, hot: ["trunk"], prop: { band: "row" }, tempo: [1, .6, 2, .2] },
    row2: { a: rowA, b: rowB, hot: ["trunk"], prop: { band: "row2" }, tempo: [1, .6, 2, .2] },
    row1: { a: P(rowA, { hf: [104, 130] }), b: P(rowB, { hf: [104, 130] }), hot: ["trunk"], prop: { band: "row2" }, tempo: [1, .6, 2, .2] },
    plank: { a: plk, b: P(plk, { sho: [158, 118], hip: [115, 127] }), hot: ["trunk"], tempo: [2, 0, 2, 0] },
    sideknee: { a: spkn, b: P(spkn, { hip: [118, 135] }), hot: ["trunk"], tempo: [2, 0, 2, 0] },
    side: { a: spk, b: P(spk, { hip: [114, 128] }), hot: ["trunk"], tempo: [2, 0, 2, 0] },
    calf: { a: calfA, b: calfB, hot: ["calf"], toe: [126, 137], prop: { box: [122, 141, 38], wall: 159 }, tempo: [1, .3, 3, .2] },
    calfdb: { a: calfA, b: calfB, hot: ["calf"], toe: [126, 137], prop: { box: [122, 141, 38], wall: 159, db: "far" }, tempo: [1, .3, 3, .2] },
    ham: { a: { sho: [90, 98], hip: [80, 140], head: [96, 81], hn: [122, 118], hf: [118, 120], fn: [152, 143], ff: [106, 144], tn: -85, tf: 0, eb: -1 },
           b: { sho: [108, 107], head: [122, 96], hn: [146, 131], hf: [142, 133] }, hot: ["leg"], tempo: [4, 2, 4, 0] },
    hip: { a: { sho: [106, 66], hip: [102, 109], head: [109, 48], hn: [134, 106], hf: [130, 106], fn: [142, 146], ff: [48, 144], tf: 185, eb: -1 },
           b: { sho: [117, 71], hip: [115, 114], head: [119, 53], hn: [143, 108], hf: [140, 108] }, hot: ["hipf"], tempo: [4, 2, 4, 0] },
    chest: { a: P(STAND, { hn: [82, 44], hf: [128, 78], eb: 1, ebf: -1, ff: [134, 146] }), b: P(STAND, { sho: [126, 34], hip: [122, 77], head: [130, 16], hn: [82, 44], hf: [132, 78], ff: [134, 146] }), hot: ["arm"], prop: { wall: 74 }, tempo: [4, 2, 4, 0] },
    raise: { a: P(STAND, { head: [120, 13], sho: [120, 32], hip: [120, 76], hn: [138, 74], hf: [102, 74], fn: [131, 147], ff: [109, 147], tn: 20, tf: 160, eb: -1, ebf: 1 }),
             b: { hn: [165, 36], hf: [75, 36] }, hot: ["arm"], front: true, prop: { db: 2 }, tempo: [2, .3, 2, .2] }
  };

  /* ───── 동작 ───── kind: reps 횟수 / hold 버티기 / stretch 늘이기 / breath 호흡 */
  var MOVES = {
    catcow: { part: "준비", kind: "reps", sets: 1, name: "캣카우", lo: 8, hi: 8, fig: "cat",
      cue: ["손은 어깨 아래, 무릎은 골반 아래에 둡니다.", "숨을 내쉬며 등을 둥글게, 들이마시며 가슴을 폅니다."],
      why: "몸을 덥히는 짧은 준비입니다. 정식 준비운동은 본 운동의 가벼운 동작으로 충분하다는 정리를 따랐습니다.", ref: "Iversen 2021" },
    squat: { part: "근력", kind: "reps", sets: 2, area: "허벅지·엉덩이", levels: [
        { name: "맨몸 스쿼트", lo: 12, hi: 15, fig: "squat" },
        { name: "스플릿 스쿼트", lo: 10, hi: 12, side: 1, fig: "split" },
        { name: "덤벨 스플릿 스쿼트", lo: 10, hi: 12, side: 1, fig: "splitdb" },
        { name: "뒷발 올린 스플릿 스쿼트", lo: 8, hi: 12, side: 1, fig: "bulg" },
        { name: "덤벨 들고 뒷발 올린 스플릿 스쿼트", lo: 8, hi: 12, side: 1, fig: "bulgdb" }],
      cue: ["3초 동안 내려가고 1초에 올라옵니다.", "앞발 뒤꿈치로 바닥을 밉니다.", "발을 올릴 때는 의자를 벽에 붙여 두세요."],
      why: "두 발에서 한 발로 단계를 올린 맨몸 스쿼트가 6주 뒤 바벨 스쿼트와 비슷하게 근력을 늘렸습니다. 13명짜리 작은 시험입니다.", ref: "Wei 2023" },
    pushup: { part: "근력", kind: "reps", sets: 2, area: "가슴·팔 뒤쪽", levels: [
        { name: "무릎 푸시업", lo: 10, hi: 15, fig: "knee" },
        { name: "푸시업", lo: 8, hi: 12, fig: "push" },
        { name: "3초 내리는 푸시업", lo: 8, hi: 12, fig: "pushslow" },
        { name: "발 올린 푸시업", lo: 8, hi: 12, fig: "pushhigh" },
        { name: "밴드 두른 푸시업", lo: 8, hi: 12, fig: "pushband" }],
      cue: ["머리부터 발끝까지 한 줄로 둡니다.", "팔꿈치는 몸에서 45도쯤 벌립니다.", "무릎 푸시업도 버거우면 손을 책상에 올리세요."],
      why: "자세를 바꿔 어렵게 한 푸시업이 벤치프레스와 비슷하게 근력을 늘렸습니다. 밴드를 두른 푸시업도 같은 결과였습니다.", ref: "Kotarsky 2018 · Calatayud 2015" },
    bridge: { part: "근력", kind: "reps", sets: 2, area: "엉덩이·허벅지 뒤", levels: [
        { name: "힙 브릿지", lo: 12, hi: 15, fig: "bridge" },
        { name: "한 발 힙 브릿지", lo: 10, hi: 12, side: 1, fig: "sbridge" },
        { name: "한 발 힙 브릿지, 위에서 2초", lo: 10, hi: 12, side: 1, fig: "shold" },
        { name: "의자에 발 올린 한 발 브릿지", lo: 8, hi: 12, side: 1, fig: "cbridge" }],
      cue: ["엉덩이를 조이며 올리고 허리는 꺾지 않습니다.", "2초 동안 천천히 내려옵니다."],
      why: "한 발 햄스트링 브릿지는 허벅지 뒤에 전력 질주만큼의 힘과 큰 늘어남을 줍니다. 여러 주 훈련한 시험이 아니라 한 번 잰 값입니다.", ref: "Breed 2026" },
    row: { part: "근력", kind: "reps", sets: 2, area: "등·팔 앞쪽", levels: [
        { name: "밴드 로우", lo: 12, hi: 15, fig: "row" },
        { name: "밴드 로우, 짧게 잡기", lo: 12, hi: 15, fig: "row" },
        { name: "밴드 로우, 두 겹으로", lo: 10, hi: 15, fig: "row2" },
        { name: "한 팔 밴드 로우, 두 겹으로", lo: 8, hi: 12, side: 1, fig: "row1" }],
      cue: ["밴드를 발바닥에 걸고 앉습니다. 신발이나 양말을 신으면 덜 미끄럽습니다.", "팔꿈치를 옆구리 뒤로 보내고 2초에 걸쳐 놓습니다."],
      why: "당기는 운동은 맨몸으로 하기 어려워 밴드를 씁니다. 밴드로 해도 기구와 근력 증가가 비슷했습니다.", ref: "Lopes 2019 · Iversen 2017" },
    plank: { part: "근력", kind: "hold", sets: 2, area: "몸통", levels: [
        { name: "플랭크", lo: 20, hi: 30, fig: "plank" },
        { name: "오래 버티는 플랭크", lo: 30, hi: 45, fig: "plank" },
        { name: "무릎 대고 사이드 플랭크", lo: 15, hi: 25, side: 1, fig: "sideknee" },
        { name: "사이드 플랭크", lo: 15, hi: 25, side: 1, fig: "side" }],
      cue: ["엉덩이가 처지거나 솟지 않게 한 줄로 버팁니다.", "숨을 참지 않습니다."],
      why: "버티는 몸통 운동이 젊은 성인의 몸통 지구력을 늘렸습니다. 버드독과 브릿지를 가볍게 하는 구성은 효과가 없어 뺐습니다.", ref: "Son 2023 · Prat-Luri 2025" },
    // flow: 한쪽을 하는 동안 다른 쪽이 쉬므로 세트 사이에 쉬는 시간을 두지 않는다
    calf: { part: "근력", kind: "reps", sets: 3, flow: true, area: "종아리", levels: [
        { name: "한 발 카프 레이즈", lo: 10, hi: 10, side: 1, fig: "calf" },
        { name: "한 발 카프 레이즈, 횟수 늘리기", lo: 12, hi: 15, side: 1, fig: "calf" },
        { name: "덤벨 든 한 발 카프 레이즈", lo: 12, hi: 15, side: 1, fig: "calfdb" }],
      cue: ["1초에 끝까지 올라가고 3초에 걸쳐 내려옵니다.", "문턱이나 계단 맨 아래 칸 끝에 발 앞쪽만 올리고 한 손으로 벽을 짚습니다.", "뒤꿈치가 발판보다 낮아질 때까지 내려옵니다. 무릎은 폅니다.", "한쪽을 하는 동안 다른 쪽이 쉬니 세트 사이에 따로 쉬지 않습니다.", "한 발이 버거우면 두 발로 올라가 한 발로 내려옵니다."],
      why: "다른 동작에 종아리 운동이 없어 넣었습니다. 맨몸으로 주 3회, 6주 한 12명은 종아리 근력과 발목이 굽는 범위가 함께 늘었습니다. 평소 운동을 안 하던 젊은 남성의 작은 시험입니다.", ref: "Murakami 2025" },
    dumbbell: { part: "선택", kind: "reps", sets: 1, area: "어깨", name: "덤벨 옆으로 들기", lo: 15, hi: 20, fig: "raise", optional: true,
      cue: ["2kg 덤벨을 어깨 높이까지만 듭니다.", "팔 컬로 바꿔 해도 됩니다."],
      why: "2kg은 가벼워서 횟수를 늘려 거의 지칠 때까지 해야 합니다. 여유 있는 날에만 넣으세요.", ref: "Lopez 2021" },
    ham: { part: "유연성", kind: "stretch", sets: 1, area: "허벅지 뒤", name: "햄스트링 스트레칭", sec: 45, fig: "ham",
      cue: ["허리를 말지 말고 골반부터 숙입니다.", "당기지만 아프지 않은 데서 멈춥니다."],
      why: "맨몸 근력운동만으로는 유연성이 뚜렷이 늘지 않아 스트레칭을 따로 둡니다. 가만히 버티는 방식이 반동보다 나았습니다.", ref: "Alizadeh 2023 · Konrad 2024" },
    hip: { part: "유연성", kind: "stretch", sets: 1, area: "골반 앞", name: "고관절 앞쪽 스트레칭", sec: 45, fig: "hip",
      cue: ["뒤쪽 엉덩이를 조이고 골반을 앞으로 밉니다.", "무릎 밑에 이불이나 수건을 깝니다."],
      why: "한 근육에 일주일 10분쯤까지는 많이 할수록 유연성이 늘었습니다.", ref: "Ingram 2025" },
    chest: { part: "유연성", kind: "stretch", sets: 1, area: "가슴·어깨", name: "가슴·어깨 스트레칭", sec: 30, fig: "chest",
      cue: ["문틀에 팔을 대고 몸을 반대쪽으로 돌립니다.", "어깨가 으쓱 올라가지 않게 합니다."],
      why: "푸시업에서 많이 쓴 앞쪽을 늘입니다. 이 부위를 고른 것은 논문이 아니라 판단입니다.", ref: "" },
    breath: { part: "마무리", kind: "breath", sets: 1, name: "호흡", rep: 5, fig: null,
      cue: ["4초 들이마시고 6초 내쉽니다."],
      why: "잠들기 전 흥분을 가라앉히는 마무리입니다. 힘든 운동이 잠들기 한 시간 안에 끝나면 잠이 나빠질 수 있다고 합니다.", ref: "Stutz 2019" }
  };

  // 한 판의 차례. 짝으로 묶은 둘은 번갈아 해서 한쪽이 쉬는 동안 다른 쪽을 쓴다.
  var BLOCKS = [["catcow"], ["squat", "pushup"], ["bridge", "row"], ["plank"], ["calf"], ["dumbbell"], ["ham"], ["hip"], ["chest"], ["breath"]];

  var api = { FIG: FIG, MOVES: MOVES, BLOCKS: BLOCKS, draw: draw };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.NRM = api;
})(this);
