// Run with: node tests/check.js
// Replays the four real recordings through the learner and checks the results stated in the README.
const assert = require("assert");
require("../app/learn.js");
require("../app/recordings.js");
require("../app/logic.js");
require("../app/agent.js");
require("../app/data.js");
require("../app/live.js");
require("../app/assist.js");

const results = {};
EDGE_RECORDINGS.forEach(function (rec) {
  const r = EdgeLearn.replay(EdgeLearn.fromRecording(rec));
  results[rec.id] = EdgeLearn.summary(rec, r);
});
assert.strictEqual(results.B01.alarmLeadMinutes, 52);
assert.strictEqual(results.B03.alarmLeadMinutes, 18);
assert.strictEqual(results.B12.firstAlarm, null);
Object.keys(results).forEach(function (id) { assert.strictEqual(results[id].learnMinutes, 30); });

// Fusion: all three channels together is a bearing fault; one channel with a normal tap test is the sensor.
const m01 = EDGE_DATA.machines[0];
const fault = Object.assign({}, m01, { sensors: m01.snapshots[0].sensors });
assert.strictEqual(EdgeLogic.diagnose(fault).pattern, "bearing");
const m03 = EDGE_DATA.machines[2];
assert.strictEqual(EdgeLogic.diagnose(m03).pattern, "sensor");

// Agent: never spends money without approval, and verifies after repair.
const ctx = { machine: fault, diagnosis: EdgeLogic.diagnose(fault), shops: m01.shops, mechanics: EDGE_DATA.mechanics, hammer: m01.hammer, idleWindow: m01.idle };
assert.strictEqual(EdgeAgent.run(ctx).waiting, "approval");
const healthy = EdgeLogic.diagnose(Object.assign({}, m01, { sensors: m01.snapshots[1].sensors }));
const done = EdgeAgent.run(Object.assign({}, ctx, { approved: true, repaired: true, after: healthy }));
assert.strictEqual(done.verified, true);
assert.strictEqual(done.cost, 890);

// Rupee Meter: the pitch's 31,700 is the sum of its labelled assumptions, and the early fix is 890.
const bill = EdgeLogic.downtimeBill(m01.rupeeMeter);
assert.deepStrictEqual([bill.output, bill.wages, bill.repair, bill.penalty, bill.total], [12800, 2800, 5300, 10800, 31700]);
assert.strictEqual(bill.total, m01.downtimeLoss);
assert.strictEqual(m01.rupeeMeter.early.part + m01.rupeeMeter.early.visit, 890);
assert.strictEqual(EdgeLogic.downtimeBill({ hours: "", perHour: 500, penalty: "abc" }).total, 0);

// Live phone sensor: learns a steady 25 Hz shake, stays green on the same shake, goes red at 3x.
function shake(amp, sec, spikes) {
  const out = [];
  for (let i = 0; i < 60; i++) {
    const tt = sec + i / 60;
    let v = amp * Math.sin(2 * Math.PI * 25 * tt) + 0.05 * Math.sin(2 * Math.PI * 7.3 * tt + sec);
    if (spikes && i % 15 === 0) v += spikes;
    out.push({ x: v, y: 0.3 * v, z: 0.02 * Math.cos(2 * Math.PI * 11 * tt) });
  }
  return out;
}
const live = EdgeLive.createLearner({ learnSeconds: 20 });
for (let i = 0; i < 20; i++) live.push(EdgeLive.features(shake(0.2, i), 60), 1);
let st;
for (let i = 0; i < 10; i++) st = live.push(EdgeLive.features(shake(0.2, 100 + i), 60), 1);
assert.strictEqual(st.level, "green");
assert.strictEqual(EdgeLive.features(shake(0.2, 0), 60).hz, 25);
for (let i = 0; i < 2; i++) st = live.push(EdgeLive.features(shake(0.6, 200 + i), 60), 1);
assert.notStrictEqual(st.level, "red"); // one or two loud seconds do not raise the alarm
st = live.push(EdgeLive.features(shake(0.6, 210), 60), 1);
assert.strictEqual(st.level, "red");
const quiet = shake(0, 0).map(function (p) { return { x: p.x * 0.1, y: p.y * 0.1, z: p.z * 0.1 }; });
assert.strictEqual(live.push(EdgeLive.features(quiet, 60), 1).level, "idle"); // machine off: no alarm

// Voice replies understood offline in four languages; "no" words win.
[["haan bhej do", "approve"], ["nahi abhi nahi", "decline"], ["don't do it", "decline"], ["சரி", "approve"],
 ["வேண்டாம்", "decline"], ["అవును", "approve"], ["వద్దు", "decline"], ["what is the cost", "unknown"]].forEach(function (row) {
  assert.strictEqual(EdgeAssist.intentOf(row[0]), row[1], row[0]);
});
assert.ok(EdgeAssist.links("a & b").whatsapp.indexOf("a%20%26%20b") > 0);

console.log("All checks passed", JSON.stringify(results));
