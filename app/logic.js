(function (root) {
  function channelFlag(sensor) {
    if (!sensor) return "ok";
    if (sensor.max != null && sensor.value > sensor.max) return "bad";
    if (sensor.min != null && sensor.value < sensor.min) return "bad";
    if (sensor.rated != null && sensor.value > sensor.rated) return "bad";
    return "ok";
  }

  // Typical spread of each channel on a healthy machine, used to turn "distance from this
  // machine's normal" into a score. The replay page learns these from real data instead.
  const SPREAD = { temp: 5, vib: 0.8, current: 1.5 };

  function baselineOf(machine) {
    const profiles = machine.profiles || [];
    const p = profiles.filter(function (x) { return x.id === machine.sampleProfile; })[0] || profiles[0];
    return p ? p.baseline : null;
  }

  // How far each channel is from this machine's own normal, in typical spreads (like a z-score).
  function scores(machine) {
    const base = baselineOf(machine);
    const out = {};
    ["temp", "vib", "current"].forEach(function (key) {
      const s = machine.sensors[key];
      out[key] = base && s ? Math.round(((s.value - base[key]) / SPREAD[key]) * 10) / 10 : 0;
    });
    return out;
  }

  /*
   * Sensor fusion. Each channel is checked against its limit and against this machine's normal.
   * The pattern across channels decides what it means, with a confidence:
   *  - temperature + vibration + current together: failing bearing (high confidence)
   *  - two channels: a real machine fault of unknown type
   *  - one channel alone: either an early fault or a faulty sensor. The tap test separates them:
   *    a loose or cracked structure rings at a lower frequency; a normal ring points at the sensor.
   */
  function diagnose(machine) {
    const keys = ["temp", "vib", "current"];
    const flags = {};
    keys.forEach(function (key) {
      flags[key] = channelFlag(machine.sensors[key]);
    });
    const bad = keys.filter(function (key) { return flags[key] === "bad"; });
    const z = scores(machine);
    let level;
    let kind;
    let signature;
    let pattern;
    let confidence;
    if (bad.length >= 2) {
      level = "red";
      kind = "machine";
      signature = flags.temp === "bad" && flags.vib === "bad" && flags.current === "bad" ? "bearing" : "unknown";
      pattern = signature === "bearing" ? "bearing" : "machine";
      confidence = signature === "bearing" ? 0.9 : 0.7;
    } else if (bad.length === 1) {
      const loose = machine.hammer ? machine.hammer.loose : null;
      if (bad[0] === "vib" && loose === true) {
        level = "amber";
        kind = "early";
        signature = "loose";
        pattern = "looseness";
        confidence = 0.7;
      } else {
        level = "grey";
        kind = "sensor";
        signature = bad[0];
        pattern = "sensor";
        confidence = loose === false ? 0.75 : 0.55;
      }
    } else if (machine.pmOverdue || machine.trend === "worsening") {
      level = "amber";
      kind = "early";
      signature = machine.pmOverdue ? "pm" : "trend";
      pattern = signature;
      confidence = 0.6;
    } else {
      level = "green";
      kind = "healthy";
      signature = "normal";
      pattern = "normal";
      confidence = 0.9;
    }
    return { level: level, kind: kind, signature: signature, bad: bad, flags: flags, scores: z, pattern: pattern, confidence: confidence };
  }

  function inr(n) {
    const rounded = Math.round(Number(n));
    const sign = rounded < 0 ? "-" : "";
    const s = String(Math.abs(rounded));
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3);
    const grouped = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    return "₹" + sign + (rest ? grouped + "," + last3 : last3);
  }

  function payback(kit, avoided, fee) {
    if (!(kit > 0) || !(avoided >= 0) || !(fee >= 0) || [kit, avoided, fee].some(function (n) { return Number.isNaN(n); })) {
      return { ok: false, reason: "missing" };
    }
    const net = avoided - fee;
    if (net <= 0) return { ok: true, months: null, reason: "never" };
    return { ok: true, months: kit / net, reason: "ok" };
  }

  function matchCatalog(catalog, kw, rpm, ie) {
    const hits = catalog.filter(function (row) {
      return row.ie === ie && Math.abs(row.rpm - rpm) <= 200;
    });
    if (!hits.length) return null;
    hits.sort(function (a, b) { return Math.abs(a.kw - kw) - Math.abs(b.kw - kw); });
    const best = hits[0];
    return { row: best, exact: best.kw === kw && best.rpm === rpm };
  }

  function repairTotal(partPrice, visitFee) {
    return (Number(partPrice) || 0) + (Number(visitFee) || 0);
  }

  function savedAmount(downtimeLoss, repair) {
    if (downtimeLoss == null) return null;
    return Math.max(0, Number(downtimeLoss) - Number(repair || 0));
  }

  // Rupee Meter: what a breakdown costs the owner.
  // bill = hours stopped x lost output per hour + wages paid while idle + breakdown repair + late-delivery penalty.
  function downtimeBill(a) {
    if (!a) return null;
    const n = function (v) { const x = Number(v); return isFinite(x) && x > 0 ? x : 0; };
    const output = n(a.hours) * n(a.perHour);
    const wages = n(a.workers) * n(a.days) * n(a.wage);
    const repair = n(a.breakdownRepair);
    const penalty = n(a.penalty);
    return { output: output, wages: wages, repair: repair, penalty: penalty, total: output + wages + repair + penalty };
  }

  root.EdgeLogic = {
    channelFlag: channelFlag,
    diagnose: diagnose,
    scores: scores,
    inr: inr,
    payback: payback,
    matchCatalog: matchCatalog,
    repairTotal: repairTotal,
    savedAmount: savedAmount,
    downtimeBill: downtimeBill
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
