/*
 * EdgeAssist: the language side of the agent.
 *
 * Split of duties (a safety feature, not a shortcut):
 *  - The rules in logic.js and agent.js DECIDE: what is wrong, what to buy, who to call, what it costs.
 *  - A language model (Lyzr agent, through /api/agent) only EXPLAINS that decision in the owner's
 *    language and UNDERSTANDS the owner's spoken reply. It cannot change a number or spend money.
 *  - With no internet, both still work: explanations come from the agent's own step reasons, and
 *    the reply is understood from yes/no words in English, Hindi, Tamil and Telugu.
 *
 * Messages leave the phone for real through WhatsApp or SMS links: one tap by the owner sends them.
 */
(function (root) {
  // Hedged answers are never a yes: "yes but not today", "not sure", "maybe".
  var HEDGE = {
    latin: ["but", "not sure", "maybe", "later", "ask", "tomorrow", "not today", "lekin", "magar", "shayad", "kal", "aana", "naalaiku", "repu"],
    script: ["लेकिन", "मगर", "शायद", "कल", "ஆனா", "நாளைக்கு", "కానీ", "రేపు"]
  };
  var WORDS = {
    decline: {
      latin: ["no", "nope", "not now", "later", "dont", "don't", "do not", "stop", "wait", "cancel",
        "nahi", "nahin", "nai", "mat", "ruko", "baad", "baad mein",
        "venda", "vendam", "vendaam", "illa", "illai", "apram", "appuram",
        "vaddu", "ledu", "tarvata", "taruvata"],
      script: ["नहीं", "नही", "मत", "रुको", "बाद", "வேண்டாம்", "இல்லை", "அப்புறம்", "நிறுத்து", "వద్దు", "లేదు", "తర్వాత", "ఆపు"]
    },
    approve: {
      latin: ["yes", "yeah", "yep", "ok", "okay", "approve", "approved", "go ahead", "do it", "fine", "sure", "send", "confirm",
        "haan", "han", "haa", "haanji", "ha ji", "theek", "thik", "karo", "kar do", "bhejo", "bhej do", "chalo",
        "sari", "seri", "aama", "aamaa", "aam", "pannunga", "pannu", "anuppu",
        "avunu", "sare", "cheyyandi", "cheyandi", "pampandi"],
      script: ["हाँ", "हां", "हा", "ठीक", "करो", "कर दो", "भेज", "चलो", "சரி", "ஆமா", "ஆம்", "செய்", "அனுப்பு", "பண்ணு",
        "సరే", "అవును", "చేయండి", "చేయి", "పంపండి", "పంపు"]
    }
  };

  function has(text, list, latin) {
    for (var i = 0; i < list.length; i++) {
      var w = list[i];
      if (latin) {
        var re = new RegExp("(^|[^a-z'])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "($|[^a-z'])");
        if (re.test(text)) return true;
      } else if (text.indexOf(w) >= 0) {
        return true;
      }
    }
    return false;
  }

  // Offline understanding of a short spoken reply. "No" words win, so "don't do it" is a no.
  function intentOf(heard) {
    var text = String(heard || "").toLowerCase().trim();
    if (!text) return "unknown";
    if (has(text, WORDS.decline.latin, true) || has(text, WORDS.decline.script, false)) return "decline";
    if (has(text, HEDGE.latin, true) || has(text, HEDGE.script, false)) return "unknown";
    if (has(text, WORDS.approve.latin, true) || has(text, WORDS.approve.script, false)) return "approve";
    return "unknown";
  }

  // Real send: opens WhatsApp or the SMS app with the message filled in. The owner taps send.
  function links(text, phone) {
    var body = encodeURIComponent(String(text || ""));
    var num = String(phone || "").replace(/[^\d]/g, "");
    return {
      whatsapp: "https://wa.me/" + num + "?text=" + body,
      sms: "sms:" + (num ? "+" + num : "") + "?&body=" + body
    };
  }

  // Ask the Lyzr agent through the app's own server function. Resolves to null when offline,
  // not configured or too slow, so callers fall back to the on-device rules.
  function ask(task, payload, timeoutMs) {
    if (typeof fetch === "undefined" || typeof location === "undefined" || location.protocol === "file:") return Promise.resolve(null);
    if (typeof navigator !== "undefined" && navigator.onLine === false) return Promise.resolve(null);
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, timeoutMs || 12000) : null;
    return fetch("/api/agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.assign({ task: task }, payload)),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      return res.ok ? res.json() : null;
    }).catch(function () {
      return null;
    }).then(function (data) {
      if (timer) clearTimeout(timer);
      return data && (data.text || data.intent) ? data : null;
    });
  }

  root.EdgeAssist = { intentOf: intentOf, links: links, ask: ask };
})(typeof globalThis !== "undefined" ? globalThis : this);
