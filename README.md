<div align="center">

  <img src="public/medisync-logo.jpg" alt="MediSync CareLink Logo" width="116" style="border-radius: 22%;" />

  # MediSync CareLink — *Care Within Reach*
  ### Independent Elderly & Divyangjan Health Continuity: ESP32 Wearable Pendant + ABDM-Aligned Emergency Vault

  **Competition Track:** Design for Bharat 2027 — *Swasthya (Accessible Healthcare & Assistive Tech)*

  <p align="center">
    <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16.3.5-0F2926?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js 16.3.5" /></a>
    <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19.2.8-17383A?style=for-the-badge&logo=react&logoColor=9AD0C6" alt="React 19" /></a>
    <a href="https://docs.pmnd.rs/react-three-fiber"><img src="https://img.shields.io/badge/Three.js%20%2F%20R3F-0.187.0-366F68?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js / R3F" /></a>
    <a href="https://firebase.google.com/"><img src="https://img.shields.io/badge/Firebase%20Admin-14.5.1-DF6657?style=for-the-badge&logo=firebase&logoColor=white" alt="Firebase Admin" /></a>
    <a href="firmware/esp32_carelink_main.ino"><img src="https://img.shields.io/badge/Hardware-ESP32--WROOM--32D-163638?style=for-the-badge&logo=espressif&logoColor=white" alt="ESP32-WROOM-32D" /></a>
    <a href="src/app/api/tts/narrate/route.ts"><img src="https://img.shields.io/badge/Voice-Edge%20Neural%20TTS-2A6F67?style=for-the-badge" alt="Edge Neural TTS" /></a>
    <a href="https://medisync-signal4.vercel.app"><img src="https://img.shields.io/badge/Live%20Demo-Vercel-0F2926?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" /></a>
  </p>

  <p align="center">
    <a href="https://medisync-signal4.vercel.app"><b>🌐 Live Unified Portal</b></a> •
    <a href="https://carelink-azure.vercel.app"><b>🧊 CareLink 3D Hardware Showcase</b></a> •
    <a href="#-judge-quick-start-guide"><b>⚡ Judge Quick-Start</b></a> •
    <a href="docs/readmegpt.md"><b>📘 Master Engineering Workflow</b></a> •
    <a href="docs/HARDWARE_BOM.md"><b>🔌 Hardware BOM</b></a> •
    <a href="docs/API_REFERENCE.md"><b>📡 API Reference</b></a>
  </p>

  <br/>

  <img src="public/emergency_wallet_card_ad.jpg" alt="MediSync CareLink Ecosystem Banner" width="880" />

</div>

---

## 📖 Executive Gist

**MediSync CareLink** removes smartphone dependency from medical emergencies for elderly citizens, persons with disabilities (*Divyangjan*), chronic-care patients, and rural communities:

> **Core Principle (`docs/readmegpt.md`):** *A person must not have to unlock or operate a smartphone to request help or make critical medical history available to authorized emergency responders.*

The physical **CareLink Assist Pendant** (`ESP32-WROOM-32D` + `MAX30102` + `MPU6050` + `0.96" OLED` + tactile `SOS` + `85dB Buzzer` + `3.7V 320mAh Li-Po`) connects **directly to the MediSync HTTPS backend over Wi-Fi** using **Section 30 per-device CSPRNG Bearer credentials (`clk_...`)**, while an optional Android BLE companion remains non-compulsory. When an uncancelled fall or manual SOS arrives, the backend automatically retrieves allergies, implants, baseline vitals, and ICE contacts across **5 role-scoped portals** and **zero-battery revocable QR cards** (`qr_...`).

---

## 📑 Table of Contents

- [Architecture & Emergency State Machine](#-architecture--emergency-state-machine)
- [Hardware BOM & ESP32 Pinout](#-hardware-bom--esp32-pinout)
- [Routes, Subdomains & 23 REST APIs](#-routes-subdomains--23-rest-apis)
- [Dual Voice Engine: Edge Neural TTS & Svarah ASR](#-dual-voice-engine-edge-neural-tts--svarah-asr)
- [Judge Quick-Start Guide](#-judge-quick-start-guide)
- [Feature Reality & Truthfulness Matrix](#-feature-reality--truthfulness-matrix)
- [Repository Layout & Documentation Index](#-repository-layout--documentation-index)
- [Team & Attribution](#-team--attribution)

---

## 🏛️ Architecture & Emergency State Machine

### 4-Layer Direct Wi-Fi Ecosystem

```mermaid
flowchart TB
    subgraph L1["Layer 1: Physical CareLink Hardware"]
        MCU["ESP32-WROOM-32D (240 MHz Dual-Core)"]
        Sensors["MAX30102 PPG + MPU6050 6-Axis IMU"]
        IO["0.96 in SSD1306 OLED + Tactile SOS + 85dB Buzzer + 3.7V 320mAh Li-Po"]
        MCU --- Sensors
        MCU --- IO
    end

    subgraph L2["Layer 2: Connectivity & Offline Buffer"]
        WiFi["Primary: Direct Wi-Fi HTTPS REST (Bearer clk_...)"]
        Buffer["Offline Ring Queue (16 Events / 24 Vitals, clientEventId Dedupe)"]
        BLE["Optional Non-Compulsory BLE Phone Bridge"]
        MCU --> WiFi
        MCU --> Buffer
        MCU -. optional .-> BLE
    end

    subgraph L3["Layer 3: MediSync Server & Firebase Admin"]
        Auth["Section 30 HMAC-SHA256 Auth (src/lib/deviceAuth.ts)"]
        API["23 Next.js App Router APIs + Gemini Fallback Engine"]
        DB["Firestore Security Collections (allow write: if false on Client SDK)"]
        WiFi --> Auth --> API --> DB
        BLE -.-> API
    end

    subgraph L4["Layer 4: 5 Clinical Workspaces & Public QR"]
        P["Citizen Vault (/vault · En/Hi/Bn AAA)"]
        C["Caregiver Desk (/caregiver)"]
        E["ER Break-Glass Terminal (/er-triage)"]
        A["ASHA Offline Kiosk (/asha) + Admin (/admin/devices)"]
        Q["Zero-Battery Salted QR (/emergency/[id])"]
        DB --> P & C & E & A & Q
    end
```

### Emergency Event State Machine & 10-Second Fall Cancellation

```mermaid
stateDiagram-v2
    [*] --> DETECTED : MPU6050 impact gt 2.45g
    [*] --> CONFIRMED : GPIO Tactile SOS Immediate Bypass
    DETECTED --> VERIFYING : Start 10s local OLED + chirp countdown
    VERIFYING --> CANCELLED : User presses cancel within 10s
    CANCELLED --> [*]
    VERIFYING --> CONFIRMED : Countdown expires without cancel
    CONFIRMED --> ALERT_SENT : Enrich medical context & notify caregivers
    ALERT_SENT --> ACKNOWLEDGED : Family caregiver acknowledges alert
    ACKNOWLEDGED --> RESPONDER_ASSIGNED : ER / 108 responder accepts triage
    RESPONDER_ASSIGNED --> RESOLVED : Incident closed with AccessAuditLog
    RESOLVED --> [*]
```

---

## 🔌 Hardware BOM & ESP32 Pinout

All physical CAD models live in [`public/models/`](public/models) (1 wearable assembly `.glb` + **10 internal/external exploded CAD `.glb` files** lazy-loaded on demand in `/hardware`), paired with [`firmware/esp32_carelink_main.ino`](firmware/esp32_carelink_main.ino).

| Module / Component | Bus / Address / Pinout | Firmware Notes & Purpose |
| :--- | :--- | :--- |
| **ESP32-WROOM-32D** | Dual-Core `240 MHz` Wi-Fi + BLE | Direct HTTPS REST client (`Bearer clk_...`), offline event/vital ring queue, `GPIO 2` status LED |
| **MAX30102 Optical PPG** | `I2C (0x57)` · `GPIO 21 (SDA)` / `GPIO 22 (SCL)` | Red/IR pulse rate & $\text{SpO}_2$ estimation during finger contact *(wellness estimate only)* |
| **MPU6050 6-Axis IMU** | `I2C (0x68)` · `GPIO 21 (SDA)` / `GPIO 22 (SCL)` | Free-fall `< 0.45g` + impact `> 2.45g` motion trigger entering 10s local cancel countdown |
| **0.96" SSD1306 OLED** | `I2C (0x3C)` · `128x64` (`GPIO 21`/`22`) | Displays HR/SpO₂, Wi-Fi state, `VERIFYING FALL` timer, and `EMERGENCY SOS BEACON` |
| **Tactile SOS Switch** | `GPIO 25` *(BOM Spec)* · `PIN_SOS_BUTTON = 14` *(in `.ino`)* | Active-LOW hardware interrupt with `250ms` debounce; manual SOS or false-fall cancel |
| **85dB Piezo Buzzer** | `GPIO 26` *(BOM Spec)* · `PIN_BUZZER = 15` *(in `.ino`)* | Non-blocking local siren (`g_sirenUntilMs`), countdown warning & remote `BUZZ_LOCATE` beep |
| **Battery Voltage Divider** | `GPIO 34` (`PIN_BATTERY_ADC`) | ADC1 voltage sensing for battery percentage telemetry |
| **3.7V 320mAh Li-Po + USB-C (`TP4056`)** | `5V` USB-C → `3.3V` rail | Compact pouch cell sized to CareLink enclosure CAD cavity |

> Full firmware wiring instructions & provisioning workflow: **[`firmware/README.md`](firmware/README.md)** · **[`docs/HARDWARE_BOM.md`](docs/HARDWARE_BOM.md)**

---

## 🌐 Routes, Subdomains & 23 REST APIs

### 14 App Router Paths & 10 Subdomain Rewrites ([`src/proxy.ts`](src/proxy.ts))

| Route Path | Subdomain Host | Function |
| :--- | :--- | :--- |
| `/` | Apex (`medisync-signal4.vercel.app`) | Overview Hero 3D Twin (`Standby`/`SOS`/`Fall`), Golden Hour Stats, Live Wire & Radar |
| `/hardware` | `hardware.<your-domain>` | Single-Canvas 3D CAD Explorer (`Wearable Lanyard`, `Inspect Exterior`, `10-Part Exploded CAD`) |
| `/architecture` | `arch.<your-domain>` | 4-Layer Direct Wi-Fi Spec, Offline Recovery & Reality Check |
| `/care-in-practice` & `/care-in-practice/[stage]` | `tour.<your-domain>` | 8 static-generated stages (`01-standby` → `08-er-break-glass`) with En/Hi/Bn voice prompts |
| `/simulation` | `live.<your-domain>` | Synchronized Tri-Pane Simulation Console (`3D Twin` + `JSON Payload` + `Responder Feed`) |
| `/vault` | `vault.<your-domain>` | Citizen Health Vault, Vitals, Allergies, WCAG AAA Controls, Gemini AI & QR Card |
| `/caregiver` | `caregiver.<your-domain>` | Consent-Scoped Caregiver Command Desk & Lifecycle Alerts |
| `/er-triage` | `er.<your-domain>` | Doctor Break-Glass Terminal, Live `jsqr` Scanner & Patient Lookup |
| `/asha` | `asha.<your-domain>` | Offline-First Rural ASHA Enrollment Kiosk & Laminated QR Card Maker |
| `/admin/devices` | `admin.<your-domain>` | Section 30 Admin Registry: CSPRNG Provisioning, Rotation, Revocation, `BUZZ_LOCATE` & Auth Logs |
| `/emergency` & `/emergency/[id]` | `qr.<your-domain>` | Unpowered Zero-Battery Public Responder QR Verification (`403` when revoked) |
| `/auth` | `*/auth` | Unified Citizen & Organization Sign-In / 5-Role Evaluation Switcher |

### 23 Backend REST Endpoints & Section 30 Security

- **Admin Registry (`ADMIN` RBAC Only):** `POST/GET /api/devices/register`, `POST /api/devices/credentials/rotate`, `POST /api/devices/credentials/revoke`, `PATCH /api/devices/status`, `POST /api/devices/commands` — mints one-time CSPRNG **`clk_...`** secrets stored solely as **HMAC-SHA256** (`DEVICE_TOKEN_PEPPER`).
- **ESP32 Hardware Endpoints (`Authorization: Bearer clk_...`):** `POST /api/devices/telemetry`, `POST /api/devices/events` (idempotent `clientEventId`), `POST /api/devices/heartbeat`, `GET /api/devices/config` (**zero PHI**), `GET /api/devices/commands`, `POST /api/devices/commands/acknowledge` — strict `401` / `403 SCOPE_DENIED` guard in [`src/lib/deviceAuth.ts`](src/lib/deviceAuth.ts) written to `deviceAuthLogs`.
- **Events, Clinical Patients & Salted QR:** `POST /api/events/[eventId]/acknowledge`, `POST /api/devices/sos`, `POST /api/patients/lookup`, `POST /api/patients/update`, `GET /api/patients/[patientId]/vitals`, `GET /api/patients/[patientId]/events`, `POST/GET /api/qr` (salted `qr_...` hashed with `QR_TOKEN_PEPPER`; revoking rotates away lost physical cards).
- **Gemini AI, Surveillance & Voice:** `POST /api/gemini/chat`, `POST /api/gemini/analyze`, `POST /api/gemini/interactions` (`gemini-3.7-flash` → `3.5-flash-lite` → `3.8-flash` → `3.5-flash`), `GET /api/news/live`, `POST /api/tts/narrate`, `POST /api/asr/transcribe`.

> Complete endpoint payloads & headers: **[`docs/API_REFERENCE.md`](docs/API_REFERENCE.md)**

---

## 🎙️ Dual Voice Engine: Edge Neural TTS & Svarah ASR

MediSync strictly decouples **Narrator Output (TTS)** from **Patient Command Recognition (ASR)** so Vercel deployments stay fast with zero browser WASM/ONNX hang or PyTorch serverless bloat:

1. **Zero-Lag `"Automate"` Demo Director ([`demoVoiceEngine.ts`](src/lib/demoVoiceEngine.ts) + [`/api/tts/narrate`](src/app/api/tts/narrate/route.ts)):**
   - **38-Step Sub-8-Minute Guided Tour (`07:30` / `450,000 ms`):** Virtual cursor, click ripples, interactive 3D CAD focus transitions, and compact bottom pill ([`DemoDirectorOverlay.tsx`](src/components/DemoDirectorOverlay.tsx)).
   - **Pre-Generated + Live S/A/B-Tier Directory (`msedge-tts@2.1.1`):** Default **Studio Duo (`duo-studio`)** streams pre-generated local MP3s (`public/audio/demo/studio-duo/*.mp3`, `2.79 MB` total) for **`Andrew`** (`en-US-AndrewMultilingualNeural`) & **`Ava`** (`en-US-AvaMultilingualNeural`) in `<40ms`; **Indian Duo (`duo-india`)** (`Prabhat` + `Neerja Expressive`) and **20 selectable S-Tier, A-Tier & B-Tier voices** stream dynamically via `/api/tts/narrate` with SSML XML escaping, 128-entry SHA-256 caching, and non-blocking next-step prefetching.
   - Separates phonetic pronunciation (`spokenText`: *Naw-bho-neel Dawt-to*, *Shawp-tor-shee O-dhee-ka-ree*) from clean subtitle rendering (`subtitleText`).
2. **Patient Emergency Voice Input (`Voice SOS` → [`/api/asr/transcribe`](src/app/api/asr/transcribe/route.ts)):**
   - 4-tier cascade: external fine-tuned **`AI4Bharat/Svarah` + `openai/whisper`** FastAPI microservice (`WHISPER_ASR_ENDPOINT`, maintained separately in [`asr-offline-module/`](asr-offline-module/README.md)) → OpenAI `whisper-1` → Gemini multimodal audio → browser `SpeechRecognition` (`lang="en-IN"`), mapped into 13 intents by [`voiceCommandParser.ts`](src/lib/voiceCommandParser.ts).

---

## ⚡ Judge Quick-Start Guide

### 1. Run Locally (Zero Config Mock Fail-Safe Supported)

```bash
git clone https://github.com/NAVNEEL-jpg/medisync.git
cd medisync
npm install
cp .env.example .env.local   # fill GEMINI_API_KEY + Firebase Admin/Web keys when ready
npm run dev                  # http://localhost:3000
```

Production build check (required per [AGENTS.md](AGENTS.md)):
```bash
npm run lint
npm run build   # executes: next build --webpack
npm run start
```

### 2. Test Pre-Configured Evaluation Personas (1-Click Sign-In at `/auth` or Workspace Bar)

| Persona | Email | Role | Highlights to Inspect |
| :--- | :--- | :--- | :--- |
| **Rajesh Kumar Sharma** | `rajesh.sharma@gmail.com` | `PATIENT` | `/vault` — AAA High-Contrast Mode, En/Hi/Bn TTS, Revocable QR Badge, Gemini Clinical Chat |
| **Ananya Sharma** | `ananya.sharma@carelink.in` | `CAREGIVER` | `/caregiver` — Consent-scoped feed, live/simulated telemetry distinction & alert ack |
| **Dr. Vivek Mehra** | `dr.mehra@sms.hospital.in` | `DOCTOR` | `/er-triage` — Break-Glass trauma view (`Penicillin` allergy, stent MRI warning), `jsqr` scanner |
| **Sunita Sharma** | `asha.sunita@health.rajasthan.gov.in` | `CAMP_WORKER` | `/asha` — Offline-first rural enrollment queue (`OfflineSyncManager`) & printable cards |
| **Vikram Nair** | `admin@medisync-carelink.org` | `ADMIN` | `/admin/devices` — Generate CSPRNG `clk_...` credentials, rotate/revoke, dispatch `BUZZ_LOCATE` |

> Also click **`Automate`** in the top bar for the full 38-step hands-free virtual cursor walkthrough, or **`Voice SOS`** to test natural Indian-English voice command dispatch!

---

## 🔍 Feature Reality & Truthfulness Matrix

Aligned strictly with [`docs/readmegpt.md`](docs/readmegpt.md) Engineering Restrictions (no exaggerated clinical or live-network claims):

| Capability | Status | Truthful Scope Notes |
| :--- | :--- | :--- |
| **Next.js 16 Multi-Page & 10-Subdomain Architecture** | **Implemented** | Verified `npm run build` (`43` routes) + `src/proxy.ts` subdomain rewrites |
| **Single-Canvas 3D Pendant & 10-Part Exploded CAD** | **Implemented** | 11 binary `.glb` assets; exploded parts lazy-load on user click in `/hardware` |
| **Section 30 CSPRNG Auth (`clk_...` & `qr_...`) + Firestore Rules** | **Implemented** | HMAC-SHA256 hashed secrets, `allow write: if false;` on client SDK in `firestore.rules` |
| **ESP32-WROOM-32D Direct Wi-Fi C++ Firmware** | **Implemented** | Complete Arduino sketch in `firmware/esp32_carelink_main.ino` with offline ring queue & 10s cancel countdown |
| **Edge Neural `"Automate"` Tour & `Svarah` External ASR** | **Implemented** | 38 pre-generated `studio-duo` MP3s + live `msedge-tts` API; LoRA `train_whisper_svarah.py` decoupled in `asr-offline-module/` |
| **Dashboard Telemetry / Fall & SOS Drills** | **Simulated / Demo Mode** | Explicitly tagged `SIMULATED` in UI when no physical ESP32 is actively posting `LIVE_HARDWARE` frames |
| **Hospital 108 SMS Dispatch & ABDM NHA Live Sandbox** | **Planned** | Schemas follow HL7 FHIR R4 / ABDM conventions; live govt ABDM M1–M3 & telecom SMS require production credentials |
| **Clinical Diagnostic Certification (MAX30102 / MPU6050)** | **Non-Diagnostic Prototype** | Optical PPG (`MAX30102`) & IMU motion (`MPU6050`) provide triage/wellness estimates only; physicians verify clinically |

---

## 📂 Repository Layout & Documentation Index

```text
medisync/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md               # Subsystem bug report template
│   │   └── feature_request.md          # Clinical / IoT feature proposal template
│   ├── pull_request_template.md        # Lint, Webpack build, & secrets checklist
│   └── SECURITY.md                     # Threat model, RBAC & disclosure policy
├── asr-offline-module/
│   ├── README.md                       # AI4Bharat/Svarah + Whisper LoRA fine-tuning & FastAPI guide
│   ├── train_whisper_svarah.py
│   └── inference_whisper_svarah.py
├── docs/
│   ├── readmegpt.md                    # Complete chronological workflow (943770c -> 56148c3)
│   ├── ARCHITECTURE.md                 # HL7 FHIR R4 / ABDM data model & Break-Glass design
│   ├── CARELINK_ARCHITECTURE.md        # System A/B/C & SOS workflow spec
│   ├── API_REFERENCE.md                # Full 23-endpoint REST & Section 30 Bearer contract
│   ├── HARDWARE_BOM.md                 # Reconciled BOM, GPIO pinout & 11 CAD .glb inventory
│   ├── SUBDOMAIN_SETUP.md              # Next.js 16 proxy rewrites & Vercel CNAME instructions
│   ├── FIREBASE_SCHEMA.md              # Firestore collections & server-only write boundaries
│   ├── SECURITY_MODEL.md               # Section 30 CSPRNG, HMAC peppers & Firestore fail-safe
│   ├── IMPLEMENTATION_ROADMAP.md       # Phased pilot & NB-IoT hardware roadmap
│   └── AUTOMATE_SCRIPT_EN_IN.txt       # 38-step Edge Neural TTS dialogue & phonetic script
├── firmware/
│   ├── README.md                       # ESP32 GPIO table, dependencies & flashing guide
│   ├── esp32_carelink_main.ino         # Production Wi-Fi HTTPS firmware + 10s fall timer
│   └── carelink_provisioning.example.h # Template header (carelink_provisioning.h git-ignored)
├── public/
│   ├── audio/demo/studio-duo/          # 38 pre-generated Edge Neural MP3 tracks (2.79 MB)
│   ├── models/                         # 11 CareLink 3D CAD .glb files + shell textures
│   └── screenshots/                    # Verified clinical portal UI captures
├── src/
│   ├── proxy.ts                        # Next.js 16 host-header subdomain router
│   ├── app/                            # 14 App Router page routes + 23 API route handlers
│   ├── components/                     # Portals, 3D R3F views, PersistentShell & Demo overlay
│   ├── context/                        # Auth, Assistive, Telemetry, Three & AutonomousDemo
│   └── lib/                            # deviceAuth, firebaseAdmin, gemini, demoVoiceEngine, types
├── .env.example                        # Safe template listing all 15 environment variables
├── CONTRIBUTING.md                     # Contribution workflow & Botanical style conventions
├── LICENSE                             # MIT License
└── README.md                           # You are here
```

---

## 👥 Team & Attribution

- **Navneel Dutta** *(EEE, IEM, 2nd Year)* — MediSync Digital Health Vault, Backend REST APIs, Section 30 Cryptographic Device Security Architecture, & Multi-Persona Clinical Portals.
- **Saptarshi Adhikari** *(AIML, MSIT, 2nd Year)* — CareLink 3D Hardware CAD Visualization ([`public/models/`](public/models)), 8-Stage Pendant Experience, & Embedded Hardware Concept.

**License:** [MIT](LICENSE)
