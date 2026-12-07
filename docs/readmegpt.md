# MediSync CareLink — Master Architecture & End-to-End Structured Workflow Reference

> **Status:** Current up to latest commit **`56148c3`** (`feat: replace Kokoro-82M with zero-lag Edge Neural TTS S/A/B-tier voice directory`) on branch **`main`**  
> **Repository:** `https://github.com/NAVNEEL-jpg/medisync`  
> **Authors:** **Navneel Dutta** *(Health Vault, Backend APIs, Section 30 Security & Clinical Portals)* & **Saptarshi Adhikari** *(3D Hardware CAD Visualization, Pendant Stages & Embedded Concept)*  
> **Runtime Stack:** `Next.js 16.3.5` (App Router + Webpack) · `React 19.2.8` · `Three.js 0.187.0` (`@react-three/fiber` + `@react-three/drei`) · `Firebase 12.19.0` + `firebase-admin 14.5.1` · `@google/genai 2.23.0` · `msedge-tts 2.1.1` · `Tailwind CSS v4`

---

## 1. Chronological Evolution: First Commit to Latest (`943770c` → `56148c3`)

Every subsystem in MediSync CareLink was built incrementally in cleanly layered commits:

| Phase | Commit(s) | Milestone Summary | Key Modules Added / Transformed |
| :--- | :--- | :--- | :--- |
| **1. Core Medical Vault & Live Surveillance** | `943770c` | Initial MediSync Emergency Medical Database with Firebase Auth, Citizen Vitals, AI Triage, and NewsAPI Health Wire. | `src/lib/firebase.ts`, `src/lib/gemini.ts`, `src/app/api/news/live/route.ts`, `src/components/GlobalMedicalNews.tsx` |
| **2. Citizen Vault & Dynamic QR Snapshot** | `d2cbaf2` | Citizen health vault, Aadhaar/ABDM identity binding, Patient QR rendering, and emergency snapshot view. | `src/components/ClientDashboard.tsx`, `src/components/PatientQRCode.tsx`, `src/components/EmergencyPatientView.tsx` |
| **3. Hospital Trauma & Audit Node** | `3f0557c` | ER Trauma Center terminal (`Dr. Vivek Mehra`), patient enrollment modal, camera/upload QR scanner, and audit logs. | `src/components/HospitalDashboard.tsx`, `src/components/HospitalQrScannerModal.tsx`, `src/components/HospitalEnrollPatientModal.tsx` |
| **4. Documentation & Auth Hardening** | `b61ec2b`, `97c6012`, `efdff97` | Production architecture docs, mandatory onboarding allergy validation, streamlined email/password + persona sign-in/sign-up auto-switch, strict unauthenticated blocking. | `ARCHITECTURE.md`, `src/components/FrontAuthPage.tsx`, `src/context/AuthContext.tsx` |
| **5. CareLink Transformation & Botanical Redesign** | `01e71fa`, `ba86201`, `c8969ff` | Unified MediSync vault with wearable hardware narrative into **CareLink Botanical** palette (`#f5f7f4` paper, `#17383a` deep teal, `#df6657` coral alert), Golden Hour blind spots, and Biosurveillance Radar modal. | `src/app/globals.css`, `src/lib/carelinkData.ts`, `src/components/DesignForBharatModal.tsx`, `src/components/LiveNewsMarquee.tsx` |
| **6. 3D Hardware CAD, Firmware & Section 30 Auth** | `53a1da1` | Integrated 11 CAD `.glb` models via single-context `<Canvas>`, ESP32 C++ firmware, HMAC-SHA256 `clk_...` per-device tokens, rotated/revoked QR hashes, and Admin Registry. | `src/components/three/PendantExplorer3D.tsx`, `firmware/esp32_carelink_main.ino`, `src/lib/deviceAuth.ts`, `src/components/AdminDeviceManager.tsx`, `firestore.rules` |
| **7. Multi-Page Split & Subdomain Proxy** | `097b735`, `112cc71` | Refactored monolithic views into 14 dedicated App Router routes + 10 subdomain rewrites via Next.js 16 `src/proxy.ts` while preserving a persistent shell & shared WebGL `<Canvas>`. | `src/proxy.ts`, `src/components/layout/PersistentShell.tsx`, `/hardware`, `/architecture`, `/care-in-practice/[stage]`, `/vault`, `/caregiver`, `/er-triage`, `/asha`, `/admin/devices`, `/emergency/[id]` |
| **8. Autonomous Tour, Dual Voice & Svarah ASR** | `92f2c0c`, `c83901c`, `fd538fc`, `46443e5` | Added `"Automate"` virtual cursor, 38-step sub-8-minute hardware/API tour, separated **TTS demo narration** from **Patient ASR (`AI4Bharat/Svarah` + `openai/whisper`)**, and split clean subtitles from phonetic creator names (`Naw-bho-neel Dawt-to`, `Shawp-tor-shee O-dhee-ka-ree`). | `src/lib/demoScript.ts`, `src/context/AutonomousDemoContext.tsx`, `src/components/EmergencyVoiceCommandModal.tsx`, `asr-offline-module/*` |
| **9. Zero-Lag Edge Neural TTS Upgrade (Current)** | **`56148c3`** | Replaced heavy browser `kokoro-js`/ONNX WASM with **`msedge-tts@2.1.1`**, pre-generated all 38 `studio-duo` MP3s (`2.79 MB` total), configured `serverExternalPackages: ["msedge-tts", "isomorphic-ws", "ws"]`, and added a ranked **S/A/B-Tier** voice directory in an ultra-slim (`<= 56px`) bottom dock. | `public/audio/demo/studio-duo/*.mp3`, `src/app/api/tts/narrate/route.ts`, `src/lib/demoVoiceEngine.ts`, `src/components/DemoDirectorOverlay.tsx`, `next.config.ts` |

---

## 2. Total End-to-End Structured System Workflow (First → Last)

```text
[Stage 0] Boot, Proxy Subdomain Rewrite & Persistent Single-Canvas Providers (src/proxy.ts + layout.tsx)
   │
   ▼
[Stage 1] Landing Overview, Golden Hour Problem & Live Medical Wire (/, /api/news/live)
   │
   ▼
[Stage 2] Hardware Engineering, 3D Exploded CAD & ESP32 Firmware (/hardware, firmware/esp32_carelink_main.ino)
   │
   ▼
[Stage 3] Section 30 Admin Device Provisioning, CSPRNG Tokens & Audit Logs (/admin/devices, src/lib/deviceAuth.ts)
   │
   ▼
[Stage 4] Direct ESP32-to-Cloud Bidirectional REST Loop, Fall Countdown & SOS Lifecycle (/api/devices/*)
   │
   ▼
[Stage 5] Multi-Persona Clinical Portals, Assistive Mode & Gemini Clinical AI (/vault, /simulation, /caregiver, /api/gemini/*)
   │
   ▼
[Stage 6] ASHA Offline Rural Kiosk, Zero-Battery CSPRNG QR & ER Break-Glass Triage (/asha, /emergency/[id], /er-triage)
   │
   ▼
[Stage 7] Dual Voice Engine: Zero-Lag Edge Neural "Automate" Director (TTS) vs. Svarah-Whisper Emergency Commands (ASR)
```

### Stage 0 — Request Routing, Persistent Shell & WebGL Stage
1. **Next.js 16 Subdomain Proxy (`src/proxy.ts`):** Intercepts incoming page requests, extracts hostname subdomains (e.g., `hardware.`, `arch.`, `tour.`, `live.`, `vault.`, `caregiver.`, `er.`, `asha.`, `admin.`, `qr.`), and rewrites transparently to the corresponding App Router path while passing `/api/*`, `/_next/*`, `/models/*`, and static assets directly through.
2. **Root Provider Tree (`src/app/layout.tsx`):** Wraps every page cleanly inside:
   - `AuthProvider` (Firebase Auth + 5 instant demo personas)
   - `AssistiveProvider` (WCAG AAA high-contrast mode, text scaling, `En` / `Hi` / `Bn` translation preferences)
   - `TelemetryProvider` (unified simulated + `LIVE_HARDWARE` SSE/poll device stream)
   - `CareLinkThreeProvider` (single persistent WebGL `<Canvas>` shared via `@react-three/drei` `<View>` across hero, hardware, and simulation panes to prevent WebGL context loss)
   - `AutonomousDemoProvider` + `DemoDirectorOverlay` (persistent cross-route `"Automate"` cursor & Edge Neural audio controller)
3. **Typography & Palette (`src/app/globals.css`):** `Instrument Serif`, `DM Sans`, `Noto Sans Devanagari`, `Noto Sans Bengali` paired with the CareLink Botanical tokens (`#f5f7f4`, `#17383a`, `#366f68`, `#df6657`).

---

### Stage 1 — Public Discovery, Golden Hour Stats & Live Biosurveillance (`/`)
1. **Hero Interactive Twin:** Renders `HeroPendantView.tsx` on the persistent WebGL canvas with interactive **`Standby`**, **`SOS`**, and **`Fall`** state toggles cleanly paired beside hardware specs (`Direct ESP32 Wi-Fi · 3.7V 320mAh Li-Po`).
2. **Golden Hour Problem (`NEED_STATS` in `src/lib/carelinkData.ts`):** Highlights `153M` seniors by 2026, `1 in 3` annual falls, `68%` ER arrivals lacking medication history, and `4.2x` rural specialist shortfall.
3. **Live Medical Wire & Biosurveillance Radar (`GlobalMedicalNews.tsx` + `GET /api/news/live`):** Fetches live epidemiological alerts via optional `NEWS_API_KEY` (with strict medical keyword allowlist/exclusions and Gemini categorization when configured) and falls back cleanly to curated outbreak advisories (`CLINICAL_DISPATCHES` in `src/lib/newsData.ts`).

---

### Stage 2 — Physical Hardware, 10-Part Exploded 3D CAD & Firmware (`/hardware`)
1. **3-Stage 3D Workbench (`PendantExplorer3D.tsx`):**
   - **Tab 1 (`1. Wearable Lanyard`):** Loads `/models/carelink-emergency-pendant.glb` worn assembly with camera presets (`Front`, `Side`, `Back`, `Top`).
   - **Tab 2 (`2. Inspect Exterior`):** Interactive spatial hotspots inspecting Front Shell strap anchor, `0.96"` OLED viewport, `SOS Button`, and `85dB Buzzer`.
   - **Tab 3 (`3. Exploded Parts (10 CAD GLBs)`):** Lazy-loads all 10 individual CAD subassemblies (`casing_front_white.glb`, `casing_clear.glb`, `oled_display.glb`, `CareLink_SOS_Button.glb`, `CareLink_ESP32_MAX30102_Assembly.glb`, `CareLink_MPU6050_Breakout.glb`, `CareLink_Buzzer.glb`, `CareLink_LiPo_Battery_3V7_320mAh.glb`, `usb_c_board.glb`, `casing_back_white.glb`) only when clicked (~22 MB saved on initial load).
2. **ESP32 Pinout & Firmware (`firmware/esp32_carelink_main.ino`):**
   - `GPIO 21` (`SDA`) / `GPIO 22` (`SCL`) shared I2C bus → `SSD1306` OLED (`0x3C`), `MAX30102` Optical PPG (`0x57`), `MPU6050` 6-Axis IMU (`0x68`)
   - `GPIO 25` active-LOW tactile SOS button (`250ms` debounce + fall cancellation press)
   - `GPIO 26` non-blocking `85dB` piezo buzzer PWM driver
   - `GPIO 34` ADC divider monitoring `3.7V 320mAh Li-Po` recharged via USB-C charge controller (`TP4056`)

---

### Stage 3 — Section 30 Device Provisioning & Cryptographic Security (`/admin/devices`)
1. **Admin RBAC Registration (`POST /api/devices/register`):** Operator signed in as `ADMIN` (`Vikram Nair`) binds a device ID (e.g., `CARELINK-ESP32-001`) to a patient (`MS1024`).
2. **One-Time CSPRNG Secret (`src/lib/deviceAuth.ts`):** Server generates `clk_` + 24 random bytes (`crypto.randomBytes`), shows the plaintext Bearer credential **once** for flashing into git-ignored `firmware/carelink_provisioning.h`, and persists **only** its `HMAC-SHA256` hash (`DEVICE_TOKEN_PEPPER`) inside server-only Firestore `deviceCredentials`.
3. **Rotation, Revocation & Audit Logging:**
   - **Rotate (`POST /api/devices/credentials/rotate`):** Issues a new `clk_...` secret and invalidates the old credential hash immediately.
   - **Revoke (`POST /api/devices/credentials/revoke`):** Marks hardware `REVOKED` so future device HTTP requests fail with `403`.
   - **Strict Guard (`authenticateDeviceBearer`):** Missing/malformed Bearer header → `401 Unauthorized`; device/patient spoofing → `403 SCOPE_DENIED` logged immutably to `deviceAuthLogs`.

---

### Stage 4 — Direct ESP32-to-Cloud Bidirectional Workflow & Fall/SOS State Machine
The wearable connects **directly over Wi-Fi HTTPS** (no companion smartphone required; BLE remains optional):

```text
[ESP32-WROOM-32D Pendant]
   ├── Every interval ──▶ POST /api/devices/telemetry   (HR, SpO2, qualityStatus, motionMagnitude, battery, LIVE_HARDWARE)
   ├── Periodic sync  ──▶ POST /api/devices/heartbeat   (RSSI, offline queue depth ──▶ returns configVersion & pendingCommands)
   ├── Config fetch   ──▶ GET  /api/devices/config      (Zero-PHI thresholds: fallThresholdG=2.45, immobilityMs=2000)
   ├── Locate ping    ──▶ GET  /api/devices/commands    ──▶ buzzer/action ──▶ POST /api/devices/commands/acknowledge
   └── Offline buffer ──▶ Stores up to 16 events & 24 telemetry samples locally ──▶ replayed with idempotent clientEventId
```

- **Fall Verification vs. Manual SOS:**
  - `MPU6050` free-fall (`<0.45g`) + impact spike (`>2.45g`) enters a **10-second cancellable local verification window** (`DETECTED -> VERIFYING`); pressing the button cancels false drops cleanly.
  - Uncancelled falls or pressing `GPIO 25` SOS immediately sound the `85dB` buzzer, display `EMERGENCY SOS BEACON` on the OLED, and dispatch `POST /api/devices/events`.
- **Server Event Lifecycle (`POST /api/events/[eventId]/acknowledge`):** Progresses deterministically across `DETECTED -> VERIFYING -> CONFIRMED -> ALERT_SENT -> ACKNOWLEDGED -> RESPONDER_ASSIGNED -> RESOLVED` with a 30-second duplicate suppression window.

---

### Stage 5 — Multi-Persona Workspaces, Accessibility & Gemini Clinical AI
Pre-configured Judge Evaluation Personas in `AuthContext`:
- **Patient (`Rajesh Kumar Sharma`, `PATIENT`) → `/vault`:** Manages vitals (`BP`, `HR`, `SpO2`, `Glucose`), prescriptions, surgical implants, allergies, Assistive Mode (**WCAG AAA high-contrast**, font scaling, **English / Hindi / Bengali** Web Speech prompts), Gemini AI Clinical Chat (`/api/gemini/chat`), Medical Record Analyzer (`/api/gemini/analyze`), and CareLink pairing.
- **Caregiver (`Ananya Sharma`, `CAREGIVER`) → `/caregiver`:** Consent-scoped feed displaying live/simulated telemetry (`SIMULATED` vs `LIVE_HARDWARE` clearly badged), active SOS/Fall alert banners, one-tap acknowledgement, and emergency dial context.
- **Simulation Console (`*`) → `/simulation`:** Tri-pane live sandbox aligning simulated/live `HardwarePodView`, raw JSON payload inspector, and responder alert panel.
- **Gemini Multi-Model Fallback (`src/lib/gemini.ts`):** Attempts `gemini-3.7-flash` → `gemini-3.5-flash-lite` → `gemini-3.8-flash` → `gemini-3.5-flash` server-side across `/api/gemini/chat`, `/api/gemini/analyze`, and `/api/gemini/interactions`.

---

### Stage 6 — ASHA Rural Kiosk, Zero-Battery QR & ER Break-Glass Triage
1. **ASHA Offline Kiosk (`Sunita Sharma`, `CAMP_WORKER`) → `/asha`:** Captures field blood pressure, allergies, and citizen enrollments even without 4G via `OfflineSyncManager.tsx` (IndexedDB/localStorage queue with JSON export) and generates printable laminated QR cards.
2. **Revocable Zero-Battery QR (`POST/GET /api/qr` → `/emergency/[id]`):**
   - QR encodes only a route pointer `/emergency/{patientId}?token={qr_...}` — **zero plaintext PHI inside the QR string**.
   - Rotating a QR token hashes the new `qr_...` token via `HMAC-SHA256` (`QR_TOKEN_PEPPER`), revokes old `qrTokens`, and blocks lost cards with `403` / *"Emergency QR Token Revoked"*.
3. **Doctor / ER Break-Glass (`Dr. Vivek Mehra`, `DOCTOR`) → `/er-triage`:** Scans physical QR (`HospitalQrScannerModal.tsx`) or looks up patient (`POST /api/patients/lookup`), immediately exposing lethal allergy warnings (`Penicillin`), cardiac implants/MRI warnings, blood group (`O+`), ICE contacts, and live telemetry while writing an immutable `AccessAuditLog`.

---

### Stage 7 — Dual Voice Architecture (Zero-Lag Edge Neural TTS vs. Svarah-Whisper ASR)

MediSync strictly separates **Narrator Output (TTS)** from **Patient Command Input (ASR)**:

1. **Automated Walkthrough Engine (`Automate` Button → `DemoDirectorOverlay.tsx` + `AutonomousDemoContext.tsx`):**
   - Runs a 38-step / `450,000 ms` (`07:30`) 5-Act guided demonstration (`src/lib/demoScript.ts`):
     - `Act 1` (`/`): Overview, Live Wire & Hero 3D states (4 steps)
     - `Act 2` (`/hardware`): Wearable Lanyard + 10-Part Exploded CAD BOM breakdown (11 steps)
     - `Act 3` (`/architecture` + `/admin/devices`): Direct ESP32 API, Section 30 Provisioning, Rotation & Audit Logs (9 steps)
     - `Act 4` (`/care-in-practice/01-standby` → `08-er-break-glass`): Complete 8-Stage Care Journey (8 steps)
     - `Act 5` (`/simulation`, `/vault`, `/caregiver`, `/er-triage`, `/asha`, `/`): Live workspaces & closing (6 steps)
   - **Playback Chain (`src/lib/demoVoiceEngine.ts`):**
     1. **Instant Static Layer:** Both **Studio Duo (`duo-studio`)** (`Andrew` + `Ava`, `2.79 MB`) and **Indian Duo (`duo-india`)** (`Prabhat` + `Neerja Expressive`, `3.07 MB`) stream pre-generated local MP3s (`/audio/demo/{studio-duo,india-duo}/<stepId>.mp3`) decoded in a 3-step lookahead window via Web Audio API (`AudioContext` + `decodeAudioData` + `AudioBufferSourceNode`) with exact duration guards (`<2ms` startup, zero sentence cutoffs, zero client WASM/ONNX freeze).
     2. **Live Neural API Layer:** Any of the 20 ranked **S-Tier / A-Tier / B-Tier** single voices (`#1 Andrew` through `SG · Wayne Male`) calls `POST /api/tts/narrate` (`msedge-tts` with internal WebSocket fallback, 128-entry SHA-256 cache, `9.5s` fetch guard, and non-blocking lookahead pre-decode).
     3. **Client Resilient Fallback:** Automatic Web Speech `speechSynthesis` or silent timed captions ensure narration never stalls.
   - **Phonetic vs. Display Separation:** `spokenText` pronounces Bengali creator names naturally (`Naw-bho-neel Dawt-to`, `Shawp-tor-shee O-dhee-ka-ree`) while `subtitleText` renders proper spelling (`Navneel Dutta`, `Saptarshi Adhikari`).

2. **Emergency Voice Command Input (`Voice SOS` Button → `EmergencyVoiceCommandModal.tsx` + `POST /api/asr/transcribe`):**
   - Accepts spoken audio or transcript and runs through a 4-tier cascade:
     1. External fine-tuned `AI4Bharat/Svarah` + `openai/whisper` FastAPI microservice (`WHISPER_ASR_ENDPOINT`, decoupled inside `asr-offline-module/train_whisper_svarah.py` & `inference_whisper_svarah.py` so PyTorch/CUDA stays outside Vercel serverless functions)
     2. OpenAI `whisper-1` (`OPENAI_API_KEY`)
     3. Gemini multimodal audio transcription (`GEMINI_API_KEY`)
     4. Browser `SpeechRecognition` (`lang="en-IN"`)
   - Parses transcripts via `parseEmergencyVoiceCommand()` (`src/lib/voiceCommandParser.ts`) into 13 actionable intents (`TRIGGER_SOS`, `SUSPECTED_FALL`, `OPEN_EMERGENCY_QR`, `OPEN_ER_TRIAGE`, `TOGGLE_HIGH_CONTRAST`, `SWITCH_LANGUAGE`, etc.).

---

## 3. Complete Route, Subdomain & API Matrix

### Page Routes & Subdomain Rewrites (`43` Static/SSG + Dynamic Routes)

| App Router Path | Subdomain Rewrite (`src/proxy.ts`) | Role / Purpose |
| :--- | :--- | :--- |
| `/` | Root domain | Hero 3D Pendant (`Standby`/`SOS`/`Fall`), Golden Hour Stats, Live Wire & Radar, Workspace Gateway |
| `/hardware` | `hardware.<domain>` | Interactive 3D CAD Explorer (`Wearable Lanyard`, `Inspect Exterior`, lazy-loaded `10-Part Exploded CAD`) |
| `/architecture` | `arch.<domain>` | 4-Layer Direct Wi-Fi Ecosystem & Truthfulness Boundary (`Simulated` vs `LIVE_HARDWARE`) |
| `/care-in-practice` & `/care-in-practice/[stage]` | `tour.<domain>` | 8 static-generated stage slides (`01-standby` through `08-er-break-glass`) with En/Hi/Bn voice lines |
| `/simulation` | `live.<domain>` | Tri-Pane Live Simulation Console (`3D Twin` + `JSON Wire` + `Responder Alert Feed`) |
| `/vault` | `vault.<domain>` | Citizen Health Vault, Vitals, Allergies, Assistive AAA Controls, Gemini AI & QR Card Preview |
| `/caregiver` | `caregiver.<domain>` | Family Caregiver Portal with Consent Ring, Live Alerts & One-Tap Acknowledgement |
| `/er-triage` | `er.<domain>` | Attending ER Doctor Break-Glass Terminal, QR Scanner & Patient Lookup |
| `/asha` | `asha.<domain>` | Rural ASHA Outreach Kiosk with Offline Queueing & Laminated Card Generator |
| `/admin/devices` | `admin.<domain>` | Section 30 Admin Registry: CSPRNG Provisioning, Rotation, Revocation, `BUZZ_LOCATE`, Auth Logs |
| `/emergency` & `/emergency/[id]` | `qr.<domain>` | Unpowered Zero-Battery Public Responder QR Verification & Critical Snapshot |
| `/auth` | `*/auth` | Citizen & Organization Authentication / Instant Persona Switcher |

### Backend API Endpoints (`23` Node.js / App Router Endpoints)

- **Admin & Provisioning:** `POST/GET /api/devices/register`, `POST /api/devices/credentials/rotate`, `POST /api/devices/credentials/revoke`, `PATCH /api/devices/status`, `POST /api/devices/commands`
- **ESP32 Hardware (`Bearer clk_...`):** `POST /api/devices/telemetry`, `POST /api/devices/events`, `POST /api/devices/heartbeat`, `GET /api/devices/config`, `GET /api/devices/commands`, `POST /api/devices/commands/acknowledge`
- **Events & Dashboard Triggers:** `POST /api/events/[eventId]/acknowledge`, `POST /api/devices/sos`
- **Patients & Revocable QR:** `POST /api/patients/lookup`, `POST /api/patients/update`, `GET /api/patients/[patientId]/vitals`, `GET /api/patients/[patientId]/events`, `POST/GET /api/qr`
- **AI, Biosurveillance & Voice:** `POST /api/gemini/chat`, `POST /api/gemini/analyze`, `POST /api/gemini/interactions`, `GET /api/news/live`, `POST /api/tts/narrate`, `POST /api/asr/transcribe`

---

## 4. Security Boundaries & Firestore Write Protection

As enforced in `firestore.rules` and `src/lib/firebaseAdmin.ts`:
- **Server-Only Write Collections (`allow write: if false;` on client SDK):** `deviceCredentials`, `qrTokens`, `deviceCommands`, `deviceAuthLogs`, `deviceTelemetry`, `deviceReadings`, and `emergencyEvents` are mutated strictly inside Next.js Node server routes via `firebase-admin`.
- **Fail-Safe Server Operation:** When `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` are unset in local previews, `firebaseAdmin.ts` logs a non-fatal warning and operates against the synchronized server keystore so development & E2E suites continue cleanly.
- **Section 28 Engineering Guardrails:** All workspaces distinguish `SIMULATED` twin values from `LIVE_HARDWARE` readings, keep `MAX30102`/`MPU6050` framed strictly as non-diagnostic wellness/triage estimates, preserve the 10-second local fall cancellation countdown, and require zero mandatory smartphone companion.

For the complete Hardware BOM & pinout see [`docs/HARDWARE_BOM.md`](HARDWARE_BOM.md); for REST endpoint schemas see [`docs/API_REFERENCE.md`](API_REFERENCE.md); for custom subdomain routing see [`docs/SUBDOMAIN_SETUP.md`](SUBDOMAIN_SETUP.md).

---

## 5. Build, Verification & Deployment Commands

```bash
# Development server
npm run dev

# Production verification (required checks)
npm run lint
npm run build   # executes: next build --webpack
npm run start
```

- **Environment Variables (`.env` / Vercel Project Settings):** `GEMINI_API_KEY`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `DEVICE_TOKEN_PEPPER`, `QR_TOKEN_PEPPER`, optional `NEWS_API_KEY`, optional `WHISPER_ASR_ENDPOINT` + `OPENAI_API_KEY`.
- **Verified Latest Build State (`56148c3`):** `npm run lint` (`0` errors), `npm run build` (`43/43` static pages + all dynamic API routes), Playwright desktop/mobile E2E verification (`0` page/console errors, `0px` horizontal overflow, `48px`/`44px` dock height, live `audio/mpeg` + static `93600`-byte MP3 verification, and all 11 subdomain rewrite checks passing).
