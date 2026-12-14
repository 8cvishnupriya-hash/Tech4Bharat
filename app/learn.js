/*
 * EdgeLearn: learns a machine's own "normal" from unlabelled running, then scores new data.
 *
 * No fault labels are used anywhere. The model sees only the first minutes of ordinary running.
 *
 * 1. Mode gate: windows below the running speed (warm-up, idle) are not scored.
 * 2. Learning: for each vibration feature, fit log(feature) = a + b*log(speed) + c*log(load)
 *    on the learning windows. Speed and load change all day on a real shop floor, so the
 *    baseline is "normal for this speed and this load", not one fixed number.
 *    The spread of the residuals (median and MAD) sets what counts as unusual.
 * 3. Temperature: the hottest reading seen during normal running is learned as the ceiling.
 *    Only heat above that ceiling counts.
 * 4. Persistence: a level is raised only when it holds in 3 of the last 5 windows,
 *    so one noisy reading does not stop a machine.
 */
(function (root) {
  var VIB = ["rms", "b_high", "b_mid"];   // energy features, depend on speed and load
  var SHAPE = ["crest", "kurt"];          // impulsiveness features, mostly independent of speed
  var DEFAULTS = {
    runSpeed: 1500,      // rpm; below this the machine is warming up or idling
    learnMinutes: 30,    // minutes of ordinary running used to learn normal
    watchZ: 4,           // robust z-score for an early warning
    alarmZ: 8,           // robust z-score for a fault alarm
    tempWatch: 3,        // °C above the learned ceiling
    tempAlarm: 6,
    persist: 3,          // windows out of the last `window`
    window: 5
  };

  function median(a) {
    var s = a.slice().sort(function (x, y) { return x - y; });
    var n = s.length;
    if (!n) return 0;
    return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  }

  function mad(a, med) {
    var d = a.map(function (x) { return Math.abs(x - med); });
    return 1.4826 * median(d) || 1e-6;
  }

  // Least squares for y = X·beta with a small ridge term, solved by Gaussian elimination.
  function fit(X, y, ridge) {
    var k = X[0].length;
    var A = [], b = [];
    for (var i = 0; i < k; i++) {
      A.push(new Array(k).fill(0));
      b.push(0);
    }
    X.forEach(function (row, r) {
      for (var i = 0; i < k; i++) {
        b[i] += row[i] * y[r];
        for (var j = 0; j < k; j++) A[i][j] += row[i] * row[j];
      }
    });
    for (var d = 1; d < k; d++) A[d][d] += ridge;
    for (var c = 0; c < k; c++) {
      var p = c;
      for (var r2 = c + 1; r2 < k; r2++) if (Math.abs(A[r2][c]) > Math.abs(A[p][c])) p = r2;
      var tmp = A[c]; A[c] = A[p]; A[p] = tmp;
      var tb = b[c]; b[c] = b[p]; b[p] = tb;
      for (var r3 = 0; r3 < k; r3++) {
        if (r3 === c || !A[c][c]) continue;
        var f = A[r3][c] / A[c][c];
        for (var j2 = c; j2 < k; j2++) A[r3][j2] -= f * A[c][j2];
        b[r3] -= f * b[c];
      }
    }
    return b.map(function (v, i) { return A[i][i] ? v / A[i][i] : 0; });
  }

  function design(w, ref) {
    return [1, Math.log(w.speed / ref.speed), Math.log(w.load / ref.load)];
  }

  function dot(a, b) {
    var s = 0;
    for (var i = 0; i < a.length; i++) s += a[i] * b[i];
    return s;
  }

  function running(w, opt) {
    return w.speed >= opt.runSpeed;
  }

  // Learn the baseline from the first `learnMinutes` of running windows. Returns null if not enough data yet.
  function learn(windows, options) {
    var opt = Object.assign({}, DEFAULTS, options || {});
    var run = windows.filter(function (w) { return running(w, opt); });
    if (run.length < 10) return null;
    var learnSet = [];
    var used = 0;
    for (var i = 0; i < run.length; i++) {
      if (i > 0) {
        var gap = run[i].t - run[i - 1].t;
        used += gap > 120 ? 0 : gap;   // a stop longer than 2 minutes is not running time
      }
      learnSet.push(run[i]);
      if (used >= opt.learnMinutes * 60) break;
    }
    if (used < opt.learnMinutes * 60) return null;
    var ref = { speed: median(learnSet.map(function (w) { return w.speed; })), load: median(learnSet.map(function (w) { return w.load; })) };
    var X = learnSet.map(function (w) { return design(w, ref); });
    var models = {};
    VIB.forEach(function (f) {
      var y = learnSet.map(function (w) { return Math.log(Math.max(w[f], 1e-9)); });
      var beta = fit(X, y, 0.5);
      var res = learnSet.map(function (w, r) { return y[r] - dot(beta, X[r]); });
      var m = median(res);
      models[f] = { beta: beta, med: m, mad: mad(res, m) };
    });
    SHAPE.forEach(function (f) {
      var v = learnSet.map(function (w) { return w[f]; });
      var m = median(v);
      models[f] = { med: m, mad: mad(v, m) };
    });
    var temps = learnSet.filter(function (w) { return w.temp != null; }).map(function (w) { return w.temp; });
    return {
      options: opt,
      ref: ref,
      models: models,
      tempCeiling: temps.length ? Math.max.apply(null, temps) : null,
      learnedUntil: learnSet[learnSet.length - 1].t,
      learnWindows: learnSet.length,
      learnMinutes: Math.round(used / 60)
    };
  }

  // Score one window against a learned baseline.
  function score(w, base) {
    var opt = base.options;
    if (!running(w, opt)) return { mode: "idle" };
    var z = {};
    VIB.forEach(function (f) {
      var m = base.models[f];
      var r = Math.log(Math.max(w[f], 1e-9)) - dot(m.beta, design(w, base.ref));
      z[f] = (r - m.med) / m.mad;
    });
    SHAPE.forEach(function (f) {
      var m = base.models[f];
      z[f] = (w[f] - m.med) / m.mad;
    });
    var vibZ = Math.max.apply(null, VIB.concat(SHAPE).map(function (f) { return z[f]; }));
    var top = VIB.concat(SHAPE).reduce(function (a, f) { return z[f] > z[a] ? f : a; }, "rms");
    var tempExcess = base.tempCeiling == null || w.temp == null ? null : w.temp - base.tempCeiling;
    return { mode: "run", z: z, vibZ: vibZ, top: top, tempExcess: tempExcess };
  }

  function rawLevel(s, opt) {
    if (s.mode !== "run") return 0;
    var vib = s.vibZ >= opt.alarmZ ? 2 : s.vibZ >= opt.watchZ ? 1 : 0;
    var temp = s.tempExcess == null ? 0 : s.tempExcess >= opt.tempAlarm ? 2 : s.tempExcess >= opt.tempWatch ? 1 : 0;
    return { vib: vib, temp: temp };
  }

  // Run a whole recording: learn first, then monitor every later window with persistence.
  function replay(windows, options) {
    var base = learn(windows, options);
    if (!base) return { base: null, rows: [] };
    var opt = base.options;
    var hist = [];
    var rows = windows.map(function (w) {
      if (w.t <= base.learnedUntil) return { t: w.t, phase: running(w, opt) ? "learning" : "idle", level: "learning" };
      var s = score(w, base);
      if (s.mode !== "run") return { t: w.t, phase: "idle", level: "idle" };
      var raw = rawLevel(s, opt);
      hist.push(raw);
      if (hist.length > opt.window) hist.shift();
      function held(ch, lvl) {
        return hist.filter(function (h) { return h[ch] >= lvl; }).length >= opt.persist;
      }
      var vib = held("vib", 2) ? 2 : held("vib", 1) ? 1 : 0;
      var temp = held("temp", 2) ? 2 : held("temp", 1) ? 1 : 0;
      return { t: w.t, phase: "monitor", vibZ: s.vibZ, top: s.top, z: s.z, tempExcess: s.tempExcess, vib: vib, temp: temp, level: fuse(vib, temp).level };
    });
    return { base: base, rows: rows };
  }

  // Sensor fusion: what the pattern across channels most likely means, with a confidence.
  // Heat on its own is not enough: machines heat up for hours after a start or a load change.
  // Heat only counts when vibration is also unusual, and then it confirms a bearing problem.
  function fuse(vib, temp) {
    if (vib === 2 && temp >= 1) return { level: "red", pattern: "bearing", confidence: temp === 2 ? 0.9 : 0.8 };
    if (vib === 2) return { level: "red", pattern: "mechanical", confidence: 0.7 };
    if (vib === 1 && temp >= 1) return { level: "amber", pattern: "bearing-early", confidence: 0.65 };
    if (vib === 1) return { level: "amber", pattern: "vibration-early", confidence: 0.55 };
    if (temp >= 1) return { level: "green", pattern: "heat-only", confidence: 0.6 };
    return { level: "green", pattern: "normal", confidence: 0.9 };
  }

  function fromRecording(rec) {
    return rec.rows.map(function (row) {
      var w = {};
      rec.cols.forEach(function (c, i) { w[c] = row[i]; });
      return w;
    });
  }

  // Plain summary of a replay: when the first warning and alarm came, and how early.
  function summary(rec, result) {
    var w = fromRecording(rec);
    var end = w[w.length - 1].t;
    var mon = result.rows.filter(function (r) { return r.phase === "monitor"; });
    var firstAmber = mon.filter(function (r) { return r.level === "amber" || r.level === "red"; })[0] || null;
    var firstRed = mon.filter(function (r) { return r.level === "red"; })[0] || null;
    var monMinutes = 0;
    for (var i = 1; i < mon.length; i++) {
      var gap = mon[i].t - mon[i - 1].t;
      if (gap <= 120) monMinutes += gap / 60;
    }
    return {
      learnMinutes: result.base ? result.base.learnMinutes : null,
      monitoredMinutes: Math.round(monMinutes),
      firstWarning: firstAmber ? firstAmber.t : null,
      firstAlarm: firstRed ? firstRed.t : null,
      end: end,
      alarmLeadMinutes: firstRed ? Math.round((end - firstRed.t) / 60) : null
    };
  }

  root.EdgeLearn = { DEFAULTS: DEFAULTS, learn: learn, score: score, replay: replay, fuse: fuse, median: median, fromRecording: fromRecording, summary: summary };
})(typeof globalThis !== "undefined" ? globalThis : this);
