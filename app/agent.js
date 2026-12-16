/*
 * EdgeAgent: decides what to do about a machine, step by step, and writes down why.
 *
 * The agent has a goal (keep the machine running at the lowest cost), a set of tools, and rules
 * for choosing the next tool from what the last one returned. It never stops a machine or spends
 * money on its own: anything that costs money waits for the owner's approval.
 *
 * Everything runs on the phone or edge box with no internet. Messages to the mechanic are queued
 * as SMS; in this prototype they are drafted, not sent (disclosed in the app).
 */
(function (root) {
  // Pick the spare shop with the lowest price + travel cost (₹20 per km for a two-wheeler trip and time).
  function chooseShop(shops) {
    if (!shops || !shops.length) return null;
    return shops.slice().sort(function (a, b) { return (a.price + a.km * 20) - (b.price + b.km * 20); })[0];
  }

  // Pick the mechanic with the lowest fee + waiting cost (₹10 per minute the machine stays down).
  function chooseMechanic(mechanics) {
    if (!mechanics || !mechanics.length) return null;
    return mechanics.slice().sort(function (a, b) { return (a.fee + a.etaMin * 10) - (b.fee + b.etaMin * 10); })[0];
  }

  /*
   * ctx: { machine, diagnosis, shops, mechanics, hammer, idleWindow, approved, repaired, after }
   *   approved: null (not asked), true or false
   *   repaired: true once the owner marks the repair done
   *   after:    diagnosis of the readings taken after the repair
   * Returns { steps: [...], waiting: "approval" | "repair" | null, done: bool }
   */
  function run(ctx) {
    var steps = [];
    var d = ctx.diagnosis;
    function step(tool, result, why, kind) {
      steps.push({ tool: tool, result: result, why: why, kind: kind || "auto" }); // why = translation key
    }

    step("readSensors", { level: d.level, pattern: d.pattern, confidence: d.confidence, channels: d.bad },
      "wRead");

    if (d.level === "green") {
      step("decide", { action: "none" }, "wGreen");
      return { steps: steps, waiting: null, done: true };
    }

    var plan = null;
    if (d.level === "grey" || d.kind === "sensor-check") {
      // One channel disagrees with the other two. Before blaming the machine, check the structure and the sensor.
      if (ctx.hammer) {
        step("tapTest", { baseHz: ctx.hammer.baselineHz, nowHz: ctx.hammer.sampleHz, loose: ctx.hammer.loose },
          "wTap");
      }
      if (ctx.hammer && ctx.hammer.loose) {
        plan = { action: "tighten", part: null, stop: false };
        step("decide", plan, "wLoose");
      } else {
        plan = { action: "replaceSensor", part: ctx.machine.sku, stop: false };
        step("decide", plan, "wSensor");
      }
    } else if (d.level === "amber" && d.signature === "loose") {
      plan = { action: "tighten", part: null, stop: false };
      step("decide", plan, "wLoose");
    } else if (d.level === "amber" && d.kind === "early") {
      plan = { action: d.signature === "pm" ? "pm" : "watch", part: ctx.machine.sku, stop: false };
      step("decide", plan, d.signature === "pm" ? "wPm" : "wEarly");
    } else {
      plan = { action: "replacePart", part: ctx.machine.sku, stop: true };
      step("decide", plan, "wBearing");
    }

    var shop = null;
    if (plan.part && plan.action !== "watch") {
      shop = chooseShop(ctx.shops);
      step("findPart", shop ? { part: plan.part, shop: shop.name, km: shop.km, price: shop.price } : { part: plan.part, shop: null },
        shop ? "wShop" : "wNoShop");
    }

    var mech = null;
    if (plan.action !== "watch") {
      mech = chooseMechanic(ctx.mechanics);
      step("pickMechanic", mech ? { name: mech.name, etaMin: mech.etaMin, fee: mech.fee } : null,
        mech ? "wMech" : "wNoMech");
    }

    if (ctx.idleWindow && !plan.stop) {
      step("schedule", { when: ctx.idleWindow }, "wIdle");
    }

    var cost = (shop ? shop.price : 0) + (mech ? mech.fee : 0);
    if (plan.action === "watch") {
      step("decide", { action: "recheck", when: ctx.idleWindow || "next shift" }, "wRecheck");
      return { steps: steps, waiting: null, done: true, cost: 0 };
    }

    if (ctx.approved == null) {
      step("askOwner", { cost: cost, stop: plan.stop }, "wAsk", "wait");
      return { steps: steps, waiting: "approval", done: false, cost: cost, shop: shop, mech: mech };
    }
    if (ctx.approved === false) {
      step("ownerDeclined", { cost: cost }, "wDeclined");
      return { steps: steps, waiting: null, done: true, cost: cost, shop: shop, mech: mech };
    }

    step("ownerApproved", { cost: cost }, "wApproved", "owner");
    step("sendSms", { to: mech ? mech.name : "", shop: shop ? shop.name : "", queued: true },
      "wSms");

    if (!ctx.repaired) {
      step("waitRepair", null, "wWaitRepair", "wait");
      return { steps: steps, waiting: "repair", done: false, cost: cost, shop: shop, mech: mech };
    }

    var after = ctx.after;
    var ok = after && after.level === "green";
    step("verifyRepair", { level: after ? after.level : null, ok: ok },
      ok ? "wVerified" : "wNotFixed");
    if (ok) step("closeTicket", { cost: cost }, "wClosed");
    return { steps: steps, waiting: null, done: true, verified: ok, cost: cost, shop: shop, mech: mech };
  }

  root.EdgeAgent = { run: run, chooseShop: chooseShop, chooseMechanic: chooseMechanic };
})(typeof globalThis !== "undefined" ? globalThis : this);
