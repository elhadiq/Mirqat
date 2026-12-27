// حاسبة علمية مدمجة في مرقاة فيبوناتشي: تعمل دون أنترنيت، ولا تستعمل eval.
(function () {
"use strict";
var $ = function (id) { return document.getElementById(id); };

// ---------- المحلل ----------
var FUNCS = { sin: 1, cos: 1, tan: 1, ln: 1, log: 1, "√": 1 };
function tokenize(s) {
  var t = [], i = 0, m;
  while (i < s.length) {
    var c = s[i];
    if (c === " ") { i++; continue; }
    if ((m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i)))) { t.push({ k: "num", v: parseFloat(m[1]) }); i += m[1].length; continue; }
    if ((m = /^(sin|cos|tan|ln|log)/.exec(s.slice(i)))) { t.push({ k: "fn", v: m[1] }); i += m[1].length; continue; }
    if (s.slice(i, i + 3) === "Ans") { t.push({ k: "ans" }); i += 3; continue; }
    if (c === "√") { t.push({ k: "fn", v: "√" }); i++; continue; }
    if (c === "π") { t.push({ k: "num", v: Math.PI }); i++; continue; }
    if (c === "e") { t.push({ k: "num", v: Math.E }); i++; continue; }
    if ("+−-×*÷/^!²()C".indexOf(c) >= 0) { t.push({ k: "op", v: c === "-" ? "−" : c === "*" ? "×" : c === "/" ? "÷" : c }); i++; continue; }
    throw new Error("رمز غير معروف");
  }
  return t;
}
function fact(n) {
  if (n < 0 || Math.floor(n) !== n) throw new Error("العاملي لعدد طبيعي فقط");
  if (n > 170) return Infinity;
  var r = 1; for (var i = 2; i <= n; i++) r *= i; return r;
}
function nCr(n, k) {
  if (n < 0 || k < 0 || Math.floor(n) !== n || Math.floor(k) !== k) throw new Error("C لأعداد طبيعية فقط");
  if (k > n) return 0;
  k = Math.min(k, n - k); var r = 1;
  for (var i = 1; i <= k; i++) r = r * (n - k + i) / i;
  return Math.round(r);
}
function evaluate(src, opts) {
  opts = opts || {};
  var deg = opts.deg !== false, ans = opts.ans || 0;
  var t = tokenize(src), p = 0;
  // نغلق الأقواس الناقصة تلقائيا
  var open = 0; t.forEach(function (x) { if (x.k === "fn" && x.v !== "√") {} if (x.k === "op" && x.v === "(") open++; if (x.k === "op" && x.v === ")") open--; });
  while (open-- > 0) t.push({ k: "op", v: ")" });
  var peek = function () { return t[p]; };
  var isOp = function (v) { var x = t[p]; return x && x.k === "op" && x.v === v; };
  var startsPrimary = function () { var x = t[p]; return x && (x.k === "num" || x.k === "fn" || x.k === "ans" || (x.k === "op" && x.v === "(")); };
  function expr() {
    var v = term();
    while (isOp("+") || isOp("−")) { var o = t[p++].v, r = term(); v = o === "+" ? v + r : v - r; }
    return v;
  }
  function term() {
    var v = unary();
    for (;;) {
      if (isOp("×")) { p++; v *= unary(); }
      else if (isOp("÷")) { p++; var d = unary(); if (d === 0) throw new Error("قسمة على صفر"); v /= d; }
      else if (isOp("C")) { p++; v = nCr(v, unary()); }
      else if (startsPrimary()) { v *= unary(); }   // ضرب ضمني: 2π ، 3(4)
      else return v;
    }
  }
  function unary() {
    if (isOp("−")) { p++; return -unary(); }
    if (isOp("+")) { p++; return unary(); }
    return power();
  }
  function power() {
    var b = postfix();
    if (isOp("^")) { p++; var e = unary(); return Math.pow(b, e); }
    return b;
  }
  function postfix() {
    var v = primary();
    for (;;) {
      if (isOp("!")) { p++; v = fact(v); }
      else if (isOp("²")) { p++; v = v * v; }
      else return v;
    }
  }
  function primary() {
    var x = peek();
    if (!x) throw new Error("تعبير غير مكتمل");
    if (x.k === "num") { p++; return x.v; }
    if (x.k === "ans") { p++; return ans; }
    if (x.k === "op" && x.v === "(") {
      p++; var v = expr();
      if (!isOp(")")) throw new Error("قوس ناقص"); p++; return v;
    }
    if (x.k === "fn") {
      p++; var a;
      if (isOp("(")) { p++; a = expr(); if (!isOp(")")) throw new Error("قوس ناقص"); p++; }
      else a = postfix();
      var r = deg ? Math.PI / 180 : 1;
      switch (x.v) {
        case "sin": return clean(Math.sin(a * r));
        case "cos": return clean(Math.cos(a * r));
        case "tan": if (deg && Math.abs(((a % 180) + 180) % 180 - 90) < 1e-12) throw new Error("غير معرّف"); return clean(Math.tan(a * r));
        case "ln": if (a <= 0) throw new Error("ln لعدد موجب فقط"); return Math.log(a);
        case "log": if (a <= 0) throw new Error("log لعدد موجب فقط"); return Math.log10 ? Math.log10(a) : Math.log(a) / Math.LN10;
        case "√": if (a < 0) throw new Error("جذر عدد سالب"); return Math.sqrt(a);
      }
    }
    throw new Error("تعبير غير صحيح");
  }
  if (!t.length) throw new Error("تعبير فارغ");
  var v = expr();
  if (p < t.length) throw new Error("تعبير غير صحيح");
  if (typeof v !== "number" || isNaN(v)) throw new Error("نتيجة غير معرّفة");
  return v;
}
function clean(x) { return Math.abs(x) < 1e-12 ? 0 : Math.abs(x - Math.round(x)) < 1e-12 ? Math.round(x) : x; }
function fmtNum(x) {
  if (!isFinite(x)) return x > 0 ? "∞" : "−∞";
  if (x === 0) return "0";
  var a = Math.abs(x), s;
  if (a >= 1e12 || a < 1e-6) s = x.toExponential(8).replace(/\.?0+e/, "e").replace("e+", "×10^").replace("e-", "×10^−");
  else s = String(parseFloat(x.toPrecision(12)));
  return s.replace(/^-/, "−");
}
// كتابة كسرية إن وُجد كسر بسيط (مفيد للاحتمالات)
function asFraction(x) {
  if (!isFinite(x) || Math.abs(x - Math.round(x)) < 1e-12) return null;
  var sign = x < 0 ? -1 : 1, y = Math.abs(x), h1 = 1, h0 = 0, k1 = 0, k0 = 1, b = y;
  for (var i = 0; i < 25; i++) {
    var a = Math.floor(b), h = a * h1 + h0, k = a * k1 + k0;
    if (k > 10000) break;
    h0 = h1; h1 = h; k0 = k1; k1 = k;
    if (Math.abs(y - h / k) < 1e-12 * Math.max(1, y)) return (sign < 0 ? "−" : "") + h + "/" + k;
    b = 1 / (b - a);
    if (!isFinite(b)) break;
  }
  return null;
}

// ---------- الواجهة ----------
var KEYS = [
  ["sin", "cos", "tan", "ln", "log", "π"],
  ["7", "8", "9", "÷", "(", ")"],
  ["4", "5", "6", "×", "x²", "√"],
  ["1", "2", "3", "−", "xʸ", "n!"],
  ["0", ".", "e", "+", "nCr", "Ans"],
  ["AC", "⌫", "DEG", "="]
];
var INSERT = { "sin": "sin(", "cos": "cos(", "tan": "tan(", "ln": "ln(", "log": "log(", "√": "√(", "x²": "²", "xʸ": "^", "n!": "!", "nCr": "C" };
var state = { toks: [], ans: 0, deg: true, justEval: false };

function build() {
  var h = '<div class="calc-card" dir="ltr"><div class="calc-top" dir="rtl"><b>حاسبة علمية</b>' +
    '<button class="btn small ghost" id="calcClose" aria-label="إغلاق الحاسبة">✕</button></div>' +
    '<div class="calc-disp"><div id="calcExpr" class="calc-expr">&nbsp;</div><div id="calcRes" class="calc-res">0</div></div><div class="calc-keys">';
  KEYS.forEach(function (row) {
    row.forEach(function (k) {
      var cls = "ck";
      if (/^[0-9.]$/.test(k)) cls += " num";
      else if ("÷×−+".indexOf(k) >= 0) cls += " op";
      if (k === "=") cls += " eq";
      if (k === "AC" || k === "⌫") cls += " del";
      h += '<button class="' + cls + '" data-k="' + k + '"' + (k === "DEG" ? ' id="calcMode"' : "") + ">" + k + "</button>";
    });
  });
  h += "</div></div>";
  $("calc").innerHTML = h;
}
function exprText() { return state.toks.join(""); }
function render(preview) {
  $("calcExpr").textContent = exprText() || "\u00a0";
  if (preview !== undefined) $("calcRes").textContent = preview;
}
function press(k) {
  if (k === "AC") { state.toks = []; state.justEval = false; render("0"); return; }
  if (k === "⌫") { state.toks.pop(); state.justEval = false; render(); return; }
  if (k === "DEG") { state.deg = !state.deg; $("calcMode").textContent = state.deg ? "DEG" : "RAD"; return; }
  if (k === "=") {
    if (!state.toks.length) return;
    try {
      var v = evaluate(exprText(), { deg: state.deg, ans: state.ans });
      state.ans = v; var f = asFraction(v);
      render("= " + fmtNum(v) + (f ? "  (" + f + ")" : ""));
      state.justEval = true;
    } catch (e) { render(e.message || "خطأ"); }
    return;
  }
  var ins = INSERT[k] || k;
  if (state.justEval) {
    // بعد «=»: عملية جديدة تكمل على النتيجة، وغيرها يبدأ تعبيرا جديدا
    if (/^[+−×÷^²!C]$/.test(ins)) state.toks = ["Ans"]; else state.toks = [];
    state.justEval = false;
  }
  state.toks.push(ins); render();
}
function open() { if (!$("calc").firstChild) build(); $("calc").classList.remove("hidden"); }
function close() { $("calc").classList.add("hidden"); }
function isOpen() { return !$("calc").classList.contains("hidden"); }

document.addEventListener("DOMContentLoaded", function () {});
window.Calc = { open: open, close: close, isOpen: isOpen, evaluate: evaluate, fmt: fmtNum, frac: asFraction, press: press };
$("calc").addEventListener("click", function (e) {
  if (e.target.id === "calc" || e.target.id === "calcClose") { close(); return; }
  var b = e.target.closest && e.target.closest(".ck");
  if (b) press(b.getAttribute("data-k"));
});
})();
