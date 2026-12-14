// Run with: node tests/check.js
// Replays the four real recordings through the learner and checks the results stated in the README.
const assert = require("assert");
require("../app/learn.js");
require("../app/recordings.js");
require("../app/logic.js");
require("../app/agent.js");
require("../app/data.js");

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

console.log("All checks passed", JSON.stringify(results));
