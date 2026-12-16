/*
 * EdgeLive: turns a phone's motion sensor into a live vibration sensor, learns the machine's own
 * normal from the first seconds of ordinary running, then watches. Same idea as EdgeLearn on the
 * Paderborn recordings: no fault labels, robust spreads (median and MAD), and a level is raised only
 * when it holds in 3 of the last 5 windows.
 *
 * Pure logic, no DOM: tests/check.js runs it in Node.
 *
 * Honest limit: a phone reports motion about 50-100 times a second, so it sees shakes up to about
 * 25-50 Hz (imbalance, looseness, misalignment, a bent fan blade). Early bearing wear rings higher
 * and needs the clamp-on kit.
 */
(function (root) {
  var DEFAULTS = {
    learnSeconds: 30,   // seconds of ordinary running used to learn normal
    watchZ: 4,          // same thresholds as the recording replay
    alarmZ: 8,
    persist: 3,
    window: 5,
    idleRms: 0.015,     // m/s²: below this the machine is off or the phone is not on it
    floor: { lrms: 0.08, crest: 0.15, kurt: 0.4 } // smallest spread, so a very steady machine is not over-sensitive
  };

  function median(a) {
    var s = a.slice().sort(function (x, y) { return x - y; });
    var n = s.length;
    if (!n) return 0;
    return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  }

  function mad(a, med) {
    return 1.4826 * median(a.map(function (x) { return Math.abs(x - med); }));
  }

  // Strongest frequency in a signal sampled at `rate` per second (plain DFT; windows are small).
  function dominantHz(x, rate) {
    var n = x.length;
    if (n < 8 || !(rate > 0)) return null;
    var mean = x.reduce(function (s, v) { return s + v; }, 0) / n;
    var best = 0, bestK = 0;
    for (var k = 1; k < n / 2; k++) {
      var re = 0, im = 0;
      for (var i = 0; i < n; i++) {
        var a = 2 * Math.PI * k * i / n;
        var v = (x[i] - mean) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1)));
        re += v * Math.cos(a);
        im -= v * Math.sin(a);
      }
      var p = re * re + im * im;
      if (p > best) { best = p; bestK = k; }
    }
    return bestK ? Math.round(bestK * rate / n * 10) / 10 : null;
  }

  /*
   * samples: [{ x, y, z }] dynamic acceleration (gravity removed), m/s², for one window.
   * rate: samples per second.
   */
  function features(samples, rate) {
    var n = samples.length;
    if (!n) return null;
    var axes = ["x", "y", "z"];
    var means = {};
    axes.forEach(function (k) { means[k] = samples.reduce(function (s, p) { return s + (p[k] || 0); }, 0) / n; });
    var mags = samples.map(function (p) {
      var dx = (p.x || 0) - means.x, dy = (p.y || 0) - means.y, dz = (p.z || 0) - means.z;
      return Math.sqrt(dx * dx + dy * dy + dz * dz);
    });
    var rms = Math.sqrt(mags.reduce(function (s, v) { return s + v * v; }, 0) / n);
    var peak = Math.max.apply(null, mags);
    // Kurtosis of the strongest axis: impacts from something loose or cracked make it spiky.
    var varOf = function (k) { return samples.reduce(function (s, p) { var d = (p[k] || 0) - means[k]; return s + d * d; }, 0) / n; };
    var main = axes.reduce(function (a, k) { return varOf(k) > varOf(a) ? k : a; }, "x");
    var v2 = varOf(main) || 1e-12;
    var m4 = samples.reduce(function (s, p) { var d = (p[main] || 0) - means[main]; return s + d * d * d * d; }, 0) / n;
    return {
      rms: rms,
      peak: peak,
      crest: rms > 0 ? peak / rms : 0,
      kurt: m4 / (v2 * v2),
      hz: dominantHz(samples.map(function (p) { return p[main] || 0; }), rate),
      n: n
    };
  }

  function createLearner(options) {
    var opt = Object.assign({}, DEFAULTS, options || {});
    var learnSet = [];
    var base = null;
    var hist = [];
    var learnedFor = 0;

    function learn() {
      var lr = learnSet.map(function (f) { return Math.log(f.rms); });
      var cr = learnSet.map(function (f) { return f.crest; });
      var ku = learnSet.map(function (f) { return f.kurt; });
      var m = { lrms: median(lr), crest: median(cr), kurt: median(ku) };
      base = {
        med: m,
        spread: {
          lrms: Math.max(mad(lr, m.lrms), opt.floor.lrms),
          crest: Math.max(mad(cr, m.crest), opt.floor.crest),
          kurt: Math.max(mad(ku, m.kurt), opt.floor.kurt)
        },
        rms: Math.exp(m.lrms),
        windows: learnSet.length
      };
    }

    function score(f) {
      var z = {
        rms: (Math.log(f.rms) - base.med.lrms) / base.spread.lrms,
        crest: (f.crest - base.med.crest) / base.spread.crest,
        kurt: (f.kurt - base.med.kurt) / base.spread.kurt
      };
      var top = ["rms", "crest", "kurt"].reduce(function (a, k) { return z[k] > z[a] ? k : a; }, "rms");
      return { z: Math.max(0, z[top]), top: top, all: z };
    }

    // Feed one window's features (one second). Returns what the floor should show now.
    function push(f, seconds) {
      var dt = seconds || 1;
      if (!f) return { phase: base ? "monitor" : "learning", level: "idle" };
      if (f.rms < opt.idleRms) {
        return { phase: base ? "monitor" : "learning", level: "idle", rms: f.rms, hz: f.hz, progress: base ? 1 : learnedFor / opt.learnSeconds };
      }
      if (!base) {
        learnSet.push(f);
        learnedFor += dt;
        if (learnedFor >= opt.learnSeconds) learn();
        return { phase: base ? "monitor" : "learning", level: "learning", rms: f.rms, hz: f.hz, progress: Math.min(1, learnedFor / opt.learnSeconds) };
      }
      var s = score(f);
      var raw = s.z >= opt.alarmZ ? 2 : s.z >= opt.watchZ ? 1 : 0;
      hist.push(raw);
      if (hist.length > opt.window) hist.shift();
      var held = function (lvl) { return hist.filter(function (h) { return h >= lvl; }).length >= opt.persist; };
      var level = held(2) ? "red" : held(1) ? "amber" : "green";
      return {
        phase: "monitor", level: level, z: s.z, top: s.top, rms: f.rms, hz: f.hz, progress: 1,
        times: f.rms / base.rms
      };
    }

    return {
      push: push,
      base: function () { return base; },
      options: opt,
      reset: function () { learnSet = []; base = null; hist = []; learnedFor = 0; }
    };
  }

  root.EdgeLive = { DEFAULTS: DEFAULTS, features: features, dominantHz: dominantHz, createLearner: createLearner, median: median };
})(typeof globalThis !== "undefined" ? globalThis : this);
