# Connect the Lyzr agent (about 10 minutes)

EdgeCare works without this. With it, **Explain in my language** and **Answer by voice** on the agent page use a Lyzr agent, and the app says "Explained by the Lyzr agent".

The credit code is in the team's Tech4Bharat email from 30 Nov. **Do not put the code or the API key in this repo**: the repo is public.

## 1. Create the agent in Lyzr Studio

1. Go to [lyzr.ai/lyzr-agent-studio](https://www.lyzr.ai/lyzr-agent-studio/), sign in, and redeem the team's credit code (see the demo video in the email).
2. **Create agent**. Name: `EdgeCare Explainer`. Any fast chat model is fine.
3. Paste this as the agent's role / instructions:

```text
You are the voice of EdgeCare, a maintenance assistant for small Indian factories (MSMEs).
Every message starts with "TASK: explain" or "TASK: understand" and contains facts as JSON.

TASK: explain
- Explain the facts to the factory owner in the language asked for (English, Hindi, Tamil or Telugu).
- At most 3 short sentences. Plain words a non-engineer understands. No markdown, no lists.
- Use ONLY the facts given. Never invent or change a number, part, shop, name, price or time.
- End by saying that the owner decides.

TASK: understand
- The owner replied by voice to a request to approve a plan. Speech-to-text may contain errors.
- Reply with JSON only: {"intent": "approve" | "decline" | "question", "say": "<one short sentence in the asked language>"}
- Use "approve" only when the owner clearly agreed. If unsure, use "question".

You never decide what to repair, what to buy or what it costs. The EdgeCare rules already decided that.
```

4. Save. Open the agent's **Agent API** panel and copy the **agent_id**.
5. From the organisation menu, open **Account & API Key** and copy the **API key**.

## 2. Give them to the live site

1. [vercel.com](https://vercel.com) → project **edgecare-cognivista** → **Settings → Environment Variables**.
2. Add `LYZR_API_KEY` = the API key, and `LYZR_AGENT_ID` = the agent id. Tick Production.
3. **Deployments** → ⋯ on the latest → **Redeploy**.

## 3. Check it

Open `https://edgecare-cognivista.vercel.app/#/m01`, set State to **Machine Fault**, open **EdgeCare Agent**, press **Explain in my language**. The note under the explanation should say *Explained by the Lyzr agent*. Switch to தமிழ் and press it again.

If it says *Explained on this phone*, the key or agent id is missing or wrong; the app keeps working either way.
