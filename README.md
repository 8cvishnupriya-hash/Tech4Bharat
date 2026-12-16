<p align="center">
  <a href="https://edgecare-cognivista.vercel.app"><img alt="Live app" src="https://img.shields.io/badge/live-edgecare--cognivista.vercel.app-1e3a5f?style=for-the-badge"></a>
  <a href="app/index.html"><img alt="Open the app" src="https://img.shields.io/badge/source-app%2Findex.html-122033?style=for-the-badge"></a>
  <img alt="Offline first" src="https://img.shields.io/badge/offline-first-17803d?style=for-the-badge">
  <img alt="English Hindi Tamil Telugu" src="https://img.shields.io/badge/EN%20%C2%B7%20HI%20%C2%B7%20TA%20%C2%B7%20TE-f5a623?style=for-the-badge&labelColor=1a2332">
  <img alt="No build step" src="https://img.shields.io/badge/build-none-e8f7ee?style=for-the-badge&labelColor=122033">
</p>

<h1 align="center">EdgeCare</h1>
<p align="center">
  <strong>Predict. Prevent. Perform.</strong><br>
  Plug-and-Learn maintenance for an Indian MSME shop floor.<br>
  The internet can be down. The owner still gets the call.
</p>

<p align="center">
  Tech4Bharat Hackathon 2026 · Problem statement 4.3 · Congnivista
</p>

---

## Start here

| | |
|---|---|
| **Pitch deck** | [`EdgeCare_Pitch.pdf`](EdgeCare_Pitch.pdf): 7 slides |
| **Demo video** | [`EdgeCare_Demo_Video.mp4`](EdgeCare_Demo_Video.mp4): 5:56, 1080p, with a live demo, the Lyzr agent, real-bearing results and the clamp-on sensor |
| **Live app** | [edgecare-cognivista.vercel.app](https://edgecare-cognivista.vercel.app): works offline after the first visit, in English, Tamil, Hindi and Telugu |
| **Tip** | On CNC Lathe M-01, set **State** to **Machine Fault** to see the full alert, the agent and the Rupee Meter. M-02 and M-03 show an early fault and a faulty sensor straight away. |
| **Team** | Vishnupriya Subramanian (Production Engineering), Aadityaa H (ECE), Kanak Malpani (EEE), Pulkit Jain (EEE): 2nd year, NIT Tiruchirappalli |

---

## No kit yet? Your phone is the sensor

Open **[edgecare-cognivista.vercel.app/#/live](https://edgecare-cognivista.vercel.app/#/live)** on any Android phone or iPhone, lay it flat on a running machine (a flour-mill motor, a loom frame, a pump, a fan base) and press **Start**.

1. For 20–60 seconds it **learns this machine's normal** from the phone's motion sensor. No fault labels, no setup.
2. Then it **watches**: shake level, strongest frequency, and a score against its own normal, live, every second.
3. **Amber** at 4× the usual spread, **red** at 8×, and only if it holds for 3 of the last 5 seconds, so one bump does not raise an alarm. These are the same thresholds the Paderborn tests below use.
4. On amber or red, **Send on WhatsApp** or **Send SMS** opens the phone's own app with the alert filled in. One tap sends it for real.

It runs fully on the phone with no internet. That makes the phone a **free first tier**: the owner tries EdgeCare today, and buys the clamp-on kit for the machines that matter.

Honest limit: a phone reports motion about 50–100 times a second, so it hears shakes up to about 25–50 Hz (imbalance, looseness, misalignment, a damaged fan blade). Early bearing wear rings higher; that needs the kit's sensor. Code: [`app/live.js`](app/live.js), [`app/live-ui.js`](app/live-ui.js).

---

## The bill on one seized spindle

A CNC lathe in Bay B does not fail quietly. It fails in rupees.

| | |
|---|---:|
| Downtime if you wait | **₹31,700** |
| The bearing, at Sri Murugan Spares, 1.2 km away | **₹540** |
| Karthik Raja, 1.4 km, about 5 minutes | **₹350** |
| Repair | **₹890** |
| Kept on the floor | **₹30,810** |

Fault **F-104**. Part **SKF 6205-2RS**. Node **ESP32-NODE-01**.

That is the pitch example, stored on the device. Other shops and the other two machines are labelled demo. Nothing here pretends to be a live plant feed.

### How ₹31,700 is worked out

**Downtime bill = hours stopped × lost output per hour + wages paid while idle + breakdown repair + late-delivery penalty**

| Item | Assumption | ₹ |
|---|---|---:|
| Lost output | 16 hours stopped (2 shifts: waiting for the part, then the repair) × ₹800 per lathe-hour | 12,800 |
| Wages paid while idle | 2 operators × 2 days × ₹700 | 2,800 |
| Breakdown repair | Bearing ₹540 + rush mechanic ₹1,160 + spindle seat rework ₹3,600 (a seized bearing damages its seat) | 5,300 |
| Late-delivery penalty | 5% of a ₹2,16,000 order that ships late | 10,800 |
| **If it breaks down** | | **31,700** |
| **Caught early** | Same bearing ₹540 + normal visit ₹350, fitted in an idle window, no hours lost | **890** |

These are **example assumptions for a 10-person CNC job shop, not measured figures**. The app shows this working on the Downtime page (`#/m01/cost`) and lets the owner type in their own hours, rate, wages, repair and penalty. A real figure from a factory owner replaces the example as soon as we have one. `node tests/check.js` checks that the parts add up to 31,700 and the early fix to 890.

---

## Tested on real recordings, with no fault labels

PS 4.3 says the hard part is learning from normal running on unlabelled, ageing machines. EdgeCare's learner was run on four real bearing tests from Paderborn University, run until failure while speed and load kept changing. It learns each bearing's own normal from its first **30 minutes** of running, then watches. It never sees a fault label.

| Recording | First warning | Fault alarm | How the test ended | Old fixed 75 °C limit |
|---|---|---|---|---|
| B01 | 10:06:44 | 10:07:03, **52 min before the end** | Bearing temperature limit | Fired 19 min after start, bearing healthy |
| B03 | 18:03:16 | 18:05:32, **18 min before the end** | Housing above 110 °C | Fired 10 min after start, bearing healthy |
| B05 | 12:24:51 (36 s, cleared itself) | 13:49:52 | Test-rig error, not a bearing failure | Fired 25 min after start |
| B12 | none | **missed** | Accelerometer limit | Fired 51 min after start |

- **2 of 3 failures caught early.** These are accelerated tests that fail in hours. On a real machine the same change builds over days or weeks.
- **B12 was missed.** Its vibration already varied a lot while learning, so the slow rise never stood out.
- **No false stops on healthy running** in B01 and B03. The old fixed limit would have stopped every one of these bearings while it was healthy.
- Settings were chosen on B01, then used unchanged on B03, B05 and B12.
- These recordings have vibration and temperature, not motor current.

See it in the app: **[Proof on real recordings](https://edgecare-cognivista.vercel.app/#/learn)** (`#/learn`). Check the numbers yourself: `node tests/check.js`.

Data: KAt-DataCenter, Paderborn University, bearing run-to-failure tests under time-varying operating conditions (Javanmardi et al., PHM Society Europe 2024), CC BY-NC 4.0. Features are computed by [`tools/features.py`](tools/features.py).

### How it learns

1. Ignore idle and warm-up (below 1,500 rpm).
2. For each vibration feature (RMS, high band, mid band), fit *log(feature) = a + b·log(speed) + c·log(load)* on the learning windows. "Normal" means normal **for this speed and this load**.
3. Score new readings by how far they are from that, in robust spreads (median and MAD). Crest factor and kurtosis catch impacts from a damaged race.
4. Heat counts only when vibration is also unusual. Machines warm up for hours after a start; heat alone is not a fault.
5. A level is raised only if it holds in 3 of the last 5 readings, so one noisy reading does not stop a machine.

Code: [`app/learn.js`](app/learn.js).

## The EdgeCare Agent

Open **EdgeCare Agent** on any machine (`#/m01/agent`). It works through the problem in steps and shows why at each one:

1. **Read sensors**: the fused diagnosis and its confidence.
2. **Run a tap test** when only one channel is unusual, to tell a loose machine apart from a faulty sensor.
3. **Decide**: replace the part, replace the sensor, tighten bolts, do the PM, or watch.
4. **Find the part**: cheapest in-stock shop once travel is counted.
5. **Pick a mechanic**: lowest fee once waiting time is counted.
6. **Schedule** in the idle window when the machine can keep running.
7. **Ask the owner.** The agent never stops a machine or spends money on its own.
8. **Message the mechanic** (queued as SMS), **verify the repair** against the machine's normal, and **close the ticket** in the ledger.

Code: [`app/agent.js`](app/agent.js). The reasons are shown in English, हिन्दी, தமிழ், తెలుగు.

### Rules decide. The language model only talks.

On the agent page, **Explain in my language** and **Answer by voice** use a **Lyzr agent** (through the app's own server function, [`app/api/agent.js`](app/api/agent.js), so the key never reaches the browser):

- **Explain**: the agent gets the facts the rules produced (finding, confidence, part, shop, mechanic, total cost) and says them in plain Hindi, Tamil, Telugu or English. It is told not to invent any number, and it is never asked for one.
- **Understand**: the owner answers out loud ("haan, bhej do", "சரி", "వద్దు"). The agent classifies it as approve, decline or question. Only a clear approve moves the plan forward.

This split is a safety feature. A model can phrase things badly; it cannot change a price, stop a machine or spend money.

### Tested, not just claimed

| Test | Result | Re-run |
|---|---|---|
| Agent scenarios: 7 sensor patterns × PM/trend × tap test × shops × mechanics × owner yes/no/none × repair outcome | **1,890 / 1,890 pass** all 8 safety rules | `node tests/agent-scenarios.js` |
| Owner replies understood on the phone, no internet (EN, HI, TA, TE, incl. "yes but not today") | **45 / 45**, **0** no-or-maybe read as yes | same |
| Lyzr agent, live: explanations in 4 languages | **8 / 8** with no invented number | `node tests/lyzr-live.js` |
| Lyzr agent, live: spoken replies incl. questions and hedges | **14 / 14** correct, **0** unsafe approvals | same |

The 8 safety rules: no spending before the owner's yes; a no means nothing is sent; never stop a machine on a sensor-only or healthy reading; no dispatch when healthy; close a ticket only when readings are back to normal; cost is exactly part + visit and the choices are cheapest once travel and waiting count; a bearing pattern means replace and stop; a loose machine means tighten. Results: [`tests/agent-results.json`](tests/agent-results.json), [`tests/lyzr-results.json`](tests/lyzr-results.json).

**Without internet both still work**: the explanation is built from the agent's own step reasons, and yes/no words in four languages are understood on the phone ([`app/assist.js`](app/assist.js)). Setup: [`LYZR_SETUP.md`](LYZR_SETUP.md).

## What is real and what is simulated

| Part | Status |
|---|---|
| Learning normal and detecting faults | **Real**, tested on the four Paderborn recordings above |
| Sensor fusion, confidence, sensor-vs-machine check | **Real code**, run on the stored machine snapshots |
| Agent steps, choices and approval | **Real code**, runs offline in the browser |
| Live phone sensor (`#/live`) | **Real**: the phone's motion sensor, learned and scored live on the device |
| Message to the mechanic or owner | **Real send**: one tap opens WhatsApp or SMS with the text filled in |
| Explanation in the owner's language | **Real**: Lyzr agent when online, the agent's own reasons when offline |
| Voice reply from the owner | **Real**: browser speech recognition (needs internet in Chrome), then Lyzr or on-device yes/no words |
| M-01, M-02, M-03 sensor readings | Stored snapshots, not a live feed |
| Shops, mechanics, idle windows | Demo data, labelled in the app |
| Reading after a repair | The machine's earlier healthy sample |
| ESP32 hardware | Built earlier with DS18B20, MPU-6050 and INA219 (the INA219 read a small DC bench motor); not yet streaming into this app. The phone sensor is the live input today |
| Automatic WhatsApp without a tap | Not built. Needs a WhatsApp Business API account |

---

## See it live

Anyone can open the floor, no login:

**[https://edgecare-cognivista.vercel.app](https://edgecare-cognivista.vercel.app)**

## Open it in thirty seconds

There is no install, no account, and no build.

```bash
git clone https://github.com/8cvishnupriya-hash/Tech4Bharat.git
cd Tech4Bharat
python -m http.server 8080
```

Then open [http://127.0.0.1:8080/app/](http://127.0.0.1:8080/app/).

`app/index.html` also opens straight from the folder. Classic scripts, so `file://` works. (Live mode needs `https` or `localhost` on a phone, because browsers only share the motion sensor with secure pages.)

### One minute on the floor

1. Land on **M-01 · CNC Lathe #02**. State is **Normal Healthy**.
2. Switch State to **Machine Fault**. The colour goes red. The rupees appear for real.
3. Open diagnostics. Temperature, vibration, and current rose together. That is bearing wear, not a loose sensor.
4. Open **EdgeCare Agent**. It reads the sensors, picks the bearing and the mechanic, and asks you. Approve, then **Mark repair done**: it checks the readings are back to normal and closes the ticket.
5. Press **1** on the 2G keypad. An SMS is queued on this device: delivery from Sri Murugan Spares.
6. Switch language. English, हिन्दी, தமிழ், తెలుగు. The verdict does not change. The words do.
7. **New machine**. Type a nameplate. 15 kW, 1440 rpm, IE3 matches frame 160L on the on-device catalog. Confirm it on the metal plate.
8. **Proof on real recordings** (bottom of the home page). Pick a recording and move the slider to watch it learn, warn, then alarm.
9. **Live: this phone as the sensor.** Put the phone on a running fan or motor, press Start, wait for it to learn, then tape a coin to a blade. Watch it go amber, then red, then send the alert on WhatsApp.
10. On the agent page, press **Explain in my language**, then **Answer by voice** and say "haan" or "சரி".

---

## Three machines, six doors

```text
┌─────────────────────────────────────────────────────────────┐
│  Tech4Bharat          EdgeCare Offline            English  │
│                                                             │
│  ( M-01 Lathe )   ( M-02 Press )   ( M-03 Compressor )     │
│                                          STATE ▾            │
│  ● All Systems Operational                                  │
│                                                             │
│  [ Open Diagnostics ]    [ Listen in Local Language ]       │
│                                                             │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐            │
│  │ Diagnostics│  │  2G  IVR   │  │   Spares   │            │
│  ├────────────┤  ├────────────┤  ├────────────┤            │
│  │ Mechanics  │  │  Downtime  │  │   Ledger   │            │
│  └────────────┘  └────────────┘  └────────────┘            │
└─────────────────────────────────────────────────────────────┘
```

| Machine | What the floor should do |
|---|---|
| **M-01 CNC Lathe #02** | Healthy, or a red bearing fault. Stop only on red. The owner approves the repair. |
| **M-02 Hydraulic Press #04** | Sensors are inside their limits. Lubrication PM is 1 day overdue. Plan the idle window. Do not invent a downtime bill. |
| **M-03 Industrial Compressor #01** | Only vibration is bad. Check the MPU-6050. Do not stop the machine. |

| Door | What you get |
|---|---|
| Diagnostics | Safe limit, this machine's own baseline, and a cross-check across the three channels |
| Owner 2G phone | Keys **1** deliver, **2** pick up, **3** repeat. Anything else is a hint, not a command |
| Local spares | Three shops. The lathe's ₹540 is the pitch price. The rest say demo |
| Nearby mechanics | Karthik Raja, Yusuf Khan, Meena Engineering. Assigning one recalculates the repair |
| Downtime vs repair | The ₹31,700 bar against the ₹890 bar, plus a payback form you fill yourself |
| Views and ledger | Front, back, top, factory floor, and the notes kept on this device |

---

## How a colour is earned

Each channel is checked against its safe limit and against this machine's own normal (shown as "× the usual spread"). The pattern across channels decides the meaning and a confidence.

| Colour | Pattern | Confidence | Action |
|---|---|---|---|
| Green | Every channel inside its limit | 90% | No dispatch |
| Amber | Inside the limits, and a PM is overdue or the trend is worsening | 60% | Plan the idle window |
| Amber, loose | Only vibration is high, and the tap test rings lower than normal | 70% | Tighten bolts in the idle window |
| Red | Two channels outside their limits | 70% | Stop and inspect |
| Red, bearing | Temperature, vibration **and** current together | 90%\* | Spindle bearing, not a sensor |
| Grey | One channel high, the other two normal, tap test normal | 75% | Check that sensor. Leave the machine running |

\* The confidence numbers are **design targets** set by the rule, not measured accuracy. The Paderborn recordings have vibration and temperature but no motor current, so the three-channel bearing rule has not yet been tested on real data. What *is* measured is in [Tested on real recordings](#tested-on-real-recordings-with-no-fault-labels).

```mermaid
flowchart LR
  A[Readings] --> B{Which channels moved away from normal?}
  B -->|None| C[Green, or amber if PM is due]
  B -->|One| T{Tap test}
  T -->|Rings low| L[Amber · loose]
  T -->|Normal| D[Grey · sensor]
  B -->|Two| E[Red · type unknown]
  B -->|Temp + vibration + current| F[Red · bearing F-104]
```

---

## What stays on the phone

- Vanilla HTML, CSS, and JavaScript. No framework, no bundler, no server required.
- Memory is `localStorage`, key `edgecare-v1`.
- Speech uses the browser voice: `en-IN`, `hi-IN`, `ta-IN`, `te-IN`.
- Indic text uses Segoe UI and Nirmala UI. The page does not call out for a font.
- Routes are hashes: `#/m01`, `#/m01/diagnostics`, `#/m01/agent`, `#/m01/ivr`, `#/nameplate`, `#/learn`, `#/live`. Escape walks home.
- One optional server function, `app/api/agent.js`, talks to Lyzr. Everything else is static and works offline.
- The nameplate catalog is a demo table on the device, not a live OEM feed.
- **Works offline after the first visit.** A service worker ([`app/sw.js`](app/sw.js)) saves the app on the phone, so it opens and reloads with Wi-Fi and mobile data off. Only the Lyzr explanation needs the internet; offline the app explains with its own step reasons.
- The clamp-on kit's sensors are listed in [The kit, and three-phase motors](#the-kit-and-three-phase-motors).

---

## Who pays, and why

| | |
|---|---|
| **Free tier** | Phone-sensor mode. Any owner can try it on any machine today, with nothing to buy |
| **Clamp-on kit** | **₹2,499 per machine**, one-time. Vibration, current and temperature on an ESP32, fixed with a magnet and a clamp, no wiring into the machine |
| **Alerts and agent** | **₹199 per machine per month**: WhatsApp/SMS alerts, the agent, the repair ledger |
| **Who sells it** | Local motor-rewinding shops and machine mechanics. They already visit these units; they earn **₹300 per kit fitted** and get the repair jobs the alerts create |

**What the kit costs us** (retail, single units, December 2026, including GST):

| Part | Price |
|---|---:|
| ESP32-WROOM-32 dev board | ₹499 |
| MPU-6050 vibration sensor | ₹199 |
| SCT-013-030 split-core clamp CT (30 A, clips on one phase) | ₹449 |
| Burden and bias resistors, capacitor, 3.5 mm jack | about ₹30 |
| DS18B20 waterproof temperature probe | about ₹150 |
| 5 V supply, box, magnet mount, wires | about ₹350 |
| **Total** | **about ₹1,680** |

At volume this falls further; ₹2,499 leaves room for the installer's ₹300 and a margin. The industrial version (a clamp CT on each phase, PT100, IP65 box) costs more and is priced per order.

**Payback**: one avoided breakdown on the pitch lathe saves ₹30,810, the price of about 12 kits. With the app's own formula, **months = kit cost / (downtime avoided each month − monthly fee)**, a ₹2,499 kit that avoids even ₹2,000 of downtime a month pays back in under 2 months.

**Why this matters**: McKinsey's research puts the downtime cut from predictive maintenance at 30–50% ([as reported by Automation.com](https://www.automation.com/article/power-preventive-predictive-maintenance)), and ARC Advisory Group reports that 82% of asset failures are not caused by age or wear ([as cited by AspenTech](https://solutions.aspentech.com/en/resources/blog/remaining-useful-life)), so a fixed service calendar misses most of them. Both figures come from large plants; EdgeCare's job is to bring the same idea to a ₹2,499 budget.

Prices: [Probots ESP32](https://probots.co.in/esp32-wroom-32-nodemcu-38-pin-micro-usb-development-board.html), [Probots MPU-6050](https://probots.co.in/mpu6050-6dof-imu-sensor-module-gyroscope-accelerometer-gy521.html), [Robocraze SCT-013 30 A](https://robocraze.com/products/non-invasive-sct-013-30a-ac-sensor-split-core-current-transformer). The DS18B20 probe, the small parts and the box are estimates.

---

## The kit, and three-phase motors

| Signal | Kit sensor | How it is fitted | Industrial version |
|---|---|---|---|
| Vibration | MPU-6050 | Magnet mount on the bearing housing | IIS3DWB / ADXL1002 for early bearing wear |
| Current | **SCT-013 split-core clamp CT** | Clips around **one phase** of the motor cable. Nothing is cut or rewired | A clamp CT on each of the 3 phases |
| Temperature | DS18B20 | Stuck on the bearing housing | PT100 with a transmitter |
| Edge unit | ESP32 | 5 V supply in a small box | ESP32-S3, IP65 box |

**Why a clamp CT and not an in-line sensor.** Most MSME machines run on 415 V three-phase motors. An in-line current sensor (like the ACS712 or INA219) has to be wired into the live conductor, which is not safe on a 415 V motor and needs an electrician. A split-core CT clips around the outside of one phase wire: no rewiring, no exposed contacts. The INA219 in our earlier prototype only measured a small DC bench motor.

**Why one phase is enough to start.** On a balanced three-phase motor the three phase currents are nearly equal, so one phase tells you the load and its trend. A worn bearing or a jammed tool shows as extra load and a rise in current alongside vibration and heat. Phase imbalance and single-phasing need all three phases; that is the industrial version.

---

## Fewer false alarms

| What could trigger a false alarm | What EdgeCare does |
|---|---|
| One bump or one noisy reading | A level is raised only if it holds in **3 of the last 5** readings |
| A heavy job or a different speed | Normal is learned **per speed and per load**, so a loaded machine is not mistaken for a faulty one |
| A machine warming up for hours | Heat counts only when vibration is also unusual |
| A loose or faulty sensor | One channel high and two normal is **grey, check the sensor**. The machine keeps running |
| A loose machine | The **tap test** tells loose bolts from a faulty sensor |
| A fixed threshold | On B01 and B03 the old fixed 75 °C limit fired while the bearings were healthy; EdgeCare raised nothing on that healthy running |

**Day one.** There is no fault history to start from. EdgeCare starts judging after about **30 minutes** of normal running (20–60 seconds on the phone). Typing in the motor's nameplate on day one gives the bearing numbers and frame from a demo catalogue, so the part is known before the first fault.

**What it missed.** Bearing B12: its vibration already varied a lot while learning, so the slow rise never stood out. We report it rather than hide it.

---

## Safety: EdgeCare never cuts power

- **No automatic stop.** By default EdgeCare only alerts. The agent can recommend stopping, but nothing happens without the owner's yes; the agent tests check this in all 1,890 scenarios.
- **If an automatic stop is added later**, it will be a relay in the starter's **control circuit** (the stop button's loop), never a switch in the motor's power wires, so the motor's own contactor and protection still do the switching.
- **Manual reset.** After any stop, a person restarts the machine at the machine.
- **Installed by an electrician.** The clamp CT needs no wiring, but any relay does.
- **A faulty sensor never stops a machine**: one odd channel is reported as a sensor check.

---

## Current challenges

| Challenge | Where it stands |
|---|---|
| The kit does not stream into the app yet | The phone sensor is the live input today; ESP32 streaming is next |
| One bearing missed (B12) | Reported in the test table; we are looking at learning-window length |
| The phone cannot catch early bearing wear | It hears up to about 25–50 Hz; early wear needs the kit's accelerometer |
| Downtime figures not yet confirmed by factory owners | The ₹31,700 example is assumptions; one real owner's figure replaces it |
| Three-phase current sensing not tested on a motor | Clamp CT design is chosen; test on a real three-phase motor is next |
| The bearing rule's 90% confidence is untested on current | The Paderborn recordings have no motor current |

---

## What is in this repo

| Path | Keep it because |
|---|---|
| [`app/`](app/) | The working EdgeCare app. Start at [`app/index.html`](app/index.html) |
| [`EdgeCare_Pitch.pdf`](EdgeCare_Pitch.pdf) | The pitch slides (7 slides, made in Canva) |
| [`EdgeCare_Demo_Video.mp4`](EdgeCare_Demo_Video.mp4) | The EdgeCare demo video (5:56, 1080p): the problem, the hardware, a live demo, the Lyzr agent, real-bearing results, the clamp-on sensor, safety, offline use and the Rupee Meter |
| [`tests/check.js`](tests/check.js) | Re-runs the recordings and checks every number in this README |
| [`tests/agent-scenarios.js`](tests/agent-scenarios.js) | 1,890 agent scenarios against 8 safety rules, and 45 spoken replies |
| [`tests/lyzr-live.js`](tests/lyzr-live.js) | Live check that the Lyzr agent invents no numbers and never mistakes a no for a yes |
| [`tools/features.py`](tools/features.py) | Turns the raw Paderborn recordings into the features the app uses |
| [`app/api/agent.js`](app/api/agent.js) | The only server code: passes a fixed request to the Lyzr agent, key kept on the server |
| [`LYZR_SETUP.md`](LYZR_SETUP.md) | How to connect the Lyzr agent in 10 minutes |

```text
app/
  index.html    the page
  styles.css    the floor, in navy and saffron-orange
  app.js        screens, keypad, speech, routes
  data.js       the three machines, shops, mechanics, catalog
  logic.js      sensor fusion, confidence, rupees, payback, nameplate match
  learn.js      learns each machine's normal from unlabelled running, then scores
  agent.js      the EdgeCare Agent: steps, choices, owner approval, repair check
  assist.js     Lyzr explanation, voice-reply understanding, WhatsApp/SMS links
  live.js       learns and scores the phone's motion sensor live
  live-ui.js    the live page
  recordings.js four real bearing recordings (features only)
  i18n.js       English, Hindi, Tamil, Telugu
  i18n-extra.js text for the agent and the replay page
  i18n-live.js  text for live mode, voice and messages
  api/agent.js  server function for the Lyzr agent (Vercel)
```

Payback, when you type your own numbers:

**months = kit cost / (downtime avoided each month − monthly fee)**

Try 4500, 10000, and 500. The app answers about **0.5 months**. Empty fields stay empty on purpose.
