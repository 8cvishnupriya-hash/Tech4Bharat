/*
 * Live page (#/live): the phone's own motion sensor feeds EdgeLive in real time.
 * Learns this machine's normal, then shows green / amber / red, a score chart, and real
 * WhatsApp / SMS alerts the owner sends with one tap.
 */
(function () {
  if (typeof document === "undefined") return;

  var S = {
    running: false,
    learner: null,
    buf: [],
    grav: null,
    rate: 0,
    hist: [],
    status: null,
    error: "",
    learnSeconds: 30,
    name: "",
    timer: null,
    lastLevel: null,
    wake: null
  };

  function A() { return window.EdgeApp; }
  function t(k) { return A().t(k); }
  function tf(k, v) { return A().tf(k, v); }
  function esc(v) { return A().esc(v); }

  function hasSensor() {
    return typeof window.DeviceMotionEvent !== "undefined";
  }

  function machineName() {
    return S.name || t("liveDefaultName");
  }

  function page() {
    var url = location.origin && location.origin !== "null" ? location.origin + location.pathname + "#/live" : "edgecare-cognivista.vercel.app/#/live";
    var options = [20, 30, 60].map(function (n) {
      return '<option value="' + n + '"' + (S.learnSeconds === n ? " selected" : "") + ">" + n + " s</option>";
    }).join("");
    return '<button class="text-btn" type="button" data-go="#/' + esc(A().state.machineId) + '">' + esc(t("backHome")) + "</button>" +
      '<h1 id="page-title" tabindex="-1">' + esc(t("liveTitle")) + "</h1>" +
      '<p class="lede">' + esc(tf("liveLede", { n: S.learnSeconds })) + "</p>" +
      (hasSensor() ? "" : '<p class="banner banner-warn">' + esc(tf("liveNoSensor", { url: url })) + "</p>") +
      '<div class="live-setup"><label for="live-name">' + esc(t("liveMachineName")) + '<input id="live-name" value="' + esc(S.name) + '" placeholder="' + esc(t("liveDefaultName")) + '"></label>' +
      '<label for="live-learn">' + esc(t("liveLearnFor")) + '<select id="live-learn"' + (S.running ? " disabled" : "") + ">" + options + "</select></label></div>" +
      '<div class="actions">' +
      '<button class="btn btn-orange" type="button" data-act="live-start" id="live-start"' + (S.running ? " hidden" : "") + ">" + esc(t("liveStart")) + "</button>" +
      '<button class="btn btn-navy" type="button" data-act="live-stop" id="live-stop"' + (S.running ? "" : " hidden") + ">" + esc(t("liveStop")) + "</button>" +
      '<button class="btn btn-navy" type="button" data-act="live-relearn" id="live-relearn"' + (S.running ? "" : " hidden") + ">" + esc(t("liveRelearn")) + "</button></div>" +
      '<p class="field-error" id="live-error" role="alert"' + (S.error ? "" : " hidden") + ">" + esc(S.error) + "</p>" +
      '<p class="status status-grey live-state" id="live-state" role="status"><span class="dot" aria-hidden="true"></span><span id="live-state-text">' + esc(t("liveReady")) + "</span></p>" +
      '<div class="live-bar" aria-hidden="true"><span id="live-progress"></span></div>' +
      '<div class="stats live-stats">' +
      stat("live-shake", t("liveShake")) + stat("live-freq", t("liveFreq")) + stat("live-score", t("liveScore")) + stat("live-rate", t("liveRate")) +
      "</div>" +
      "<h2>" + esc(t("liveChart")) + '</h2><canvas id="live-chart" class="chart live-chart" width="640" height="170" role="img" aria-label="' + esc(t("liveChart")) + '"></canvas>' +
      '<article class="panel live-alert" id="live-alert" hidden><h2>' + esc(t("liveAlertTitle")) + '</h2><p id="live-msg"></p>' +
      '<div class="actions"><a class="btn btn-orange" id="live-wa" target="_blank" rel="noopener">' + esc(t("sendWa")) + '</a><a class="btn btn-navy" id="live-sms">' + esc(t("sendSms")) + "</a></div>" +
      '<p class="note">' + esc(t("smsReal")) + "</p></article>" +
      '<p class="note">' + esc(t("liveHow")) + "</p>" +
      '<p class="note">' + esc(t("liveHonest")) + "</p>";
  }

  function stat(id, label) {
    return '<article class="stat"><em>' + esc(label) + '</em><strong id="' + id + '">–</strong><p class="sub" id="' + id + '-sub"></p></article>';
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function show(id, on) {
    var el = document.getElementById(id);
    if (el) el.hidden = !on;
  }

  function paint() {
    if (!document.getElementById("live-state")) return;
    show("live-start", !S.running);
    show("live-stop", S.running);
    show("live-relearn", S.running);
    var sel = document.getElementById("live-learn");
    if (sel) sel.disabled = S.running;
    setText("live-error", S.error);
    show("live-error", !!S.error);

    var st = S.status;
    var level = st ? st.level : null;
    var cls = level === "green" ? "green" : level === "amber" ? "amber" : level === "red" ? "red" : "grey";
    var text = !S.running && !st ? t("liveReady")
      : !st || level === "idle" ? (st && st.phase === "learning" && st.progress > 0 ? tf("liveLearning", { p: Math.round(st.progress * 100) }) + " · " + t("liveIdleState") : t("liveIdleState"))
      : level === "learning" ? tf("liveLearning", { p: Math.round(st.progress * 100) })
      : t(level === "green" ? "liveGreen" : level === "amber" ? "liveAmber" : "liveRed");
    var box = document.getElementById("live-state");
    if (box) box.className = "status status-" + cls + " live-state";
    setText("live-state-text", text);
    var bar = document.getElementById("live-progress");
    if (bar) bar.style.width = Math.round(((st && st.progress) || 0) * 100) + "%";

    setText("live-shake", st && st.rms != null ? (Math.round(st.rms * 1000) / 1000) + " m/s²" : "–");
    setText("live-freq", st && st.hz ? st.hz + " Hz" : "–");
    setText("live-score", st && st.z != null ? String(Math.round(st.z * 10) / 10) : "–");
    setText("live-score-sub", st && st.times ? tf("liveTimes", { n: Math.round(st.times * 10) / 10 }) : "");
    setText("live-rate", S.rate ? String(S.rate) : "–");

    var alert = level === "amber" || level === "red";
    show("live-alert", alert);
    if (alert) {
      var msg = tf("liveAlertMsg", { name: machineName(), n: Math.round((st.times || 1) * 10) / 10, level: t("liveWord_" + level) });
      setText("live-msg", msg);
      var l = window.EdgeAssist.links(msg);
      var wa = document.getElementById("live-wa");
      var sms = document.getElementById("live-sms");
      if (wa) wa.href = l.whatsapp;
      if (sms) sms.href = l.sms;
    }
    drawChart();
  }

  function drawChart() {
    var c = document.getElementById("live-chart");
    if (!c || !c.getContext) return;
    var g = c.getContext("2d");
    var W = c.width, H = c.height, P = 30, maxZ = 40;
    function yz(z) { var v = Math.log10(1 + Math.max(0, Math.min(z, maxZ))) / Math.log10(1 + maxZ); return H - 16 - v * (H - 30); }
    g.clearRect(0, 0, W, H);
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, W, H);
    g.font = "11px system-ui, sans-serif";
    [[4, "#b45309"], [8, "#b91c1c"]].forEach(function (row) {
      g.strokeStyle = row[1];
      g.setLineDash([5, 4]);
      g.beginPath(); g.moveTo(P, yz(row[0])); g.lineTo(W - 6, yz(row[0])); g.stroke();
      g.setLineDash([]);
      g.fillStyle = row[1];
      g.fillText(String(row[0]), 8, yz(row[0]) + 4);
    });
    g.fillStyle = "#64748b";
    g.fillText("0", 8, yz(0) + 4);
    var pts = S.hist;
    if (!pts.length) return;
    var step = (W - P - 6) / 119;
    g.strokeStyle = "#16325c";
    g.lineWidth = 2;
    g.beginPath();
    pts.forEach(function (p, i) {
      var x = P + (120 - pts.length + i) * step;
      var y = yz(p.z || 0);
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    });
    g.stroke();
    g.lineWidth = 1;
    pts.forEach(function (p, i) {
      if (p.level !== "amber" && p.level !== "red") return;
      g.fillStyle = p.level === "red" ? "#b91c1c" : "#d97706";
      g.beginPath(); g.arc(P + (120 - pts.length + i) * step, H - 6, 2.5, 0, 2 * Math.PI); g.fill();
    });
  }

  function onMotion(e) {
    var a = e.acceleration;
    var s;
    if (a && a.x != null) {
      s = { x: a.x, y: a.y, z: a.z };
    } else {
      var r = e.accelerationIncludingGravity;
      if (!r || r.x == null) return;
      // Remove gravity with a slow low-pass (about 1 Hz).
      if (!S.grav) S.grav = { x: r.x, y: r.y, z: r.z };
      S.grav.x = 0.9 * S.grav.x + 0.1 * r.x;
      S.grav.y = 0.9 * S.grav.y + 0.1 * r.y;
      S.grav.z = 0.9 * S.grav.z + 0.1 * r.z;
      s = { x: r.x - S.grav.x, y: r.y - S.grav.y, z: r.z - S.grav.z };
    }
    s.t = (typeof performance !== "undefined" ? performance.now() : Date.now());
    S.buf.push(s);
    if (S.buf.length > 2000) S.buf.splice(0, S.buf.length - 2000);
  }

  function tick() {
    var now = (typeof performance !== "undefined" ? performance.now() : Date.now());
    var win = S.buf.filter(function (p) { return p.t > now - 1000; });
    S.buf = S.buf.filter(function (p) { return p.t > now - 2000; });
    S.rate = win.length;
    if (win.length < 8) {
      S.status = S.learner.push(null);
      S.status.level = "idle";
    } else {
      S.status = S.learner.push(window.EdgeLive.features(win, win.length), 1);
    }
    S.hist.push({ z: S.status.z || 0, level: S.status.level });
    if (S.hist.length > 120) S.hist.shift();
    var level = S.status.level;
    if ((level === "amber" || level === "red" || level === "green") && level !== S.lastLevel && S.lastLevel !== null) {
      var words = t(level === "green" ? "liveGreen" : level === "amber" ? "liveAmber" : "liveRed");
      A().announce(words);
      if (level !== "green" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(machineName() + ". " + words);
        u.lang = A().speechLang();
        window.speechSynthesis.speak(u);
      }
    }
    if (level !== "idle") S.lastLevel = level === "learning" ? null : level;
    paint();
  }

  function begin() {
    S.learner = window.EdgeLive.createLearner({ learnSeconds: S.learnSeconds });
    S.buf = [];
    S.grav = null;
    S.hist = [];
    S.status = null;
    S.lastLevel = null;
    S.error = "";
    S.running = true;
    window.addEventListener("devicemotion", onMotion);
    S.timer = setInterval(tick, 1000);
    try {
      if (navigator.wakeLock) navigator.wakeLock.request("screen").then(function (w) { S.wake = w; }).catch(function () {});
    } catch (e) { /* no wake lock */ }
    paint();
  }

  function start() {
    if (!hasSensor()) {
      S.error = tf("liveNoSensor", { url: location.href });
      paint();
      return;
    }
    if (typeof DeviceMotionEvent.requestPermission === "function") {
      DeviceMotionEvent.requestPermission().then(function (res) {
        if (res === "granted") begin();
        else { S.error = t("liveDenied"); paint(); }
      }).catch(function () { S.error = t("liveDenied"); paint(); });
    } else {
      begin();
    }
  }

  function stop() {
    if (S.timer) clearInterval(S.timer);
    S.timer = null;
    window.removeEventListener("devicemotion", onMotion);
    S.running = false;
    if (S.wake) { try { S.wake.release(); } catch (e) { /* ignore */ } S.wake = null; }
    paint();
  }

  document.addEventListener("click", function (event) {
    var act = event.target.closest && event.target.closest("[data-act]");
    if (!act) return;
    var a = act.getAttribute("data-act");
    if (a === "live-start") start();
    else if (a === "live-stop") stop();
    else if (a === "live-relearn") { stop(); start(); }
  });

  document.addEventListener("change", function (event) {
    if (event.target.id === "live-learn") {
      S.learnSeconds = Number(event.target.value) || 30;
      A().render({ focus: "#live-learn" });
    }
  });

  document.addEventListener("input", function (event) {
    if (event.target.id === "live-name") {
      S.name = event.target.value.slice(0, 40);
      paint();
    }
  });

  window.EdgeLiveUI = { page: page, paint: paint, stop: stop, running: function () { return S.running; } };

  // app.js renders before this file loads, so a direct link to #/live needs one more render.
  if (window.EdgeApp && window.EdgeApp.state.view === "live") window.EdgeApp.render({ focus: "#page-title" });
})();
