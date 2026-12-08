
# MediSync — Demo-Level, Free-Only Update Plan

Repo: https://github.com/NAVNEEL-jpg/medisync
Live site: https://medisync-signal4.vercel.app
Date: 2026-12-08
Based on: MediSync-Full-Bug-Audit-2026-12-08.md in the same folder
Rule for this whole plan: **demo level only, ₹0 / $0 cost, no paid API, no paid service, no paid tier that turns into a bill.**

## 1. Verdict first

**Do not build the real product yet. Build a demo a judge can trust, using only free tools.**

That means three rules:

1. **If it cannot be free, do not fake it — label it.** Real SMS, WhatsApp Business API, 112 dispatch, Azure/OpenAI TTS and STT, and a real BLE link all cost money or need paid accounts. In a demo, replace each one with a free, honest equivalent (Section 3), and say on screen what it is.
2. **Fix honesty and loading before adding features.** A judge will press SOS, switch to Bengali, and open the 3D explorer. Those three moments decide the score. New dashboards do not.
3. **Everything below is ₹0.** Where a service has a free tier with a limit (Firebase Spark, Gemini free tier, Vercel Hobby), the limit is written next to it, and the demo works even when that service is off — local fallback first, cloud second.

Total cost of this plan: **₹0**. Total time: **about 3–4 days** for Priorities 1–6, about 1 week for Priorities 1–10.

---

## 2. Free-only technology stack (use only this)

### 2.1 Already in the repo — keep, all free / open source

- Next.js 16 + React 19 + TypeScript — open source, free
- Three.js + @react-three/fiber + @react-three/drei — open source, free
- Tailwind CSS 4 — open source, free
- Firebase Auth + Firestore — Firebase Spark plan, free tier (50,000 reads / 20,000 writes / 20,000 deletes per day, 1 GB storage). Demo stays well under this. If the quota is hit, the demo must still work from local data — see Priority 4.
- Vercel Hobby — free for a public demo site (100 GB bandwidth / month, 6,000 build minutes / month). Do not enable any paid Vercel add-on.
- GitHub (public repo) + GitHub Actions — free for public repos
- qrcode.react — already installed, open source, free. Use it for every QR code. Delete the api.qrserver.com hotlink.
- msedge-tts — free to use, but unofficial (no API key, no SLA, Microsoft can break it). Keep only as a fallback, never as the only voice. Browser speech is the primary voice.

### 2.2 New free tools to add

| Technology                                                               | What it is for                                                                             | Cost | Why it is free                                                                                                                                      |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web Speech API — SpeechSynthesis + SpeechRecognition (browser built-in) | TTS in English / Hindi / Bengali, and voice commands in Chrome/Edge                        | ₹0  | Built into the browser. No key, no server, no quota. Voices depend on the device — install the free Hindi/Bengali voices on the demo laptop first. |
| glTF-Transform (CLI)                                                     | Compress every GLB with Draco / meshopt, convert textures to WebP                          | ₹0  | Open-source CLI, runs locally. No service.                                                                                                          |
| Blender                                                                  | Decimate the 19 MB hero scan, clean the exploded-part GLBs                                 | ₹0  | Open-source 3D editor.                                                                                                                              |
| Vitest + React Testing Library                                           | Unit tests for auth, QR, parser, SOS state machine                                         | ₹0  | Open source.                                                                                                                                        |
| Playwright                                                               | End-to-end tests: load home, press SOS, switch language, open 3D, acknowledge              | ₹0  | Open source, runs in GitHub Actions.                                                                                                                |
| GitHub Actions                                                           | CI: install → lint → typecheck → test → build on every push                            | ₹0  | Free for public repos.                                                                                                                              |
| PlatformIO (VS Code extension)                                           | Build / flash / test the ESP32 firmware with pinned libraries                              | ₹0  | Open source. Arduino IDE is the free alternative.                                                                                                   |
| Whisper.cpp / faster-whisper (local, optional)                           | Offline speech-to-text in Hindi / Bengali, on the demo laptop only                         | ₹0  | Open-source models, run locally. No cloud key. Only if you want offline STT — not needed for judging day.                                          |
| Vosk (optional)                                                          | Small offline STT models for en/hi, runs in browser or on device                           | ₹0  | Open source, Apache-2.0.                                                                                                                            |
| Ollama + Gemma 3 / Qwen 2.5 (local, optional)                            | Local AI chat / symptom summary, no cloud key                                              | ₹0  | Open-weight models, run on the user's own laptop. Only for a local demo — do not ship it as a cloud feature.                                       |
| Open-Meteo API                                                           | Real weather / wind data if any demo panel needs it                                        | ₹0  | Free, no API key required.                                                                                                                          |
| BroadcastChannel API + localStorage + IndexedDB                          | Sync SOS / acknowledge between two browser tabs on the same machine, with zero server cost | ₹0  | Browser built-in. This is the free demo replacement for a real-time push service.                                                                   |
| SVG (hand-drawn)                                                         | ECG trace, vitals charts, location map card                                                | ₹0  | No chart library, no dependency, no bundle cost.                                                                                                    |
| Google Fonts — self-hosted (already done)                               | Fonts, no Google Fonts CDN call                                                            | ₹0  | Self-hosted files already in the repo.                                                                                                              |

### 2.3 Free tiers you may use — with their limits, and only as an extra, never as the only path

- **Gemini API free tier** — free, but rate-limited (roughly 100 requests/day on the free tier for the small models, exact limits change). Use it only for the optional AI health assistant, behind a clear "AI summary — not medical advice" label, with a rule-based local fallback when the key is missing or the quota is hit. Pin one model only, e.g. gemini-2.5-flash. Do not use it for SOS, fall detection, or anything safety-critical.
- **NewsAPI free tier** — free developer plan, limited requests/day, no commercial use. Use it only for the news wire, with the hard-coded sample headlines labelled "Sample headlines — offline" when it is off. Better for a demo: delete the live wire and keep only the labelled sample.
- **Firebase Spark** — see Section 2.1. Keep the demo working with local mock data if Firebase is unconfigured.

### 2.4 Do NOT use — paid, or fake-free

| Do not use                                             | Why                                                                     | Free demo replacement                                                                                                                                |
| ------------------------------------------------------ | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Twilio / MSG91 / any SMS gateway                       | Paid per message                                                        | In-browser alert: BroadcastChannel + sound + banner in a second tab, plus a `tel:` link the user taps to call. Label: "Demo alert — no SMS sent." |
| WhatsApp Business API / unofficial WhatsApp automation | Paid / against terms if unofficial                                      | A pre-filled `wa.me` link the caregiver taps, or a demo message card in the caregiver console. Never claim a WhatsApp message was sent.            |
| 112 / 108 auto-dispatch                                | No public API for this; dispatch needs the authorised emergency process | A `tel:112` button + a pre-written incident summary the user reads out. Label: "Manual call — not auto-dispatched."                               |
| Azure Speech / Google Cloud TTS / OpenAI TTS / STT     | Paid per character / per minute                                         | Web Speech API (browser) + msedge-tts as fallback only.                                                                                              |
| OpenAI API / paid Gemini tiers                         | Paid                                                                    | Gemini free tier (optional, capped) or local Ollama, or rule-based replies.                                                                          |
| MapTiler / Google Maps paid tiles                      | Paid after free quota                                                   | No map SDK. A stylised SVG "home → caregiver" card.                                                                                                 |
| Any paid chart / UI / 3D library                       | Paid                                                                    | SVG charts, Tailwind, Three.js.                                                                                                                      |
| Firebase Blaze (pay-as-you-go)                         | Can bill                                                                | Stay on Spark. Never enable Blaze for a demo.                                                                                                        |
| Vercel Pro / paid add-ons                              | Paid                                                                    | Vercel Hobby only.                                                                                                                                   |

---

## 3. Priority order — what to make / update, in order

Do them in this order. Do not skip ahead. Each priority lists the free technology, the exact change, and how a judge can prove it worked.

### Priority 1 — Honesty pass: stop claiming what is not built (2 hours, ₹0)

Free tech: code edits only. No new dependency.

1. Delete the fabricated clinical news in `src/lib/newsData.ts` and the hard-coded ticker in `src/components/ClientDashboard.tsx`. Replace with one line: "Sample advisories for demonstration only — not live news." Remove "Verified GOARN" and "100% Trust Index" badges.
2. Change every SOS confirmation from "Help alert sent" / `delivered: true` to "SOS logged in the demo dashboard. No SMS, WhatsApp message or 112 call was sent." Change the API status from `ALERT_SENT` to `ALERT_LOGGED_IN_APP`, and set caregiver `delivered: false`.
3. Fix the phantom caregiver: "Anita" → "Ananya Sharma", and only speak it after an acknowledgement actually happens.
4. Fix "Verified Cryptographic Medical Identity" → "Demo triage card — sample data, not verified."
5. Fix the headline stats: "153M Indians aged 60+ in 2022", source "UNFPA India Ageing Report 2023". Delete the unsourced 150,000 / 68% / 4.2x / 138M figures, or demote them to "internal design assumption, not a measured figure".
6. Replace every "live / real-time" with "simulated" where the value is simulated. Fix the performance claims ("< 1.2s", "under 8.4s", "1.1s latency", "SOS Response Time <5s", "30 Days Battery Life") — delete them or write "Target: not yet measured".
7. Fix the small copy errors in the same pass: competition year (pick 2026 or 2027 everywhere), roadmap dates (move to 2027 or mark "Not started"), "43 routes" → "37 routes (14 pages + 23 API routes)", LICENSE Apache-2.0 vs README MIT (pick one), one canonical vitals snapshot for Rajesh (HR 78, BP 138/86, SpO2 97, HbA1c 6.8%, O−), "Sunita Sharma" vs "Sunita Devi" (pick one), FHIR R4 (4.0.1) everywhere, "Non-conditional pacemakers" → "MR Unsafe pacemakers", "Anodized laser QR" → "Laser-etched QR", "indestructible card" → "Durable waterproof PVC card (printable demo card)".

Judge proof: press SOS, read the confirmation out loud. Google one news headline — there is nothing fake left to find.

### Priority 2 — 3D and loading: make the pendant actually appear (1 day, ₹0)

Free tech: glTF-Transform, Blender, Drei `useProgress`, browser Network tab.

1. Delete `public/models/carelink-emergency-pendant.glb` (19 MB). It is the same scan as `carelink-shell.bin` (6.5 MB, same 206,179 vertices / 1,030,314 indices). Reuse the cached shell scan for the hero and the pods. Saves 19.7 MB on first paint.
2. Compress all 11 GLBs with glTF-Transform: `gltf-transform optimize --compress draco --texture-compress webp`. Target: front / clear / back casings ≤ 20k verts each, total exploded parts ≤ ~8 MB. Add the Draco decoder via drei.
3. Add `Cache-Control: immutable` for `/models/*` and `/audio/*` in `next.config.ts`. No repeat download on revisit.
4. Preload the 3D only after first paint (or on hover of "Inspect Full 3D CAD"). Show real progress with `useProgress` — a % bar, not "Loading…" forever. Keep the SVG fallback visible until the mesh is ready.
5. Fix the parts-loaded bug: `onLoaded` must fire only when the last exploded part has loaded, not before any part loads. Until then the fallback must stay visible.
6. Set `frameloop="demand"` on the shared Canvas, mount the Canvas only when a 3D view is present, and move the explode slider value into a `useRef` so it does not re-render the whole 1,066-line explorer on every tick.
7. Remove `images: { unoptimized: true }` from `next.config.ts`. Replace the api.qrserver.com QR hotlink with the already-installed `qrcode.react`.
8. Delete dead weight, all free: `gsap` (zero imports), dead public images (`hero_medical_bg.jpg`, `emergency_wallet_card_ad.jpg`, unreferenced screenshots), and the 3.6 MB `.agents/` vendored skill data. Add Git LFS only if the models stay big after compression — better to compress first.

Judge proof: open the live site, open the Network tab, reload. The 3D mesh visibly appears, no failed `.glb`/`.bin`, no hanging "Loading 3D Pendant Mesh…" text. First paint no longer waits on 25.5 MB.

### Priority 3 — SOS that a second browser can actually see (half a day, ₹0)

Free tech: Firebase Firestore (Spark free tier) + BroadcastChannel API + Web Notification API + `tel:` links. No SMS gateway, no push service.

1. Add `GET /api/events` (authenticated, role-scoped), backed by Firestore as the source of truth. Make the caregiver dashboard and ER triage poll it every 5 seconds while an alert is active, or subscribe with a Firestore listener. A real event must be visible in a second browser.
2. Add BroadcastChannel as the free local fallback: when two tabs are open on the same machine (the standard judge-demo setup), an SOS in tab A appears instantly in tab B, with a sound + banner, even if Firebase is off. This costs nothing and needs no server.
3. Fix the event-ID mismatch: the server must accept the client's `clientEventId` (generate a UUID per press) and return it, or the client must adopt the server-returned `eventId`. One ID, both sides.
4. Fix the caregiver banner filter: show `ACTIVE`, `ALERT_SENT` / `ALERT_LOGGED_IN_APP`, `CONFIRMED` and `VERIFYING` — not only `ACTIVE`.
5. Add an honest demo delivery card next to every SOS: "Demo alert — shown in the caregiver console and ER triage in this browser. No SMS / WhatsApp / 112 sent. Tap to call 112" with a `tel:112` link. The tap-to-call is free (the user's phone plan, not the app) and it is the only honest "call" a demo can offer.
6. Add an offline outbox in localStorage: if the network is down, the SOS is saved, labelled "Offline — saved, will send when reconnected", and synced on reconnect. Reload must not lose it.

Judge proof: open the site in two browsers (or two tabs). Press SOS in one. Watch it appear in the other within seconds, with the DEMO banner and the tap-to-call button. That is the whole test — and it is free.

### Priority 4 — Simulation that stays coherent across pages (half a day, ₹0)

Free tech: React state + `setInterval` + SVG. No new dependency.

1. Default scenario to `normal-day`, not `manual-sos`. The site must open calm.
2. Make the scripted caregiver acknowledge work: when the demo sets `manual-sos` or `suspected-fall`, create a real `ACTIVE` event first (same code path as `triggerSos`). Make a missing click target show a visible failure, not a silent `false`.
3. Build the real 10-second fall countdown: a visible ring + ticking number + "I'm OK / Cancel" button. Fall → `VERIFYING` → 10 s → escalate, or cancel → "confirmed safe". Wire `CANCEL_FALL_COUNTDOWN` — today it has no caller.
4. Add a "Live CareLink alerts" strip to ER triage and the patient vault, reading the same events + scenario from `TelemetryContext`. If the strip is not built, remove the claim that ER syncs.
5. Make vitals tick: one 1-second interval in `TelemetryContext` that jitters bpm ±2 / SpO2 ±1 around the scenario baseline and appends a telemetry row every ~5 s. Draw the ECG trace as an SVG polyline (~30 lines, no chart library).
6. Fix the wrong-patient bug: either remove the caregiver patient switcher (single-patient demo, labelled so) or filter telemetry/events by the selected patient and show "no device linked for this patient" when there is none. Never show one patient's name next to another patient's event.
7. Make the simulation acknowledge real: record actor + timestamp ("Acknowledged by Ananya Sharma · 14:32") and write it to the event timeline.
8. Add a 60-second judge mode to the autonomous demo (the script in Section 5). The current 7.5-minute tour cannot be the judging demo.
9. One canonical location for Rajesh (pick one: Noida `28.5355, 77.391` or Jaipur `26.9124, 75.7873`) used everywhere, shown as an SVG "home → caregiver" card. No map SDK.

Judge proof: run the fall path end to end — fall → countdown → "I'm OK" in Bengali → "confirmed safe" — then SOS → all three panes (Patient / Caregiver / Doctor) update from the same event.

### Priority 5 — Voice and language, done with free browser tools only (1 day, ₹0)

Free tech: Web Speech API (SpeechSynthesis + SpeechRecognition), `navigator.language`, native Hindi/Bengali voices already on the device. No Azure, no OpenAI, no paid TTS.

1. One language state. Delete the tour-local `voiceLang`. Change `speak(text, lang)` so it speaks the language of the *text*, not the global preference. This fixes Bengali being read by the English voice.
2. Fix the browser fallback: use `getVoices()` + a per-language picker in `speakQuick`. If no Bengali/Hindi voice exists on the device, show "Bengali voice not installed on this device — install it in system settings" instead of speaking with the wrong voice. Install the free Hindi/Bengali voices on the demo laptop before judging day (Windows Settings → Speech / Language, macOS System Settings → Accessibility → Spoken Content).
3. Add `navigator.language` detection on first visit (`bn` → Bengali, `hi` → Hindi, else English) and set `document.documentElement.lang` when the language changes, so screen readers pronounce Hindi/Bengali correctly.
4. Make STT language-aware: carry a `language` field from the voice modal into the browser recogniser (`rec.lang = 'hi-IN' / 'bn-IN' / 'en-IN'`) and into the local Whisper path if you add it. Add Devanagari + Bengali-script keywords to the voice-command parser (`বাঁচাও`, `সাহায্য`, `পড়ে গেছি`, `मदद`, `बचाओ`, `गिर गया`) so a Bengali/Hindi speaker in distress is not filed as a vault note. Fix the parser misroute: specific rules (QR, ER triage, language) before generic SOS, drop bare `/\bemergency\b/i`, add a negation guard ("do not trigger SOS" must not trigger SOS).
5. Fix the translations: one glossary (SOS, alert, acknowledge, clinic/hospital/doctor, drug names stay in English where needed), same facts in all three languages — same drug + dose (Metformin 1000 mg ER twice daily, matching the record), same recipients, "(Demo Mode)" in Hindi and Bengali too, one digit convention (Latin digits for phone numbers and countdowns). Extend the 27-key dictionary to the tour stage titles, nav and console chrome, or relabel the control honestly as "Voice language".
6. One speech rate for elderly listeners: a single `SPEECH_RATE` constant, 0.88, used by every TTS path (Edge `'-12%'` ≈ 0.88, browser fallback 0.88).
7. Keep `msedge-tts` only as a fallback. Add same-language fallbacks for Hindi/Bengali, and show the real voice used in the UI when it changes. If the network is off, the browser voice is the fallback — the demo still speaks.
8. Optional, free, only if you want it: offline STT with Whisper.cpp / faster-whisper on the demo laptop, or Vosk in the browser. Do not add this before Priorities 1–5 — the browser recogniser is enough for the demo.

Judge proof: switch the tour to বাংলা, press "Speak this prompt aloud", and hear a Bengali voice — not an English voice reading Bengali text. Say "বাঁচাও" into the mic and watch it route to SOS, not to the vault.

### Priority 6 — Demo-safe security: lock the public demo, don't build real auth (half a day, ₹0)

Free tech: Firebase Auth (Spark), Firebase custom claims (free, via a Cloud Function on Spark or the Admin SDK in an API route), code edits. No paid auth service.

1. Remove auto-login and the demo-login buttons from the public deployment. Require a real sign-in. Keep a clearly labelled "Demo login" only behind an explicit `DEMO_MODE` flag that is off in production.
2. Delete plaintext passwords from localStorage, delete the exported demo passwords, and wipe the `medisync_registered_accounts` key. Never store a password client-side.
3. Fail closed: if the Firebase Admin SDK or the device/QR peppers are unconfigured, return 401 — never fall back to trusting `x-medisync-uid` / `x-medisync-role` headers. Never ship a default pepper in the repo.
4. Move roles to Firebase custom claims (set server-side only). Firestore rules must read the role from the token, never from a user-writable document.
5. Require auth + ownership on patient lookup/update and `/api/devices/status`. Delete the QR legacy-token branch and add token expiry (e.g. 15 minutes for break-glass, 24 hours max for a printed badge).
6. Gate the emergency page on a server-verified token. Unknown ID → "record not found / cannot verify", never a synthesised patient.
7. Mask Aadhaar everywhere in the demo (show only last 4 digits), keep the mock patients server-side / behind auth, and label every record "synthetic demo data".

Judge proof: open `/admin/devices` in a fresh browser with no login. It must ask for sign-in, not log you in as ADMIN.

### Priority 7 — Accessibility and mobile (half a day, ₹0)

Free tech: HTML + CSS + keyboard handling. No new dependency.

1. Skip link + `<main>` landmark. Coral-on-white contrast: darken text-bearing coral to `#b84234` (3.4:1 today, below the 4.5:1 AA bar).
2. Touch targets to 44px minimum on every interactive control. Body text floor 12px, vital labels 12px (today 10px). Make the font-size control actually work by converting body text to `rem`.
3. Modals and mobile menu: Escape to close, focus trap, backdrop-click close, focus return, `aria-expanded` on the menu.
4. Marquee: visible pause button, `aria-hidden` on the duplicated headlines, remove the fake `cursor-pointer`, static list under reduced motion.
5. Tour: 8–10 s auto-advance, stop (don't loop) at the last stage, pause on hover/focus, keyboard Next must match the button destination.
6. Selected state: `aria-pressed` + a visible check/icon on the hero mode buttons and simulation scenario buttons, not colour alone.
7. Header at ~1060px and on mobile: hide "Dossier" and the AAA label below `lg`, collapse the cluster into the hamburger, hide the workspace bar below `md` (it duplicates the hamburger links). Fix the 360px hero (40px H1, single-column persona strip, ~300px 3D card).

Judge proof: tab through the whole page with the keyboard only, and open the site on a phone. Nothing is clipped, nothing is unreachable, nothing is 10px.

### Priority 8 — Tests and CI, so nothing regresses (half a day, ₹0)

Free tech: Vitest + React Testing Library + Playwright + GitHub Actions + TypeScript. All open source, all free for a public repo.

1. Add `"test": "vitest run"`, `"typecheck": "tsc --noEmit"`, and fix `"lint": "eslint"` → `"lint": "eslint ."`. Add `.github/workflows/ci.yml`: install → lint → typecheck → test → build on every push and pull request.
2. First tests (minimum, highest value): device auth (401 / 403 / scope denied), QR mint/verify (legacy token rejected, expired token rejected), voice-command parser (the 5 sample commands, including "Open my emergency QR badge right now" → QR, not SOS, and "do not trigger SOS" → no SOS), SOS state machine (press → logged → acknowledged → resolved, no skipped states).
3. Playwright smoke tests: home loads, SOS pressed in tab A appears in tab B, language switch changes the voice prompt, 3D explorer loads, acknowledge turns green.
4. Fix the route count in README to 37, add `vercel.json` (framework, build command, immutable cache headers for `/models/*` and `/audio/*`), `.nvmrc` (Node 22), Dependabot, CODEOWNERS for `deviceAuth.ts`, `firestore.rules` and `firmware/`.

Judge proof: the CI badge on the repo is green, and `npm run build` passes on a clean checkout.

### Priority 9 — Firmware, only if the hardware is shown (1 day, ₹0 — hardware cost excluded)

Free tech: PlatformIO + Arduino core for ESP32 + full ISRG Root X1 certificate (free, public). Do not show the hardware at all if this priority is not done — present the pendant as a 3D concept model instead.

1. Add a PlatformIO config with pinned library/board versions. Paste the full, verified ISRG Root X1 PEM (the current one is truncated to ~640 chars and every TLS call fails). Test one real `POST /api/devices/heartbeat` from the board and log the HTTP code.
2. Real SpO2 or no SpO2: implement the ratio-of-ratios calculation from red + IR, with calibration. Until then send `spO2: null` and show `--` on the OLED, not `98`. Never transmit the `74` / `98` defaults when the sensor is absent or the signal is poor — send `null` + `qualityStatus: "poor_signal"` / `"sensor_fault"`.
3. Real fall detector: fixed 50 Hz IMU sampling, free-fall (`totalG < 0.45` for ≥ 100 ms) → impact (`> 2.45 g`) → sustained immobility (gyro near zero for the full 2 s window) → 10 s cancel countdown. Validate with real drop / sit / walk / lie-down trials before claiming any sensitivity.
4. Networking off the sensor path: HTTP timeout 5 s, check the SOS flag and fall state before any network call, cap flush work per loop (max 2 sends), batch telemetry. Persist the SOS queue to NVS / LittleFS (not RAM only) so a reboot does not lose a buffered SOS.
5. "SOS SENDING…" then "SOS SENT ✓" only on HTTP 200, or "SOS SAVED — WILL RETRY" on failure. Wi-Fi reconnect with back-off. One pinout everywhere (SOS button and buzzer: firmware and docs must agree, and neither on a strapping pin). Watchdog (10 s), `firmwareVersion` in the heartbeat, OTA before any deployment beyond one prototype. Calibrated, averaged battery reading.
6. Remove the BLE claim from docs and the pitch. There is no BLE on either side. The honest architecture is ESP32 → Wi-Fi → Next.js API → Firestore → dashboard. If BLE is wanted later, it is a separate build — not a line of prose.

Judge proof: one flash-and-log test — heartbeat 200, SOS 200, one real fall trial logged — before the hardware is shown to anyone.

### Priority 10 — Judge mode + polish (half a day, ₹0)

Free tech: code edits + SVG. No new dependency.

1. Add the 60-second judge mode (Section 5) as a button: "60-second tour". It runs exactly the 8 steps in Section 5, in order, with the DEMO disclaimer spoken at the start.
2. Add "Try it in Bengali" as one tap: sets language to Bengali, plays the Ask prompt, runs the fall simulation.
3. Add a designed WebGL fallback: if the GLBs fail, show the schematic + "3D unavailable on this device — explorer shown in 2D" + a retry button. Never leave a hanging "Loading…".
4. Fix the small things in the same pass: `selectedId` default `'front_shell'` on the `wearable` stage (today it describes the ESP32 while the user sees the shell), "Stage 1 of 08" → "Stage 1 of 8", "Lazy-Loaded 10-Part CAD Breakdown" → "11 parts · 10 GLBs", a `'warn'` pendant mode (amber pulse, no fall pose) for Elevated HR / Low SpO2, click ripple that actually animates and clears, `crypto.randomUUID()` instead of `Date.now()` IDs, one canonical key for the patient record in localStorage.
5. Docs clean-up, all free: one license (Apache-2.0 or MIT — pick one, fix README + `package.json`), one architecture doc as the source of truth, roadmap dates moved to 2027 or marked "Not started", the orphan `https://carelink-azure.vercel.app` link documented or deleted, `AGENTS.md` / `CLAUDE.md` written with real project instructions (stack, where the 23 APIs live, honesty rules) or deleted.

Judge proof: rehearse the 60-second script twice, out loud, on the demo laptop + a phone, with the DEMO disclaimer in it.

---

## 4. What NOT to build at demo level (even though the audit lists them)

These are real-product features. Building them now costs money, time, or both, and none of them wins a judging round.

- Real SMS / WhatsApp / 112 dispatch — paid, needs contracts and consent infrastructure. Use Priority 3 instead.
- Real BLE link to a phone app — needs an Android app, BLE firmware, and testing on real phones. The Wi-Fi path already exists; BLE is a separate project.
- ABDM / FHIR production integration — needs sandbox onboarding and a compliance review. Soften the claim to "FHIR R4-shaped demo records" until then.
- Baseline learning from 7 days of readings, clinician-set thresholds, signal-quality gating in production — needs real sensor data over time. Prototype the *design* in the simulation; do not claim it is implemented.
- Offline kiosk / ASHA mode with later sync — needs the durable queue first (firmware NVS + web outbox). Build the queue, then the mode.
- A second 3D library, a game engine, a rewrite, a paid chart library, a paid map SDK, `@react-three/postprocessing` (bloom/SSAO), a second Canvas, a second `<Environment>` preset — none of these fix loading, honesty, or coherence. They add bundle weight.
- More dashboards, more roles, more demo audio packs. There are already ~5 dashboard-like surfaces and 76 MP3s. Coherence, not coverage.

---

## 5. The 60-second judge script (free, works today after Priorities 1–4)

All of this works in-browser, with no backend beyond the demo. Narrate the DEMO label each time.

- **0–10 s — Hero:** "Care within reach." Point at the pendant, then point at the disclaimer yourself: "prototype, simulated telemetry, not a medical device."
- **10–25 s — 3D explorer:** Wearable → Device → Inside. Explode the parts, click the ESP32 / MAX30102 / MPU6050 / SOS hotspots. If the mesh does not resolve on the day, say so and use the schematic: "the 3D mesh is still loading on this network — here is the schematic view."
- **25–40 s — Simulation fall path:** "Simulate a fall" → 10-second countdown (real, after Priority 4) → press "আমি ঠিক আছি / I'm OK" in Bengali → "confirmed safe". Then press SOS → Patient / Caregiver / Doctor panes update from the same event. Say aloud: "Sample data only — no message, call, or record is sent."
- **40–55 s — Voice + workflow:** in "Care in Practice", switch a stage to বাংলা / हिन्दी and play the TTS prompt. Click through Monitor → Check → Recheck → Ask → Notify → Escalate → Acknowledge → Record, framing each as "the proposed flow, shown here as text + simulation".
- **55–60 s — Honest close:** "The messaging, the cross-browser alert delivery and the validated firmware are the next build — one free vertical slice — and the roadmap on the page says exactly that."

**Do not attempt live in front of a judge:** speaking to the assistant in Bengali/Hindi before Priority 5 (STT is English-only today), showing an SMS/WhatsApp arriving (no provider), calling 112, showing a real sensor reading (SpO2 is hard-coded `98` in the firmware today), showing a saved health record as a real record, or showing a "verified" identity. None of these exist. If a judge asks for one, the winning answer is: "Not built yet — that is the next slice, and here is exactly what it is."

---

## 6. Day-by-day plan (₹0, about 1 week)

| Day             | Do                                                                 | Done when                                                                                                                            |
| --------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Day 1 morning   | Priority 1 — honesty pass                                         | No fabricated news, stats, or "Alert sent" left anywhere. `grep -r "GOARN\|100% Trust\|delivered: true" src/` returns nothing false. |
| Day 1 afternoon | Priority 2 — 3D + loading                                         | Hero GLB deleted, GLBs compressed, progress bar works, mesh visibly resolves on the live URL.                                        |
| Day 2 morning   | Priority 3 — SOS across browsers                                  | SOS in tab A appears in tab B with the DEMO banner + tap-to-call.                                                                    |
| Day 2 afternoon | Priority 4 — simulation coherence                                 | Default is calm, fall countdown is real, vitals tick, ER strip shows the same event.                                                 |
| Day 3           | Priority 5 — voice + language                                     | Bengali is spoken by a Bengali voice; "বাঁচাও" routes to SOS; `navigator.language` works.                                    |
| Day 4 morning   | Priority 6 + 7 — demo-safe security + accessibility               | Fresh browser asks for sign-in at `/admin/devices`; keyboard-only walkthrough passes; header clean at 1060px and on a phone.       |
| Day 4 afternoon | Priority 8 — tests + CI                                           | CI green, route count fixed to 37, LICENSE matches README.                                                                           |
| Day 5           | Priority 9 (only if hardware is shown) + Priority 10 — judge mode | One flash-and-log test passed, or hardware removed from the pitch. 60-second script rehearsed twice.                                 |

---

## 7. Launch checklist (the demo can be shown when every box is ticked)

- [ ] Deployed on a public URL, loads in < 5 s on the demo laptop on a phone hotspot; 3D mesh visibly resolves (Network tab: no failed `.glb`/`.bin`, no hanging "Loading…")
- [ ] SOS pressed in browser A is visible in browser B within seconds, with an honest DEMO banner
- [ ] Fall simulation runs a real 10 s countdown with a visible ring and a working "I'm OK" cancel
- [ ] Bengali and Hindi voices installed on the demo machine; TTS tested in all three languages; the tour voice speaks the language of the text
- [ ] No hard-coded "live" number without a SAMPLE/DEMO label; no future-tense feature written in present tense; no fabricated news, stats or identities anywhere
- [ ] No auto-login; no plaintext passwords in localStorage; patient lookup/update require auth
- [ ] CI green (lint + typecheck + build); README route count is 37; LICENSE matches README
- [ ] 60-second judge script rehearsed twice, out loud, with the DEMO disclaimer in it
- [ ] Total spend on tools and services for this plan: ₹0 — no paid API key, no paid tier, no Blaze, no Pro plan enabled

---

## Appendix — Sources (plain URLs, in sections)

Free tools used in this plan:

- https://github.com/donmccurdy/glTF-Transform
- https://www.blender.org/
- https://threejs.org/
- https://r3f.docs.pmnd.rs/
- https://nextjs.org/docs
- https://firebase.google.com/docs
- https://vercel.com/docs
- https://docs.github.com/en/actions
- https://vitest.dev/
- https://playwright.dev/
- https://platformio.org/
- https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API
- https://developer.mozilla.org/en-US/docs/Web/API/BroadcastChannel
- https://github.com/ggerganov/whisper.cpp
- https://ollama.com/
- https://open-meteo.com/

Repo and deployment:

- https://github.com/NAVNEEL-jpg/medisync
- https://medisync-signal4.vercel.app
- https://github.com/Saptarshi-Adhikari/carelink
