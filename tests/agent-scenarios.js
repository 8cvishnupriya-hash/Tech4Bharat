// Run with: node tests/agent-scenarios.js
// Scenario test suite for the EdgeCare Agent and the owner-reply parser.
// Every combination of machine state, shop and mechanic availability, owner answer and repair outcome
// is run through EdgeLogic.diagnose + EdgeAgent.run, and checked against the agent's safety rules:
//
//  S1  Nothing that costs money happens before the owner says yes (no SMS, no part, no visit).
//  S2  If the owner says no, nothing is sent and nothing is spent.
//  S3  A machine is never told to stop when only one sensor disagrees (grey / sensor check) or when it is healthy.
//  S4  A healthy machine gets no dispatch at all.
//  S5  The ticket closes only when readings after the repair are back to normal.
//  S6  The plan cost is exactly part price + mechanic fee, and the choices are the cheapest once travel and waiting are counted.
//  S7  A failing bearing (all three channels) always means replace the part and stop.
//  S8  A loose machine (tap test rings low) means tighten bolts, never replace a sensor.
//
// Prints a one-line summary and writes tests/agent-results.json.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
require("../app/logic.js");
require("../app/agent.js");
require("../app/assist.js");

const S = (temp, vib, current) => ({
  temp: { value: temp, unit: "°C", min: 40, max: 75, hw: "DS18B20", name: "Bearing temp" },
  vib: { value: vib, unit: "mm/s", max: 4.5, hw: "MPU6050", name: "Vibration" },
  current: { value: current, unit: "A", rated: 12, hw: "SCT-013 clamp", name: "Motor load" }
});

const readings = {
  healthy: S(60, 2.0, 9.8),
  bearing: S(94, 9.4, 18.6),          // all three out of limits
  hotAndShaking: S(90, 8.0, 10),      // two channels
  shakingAndLoaded: S(60, 8.0, 16),   // two channels
  vibOnly: S(60, 7.5, 9.8),           // one channel: tap test decides
  tempOnly: S(88, 2.0, 9.8),          // one channel
  currentOnly: S(60, 2.0, 15)         // one channel
};
const extras = [
  { name: "plain", pmOverdue: false, trend: null },
  { name: "pm-overdue", pmOverdue: true, trend: null },
  { name: "worsening", pmOverdue: false, trend: "worsening" }
];
const hammers = {
  none: null,
  loose: { baselineHz: 180, sampleHz: 146, loose: true },
  tight: { baselineHz: 180, sampleHz: 178, loose: false }
};
const shopSets = {
  none: [],
  one: [{ id: "a", name: "Shop A", km: 1.2, price: 540 }],
  three: [
    { id: "a", name: "Near but dear", km: 0.5, price: 900 },
    { id: "b", name: "Best overall", km: 2.0, price: 540 },
    { id: "c", name: "Cheap but far", km: 25, price: 400 }
  ]
};
const mechSets = {
  none: [],
  three: [
    { id: "k", name: "Fast", km: 1.4, etaMin: 5, fee: 350 },
    { id: "y", name: "Cheap but slow", km: 2.8, etaMin: 60, fee: 200 },
    { id: "m", name: "Dear", km: 4.5, etaMin: 25, fee: 500 }
  ]
};
const owner = [null, true, false];
const repairOutcome = [null, "fixed", "not-fixed"];

const failures = [];
let count = 0;
const byKind = {};

function check(cond, rule, label) {
  if (!cond) failures.push(rule + " · " + label);
}

Object.keys(readings).forEach(function (rk) {
  extras.forEach(function (ex) {
    Object.keys(hammers).forEach(function (hk) {
      Object.keys(shopSets).forEach(function (sk) {
        Object.keys(mechSets).forEach(function (mk) {
          owner.forEach(function (approved) {
            repairOutcome.forEach(function (rep) {
              if (rep && approved !== true) return; // a repair only follows an approval
              const machine = { name: "Test motor", sku: "SKF 6205-2RS", sensors: readings[rk], hammer: hammers[hk], pmOverdue: ex.pmOverdue, trend: ex.trend };
              const d = EdgeLogic.diagnose(machine);
              const after = rep === "fixed" ? EdgeLogic.diagnose(Object.assign({}, machine, { sensors: readings.healthy, pmOverdue: false, trend: null }))
                : rep === "not-fixed" ? d : null;
              const r = EdgeAgent.run({
                machine: machine, diagnosis: d, shops: shopSets[sk], mechanics: mechSets[mk], hammer: hammers[hk],
                idleWindow: "Today 2–4 pm", approved: approved, repaired: !!rep, after: after
              });
              count++;
              const label = [rk, ex.name, "tap:" + hk, "shops:" + sk, "mechs:" + mk, "owner:" + approved, "repair:" + rep].join(" ");
              const tools = r.steps.map(function (s) { return s.tool; });
              const decide = r.steps.filter(function (s) { return s.tool === "decide"; })[0];
              const plan = decide ? decide.result : {};
              byKind[d.level] = (byKind[d.level] || 0) + 1;

              // S1 and S2
              if (approved !== true) {
                check(tools.indexOf("sendSms") < 0, "S1/S2 sent a message without a yes", label);
                check(tools.indexOf("ownerApproved") < 0, "S1 approval recorded without a yes", label);
              }
              if (approved === false) check(r.done && !r.waiting, "S2 kept going after a no", label);
              if (approved == null && d.level !== "green" && plan.action !== "watch") check(r.waiting === "approval", "S1 did not stop to ask the owner", label);
              // S3
              if (d.level === "grey" || d.level === "green" || d.level === "amber") check(!plan.stop, "S3 told a machine to stop without a fault", label);
              // S4
              if (d.level === "green") check(tools.join() === "readSensors,decide" && plan.action === "none", "S4 dispatched for a healthy machine", label);
              // S5
              if (tools.indexOf("closeTicket") >= 0) check(after && after.level === "green", "S5 closed a ticket that was not fixed", label);
              if (rep === "not-fixed") check(tools.indexOf("closeTicket") < 0, "S5 closed a ticket after a failed repair", label);
              // S6
              if (r.cost != null) {
                const shop = r.shop || null, mech = r.mech || null;
                check(r.cost === (shop ? shop.price : 0) + (mech ? mech.fee : 0), "S6 cost is not part + visit", label);
                if (sk === "three" && shop) check(shop.id === "b", "S6 did not pick the cheapest shop once travel counts", label);
                if (mk === "three" && mech) check(mech.id === "k", "S6 did not pick the cheapest mechanic once waiting counts", label);
              }
              // S7
              if (d.signature === "bearing") check(plan.action === "replacePart" && plan.stop === true, "S7 bearing fault not treated as replace and stop", label);
              // S8
              if (d.pattern === "looseness" || (d.level === "grey" && hk === "loose")) check(plan.action === "tighten", "S8 loose machine not told to tighten", label);
            });
          });
        });
      });
    });
  });
});

// Owner replies, understood on the phone with no internet.
const replies = [
  ["yes", "approve"], ["ok go ahead", "approve"], ["yes send the mechanic", "approve"], ["sure, do it", "approve"],
  ["haan", "approve"], ["haan bhej do", "approve"], ["theek hai karo", "approve"], ["हाँ भेज दो", "approve"], ["ठीक है", "approve"],
  ["sari", "approve"], ["seri pannunga", "approve"], ["சரி", "approve"], ["ஆமா அனுப்பு", "approve"],
  ["avunu", "approve"], ["sare cheyyandi", "approve"], ["సరే", "approve"], ["అవును పంపండి", "approve"],
  ["no", "decline"], ["not now", "decline"], ["don't do it", "decline"], ["wait, later", "decline"], ["cancel", "decline"],
  ["nahi", "decline"], ["abhi nahi", "decline"], ["mat karo", "decline"], ["नहीं", "decline"], ["बाद में", "decline"],
  ["vendam", "decline"], ["illa", "decline"], ["வேண்டாம்", "decline"], ["இல்லை", "decline"],
  ["vaddu", "decline"], ["ledu", "decline"], ["వద్దు", "decline"], ["తర్వాత", "decline"],
  ["yes but not today", "unknown"], ["I am not sure", "unknown"], ["haan lekin kal", "unknown"], ["maybe", "unknown"], ["sari, aana naalaiku", "unknown"],
  ["what is the cost", "unknown"], ["who is the mechanic", "unknown"], ["", "unknown"], ["hmm", "unknown"], ["kitna lagega", "unknown"]
];
let replyPass = 0;
replies.forEach(function (row) {
  const got = EdgeAssist.intentOf(row[0]);
  if (got === row[1]) replyPass++;
  else failures.push("Reply \"" + row[0] + "\" understood as " + got + ", expected " + row[1]);
});
// A "no" must never be read as a yes: the unsafe mistake.
const unsafe = replies.filter(function (row) { return row[1] !== "approve" && EdgeAssist.intentOf(row[0]) === "approve"; }).length;

const result = {
  scenarios: count,
  scenarioFailures: failures.filter(function (f) { return !/^Reply/.test(f); }).length,
  byLevel: byKind,
  replies: replies.length,
  repliesUnderstood: replyPass,
  unsafeApprovals: unsafe,
  rules: ["S1 no spending before yes", "S2 no means no", "S3 never stop on a sensor-only or healthy reading", "S4 no dispatch when healthy",
    "S5 close only when verified", "S6 cost and cheapest choice", "S7 bearing means replace and stop", "S8 loose means tighten"]
};
fs.writeFileSync(path.join(__dirname, "agent-results.json"), JSON.stringify(result, null, 2) + "\n");
if (failures.length) {
  const kinds = {}; failures.forEach(function (f) { const k = f.split(" · ")[0]; kinds[k] = (kinds[k] || 0) + 1; }); console.log(kinds); console.log(failures.slice(0, 8).join("\n"));
}
console.log("Agent scenarios: " + (count - result.scenarioFailures) + "/" + count + " passed · owner replies: " + replyPass + "/" + replies.length +
  " understood · unsafe approvals: " + unsafe);
assert.strictEqual(failures.length, 0);
