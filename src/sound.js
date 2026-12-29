// المؤثرات الصوتية لمرقاة فيبوناتشي.
// كل الأصوات مولدة بالكود (Web Audio) فتعمل دون أنترنيت، وهي تأليف أصلي بروح برامج المسابقات:
// موسيقى ترقب أثناء التفكير، لحظة توتر بعد اختيار الجواب، نغمة ترتفع مع كل درجة،
// ضربة أكبر عند المحطات الآمنة، ونغمة منخفضة عند الخطأ.
// يمكن تعويض أي صوت بملف: ضع sounds/<الاسم>.mp3 بجانب index.html (انظر README)، ثم أعد البناء.
(function () {
  var NAMES = ["start", "bed", "lock", "correct", "wrong", "step", "safe", "win", "lifeline", "quit", "tick"];
  var files = {};                       // الأصوات التي لها ملف
  var ac = null, master = null, comp = null, noiseBuf = null, live = [];
  var enabled = function () { return true; }, bedEnabled = function () { return true; };
  var bed = null, bedLevel = 0, bedWanted = false;

  function ctx() {
    if (ac) { if (ac.state === "suspended" && !document.hidden) ac.resume(); return ac; }
    var C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    try {
      ac = new C();
      comp = ac.createDynamicsCompressor();
      master = ac.createGain(); master.gain.value = 0.7;
      master.connect(comp); comp.connect(ac.destination);
      var n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      noiseBuf = b;
    } catch (e) { ac = null; }
    return ac;
  }
  // نغمة واحدة بغلاف صوتي بسيط
  function tone(f, t, dur, o) {
    o = o || {};
    var osc = ac.createOscillator(), g = ac.createGain(), out = g;
    osc.type = o.type || "sine"; osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || dur));
    if (o.detune) osc.detune.value = o.detune;
    var a = o.attack || 0.01, peak = o.gain || 0.1, rel = o.release || Math.min(0.3, dur * 0.6);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, t + Math.max(a, dur - rel));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    if (o.lp) {
      var fl = ac.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.setValueAtTime(o.lp, t); fl.Q.value = o.q || 0.8;
      if (o.lpTo) fl.frequency.exponentialRampToValueAtTime(o.lpTo, t + dur);
      g.connect(fl); out = fl;
    }
    out.connect(o.dest || master);
    osc.start(t); osc.stop(t + dur + 0.05);
    return osc;
  }
  function chord(fs, t, dur, o) { fs.forEach(function (f, i) { tone(f, t, dur, Object.assign({}, o, { detune: (i % 2 ? 4 : -4) })); }); }
  // ضجيج مُرشَّح: نَفَس، صنج، اندفاع هواء
  function noise(t, dur, o) {
    o = o || {};
    var s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true;
    fl.type = o.kind || "bandpass"; fl.Q.value = o.q || 1;
    fl.frequency.setValueAtTime(o.f || 1000, t);
    if (o.fTo) fl.frequency.exponentialRampToValueAtTime(o.fTo, t + dur);
    var peak = o.gain || 0.08, a = o.attack || 0.02;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(master);
    s.start(t); s.stop(t + dur + 0.05);
  }
  var semi = function (f, n) { return f * Math.pow(2, n / 12); };
  // نغمة الأساس ترتفع نصف درجة موسيقية مع كل سؤال
  var baseOf = function (level) { return semi(220, (level || 1) - 1); };

  var SYN = {
    start: function (t) {
      noise(t, 1.2, { f: 300, fTo: 4000, gain: 0.05, attack: 1.0, q: 0.7 });
      chord([110, 220, 277.2, 329.6], t + 1.0, 1.6, { type: "sawtooth", gain: 0.035, lp: 500, lpTo: 2500, attack: 0.02, release: 1.2 });
      tone(55, t + 1.0, 1.2, { gain: 0.25, to: 40, glide: 0.4 });
      noise(t + 1.0, 1.4, { kind: "highpass", f: 6000, gain: 0.04 });
    },
    lock: function (t, level) {
      var b = baseOf(level) / 2;
      tone(70, t, 0.5, { gain: 0.22, to: 45, glide: 0.3 });
      // عنقود متوتر: نغمتان متجاورتان مع اهتزاز بطيء
      tone(b * 2, t + 0.05, 1.35, { type: "triangle", gain: 0.05, attack: 0.25, lp: 1400 });
      tone(semi(b * 2, 1), t + 0.05, 1.35, { type: "triangle", gain: 0.04, attack: 0.25, lp: 1400 });
      noise(t, 1.35, { f: 500, fTo: 2600, gain: 0.035, attack: 1.1, q: 2 });
    },
    correct: function (t, level) {
      var b = baseOf(level) * 2;
      [1, 1.25, 1.5, 2].forEach(function (r, i) {
        tone(b * r, t + i * 0.075, 0.6, { type: "triangle", gain: 0.08, release: 0.45 });
        tone(b * r * 2, t + i * 0.075, 0.4, { gain: 0.025, release: 0.3 });
      });
      chord([b, b * 1.25, b * 1.5], t + 0.32, 1.0, { type: "sine", gain: 0.045, attack: 0.02, release: 0.8 });
    },
    wrong: function (t) {
      tone(196, t, 0.45, { type: "sawtooth", gain: 0.07, lp: 1200, lpTo: 300 });
      tone(185, t + 0.42, 1.1, { type: "sawtooth", gain: 0.07, lp: 900, lpTo: 150, to: 130, glide: 1.1 });
      tone(49, t + 0.42, 1.0, { gain: 0.25, to: 35, glide: 0.8 });
    },
    step: function (t, level) {
      var b = baseOf(level);
      tone(b, t, 0.35, { gain: 0.06, to: b * 1.5, glide: 0.2 });
      tone(b * 3, t + 0.12, 0.4, { type: "triangle", gain: 0.03 });
    },
    safe: function (t, level) {
      var b = baseOf(level);
      chord([b, b * 1.25, b * 1.5, b * 2], t, 1.0, { type: "sawtooth", gain: 0.03, lp: 700, lpTo: 3500, release: 0.6 });
      chord([b * 4 / 3, b * 5 / 3, b * 2, b * 8 / 3], t + 0.45, 1.8, { type: "sawtooth", gain: 0.03, lp: 900, lpTo: 4000, release: 1.3 });
      tone(55, t, 0.6, { gain: 0.25, to: 40, glide: 0.4 });
      noise(t + 0.45, 1.8, { kind: "highpass", f: 5000, gain: 0.05 });
      [2, 2.5, 3, 4].forEach(function (r, i) { tone(b * r, t + 0.5 + i * 0.09, 0.5, { type: "triangle", gain: 0.03 }); });
    },
    win: function (t) {
      var b = 261.6, seq = [[1, 1.25, 1.5], [4 / 3, 5 / 3, 2], [1.5, 1.875, 2.25], [2, 2.5, 3]];
      seq.forEach(function (c, i) {
        var dur = i === 3 ? 3.0 : 0.42;
        chord(c.map(function (r) { return b * r; }), t + i * 0.4, dur, { type: "sawtooth", gain: 0.03, lp: 1200, lpTo: 4500, release: i === 3 ? 2.2 : 0.2 });
        tone(b * c[0] / 2, t + i * 0.4, dur, { type: "triangle", gain: 0.08, release: i === 3 ? 2.2 : 0.2 });
      });
      tone(65.4, t + 1.2, 2.0, { gain: 0.25, to: 50, glide: 0.6 });
      noise(t + 1.2, 2.6, { kind: "highpass", f: 5500, gain: 0.06 });
      for (var i = 0; i < 10; i++) tone(b * 4 * [1, 1.25, 1.5, 2][i % 4] * (i > 3 ? 2 : 1), t + 1.3 + i * 0.08, 0.4, { type: "triangle", gain: 0.025 });
    },
    lifeline: function (t) {
      noise(t, 0.55, { f: 300, fTo: 3500, gain: 0.2, attack: 0.25, q: 1.5 });
      tone(880, t + 0.4, 0.12, { type: "triangle", gain: 0.12 });
      tone(1320, t + 0.52, 0.18, { type: "triangle", gain: 0.12 });
    },
    quit: function (t) {
      chord([392, 493.9, 587.3], t, 0.6, { gain: 0.04, release: 0.4 });
      chord([349.2, 440, 523.3], t + 0.4, 1.3, { gain: 0.04, release: 1.0 });
    },
    tick: function (t) { tone(1600, t, 0.05, { type: "square", gain: 0.05, lp: 3000, release: 0.04 }); }
  };

  // موسيقى الترقب أثناء التفكير: نبض منخفض ونغمة متكررة، أسرع وأعلى كلما صعد اللاعب
  function startSynthBed(level) {
    var g = ac.createGain(); g.gain.value = 0.0001; g.connect(master);
    g.gain.exponentialRampToValueAtTime(1, ac.currentTime + 1.2);
    var root = baseOf(level) / 4, oscs = [];
    var fl = ac.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = 380 + level * 25; fl.connect(g);
    var lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 140;
    lfo.connect(lg); lg.connect(fl.frequency); lfo.start(); oscs.push(lfo);
    // مكبرات الهواتف لا تُسمع ما تحت 150 هرتز تقريبا، فنضيف للطنين نغمات أعلى
    [[root, "sine", 0.05], [root * 2, "triangle", 0.035], [root * 3, "sine", 0.018], [root * 4, "sawtooth", level > 10 ? 0.01 : 0]].forEach(function (p) {
      if (!p[2]) return;
      var o = ac.createOscillator(), og = ac.createGain(); o.type = p[1]; o.frequency.value = p[0]; og.gain.value = p[2];
      o.connect(og); og.connect(fl); o.start(); oscs.push(o);
    });
    var beat = Math.max(0.5, 1.0 - 0.035 * (level - 1)), next = ac.currentTime + 0.3, n = 0;
    var motif = [0, 3, 7, 3, 0, 3, 8, 7];           // دوران صغير في سلم صغير (تأليف خاص)
    var timer = setInterval(function () {
      while (next < ac.currentTime + 0.35) {
        tone(62, next, 0.25, { gain: 0.16, to: 42, glide: 0.18, dest: g });
        if (n % 2 === 0) tone(150, next, 0.16, { type: "triangle", gain: 0.05, to: 95, glide: 0.12, dest: g });
        if (n % 2 === 1) tone(semi(root * 8, motif[(n >> 1) % motif.length]), next, beat * 0.9, { type: "triangle", gain: 0.022, attack: 0.02, release: beat * 0.7, dest: g });
        if (level >= 11 && n % 4 === 3) noise(next, 0.08, { kind: "highpass", f: 7000, gain: 0.015 });
        next += beat / 2; n++;
      }
    }, 90);
    return { stop: function () {
      clearInterval(timer);
      var t = ac.currentTime;
      try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); } catch (e) {}
      oscs.forEach(function (o) { try { o.stop(t + 0.4); } catch (e) {} });
    } };
  }
  function startFileBed() {
    var a = files.bed; a.loop = true; a.volume = 0.5; a.currentTime = 0;
    var p = a.play(); if (p && p.catch) p.catch(function () {});
    return { stop: function () { a.pause(); } };
  }

  function play(name, level) {
    if (!enabled()) return;
    if (files[name]) {
      try { var a = files[name].cloneNode(); a.volume = 0.8; live.push(a); a.onended = function () { live = live.filter(function (x) { return x !== a; }); }; var p = a.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
      return;
    }
    if (!ctx() || !SYN[name]) return;
    try { SYN[name](ac.currentTime + 0.02, level); } catch (e) {}
  }
  function startBed(level) {
    bedWanted = true; bedLevel = level || 1;
    stopBed(true);
    if (!enabled() || !bedEnabled() || document.hidden) return;
    try {
      if (files.bed) bed = startFileBed();
      else if (ctx()) bed = startSynthBed(bedLevel);
    } catch (e) { bed = null; }
  }
  function stopBed(keepWanted) {
    if (!keepWanted) bedWanted = false;
    if (bed) { try { bed.stop(); } catch (e) {} bed = null; }
  }
  // كتم فوري: نوقف موسيقى الترقب، ونقطع كل صوت يُعزف الآن (ملفات أو أصوات مولدة)
  function silenceNow() {
    stopBed(true);
    live.forEach(function (a) { try { a.pause(); } catch (e) {} }); live = [];
    if (ac && master && comp) {
      try { master.disconnect(); } catch (e) {}
      master = ac.createGain(); master.gain.value = 0.7; master.connect(comp);
    }
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { stopBed(true); if (ac && ac.suspend) ac.suspend(); }
    else { if (ac && ac.resume) ac.resume(); if (bedWanted) startBed(bedLevel); }
  });
  // ملفات صوتية اختيارية: build.py يكتب قائمتها في window.SOUND_FILES
  (window.SOUND_FILES || []).forEach(function (f) {
    var name = f.replace(/\.[a-z0-9]+$/i, "");
    if (NAMES.indexOf(name) < 0) return;
    try { var a = new Audio("sounds/" + f); a.preload = "auto"; files[name] = a; } catch (e) {}
  });
  window.Sfx = {
    names: NAMES, play: play, startBed: startBed, stopBed: function () { stopBed(false); },
    refresh: function () { if (bedWanted) startBed(bedLevel); else stopBed(false); },
    config: function (snd, bd) { enabled = snd; bedEnabled = bd; },
    silence: silenceNow,
    hasFile: function (n) { return !!files[n]; }
  };
})();
