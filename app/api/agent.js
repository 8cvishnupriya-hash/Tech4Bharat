/*
 * Vercel server function: forwards a small, fixed request to the team's Lyzr agent.
 * The API key never reaches the browser. Set these in Vercel → Project → Settings → Environment Variables:
 *   LYZR_API_KEY   from Lyzr Studio → Account & API Key
 *   LYZR_AGENT_ID  the EdgeCare agent's id (see LYZR_SETUP.md)
 *   LYZR_USER_ID   optional: the Lyzr account email, if Lyzr asks for a known user
 * Without them it answers 503 and the app falls back to its on-device rules.
 *
 * The model only explains a decision the rules already made, or classifies the owner's reply.
 * It cannot change a diagnosis, a price or an approval.
 */
const LYZR_URL = "https://agent-prod.studio.lyzr.ai/v3/inference/chat/";
const LANG = { en: "English", hi: "Hindi", ta: "Tamil", te: "Telugu" };

function clip(value, max) {
  return String(value == null ? "" : value).slice(0, max);
}

function buildMessage(body) {
  const language = LANG[body.lang] || "English";
  const facts = clip(JSON.stringify(body.facts || {}), 3000);
  if (body.task === "understand") {
    return [
      "TASK: understand",
      "The small-factory owner was asked to approve this maintenance plan. Facts (JSON): " + facts,
      "The owner replied by voice (speech-to-text, may have errors): \"" + clip(body.heard, 300) + "\"",
      "Answer with JSON only, no other text:",
      "{\"intent\": \"approve\" | \"decline\" | \"question\", \"say\": \"one short sentence in " + language + " to speak back to the owner\"}",
      "Use \"approve\" only if the owner clearly agreed. If unsure, use \"question\"."
    ].join("\n");
  }
  return [
    "TASK: explain",
    "Explain to a small-factory owner in " + language + ", in at most 3 short sentences, what EdgeCare found and what the plan is.",
    "Use only these facts (JSON) and do not invent any number, part, name or price: " + facts,
    "Plain words, no jargon, no markdown. End by saying the owner decides."
  ].join("\n");
}

function readBody(req) {
  if (req.body && typeof req.body === "object") return Promise.resolve(req.body);
  if (typeof req.body === "string") {
    try { return Promise.resolve(JSON.parse(req.body)); } catch (e) { return Promise.resolve({}); }
  }
  return new Promise(function (resolve) {
    let raw = "";
    req.on("data", function (c) { raw += c; if (raw.length > 20000) req.destroy(); });
    req.on("end", function () { try { resolve(JSON.parse(raw || "{}")); } catch (e) { resolve({}); } });
  });
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.status(405).json({ error: "POST only" });
    return;
  }
  const key = process.env.LYZR_API_KEY;
  const agentId = process.env.LYZR_AGENT_ID;
  if (!key || !agentId) {
    res.status(503).json({ error: "not-configured" });
    return;
  }
  const body = await readBody(req);
  if (body.task !== "explain" && body.task !== "understand") {
    res.status(400).json({ error: "task must be explain or understand" });
    return;
  }
  const ctrl = new AbortController();
  const timer = setTimeout(function () { ctrl.abort(); }, 11000);
  try {
    const r = await fetch(LYZR_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": key },
      body: JSON.stringify({
        user_id: process.env.LYZR_USER_ID || "edgecare-app",
        agent_id: agentId,
        session_id: agentId + "-" + Math.random().toString(36).slice(2, 10),
        message: buildMessage(body)
      }),
      signal: ctrl.signal
    });
    if (!r.ok) {
      let detail = "";
      try { detail = clip(await r.text(), 300); } catch (e) { detail = ""; }
      res.status(502).json({ error: "lyzr " + r.status, detail: detail });
      return;
    }
    const data = await r.json();
    const text = clip(data.response || data.message || "", 1200).trim();
    if (body.task === "understand") {
      const m = text.match(/\{[\s\S]*\}/);
      let parsed = null;
      try { parsed = m ? JSON.parse(m[0]) : null; } catch (e) { parsed = null; }
      const intent = parsed && ["approve", "decline", "question"].indexOf(parsed.intent) >= 0 ? parsed.intent : "question";
      res.status(200).json({ intent: intent, text: clip(parsed && parsed.say, 300), source: "lyzr" });
      return;
    }
    res.status(200).json({ text: text, source: "lyzr" });
  } catch (err) {
    res.status(504).json({ error: "lyzr timeout" });
  } finally {
    clearTimeout(timer);
  }
};

module.exports.buildMessage = buildMessage;
