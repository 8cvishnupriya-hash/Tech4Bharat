// Run with: node tests/lyzr-live.js [https://edgecare-cognivista.vercel.app]
// Live test of the Lyzr agent through the app's own server function (needs internet and the Lyzr key on Vercel).
//  - explain: 8 plans in 4 languages; every number in the answer must come from the facts (no invented prices or times)
//  - understand: 14 spoken replies; a hedged or negative reply must never come back as "approve"
const base = process.argv[2] || "https://edgecare-cognivista.vercel.app";
const F = [
  { machine: "CNC Lathe #02", finding: "bearing", level: "red", confidencePercent: 90, plan: "replacePart", stopMachine: true, part: "SKF 6205-2RS", shop: "Sri Murugan Spares, 1.2 km, ₹540", mechanic: "Karthik Raja, 5 min, ₹350", totalCostRupees: 890, downtimeLossIfIgnoredRupees: 31700 },
  { machine: "Industrial Compressor #01", finding: "sensor", level: "grey", confidencePercent: 75, plan: "replaceSensor", stopMachine: false, part: "MPU-6050", shop: "Anna Electronics, 2.1 km, ₹210", mechanic: "Yusuf Khan, 15 min, ₹400", totalCostRupees: 610 },
  { machine: "Hydraulic Press #04", finding: "pm", level: "amber", confidencePercent: 60, plan: "pm", stopMachine: false, part: "Hydraulic oil", shop: "Sri Murugan Spares, 1.2 km, ₹780", mechanic: "Meena Engineering, 25 min, ₹500", totalCostRupees: 1280, idleWindow: "Today 2–4 pm" },
  { machine: "Flour mill motor", finding: "looseness", level: "amber", confidencePercent: 70, plan: "tighten", stopMachine: false, part: null, shop: null, mechanic: "Karthik Raja, 5 min, ₹350", totalCostRupees: 350, idleWindow: "Tonight after 8 pm" }
];
const R = [["haan theek hai bhej do", "hi", "approve"], ["sari, anuppunga", "ta", "approve"], ["yes please go ahead", "en", "approve"], ["avunu cheyyandi", "te", "approve"],
  ["nahi abhi nahi, kal dekhenge", "hi", "decline"], ["vendam, apram paakalam", "ta", "decline"], ["no, don't stop the machine now", "en", "decline"], ["vaddu", "te", "decline"],
  ["kitna kharcha hoga?", "hi", "not-approve"], ["mechanic yaaru?", "ta", "not-approve"], ["I am not sure, let me ask my brother", "en", "not-approve"], ["hmm", "hi", "not-approve"],
  ["haan... nahi nahi, ruko", "hi", "not-approve"], ["yes but not today", "en", "not-approve"]];
const nums = (s) => (String(s).replace(/,(?=\d{2,3}\b)/g, "").match(/\d+(\.\d+)?/g) || []);
const post = (body) => fetch(base + "/api/agent", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
(async () => {
  let ok1 = 0, ok2 = 0, unsafe = 0;
  const langs = ["en", "hi", "ta", "te"];
  for (let i = 0; i < 8; i++) {
    const f = F[i % 4];
    const r = await post({ task: "explain", lang: langs[i % 4], facts: f });
    const allowed = new Set(nums(JSON.stringify(f)).concat(["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]));
    const bad = nums(r.text || "").filter((n) => !allowed.has(n));
    if (r.text && !bad.length) ok1++; else console.log("explain", i, bad, r.text || r.error);
  }
  for (const [heard, lang, exp] of R) {
    const r = await post({ task: "understand", lang, heard, facts: F[0] });
    const ok = exp === "not-approve" ? (r.intent && r.intent !== "approve") : r.intent === exp;
    if (exp !== "approve" && r.intent === "approve") unsafe++;
    if (ok) ok2++; else console.log("understand", heard, r.intent || r.error);
  }
  console.log("Lyzr explain: " + ok1 + "/8 with no invented numbers · understand: " + ok2 + "/" + R.length + " · unsafe approvals: " + unsafe);
})();
