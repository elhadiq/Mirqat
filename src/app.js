(function () {
"use strict";
var BANK = window.QUESTIONS.questions;
var LEVELS = 15;
// سلّم فيبوناتشي: 100 × F(n+1)
var POINTS = (function () { var a = 1, b = 2, r = []; for (var i = 0; i < LEVELS; i++) { r.push(a * 100); var t = a + b; a = b; b = t; } return r; })();
var SAFE = [5, 10];                 // المحطتان الآمنتان (رقم الدرجة)
var TIME = { 1: 45, 2: 60, 3: 90, 4: 120, 5: 150 };  // ثوان لكل مستوى عند تفعيل المؤقت
var LETTERS = ["أ", "ب", "ج", "د"];
var $ = function (id) { return document.getElementById(id); };

// ---------- التخزين ----------
var store = {
  get: function (k, d) { try { var v = localStorage.getItem("mirqat." + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem("mirqat." + k, JSON.stringify(v)); } catch (e) {} }
};
var settings = store.get("settings", { timer: false, sound: true });

// ---------- النص: عزل الصيغ الرياضية لتبقى من اليسار إلى اليمين ----------
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
var ATOM = "0-9A-Za-z\u00B0%\u00B2\u00B3\u00B9\u2070-\u209F\u1D2C-\u1D6A\u221A\u03B1-\u03C9\u03A3\u221E";
var MID = ATOM + " .,+\\-\u2212\u00D7\u00F7=\u2261\u2248<>\u2264\u2265\u21D2\u27F9\u21D4\u2192\u2194\u2295\u2229\u222A/()|'\u00B7!_\u2026\\[\\]\u2260";
var MATH = new RegExp("[" + ATOM + "(\\[][" + MID + "]*[" + ATOM + ")!\\]\u2026]|[" + ATOM + "]", "g");
function unmatched(t) { // موضع أول قوس لا مقابل له، أو -1
  var st = [];
  for (var i = 0; i < t.length; i++) {
    var c = t[i];
    if (c === "(" || c === "[") st.push(i);
    else if (c === ")" || c === "]") { if (!st.length) return i; st.pop(); }
  }
  return st.length ? st[0] : -1;
}
function bal(t) { var b = 0; for (var i = 0; i < t.length; i++) { var c = t[i]; if (c === "(" || c === "[") b++; else if (c === ")" || c === "]") b--; } return b; }
function fmt(s) {
  s = String(s); var out = "", last = 0, m;
  MATH.lastIndex = 0;
  while ((m = MATH.exec(s))) {
    var t = m[0], pre = "", post = "";
    // قوس لا يقابله قوس داخل الصيغة نفسه يبقى في النص العربي حتى يُعكس اتجاهه صحيحا
    while (/^[(\[]/.test(t) && bal(t) > 0) { pre += t[0]; t = t.slice(1); }
    while (/[)\]]$/.test(t) && bal(t) < 0) { post = t[t.length - 1] + post; t = t.slice(0, -1); }
    var cut = unmatched(t);
    if (cut >= 0) { // قوس مفتوح لا يُغلق داخل الصيغة: نقطع الصيغة قبله
      var head = t.slice(0, cut), ws = head.match(/\s*$/)[0];
      post = ws + t.slice(cut) + post; t = head.slice(0, head.length - ws.length);
    }
    out += esc(s.slice(last, m.index)) + esc(pre);
    // لا نعزل الأعداد البسيطة (يبقى سياقها العربي طبيعيا)
    out += (t === "" || /^[0-9]+$/.test(t)) ? esc(t) : '<span class="m">' + esc(t) + "</span>";
    out += esc(post);
    last = m.index + m[0].length;
  }
  out += esc(s.slice(last));
  // نلصق العدد بالكلمة التي قبله (لا يُكسر السطر بينهما)، حتى لا يبدأ سطر بعدد تليه نقطة فيُقرأ «9.» كأنه «.9»
  return out.replace(/([\u0621-\u065F\u0670-\u06D3\u00BB]+) (<span class="m">[^<]*<\/span>|[0-9][0-9,]*)/g, '<span class="nw">$1 $2</span>');
}

// ---------- الصوت (src/sound.js) ----------
var Sfx = window.Sfx || { play: function () {}, startBed: function () {}, stopBed: function () {}, refresh: function () {}, config: function () {} };
Sfx.config(function () { return !!settings.sound; }, function () { return settings.bed !== false; });
// كتم الصوت بلمسة واحدة: يطفئ المؤثرات وموسيقى الترقب معا، ويرجعهما كما كانا عند إلغاء الكتم.
// حالته مشتقة من مفتاحي الإعدادات، فيبقى الزر والإعدادات متوافقين دائما.
function isMuted() { return !settings.sound && settings.bed === false; }
function syncMuteButtons() {
  var m = isMuted();
  Array.prototype.forEach.call(document.querySelectorAll(".mutebtn"), function (b) {
    b.classList.toggle("muted", m);
    b.setAttribute("aria-pressed", m ? "true" : "false");
    b.setAttribute("aria-label", m ? "تشغيل الصوت" : "كتم الصوت");
    b.title = m ? "تشغيل الصوت" : "كتم الصوت";
    b.querySelector("b").textContent = m ? "🔇" : "🔊";
    var sm = b.querySelector("small"); if (sm) sm.textContent = m ? "الصوت مكتوم" : "كتم الصوت";
  });
}
function toggleMute() {
  if (isMuted()) {
    var p = settings.beforeMute || { sound: true, bed: true };
    if (!p.sound && p.bed === false) p = { sound: true, bed: true };
    settings.sound = !!p.sound; settings.bed = p.bed !== false;
  } else {
    settings.beforeMute = { sound: !!settings.sound, bed: settings.bed !== false };
    settings.sound = false; settings.bed = false;
    Sfx.silence();
  }
  store.set("settings", settings); syncMuteButtons(); Sfx.refresh();
  Array.prototype.forEach.call(document.querySelectorAll("#modal .switch"), function (sw) {
    var k = sw.getAttribute("data-k"); sw.classList.toggle("on", k === "bed" ? settings.bed !== false : !!settings[k]);
  });
}
var PAUSE = 1400; // لحظة الترقب بين اختيار الجواب وكشفه (حين تكون الأصوات مفعلة)

// ---------- الشاشات ----------
function show(id) {
  Array.prototype.forEach.call(document.querySelectorAll(".screen"), function (s) { s.classList.toggle("active", s.id === id); });
}
function openModal(html) { $("modalClose").classList.remove("hidden"); $("modalBody").innerHTML = html; $("modal").classList.remove("hidden"); }
function closeModal() { $("modal").classList.add("hidden"); $("modalClose").classList.remove("hidden"); }
// نافذة تأكيد: «تأكيد» ينفذ، و«إلغاء» أو الضغط خارجها أو زر الرجوع لا يغير شيئا
function confirmBox(title, text, yesLabel, onYes) {
  openModal("<h2>" + title + "</h2><p>" + text + "</p>" +
    '<div class="panel-btns"><button class="btn primary" id="cfYes">' + yesLabel + '</button><button class="btn" id="cfNo">إلغاء</button></div>');
  $("modalClose").classList.add("hidden");
  $("cfYes").onclick = function () { closeModal(); onYes(); };
  $("cfNo").onclick = closeModal;
}

function refreshHome() {
  var best = store.get("best", 0), games = store.get("games", 0);
  $("best").textContent = games ? ("أفضل رصيد: " + best.toLocaleString("fr-FR") + " نقطة · عدد الجولات: " + games) : "";
}

// ---------- اختيار الأسئلة ----------
function tierOf(level) { return Math.ceil(level / 3); }
function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
// المجموعة المختارة: «الكل» أو مجال واحد؛ كل أسئلة الجولة تبقى في المجموعة
// المجالات: يختار اللاعب أي تركيبة منها؛ لا شيء مختار = كل المجالات
var CATS = (window.QUESTIONS.sets || []).filter(function (st) { return !st.all; }).map(function (st) { return st.name; })
  .filter(function (n) { return catSize([n]) > 0; });
function catSize(list) { return BANK.filter(function (q) { return !list.length || list.indexOf(q.set) >= 0; }).length; }
var chosen = store.get("cats", null);
if (!Array.isArray(chosen)) { var old = store.get("set", "الكل"); chosen = CATS.indexOf(old) >= 0 ? [old] : []; }
chosen = chosen.filter(function (n) { return CATS.indexOf(n) >= 0; });
function inSet(q) { return !chosen.length || chosen.indexOf(q.set) >= 0; }
function chosenLabel() { return !chosen.length ? "" : chosen.length === 1 ? chosen[0] : chosen.join(" + "); }
function remaining() { return BANK.filter(function (q) { return inSet(q) && game.used.indexOf(q.id) < 0; }); }
function pickQuestion(tier) {
  var pool = remaining();
  if (!pool.length) return null;
  // نفس المستوى إن وُجد، وإلا أقرب مستوى (عند التساوي: الأسهل)
  var best = Infinity;
  pool.forEach(function (q) { var dd = Math.abs(q.tier - tier) * 2 + (q.tier > tier ? 1 : 0); if (dd < best) best = dd; });
  pool = pool.filter(function (q) { return Math.abs(q.tier - tier) * 2 + (q.tier > tier ? 1 : 0) === best; });
  var seen = store.get("seen", []);
  var fresh = pool.filter(function (q) { return seen.indexOf(q.id) < 0; });
  if (!fresh.length) { // رأى اللاعب كل هذه الأسئلة: ننساها ونبدأ دورة جديدة
    var ids = pool.map(function (q) { return q.id; });
    store.set("seen", seen.filter(function (id) { return ids.indexOf(id) < 0; })); fresh = pool;
  }
  var q = fresh[Math.floor(Math.random() * fresh.length)];
  game.used.push(q.id);
  return q;
}
function renderSets() {
  var h = '<button class="chipbtn' + (!chosen.length ? " on" : "") + '" data-set="">الكل <small>' + BANK.length + "</small></button>";
  CATS.forEach(function (n) {
    h += '<button class="chipbtn' + (chosen.indexOf(n) >= 0 ? " on" : "") + '" data-set="' + esc(n) + '" aria-pressed="' + (chosen.indexOf(n) >= 0) + '">' +
      (chosen.indexOf(n) >= 0 ? "✓ " : "") + esc(n) + " <small>" + catSize([n]) + "</small></button>";
  });
  $("sets").innerHTML = h;
  var n = catSize(chosen), enough = n >= LEVELS;
  $("btnStart").disabled = !enough;
  $("setNote").textContent = enough ? (chosen.length ? "أسئلة الجولة من: " + chosenLabel() + " (" + n + " سؤالا)" : "") :
    "المجالات المختارة فيها " + n + " سؤالا فقط، والجولة تحتاج " + LEVELS + ". أضف مجالا آخر.";
  $("setNote").classList.toggle("warn", !enough);
}

// ---------- الجولة ----------
var game = null, timerId = null;
function newGame() {
  if (catSize(chosen) < LEVELS) return;
  game = { level: 1, used: [], life: { fifty: true, hint: true, swap: true }, q: null, order: null, locked: false, over: false };
  ["lf50", "lfHint", "lfSwap"].forEach(function (id) { $(id).disabled = false; });
  unpeek(); buildLadder(); show("game"); Sfx.play("start"); loadQuestion(pickQuestion(1));
}
function buildLadder() {
  var h = "";
  for (var i = 1; i <= LEVELS; i++) {
    h += '<div class="step' + (SAFE.indexOf(i) >= 0 ? " safe" : "") + '" id="st' + i + '"><span class="n">' + i +
      '</span><span class="pts">' + POINTS[i - 1].toLocaleString("fr-FR") + "</span></div>";
  }
  $("ladder").innerHTML = h;
}
function paintLadder() {
  for (var i = 1; i <= LEVELS; i++) {
    var el = $("st" + i);
    el.classList.toggle("cur", i === game.level);
    el.classList.toggle("done", i < game.level);
  }
}
function loadQuestion(q) {
  game.q = q; game.locked = false;
  game.order = shuffle([0, 1, 2, 3]);
  $("qlevel").textContent = "السؤال " + game.level + " من " + LEVELS + " · " + POINTS[game.level - 1].toLocaleString("fr-FR") + " نقطة" +
    (chosen.length ? " · " + chosenLabel() : "");
  $("qfield").textContent = q.field;
  $("qtext").innerHTML = fmt(q.q);
  // صورة السؤال (رسم SVG مدمج في بنك الأسئلة، يعمل دون أنترنيت)
  var qi = $("qimg"); qi.innerHTML = q.img || ""; qi.classList.toggle("hidden", !q.img);
  $("hintBox").classList.add("hidden");
  $("qbox").scrollTop = 0;
  var h = "";
  game.order.forEach(function (oi, pos) {
    h += '<button class="ans" data-o="' + oi + '"><span class="k">' + LETTERS[pos] + "</span><span>" + fmt(q.options[oi]) + "</span></button>";
  });
  $("answers").innerHTML = h;
  $("lfSwap").disabled = !game.life.swap || !remaining().length;
  $("lf50").disabled = !game.life.fifty; $("lfHint").disabled = !game.life.hint;
  paintLadder(); startTimer(); Sfx.startBed(game.level);
}

function startTimer() {
  stopTimer();
  var t = $("timer");
  if (!settings.timer) { t.classList.add("hidden"); return; }
  var left = TIME[game.q.tier];
  t.classList.remove("hidden", "low"); $("timerTxt").textContent = left;
  timerId = setInterval(function () {
    left--; $("timerTxt").textContent = Math.max(left, 0);
    t.classList.toggle("low", left <= 10);
    if (left > 0 && left <= 10) Sfx.play("tick");
    if (left <= 0) { stopTimer(); answer(-1); }
  }, 1000);
}
function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }

function safePoints(level) { // النقاط المضمونة عند الخطأ في الدرجة level
  var s = 0; SAFE.forEach(function (k) { if (level > k) s = POINTS[k - 1]; }); return s;
}
function wonPoints() { return game.level > 1 ? POINTS[game.level - 2] : 0; }

function answer(oi) {
  if (game.locked) return;
  game.locked = true; stopTimer(); Sfx.stopBed();
  var q = game.q;
  Array.prototype.forEach.call(document.querySelectorAll(".ans"), function (b) {
    b.disabled = true; if (+b.getAttribute("data-o") === oi) b.classList.add("pick");
  });
  // لحظة ترقب قبل كشف الجواب، مثل برامج المسابقات
  if (oi !== -1 && settings.sound) { Sfx.play("lock", game.level); setTimeout(function () { reveal(oi); }, PAUSE); }
  else reveal(oi);
}
function reveal(oi) {
  var q = game.q, right = oi === q.answer, last = game.level === LEVELS;
  Array.prototype.forEach.call(document.querySelectorAll(".ans"), function (b) {
    var o = +b.getAttribute("data-o"); b.classList.remove("pick");
    if (o === q.answer) b.classList.add("right");
    else if (o === oi) b.classList.add("wrong");
  });
  var seen = store.get("seen", []); if (seen.indexOf(q.id) < 0) { seen.push(q.id); store.set("seen", seen); }
  store.set("answered", store.get("answered", 0) + 1);
  if (right) { store.set("correct", store.get("correct", 0) + 1); if (!last) Sfx.play(SAFE.indexOf(game.level) >= 0 ? "safe" : "correct", game.level); }
  else Sfx.play("wrong");
  setTimeout(function () { showResult(right, oi === -1); }, 450);
}

function solutionHtml(q) {
  return q.solution.map(function (s) { return "<li>" + fmt(s) + "</li>"; }).join("");
}
function showResult(right, timeout) {
  var q = game.q, last = game.level === LEVELS;
  var title = $("pTitle"), sol = $("pSolution"), tog = $("pToggleSol");
  $("pExplain").innerHTML = fmt(q.explain);
  sol.innerHTML = solutionHtml(q);
  if (right) {
    title.className = last ? "win" : "ok";
    title.textContent = last ? "بلغت قمة مرقاة فيبوناتشي!" : "جواب صحيح";
    sol.classList.add("hidden"); tog.classList.remove("hidden"); tog.textContent = "الحل المفصل";
    var pts = POINTS[game.level - 1];
    var safeNow = SAFE.indexOf(game.level) >= 0;
    $("pScore").textContent = last ? ("رصيدك النهائي: " + pts.toLocaleString("fr-FR") + " نقطة") :
      ("رصيدك الآن: " + pts.toLocaleString("fr-FR") + " نقطة" + (safeNow ? " · بلغت محطة آمنة، هذه النقاط مضمونة" : ""));
    $("pNext").textContent = last ? "جولة جديدة" : "السؤال التالي";
    $("pNext").classList.remove("hidden");
    if (last) { endGame(pts, true); Sfx.play("win"); }
  } else {
    title.className = "bad";
    var correctText = q.options[q.answer];
    title.innerHTML = (timeout ? "انتهى الوقت" : "جواب خاطئ") + ' · الصحيح: <span>' + fmt(correctText) + "</span>";
    // عند الخطأ يظهر الحل المفصل مباشرة
    sol.classList.remove("hidden"); tog.classList.add("hidden");
    var keep = safePoints(game.level);
    $("pScore").textContent = "انتهت الجولة. رصيدك: " + keep.toLocaleString("fr-FR") + " نقطة" + (keep ? " (آخر محطة آمنة)" : "");
    $("pNext").textContent = "جولة جديدة";
    endGame(keep, false);
  }
  $("pHome").classList.toggle("hidden", !game.over);
  $("panel").classList.remove("hidden");
  $("panel").querySelector(".panel-card").scrollTop = 0;
}

function endGame(points, won) {
  game.over = true;
  store.set("games", store.get("games", 0) + 1);
  if (points > store.get("best", 0)) store.set("best", points);
  if (won) store.set("wins", store.get("wins", 0) + 1);
}

function peek(on) { // يخفي النتيجة مؤقتا ليظهر نص السؤال والأجوبة بألوانها
  if (on || peeking()) $("panel").classList.toggle("hidden", on);
  unpeek(); if (on) { $("peekBack").classList.remove("hidden"); $("game").classList.add("peeking"); }
}
function unpeek() { $("peekBack").classList.add("hidden"); $("game").classList.remove("peeking"); }
function peeking() { return !$("peekBack").classList.contains("hidden"); }
function next() {
  unpeek(); $("panel").classList.add("hidden");
  if (game.over) { newGame(); return; }
  game.level++;
  Sfx.play("step", game.level);
  loadQuestion(pickQuestion(tierOf(game.level)));
}

function quit() {
  if (!game || game.over) { show("home"); refreshHome(); return; }
  if (game.locked) return;
  var pts = wonPoints();
  openModal("<h2>الانسحاب</h2><p>إذا انسحبت الآن تحتفظ بـ <b>" + pts.toLocaleString("fr-FR") + "</b> نقطة. هل تنسحب؟</p>" +
    '<div class="panel-btns"><button class="btn primary" id="doQuit">نعم، أنسحب</button></div>');
  $("doQuit").onclick = function () {
    stopTimer(); Sfx.stopBed(); Sfx.play("quit"); endGame(pts, false); closeModal();
    var q = game.q;
    Array.prototype.forEach.call(document.querySelectorAll(".ans"), function (b) {
      b.disabled = true; if (+b.getAttribute("data-o") === q.answer) b.classList.add("right");
    });
    $("pTitle").className = "ok"; $("pTitle").textContent = "انسحبت برصيد " + pts.toLocaleString("fr-FR") + " نقطة";
    $("pExplain").innerHTML = "جواب السؤال الذي توقفت عنده: <b>" + fmt(q.options[q.answer]) + "</b>. " + fmt(q.explain);
    $("pSolution").innerHTML = solutionHtml(q); $("pSolution").classList.add("hidden");
    $("pToggleSol").classList.remove("hidden"); $("pToggleSol").textContent = "الحل المفصل";
    $("pScore").textContent = ""; $("pNext").textContent = "جولة جديدة";
    $("pHome").classList.remove("hidden");
    $("panel").classList.remove("hidden");
  };
}

// ---------- وسائل المساعدة ----------
function useFifty() {
  if (!game.life.fifty || game.locked) return;
  game.life.fifty = false; $("lf50").disabled = true; Sfx.play("lifeline");
  var wrong = shuffle([0, 1, 2, 3].filter(function (o) { return o !== game.q.answer; })).slice(0, 2);
  Array.prototype.forEach.call(document.querySelectorAll(".ans"), function (b) {
    if (wrong.indexOf(+b.getAttribute("data-o")) >= 0) { b.classList.add("gone"); b.disabled = true; }
  });
}
function useHint() {
  if (!game.life.hint || game.locked) return;
  game.life.hint = false; $("lfHint").disabled = true; Sfx.play("lifeline");
  var h = $("hintBox"); h.innerHTML = "تلميح: " + fmt(game.q.hint); h.classList.remove("hidden");
  $("qbox").scrollTop = $("qbox").scrollHeight;
}
function useSwap() {
  if (!game.life.swap || game.locked) return;
  var q = pickQuestion(game.q.tier); if (!q) return;
  game.life.swap = false; Sfx.play("lifeline");
  loadQuestion(q); $("lfSwap").disabled = true;
}

// ---------- القواعد والإعدادات ----------
function rulesHtml() {
  return "<h2>كيف تُلعب مرقاة فيبوناتشي؟</h2><ul>" +
    "<li>تصعد 15 درجة، في كل درجة سؤال بأربعة خيارات وجواب صحيح واحد. الأسئلة تزداد صعوبة كل 3 درجات.</li>" +
    "<li>اختر قبل البدء <b>المجالات</b> التي تريدها، مجالا واحدا أو أكثر (مثلا رياضيات + منطق)، فتكون كل أسئلة الجولة منها. إذا لم تختر شيئا، أو اخترت «الكل»، تأتي الأسئلة من كل المجالات. الرقم بجانب كل مجال هو عدد أسئلته، والجولة تحتاج 15 سؤالا على الأقل.</li>" +
    "<li>الأسئلة تعتمد على الاستدلال أكثر من الحفظ: احتمالات، منطق، رياضيات متقطعة (العد، والمخططات، والقسمة والبواقي، والمتتاليات)، فيزياء، كيمياء، أحياء، معلوميات، ألغاز، واللغة العربية (نحو، صرف، إملاء، بلاغة، معاني الحروف)، والجغرافيا (الخرائط، المناطق الزمنية، خطوط العرض، الفصول)، والتاريخ (التقويم والتسلسل الزمني وأحداث وأعلام)، والفن (الموسيقى والألوان والمنظور والزخرفة الهندسية)، والسياسة (المؤسسات وطرق التصويت وحسابها، بمعلومات محايدة)، والإسلاميات، والسيرة والسنة (المتفق عليه فقط، مع ذكر السورة والآية أو مصدر الحديث ورقمه)، وثقافة عامة بروح برامج المسابقات، وفي بعض أسئلتها صور.</li>" +
    "<li>النقاط تتبع متتالية فيبوناتشي: 100، 200، 300، 500، 800… حتى 98 700 نقطة في القمة.</li>" +
    "<li>الدرجتان 5 و10 <b>محطتان آمنتان ◆</b>: إذا أخطأت بعد بلوغ إحداهما تحتفظ بنقاطها.</li>" +
    "<li>يمكنك <b>الانسحاب</b> في أي سؤال والاحتفاظ بما ربحته.</li>" +
    "<li>لك ثلاث وسائل مساعدة، كل واحدة مرة في الجولة: <b>½</b> حذف خيارين خاطئين، <b>؟</b> تلميح، <b>⇄</b> تبديل السؤال بآخر من المستوى نفسه. كل وسيلة تطلب التأكيد قبل استعمالها.</li>" +
    "<li>بعد كل جواب يظهر الشرح. وعند الخطأ يظهر <b>الحل المفصل</b> خطوة بخطوة. وزر <b>عرض السؤال</b> يعيدك إلى نص السؤال والأجوبة ملونة، ثم ترجع إلى النتيجة بزر «العودة إلى النتيجة» أو بزر الرجوع في الهاتف.</li>" +
    "<li>المؤثرات الصوتية مولدة داخل اللعبة: موسيقى ترقب أثناء التفكير، ولحظة توتر قصيرة بعد اختيار الجواب قبل كشفه. يمكن كتمها كلها بلمسة على زر 🔊، أو إيقاف كل نوع منها من الإعدادات.</li>" +
    "<li>زر <b>√x حاسبة</b> يفتح حاسبة علمية متى شئت، دون أن يُحسب من وسائل المساعدة: الدوال المثلثية، ln و log، الجذر، القوى، العاملي !، والتوفيقات nCr. وتعرض النتيجة على شكل كسر حين يكون بسيطا (مثلا 0,375 = 3/8).</li>" +
    "<li>المؤقت اختياري من الإعدادات، ويستمر أثناء استعمال الحاسبة.</li></ul>";
}
function settingsHtml() {
  return "<h2>الإعدادات</h2>" +
    '<div class="setrow"><span>مؤقت لكل سؤال (من 45 إلى 150 ثانية حسب المستوى)</span><button class="switch' + (settings.timer ? " on" : "") + '" data-k="timer" aria-label="المؤقت"></button></div>' +
    '<div class="setrow"><span>المؤثرات الصوتية</span><button class="switch' + (settings.sound ? " on" : "") + '" data-k="sound" aria-label="المؤثرات الصوتية"></button></div>' +
    '<div class="setrow"><span>موسيقى الترقب أثناء التفكير</span><button class="switch' + (settings.bed !== false ? " on" : "") + '" data-k="bed" aria-label="موسيقى الترقب"></button></div>' +
    '<p class="credits">بنك الأسئلة: ' + BANK.length + " سؤالا. الخط: Noto Naskh Arabic (رخصة SIL OFL). الأصوات: مولدة بالكود، تأليف خاص باللعبة.</p>";
}

// ---------- الأحداث ----------
function tap(el, fn) { el.addEventListener("click", function (e) { e.preventDefault(); fn(e); }); }
tap($("btnStart"), newGame);
$("sets").addEventListener("click", function (e) {
  var b = e.target.closest && e.target.closest(".chipbtn"); if (!b) return;
  var n = b.getAttribute("data-set");
  if (!n) chosen = [];
  else if (chosen.indexOf(n) >= 0) chosen = chosen.filter(function (x) { return x !== n; });
  else chosen = chosen.concat([n]);
  store.set("cats", chosen); renderSets();
});
renderSets();
tap($("btnRules"), function () { openModal(rulesHtml()); });
tap($("btnSettings"), function () { openModal(settingsHtml()); });
tap($("modalClose"), closeModal);
tap($("btnCalc"), function () { window.Calc.open(); });
tap($("btnHomeCalc"), function () { window.Calc.open(); });
// زر تحميل التطبيق: فقط في النسخة المنشورة على claude.ai التي تحمل الملف
(function () {
  var b = $("btnApk");
  // على GitHub Pages: رابط مباشر لملف ‎.apk‎ (يُحمَّل بالاسم mirqat.apk)
  if (/\.github\.io$/.test(location.hostname)) {
    b.classList.remove("hidden");
    tap(b, function () { var a = document.createElement("a"); a.href = "download/mirqat.apk"; a.download = "mirqat.apk"; document.body.appendChild(a); a.click(); a.remove(); });
    return;
  }
  if (!window.APK_ZIP || !window.claude || !window.claude.use) return;
  window.claude.use("downloads").then(function (dl) {
    if (!dl) return;
    b.classList.remove("hidden");
    tap(b, function () {
      var bin = atob(window.APK_ZIP), u = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      dl.save({ filename: "mirqat.zip", data: new Blob([u]) }).then(function () {
        openModal("<h2>تحميل التطبيق</h2><p>حُفظ الملف <b>mirqat.zip</b>. افتحه في تطبيق الملفات على هاتفك: بداخله <b>mirqat.apk</b>، اضغط عليه لتثبيت اللعبة.</p>");
      }, function (e) {
        if (e && e.code === "declined") return;
        openModal("<h2>تحميل التطبيق</h2><p>تعذر حفظ الملف هنا" + (e && e.code === "host_unavailable" ? "؛ افتح الصفحة في متصفح الهاتف" : "") + ".</p>");
      });
    });
  }, function () {});
})();
$("modal").addEventListener("click", function (e) {
  if (e.target.id === "modal") { closeModal(); return; }
  var sw = e.target.closest && e.target.closest(".switch");
  if (sw) {
    var k = sw.getAttribute("data-k"); settings[k] = k === "bed" ? settings.bed === false : !settings[k];
    store.set("settings", settings); sw.classList.toggle("on", settings[k]);
    if (k === "sound" || k === "bed") { if (!settings[k] && k === "sound") Sfx.silence(); Sfx.refresh(); syncMuteButtons(); }
  }
});
$("answers").addEventListener("click", function (e) {
  var b = e.target.closest(".ans"); if (!b || b.disabled) return; answer(+b.getAttribute("data-o"));
});
// وسائل المساعدة لا تُستعمل إلا بعد التأكيد
function askLife(name, text, fn) {
  if (!game || game.locked || $(name === "fifty" ? "lf50" : name === "hint" ? "lfHint" : "lfSwap").disabled) return;
  confirmBox("واش متأكد؟", text + " لا يمكن استعمالها إلا مرة واحدة في الجولة.", "تأكيد", fn);
}
tap($("lf50"), function () { askLife("fifty", "ستحذف وسيلة <b>½</b> خيارين خاطئين من هذا السؤال.", useFifty); });
tap($("lfHint"), function () { askLife("hint", "ستُظهر وسيلة <b>؟</b> تلميحا لهذا السؤال.", useHint); });
tap($("lfSwap"), function () { askLife("swap", "ستبدّل وسيلة <b>⇄</b> هذا السؤال بسؤال آخر من المستوى نفسه.", useSwap); });
tap($("btnQuit"), quit);
Array.prototype.forEach.call(document.querySelectorAll(".mutebtn"), function (b) { tap(b, toggleMute); });
syncMuteButtons();
tap($("pNext"), next);
tap($("pPeek"), function () { peek(true); });
tap($("peekBack"), function () { peek(false); });
tap($("pHome"), function () { stopTimer(); Sfx.stopBed(); unpeek(); $("panel").classList.add("hidden"); show("home"); refreshHome(); });
tap($("pToggleSol"), function () {
  var s = $("pSolution"), hid = s.classList.toggle("hidden");
  $("pToggleSol").textContent = hid ? "الحل المفصل" : "إخفاء الحل";
});
// زر الرجوع في أندرويد/المتصفح: يغلق النوافذ أولا
window.addEventListener("popstate", function () {
  if (window.Calc && window.Calc.isOpen()) window.Calc.close();
  else if (peeking()) peek(false);
  else if (!$("modal").classList.contains("hidden")) closeModal();
  else if ($("game").classList.contains("active") && $("panel").classList.contains("hidden")) quit();
  history.pushState(null, "", location.href);
});
history.pushState(null, "", location.href);
window.__fmt = fmt;
window.Mirqat = { back: function () {
  if (window.Calc && window.Calc.isOpen()) { window.Calc.close(); return true; }
  if (peeking()) { peek(false); return true; }
  if (!$("modal").classList.contains("hidden")) { closeModal(); return true; }
  if ($("game").classList.contains("active")) { if ($("panel").classList.contains("hidden")) quit(); else { $("panel").classList.add("hidden"); show("home"); refreshHome(); } return true; }
  return false;
} };
refreshHome();
})();
