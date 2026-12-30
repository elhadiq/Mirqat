// اختبار آلي للعبة في jsdom: يلعب جولات كاملة ويتحقق من القواعد.
// الاستعمال: NODE_PATH=<مجلد فيه jsdom> node tools/play-test.js dist/index.html
const fs = require("fs"); const { JSDOM } = require("jsdom");
const html = fs.readFileSync(process.argv[2], "utf8");
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log("FAIL:", m); } };
function boot(settings) {
  const dom = new JSDOM(html, { runScripts: "outside-only", pretendToBeVisual: true, url: "https://example.org/" });
  const w = dom.window;
  if (settings) w.localStorage.setItem("mirqat.settings", JSON.stringify(settings));
  w.document.querySelectorAll("script").forEach(s => w.eval(s.textContent));
  return w;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const POINTS = [100,200,300,500,800,1300,2100,3400,5500,8900,14400,23300,37700,61000,98700];
(async () => {
  let w = boot({ timer: false, sound: false }), d = w.document, $ = id => d.getElementById(id);
  const bank = w.QUESTIONS.questions;
  const curQ = () => bank.find(q => q.q === $("qtext").textContent);
  const clickAns = (correct) => {
    const q = curQ(); ok(q, "question text matches bank: " + $("qtext").textContent.slice(0, 40));
    ok(q && (q.img ? (!$("qimg").classList.contains("hidden") && $("qimg").querySelector("svg")) : $("qimg").classList.contains("hidden")), "question image shown only when the question has one: " + (q && q.id));
    const b = [...d.querySelectorAll(".ans")].find(b => (+b.dataset.o === q.answer) === correct && !b.disabled);
    b.click(); return q;
  };
  // النص المعروض يطابق النص الأصلي حرفيا لكل الأسئلة (عزل الصيغ لا يغير شيئا)
  const fmtCheck = d.createElement("div");
  for (const q of bank) for (const s of [q.q, q.hint, q.explain, ...q.options, ...q.solution]) {
    fmtCheck.innerHTML = w.__fmt(s); ok(fmtCheck.textContent === s, "fmt keeps text: " + s.slice(0, 50));
  }
  // 1) جولة كاملة بأجوبة صحيحة حتى القمة
  $("btnStart").click();
  for (let lvl = 1; lvl <= 15; lvl++) {
    ok($("qlevel").textContent.includes("السؤال " + lvl + " "), "level label " + lvl);
    const q = clickAns(true);
    ok(q.tier === Math.ceil(lvl / 3), `tier at level ${lvl}`);
    const opts = [...d.querySelectorAll(".ans > span:last-child")].map(s => s.textContent).sort();
    ok(JSON.stringify(opts) === JSON.stringify([...q.options].sort()), "options text intact " + q.id);
    await sleep(500);
    ok(!$("panel").classList.contains("hidden"), "panel shown");
    ok($("pSolution").classList.contains("hidden"), "solution hidden on right answer");
    ok($("pSolution").textContent === q.solution.join(""), "solution text intact " + q.id);
    ok($("pExplain").textContent === q.explain, "explain text intact " + q.id);
    if (lvl < 15) { ok($("pScore").textContent.includes(POINTS[lvl-1].toLocaleString("fr-FR")), "score " + lvl); ok($("pHome").classList.contains("hidden"), "no menu button mid-game"); $("pNext").click(); }
  }
  ok($("pTitle").textContent.includes("قمة"), "win title");
  ok(w.localStorage.getItem("mirqat.best") === "98700", "best saved " + w.localStorage.getItem("mirqat.best"));
  // 2) الخطأ: قبل المحطة الأولى 0، بعد 5 → 800، بعد 10 → 8900
  for (const [wrongAt, expect] of [[3, 0], [7, 800], [12, 8900], [5, 0], [6, 800], [11, 8900], [15, 8900]]) {
    $("pNext").click();
    for (let lvl = 1; lvl < wrongAt; lvl++) { clickAns(true); await sleep(480); $("pNext").click(); }
    clickAns(false); await sleep(480);
    ok(!$("pSolution").classList.contains("hidden"), "solution shown on wrong");
    ok($("pSolution").children.length >= 3, "solution steps");
    ok($("pScore").textContent.includes(expect.toLocaleString("fr-FR")) && (expect || $("pScore").textContent.includes(" 0 ")), `wrong at ${wrongAt} keeps ${expect}: ${$("pScore").textContent}`);
    ok($("pTitle").textContent.includes("الصحيح"), "correct answer shown");
    ok(!$("pHome").classList.contains("hidden"), "menu button after game over");
  }
  // 3) وسائل المساعدة
  $("pNext").click();
  const before = curQ();
  // التأكيد: «إلغاء» لا يستهلك الوسيلة
  $("lf50").click(); ok(!$("modal").classList.contains("hidden") && $("modalBody").textContent.includes("متأكد"), "50/50 asks first");
  ok(d.querySelectorAll(".ans.gone").length === 0, "nothing removed before confirming");
  $("cfNo").click(); ok($("modal").classList.contains("hidden") && !$("lf50").disabled, "cancel keeps 50/50");
  $("lfHint").click(); w.Mirqat.back(); ok($("modal").classList.contains("hidden") && $("hintBox").classList.contains("hidden") && !$("lfHint").disabled, "back button cancels");
  $("lfSwap").click(); $("modal").click(); ok(curQ().id === before.id && !$("lfSwap").disabled, "tap outside cancels");
  $("lf50").click(); $("cfYes").click();
  const gone = [...d.querySelectorAll(".ans.gone")];
  ok(gone.length === 2 && gone.every(b => +b.dataset.o !== before.answer), "50/50 removes 2 wrong");
  ok($("lf50").disabled, "50/50 used once");
  $("lfHint").click(); $("cfYes").click(); ok(!$("hintBox").classList.contains("hidden") && $("hintBox").textContent.includes(before.hint), "hint shown");
  $("lfSwap").click(); $("cfYes").click(); const after = curQ(); ok(after.id !== before.id && after.tier === before.tier, "swap gives another question of the same tier");
  ok($("hintBox").classList.contains("hidden"), "old hint hidden after swap");
  ok($("lfSwap").disabled && $("lf50").disabled && $("lfHint").disabled, "all lifelines used");
  $("lf50").click(); ok($("modal").classList.contains("hidden"), "used lifeline asks nothing");
  // 4) الانسحاب
  clickAns(true); await sleep(480); $("pNext").click();
  $("btnQuit").click(); ok(!$("modal").classList.contains("hidden"), "quit modal");
  ok($("modalBody").textContent.includes("100"), "quit keeps 100");
  $("doQuit").click(); ok($("pTitle").textContent.includes("100"), "quit result");
  // 5) لا تكرار داخل الجولة
  const seenIds = new Set(); let repeats = 0;
  for (let g = 0; g < 25; g++) {
    $("pNext").click(); const ids = [];
    for (let lvl = 1; lvl <= 15; lvl++) { const q = clickAns(true); ids.push(q.id); seenIds.add(q.id); await sleep(460); if (lvl < 15) $("pNext").click(); }
    if (new Set(ids).size !== 15) repeats++;
  }
  ok(repeats === 0, "no repeats in a game");
  console.log("distinct questions met in 25 games:", seenIds.size, "of", bank.length);
  // 5ب) المجالات: اختيار متعدد؛ كل أسئلة الجولة من المجالات المختارة
  const chip = n => [...d.querySelectorAll("#sets .chipbtn")].find(b => b.dataset.set === n);
  const toHome = () => { w.Mirqat.back(); w.Mirqat.back(); if (!$("panel").classList.contains("hidden")) $("pHome").click(); };
  const select = list => { chip("").click(); list.forEach(n => chip(n).click()); };
  toHome();
  ok(JSON.stringify([...d.querySelectorAll("#sets .chipbtn")].map(b => b.dataset.set)) === JSON.stringify(["", "رياضيات", "منطق", "احتمالات", "رياضيات متقطعة", "علوم", "اللغة العربية", "جغرافيا", "تاريخ", "فن", "سياسة", "إسلاميات", "السيرة والسنة", "ثقافة عامة"]), "category chips");
  for (const combo of [["رياضيات"], ["منطق"], ["احتمالات"], ["منطق", "احتمالات"], ["علوم", "رياضيات"], ["رياضيات", "منطق", "احتمالات", "علوم"], ["اللغة العربية"], ["اللغة العربية", "منطق"], ["علوم"], ["جغرافيا"], ["جغرافيا", "اللغة العربية"], ["تاريخ"], ["فن"], ["سياسة"], ["إسلاميات"], ["السيرة والسنة"], ["إسلاميات", "السيرة والسنة", "ثقافة عامة"], ["رياضيات متقطعة"], ["رياضيات متقطعة", "منطق"], ["ثقافة عامة"]]) {
    for (let g = 0; g < 3; g++) {
      toHome(); select(combo);
      ok(combo.every(n => chip(n).classList.contains("on")) && !chip("").classList.contains("on"), "chips on: " + combo);
      $("btnStart").click(); const ids = [];
      ok($("game").classList.contains("active"), "game starts for " + combo);
      for (let lvl = 1; lvl <= 15; lvl++) {
        if (g === 0 && lvl === 15 && !$("lfSwap").disabled) { const b4 = curQ(); $("lfSwap").click(); $("cfYes").click(); ok(combo.includes(curQ().set) && curQ().id !== b4.id, "swap stays in chosen categories"); }
        const q = clickAns(true); ids.push(q.id); ok(combo.includes(q.set), `question ${q.id} (${q.set}) in ${combo}`);
        await sleep(460); if (lvl < 15) $("pNext").click();
      }
      ok(new Set(ids).size === 15, "15 distinct in " + combo);
    }
  }
  // كل مجال يكفي وحده لجولة كاملة الآن (15 سؤالا على الأقل)
  for (const n of ["رياضيات", "منطق", "احتمالات", "رياضيات متقطعة", "علوم", "اللغة العربية", "جغرافيا", "تاريخ", "فن", "سياسة", "إسلاميات", "السيرة والسنة", "ثقافة عامة"]) {
    toHome(); select([n]); ok(!$("btnStart").disabled && !$("setNote").classList.contains("warn"), "category playable alone: " + n);
  }
  chip("ثقافة عامة").click(); ok(!chip("ثقافة عامة").classList.contains("on") && chip("").classList.contains("on"), "untick returns to all");
  ok(!$("btnStart").disabled, "all enabled");
  select(["منطق", "احتمالات"]); ok(w.localStorage.getItem("mirqat.cats") === JSON.stringify(["منطق", "احتمالات"]), "choice saved");
  chip("").click(); ok(w.localStorage.getItem("mirqat.cats") === "[]", "الكل clears");
  $("btnStart").click();

  // 6) الحاسبة: المحلل
  const C = w.Calc, ev = (s, o) => C.evaluate(s, o);
  const near = (a, b) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b));
  const cases = [["2+3×4", 14], ["(2+3)×4", 20], ["2^10", 1024], ["−2^2", -4], ["2^3^2", 512], ["5!", 120], ["3!²", 36],
    ["10C3", 120], ["52C5", 2598960], ["√(16)", 4], ["√16", 4], ["2π", 2 * Math.PI], ["3(4+1)", 15], ["sin(30)", 0.5], ["cos(60)", 0.5],
    ["tan(45)", 1], ["ln(e)", 1], ["log(1000)", 3], ["3²", 9], ["1÷8×3", 0.375], ["1−(5÷6)^4", 1 - Math.pow(5 / 6, 4)],
    ["1−(35÷36)^24", 1 - Math.pow(35 / 36, 24)], ["6×(1+1÷2+1÷3+1÷4+1÷5+1÷6)", 14.7], ["(2+3", 5], ["0.1+0.2", 0.3]];
  for (const [s, v] of cases) { let r; try { r = ev(s); } catch (e) { r = e.message; } ok(near(r, v), `calc ${s} = ${r}, expected ${v}`); }
  ok(near(ev("sin(π÷6)", { deg: false }), 0.5), "rad mode");
  ok(ev("Ans×2", { ans: 21 }) === 42, "Ans");
  for (const bad of ["1÷0", "√(−4)", "(−1)!", "2.5!", "ln(0)", "tan(90)", "3+", "×3", "sin"]) {
    let threw = false; try { ev(bad); } catch (e) { threw = true; } ok(threw, "calc rejects " + bad);
  }
  ok(C.frac(0.375) === "3/8" && C.frac(1 / 3) === "1/3" && C.frac(2) === null && C.frac(Math.PI) === null, "fractions");
  // الحاسبة: الواجهة (من داخل السؤال، والمؤقت لا يتأثر)
  $("pNext").click();
  $("btnCalc").click(); ok(!$("calc").classList.contains("hidden"), "calc opens");
  const key = k => [...d.querySelectorAll("#calc .ck")].find(b => b.dataset.k === k).click();
  ["1", "÷", "8", "=",].forEach(key);
  ok($("calcRes").textContent.includes("0.125") && $("calcRes").textContent.includes("1/8"), "calc UI result " + $("calcRes").textContent);
  ["×", "3", "="].forEach(key); ok($("calcRes").textContent.includes("0.375") && $("calcRes").textContent.includes("3/8"), "continue from Ans " + $("calcRes").textContent);
  ["5", "nCr", "2", "="].forEach(key); ok($("calcRes").textContent.includes("10"), "fresh expr after = " + $("calcRes").textContent);
  ["AC"].forEach(key); ok($("calcExpr").textContent.trim() === "" && $("calcRes").textContent === "0", "AC");
  ["sin", "3", "0", ")", "="].forEach(key); ok($("calcRes").textContent.includes("0.5"), "sin UI " + $("calcRes").textContent);
  ok(w.Mirqat.back() === true && $("calc").classList.contains("hidden"), "back closes calc");
  ok(!$("game").classList.contains("hidden") && d.querySelectorAll(".ans:not(:disabled)").length === 4, "question still playable after calc");
  // 6ب) الأصوات مفعلة (jsdom بلا Web Audio): لحظة ترقب ثم الكشف، دون أعطال
  w.close(); w = boot({ timer: false, sound: true }); d = w.document;
  ok(typeof w.Sfx === "object" && w.Sfx.names.length === 11, "sound module loaded");
  d.getElementById("btnStart").click();
  {
    const q = w.QUESTIONS.questions.find(q => q.q === d.getElementById("qtext").textContent);
    const b = [...d.querySelectorAll(".ans")].find(b => +b.dataset.o === q.answer); b.click();
    ok(b.classList.contains("pick") && !b.classList.contains("right"), "answer locked, not yet revealed");
    await sleep(500);
    ok(d.getElementById("panel").classList.contains("hidden"), "panel waits during suspense");
    await sleep(1600);
    ok(!d.getElementById("panel").classList.contains("hidden") && b.classList.contains("right") && !b.classList.contains("pick"), "revealed after pause");
    // الرجوع إلى نص السؤال والأجوبة
    d.getElementById("pPeek").click();
    ok(d.getElementById("panel").classList.contains("hidden") && !d.getElementById("peekBack").classList.contains("hidden"), "peek shows question");
    ok(d.querySelector(".ans.right") && d.getElementById("qtext").textContent === q.q, "question and coloured answers visible");
    ok(w.Mirqat.back() === true && !d.getElementById("panel").classList.contains("hidden") && d.getElementById("peekBack").classList.contains("hidden"), "back returns to result");
    d.getElementById("pPeek").click(); d.getElementById("peekBack").click();
    ok(!d.getElementById("panel").classList.contains("hidden"), "peekBack button returns to result");
    d.getElementById("pNext").click();
    ok(d.getElementById("peekBack").classList.contains("hidden") && d.querySelectorAll(".ans:not(:disabled)").length === 4, "next question clean");
    // الانسحاب يلون الجواب الصحيح ليُرى عند عرض السؤال
    d.getElementById("btnQuit").click(); d.getElementById("doQuit").click();
    const q2 = w.QUESTIONS.questions.find(q => q.q === d.getElementById("qtext").textContent);
    ok(d.querySelector('.ans.right').dataset.o == q2.answer, "quit marks correct answer");
    w.Mirqat.back(); w.Mirqat.back();
    d.getElementById("btnSettings").click();
    ok(d.querySelector('.switch[data-k="bed"]') && d.querySelector('.switch[data-k="bed"]').classList.contains("on"), "suspense music switch, on by default");
    d.querySelector('.switch[data-k="bed"]').click();
    ok(JSON.parse(w.localStorage.getItem("mirqat.settings")).bed === false, "bed setting saved");
  }
  // 6ب) زر كتم الصوت: يطفئ المؤثرات والموسيقى معا، يقطع الصوت فورا، يُحفظ، ويتوافق مع الإعدادات
  {
    w.close(); w = boot({ timer: false, sound: true }); d = w.document;
    const S = () => JSON.parse(w.localStorage.getItem("mirqat.settings") || "{}");
    let silenced = 0; const orig = w.Sfx.silence; w.Sfx.silence = () => { silenced++; orig(); };
    const hm = d.getElementById("btnHomeMute"), gm = d.getElementById("btnMute");
    ok(hm && gm && hm.textContent.includes("🔊") && gm.getAttribute("aria-pressed") === "false", "mute buttons shown, sound on");
    hm.click();
    ok(S().sound === false && S().bed === false, "mute turns effects and music off, saved");
    ok(silenced === 1, "mute cuts playing sound at once");
    ok(gm.classList.contains("muted") && gm.textContent.includes("🔇") && hm.getAttribute("aria-pressed") === "true", "both mute buttons in sync");
    d.getElementById("btnSettings").click();
    ok(!d.querySelector('.switch[data-k="sound"]').classList.contains("on") && !d.querySelector('.switch[data-k="bed"]').classList.contains("on"), "settings switches show muted");
    d.querySelector('.switch[data-k="bed"]').click();
    ok(!hm.classList.contains("muted"), "a switch turned on unmutes the buttons");
    d.querySelector('.switch[data-k="bed"]').click();
    ok(hm.classList.contains("muted"), "both switches off shows muted");
    d.getElementById("modal").click();
    d.getElementById("btnStart").click();
    gm.click();
    ok(S().sound === true && S().bed === true && !gm.classList.contains("muted"), "unmute from game screen restores sound and music");
    gm.click(); const saved = S();
    w.close(); w = boot(saved); d = w.document;
    ok(d.getElementById("btnHomeMute").classList.contains("muted") && d.getElementById("btnMute").textContent.includes("🔇"), "mute remembered across sessions");
  }
  // 7) المؤقت
  w.close(); w = boot({ timer: true, sound: false }); d = w.document;
  d.getElementById("btnStart").click();
  ok(!d.getElementById("timer").classList.contains("hidden"), "timer visible");
  ok(d.getElementById("timerTxt").textContent === "45", "45 s at tier 1");
  await sleep(2100);
  ok(d.getElementById("timerTxt").textContent === "43", "timer counts down: " + d.getElementById("timerTxt").textContent);
  console.log(fails ? `${fails} FAILURES` : "ALL PLAY TESTS PASSED");
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
