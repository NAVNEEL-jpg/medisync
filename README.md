<div align="center">

  <img src="public/medisync-logo.jpg" alt="MediSync CareLink Logo" width="112" />

  # MediSync CareLink — *Care Within Reach*

  ### Integrated Assistive Healthcare Ecosystem: ESP32 Wearable Pendant, Shared Firebase Cloud, Web Clinical Portals & Android CareLink App

  <p align="center">
    <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16.3.5-0F2926?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js 16.3.5" /></a>
    <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19.2.8-17383A?style=for-the-badge&logo=react&logoColor=9AD0C6" alt="React 19.2.8" /></a>
    <a href="https://firebase.google.com/"><img src="https://img.shields.io/badge/Firebase%20Admin-14.5.1-DF6657?style=for-the-badge&logo=firebase&logoColor=white" alt="Firebase Admin 14.5.1" /></a>
    <a href="https://docs.pmnd.rs/react-three-fiber"><img src="https://img.shields.io/badge/Three.js%20%2F%20R3F-0.187.0-366F68?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js / R3F" /></a>
    <a href="firmware/esp32_carelink_main.ino"><img src="https://img.shields.io/badge/Hardware-ESP32--WROOM--32D-163638?style=for-the-badge&logo=espressif&logoColor=white" alt="ESP32-WROOM-32D" /></a>
    <a href="mobile/app.json"><img src="https://img.shields.io/badge/Mobile-Expo%20SDK%2058%20%7C%20Android-2A6F67?style=for-the-badge&logo=android&logoColor=white" alt="Expo Android" /></a>
  </p>

  <p align="center">
    <a href="https://medisync-signal4.vercel.app/"><b>Live Web Portal</b></a> •
    <a href="https://carelink-azure.vercel.app/"><b>3D Hardware Showcase</b></a> •
    <a href="#system-architecture"><b>System Architecture</b></a> •
    <a href="#complete-api-inventory"><b>23 REST APIs</b></a> •
    <a href="#feature-reality-matrix"><b>Feature Reality Matrix</b></a> •
    <a href="#local-installation"><b>Local Setup</b></a>
  </p>

  <br />

  <img src="public/screenshots/01_landing_portal.png" alt="MediSync CareLink Unified Portal" width="880" />

</div>

---

## Project Overview

**MediSync CareLink** is an integrated assistive healthcare prototype designed for elderly individuals, persons with disabilities (*Divyangjan*), chronic-care patients, and rural communities.

> **Core Design Principle:** A person should not be required to unlock or operate a smartphone during a medical emergency to request help or make essential medical information available to authorized responders.

The repository combines **one unified ecosystem** across four layers:
1. **CareLink Assist Wearable & Embedded Firmware (`firmware/`):** `ESP32-WROOM-32D` hardware prototype with `MAX30102` PPG, `MPU6050` 6-axis IMU, `0.96"` OLED, tactile SOS switch, piezo buzzer, and direct Wi-Fi HTTPS REST transport (`Bearer clk_...`).
2. **Firebase Cloud Backend (`functions/`, `firestore.rules`, `storage.rules`):** `39` Cloud Functions v2 in `asia-south1`, Firestore Native `(default)` database, Secret Manager peppers, composite indexes, 1-hour raw telemetry TTL + 15-minute commit-before-delete hourly aggregation, and strict role/ownership security rules.
3. **Next.js 16 Web Platform (`src/`):** Role-based portals (`/vault`, `/caregiver`, `/er-triage`, `/asha`, `/admin/devices`), `23` App Router APIs, revocable emergency QR (`/emergency/[id]`), Gemini AI assistance, Edge Neural TTS, Svarah/Whisper ASR, and interactive Three.js CAD exploration (`/hardware`).
4. **Expo Android CareLink App (`mobile/`):** Phone-only V1 distribution (`com.medisync.carelink`) supporting **Mode A** (medical records + emergency QR) and **Mode B** (Virtual CareLink smartphone monitoring explicitly labeled `SIMULATED`), native `@react-native-firebase/auth` Phone OTP linking, encrypted offline queue with auto-reconnect sync, and self-service account deletion.

---

## Live Links & Showcase

| Surface | URL | Purpose |
| :--- | :--- | :--- |
| **Main Web Portal** | https://medisync-signal4.vercel.app/ | Next.js 16 App Router unified platform, role portals, API routes, and emergency QR views |
| **3D Hardware Showcase** | https://carelink-azure.vercel.app/ | Dedicated CareLink wearable CAD & hardware presentation |
| **GitHub Repository** | https://github.com/NAVNEEL-jpg/medisync | Source repository (`main` branch) |

---

## System Architecture

```mermaid
flowchart TB
    subgraph HW["1. Physical Hardware & Embedded Firmware (or Mode B Virtual Phone)"]
        ESP["ESP32-WROOM-32D + MAX30102 + MPU6050 + SSD1306 OLED"]
        IO["Tactile SOS Switch + 85dB Piezo Buzzer + 3.7V 320mAh Li-Po"]
        VPhone["Android Phone Mode B (SIMULATED Virtual CareLink)"]
        ESP --- IO
    end

    subgraph CONN["2. Connectivity & Offline Buffering"]
        WiFi["Direct Wi-Fi HTTPS REST (Bearer clk_...)"]
        Ring["ESP32 Offline Ring Buffer (16 Events / 24 Vitals)"]
        MobQueue["Mobile Encrypted Queue (SecureStore Key + AsyncStorage)"]
        ESP --> WiFi
        ESP --> Ring
        VPhone --> MobQueue
    end

    subgraph CLOUD["3. Backend, Security & Cloud Functions (asia-south1)"]
        NextAPI["Next.js 16 App Router APIs (23 Routes, Admin SDK)"]
        CF["39 Cloud Functions v2 (Callables, Eventarc Triggers, 15m Scheduler)"]
        DB["Firestore Native (default) + Secret Manager Peppers"]
        WiFi --> NextAPI --> DB
        VPhone --> CF --> DB
        MobQueue -. auto-sync on reconnect .-> CF
    end

    subgraph UI["4. Role-Based Workspaces & Emergency Access"]
        Vault["Patient Health Vault (/vault)"]
        Care["Caregiver Portal (/caregiver)"]
        ER["ER Triage (/er-triage) & ASHA (/asha)"]
        Admin["Device Admin (/admin/devices)"]
        QR["Revocable Emergency QR (/emergency/[id])"]
        DB --> Vault & Care & ER & Admin & QR
    end
```

### Architecture & Data-Source Truthfulness
- **Client Firebase SDK vs. Server Admin SDK:** Browser clients and the Android app use the Firebase Client SDK constrained by [`firestore.rules`](firestore.rules) (which blocks direct client writes to `devices`, `deviceCredentials`, `auditLogs`, and `deviceAuthLogs`). Privileged operations run through [`src/lib/firebaseAdmin.ts`](src/lib/firebaseAdmin.ts) in Next.js API routes or [`functions/src/`](functions/src/index.ts) Cloud Functions v2.
- **Development / Mock Fallback (`src/lib/mockDatabase.ts` & `src/lib/firestoreService.ts`):** When Firebase Client/Admin credentials are absent locally, `firestoreService.ts` falls back to an in-memory mock dataset (`INITIAL_PATIENTS`) so UI demos still render. In `staging` and `production`, [`src/lib/firebaseAdmin.ts`](src/lib/firebaseAdmin.ts) and [`src/lib/deviceAuth.ts`](src/lib/deviceAuth.ts) fail closed (`503` / error) rather than falling back to hardcoded peppers or production credentials.
- **Shared Central Data Source:** Web APIs and the Android app share the same Firebase project (`medsync-66689`), Auth identities, and Firestore collections (`users`, `patients`, `devices`, `emergencyEvents`, `qrTokens`, `medicalRecords`) when configured with matching credentials and peppers. Standalone showcase routes (`/simulation`, `/hardware`) intentionally use local/context state for interactive demonstrations.

---

## Hardware & Embedded Firmware (`firmware/`)

### Component & Pinout Reconciliation
[`firmware/esp32_carelink_main.ino`](firmware/esp32_carelink_main.ino) and [`docs/HARDWARE_BOM.md`](docs/HARDWARE_BOM.md) target the same hardware stack, with one documented prototyping pin difference:

| Component | Interface / BOM Spec | Actual Firmware `#define` (`esp32_carelink_main.ino`) | Status / Role |
| :--- | :--- | :--- | :--- |
| **ESP32-WROOM-32D** | Dual-Core `240 MHz` SoC | `PIN_STATUS_LED = 2` | Direct Wi-Fi HTTPS client + optional BLE |
| **MAX30102 Optical PPG** | I2C (`0x57`) `GPIO 21/22` | `Wire` default I2C (`21`/`22`) | Prototype HR & $\text{SpO}_2$ estimation (requires physical calibration/validation) |
| **MPU6050 6-Axis IMU** | I2C (`0x68`) `GPIO 21/22` | `Wire` default I2C (`21`/`22`) | Free-fall / impact (`> 2.45g`) + `2000ms` immobility check |
| **0.96" SSD1306 OLED** | I2C (`0x3C`) `128x64` | `SCREEN_ADDRESS = 0x3C` | Displays vitals, Wi-Fi status, 10s cancel countdown, SOS banner |
| **Tactile SOS Button** | `GPIO 25` (BOM / CAD label) | `PIN_SOS_BUTTON = 14` | Hardware interrupt (`450ms` ISR debounce); triggers SOS or cancels fall |
| **85dB Piezo Buzzer** | `GPIO 26` (BOM / CAD label) | `PIN_BUZZER = 15` | Countdown chirps, SOS siren, remote `BUZZ_LOCATE` beacon |
| **Battery Voltage Divider** | `GPIO 34` (`ADC1`) | `PIN_BATTERY_ADC = 34` | Reads `3.7V 320mAh` Li-Po charge level |
| **USB-C (`TP4056`) + Li-Po** | `5V` USB-C → `3.3V` rail | — | Hardware power subsystem (CAD + BOM) |

### Firmware Execution Flow

```mermaid
flowchart LR
    Boot["Boot: Wire/OLED/MAX30102/MPU6050 Init"] --> WiFi["Connect Wi-Fi + Sync /api/devices/config"]
    WiFi --> Loop["Main Loop: Sample PPG & IMU"]
    Loop -->|Impact > 2.45g + 2s Stillness| Verify["10s OLED + Buzzer Cancel Window"]
    Verify -->|Button Pressed| Cancel["Cancel Local Alert"] --> Loop
    Verify -->|10s Expired| SOSPost["POST /api/devices/events (CONFIRMED)"]
    Loop -->|SOS Interrupt GPIO 14| DirectSOS["POST /api/devices/sos (Immediate)"]
    SOSPost -->|Wi-Fi Down| RingBuf["Queue in g_eventQueue[16]"]
    DirectSOS -->|Wi-Fi Down| RingBuf
    RingBuf -->|Wi-Fi Restored| Replay["Replay with clientEventId Dedupe"]
```

---

## Emergency Response Workflow

```mermaid
sequenceDiagram
    autonumber
    participant Device as ESP32 / Mode B Phone
    participant API as Backend (/api/devices/sos or CF)
    participant DB as Firestore (emergencyEvents)
    participant Caregiver as Caregiver (App / Web)

    Device->>API: Send SOS or uncancelled Fall Event (clientEventId)
    API->>API: Verify Bearer clk_... (HMAC-SHA256) or Firebase Auth
    API->>DB: Persist event (CONFIRMED / VERIFYING) + patient snapshot
    DB-->>Caregiver: Eventarc trigger / FCM push (carelink-critical-alerts)
    Caregiver->>API: POST /api/events/[eventId]/acknowledge
    API->>DB: Transition ALERT_SENT -> ACKNOWLEDGED -> RESPONDER_ASSIGNED -> RESOLVED
```

> **Prototype Boundary:** MediSync V1 logs `emergencyEvents`, sends FCM push notifications (`functions/src/lib/telephony.ts`), and updates dashboard states. Live Exotel voice bridging (`DISABLED_STAGING`) and automated 108 ambulance dispatch are **not** active in V1; users must dial local emergency services (`108` / `112`) during real emergencies.

---

## Digital Platform & User Roles

| Workspace Route | Intended Role | Key Capabilities & Auth | Status |
| :--- | :--- | :--- | :--- |
| `/` | Public / Landing | Hero 3D pendant, role entry, system overview | Implemented |
| `/auth` | All Roles | Email/Password, Google Sign-In, staging quick-login (disabled in prod) | Implemented |
| `/vault` | `PATIENT` | Health records, allergies, prescriptions, QR generation, profile & account deletion | Implemented |
| `/caregiver` | `CAREGIVER` | Patient alert feed, SOS acknowledgment, permission-scoped records | Implemented |
| `/er-triage` | `DOCTOR` / ER | Break-glass emergency intake, clinical record verification | Implemented / Partial live wiring |
| `/asha` | `CAMP_WORKER` | Rural patient enrollment & offline-friendly intake | Implemented / Demo-oriented |
| `/admin/devices` | `ADMIN` | Device registration, credential issuance/rotation/revocation, telemetry/config | Implemented |
| `/emergency/[id]` | Public / Responder | Scoped Emergency QR summary (`fullName`, blood group, allergies, ICE contacts) | Implemented |
| `/hardware` | Public / Judges | Interactive 3D CAD pendant & exploded view | Implemented |
| `/architecture`, `/care-in-practice`, `/simulation` | Public / Judges | System walkthrough, 8-stage tour, interactive simulation console | Implemented (Simulation) |

---

## Complete API Inventory (`src/app/api/`)

All `23` Next.js App Router API routes verified directly from `src/app/api/**/route.ts`:

| Method(s) | Endpoint | Purpose | Auth / Notes |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/patients/lookup` | Lookup patient profile & medical records | Bearer ID token; masks Aadhaar (`XXXX-XXXX-<last4>`) |
| `POST`, `GET` | `/api/patients/update` | Update patient profile fields | Bearer ID token; prevents role/clinical spoofing |
| `GET` | `/api/patients/[patientId]/vitals` | Fetch patient telemetry readings | Bearer ID token + ownership/caregiver check |
| `GET` | `/api/patients/[patientId]/events` | Fetch patient emergency events | Bearer ID token + ownership/caregiver check |
| `POST`, `GET` | `/api/devices/register` | Register ESP32/virtual device & issue one-time `clk_...` | Admin Bearer ID token |
| `POST` | `/api/devices/credentials/rotate` | Rotate device `clk_...` secret | Admin Bearer ID token |
| `POST` | `/api/devices/credentials/revoke` | Revoke compromised device credential | Admin Bearer ID token |
| `GET`, `PATCH` | `/api/devices/config` | Read/update device thresholds & intervals | Device Bearer `clk_...` (`GET`) / Admin (`PATCH`) |
| `GET`, `PATCH` | `/api/devices/status` | Read/update device operational status | Admin / Device auth |
| `GET`, `POST` | `/api/devices/commands` | Poll pending commands (`GET`) / queue command (`POST`) | Device Bearer `clk_...` (`GET`) / Admin (`POST`) |
| `POST` | `/api/devices/commands/acknowledge` | Acknowledge executed device command | Device Bearer `clk_...` |
| `POST` | `/api/devices/heartbeat` | Report device online status & battery % | Device Bearer `clk_...` |
| `POST` | `/api/devices/telemetry` | Ingest 1-minute PPG/IMU telemetry | Device Bearer `clk_...` |
| `POST` | `/api/devices/events` | Report fall/threshold emergency event (`clientEventId` dedupe) | Device Bearer `clk_...` |
| `POST` | `/api/devices/sos` | Immediate hardware SOS trigger | Device Bearer `clk_...` |
| `POST` | `/api/events/[eventId]/acknowledge` | Acknowledge or update emergency event lifecycle | Authenticated caregiver/owner/responder |
| `POST`, `GET` | `/api/qr` | Issue/revoke (`POST`) or resolve (`GET`) emergency QR token | Bearer ID token (`POST`) / Scoped token lookup (`GET`) |
| `POST` | `/api/gemini/analyze` | Assistive medical summary & interaction notes | Server `GEMINI_API_KEY` |
| `POST` | `/api/gemini/chat` | Multilingual assistive health Q&A | Server `GEMINI_API_KEY` |
| `POST` | `/api/gemini/interactions` | Drug/allergy interaction explanation | Server `GEMINI_API_KEY` |
| `POST` | `/api/tts/narrate` | Microsoft Edge Neural TTS audio synthesis (`En`/`Hi`/`Bn`) | `msedge-tts` |
| `POST` | `/api/asr/transcribe` | Speech-to-text via Svarah-Whisper, OpenAI, or Gemini fallback | Optional `WHISPER_ASR_ENDPOINT` / `OPENAI_API_KEY` / `GEMINI_API_KEY` |
| `GET`, `POST` | `/api/news/live` | Healthcare news feed (live NewsAPI or curated fallback) | Optional `NEWS_API_KEY` |

For detailed request/response schemas, see [`docs/API_REFERENCE.md`](docs/API_REFERENCE.md).

---

## Database, Security & Emergency QR

- **Firestore Collections (`firestore.rules`):** `users`, `patients` (with subcollections `authorizedCaregivers`, `hourlySummaries`, `calibrationProfiles`), `devices` (with `minuteReadings` 1h TTL), `deviceCredentials` (server-only `allow read, write: if false`), `qrTokens`, `pairingChallenges`, `caregiverHandhelds`, `pairingRequests`, `caregiverRelationships`, `emergencyEvents`, `callAttempts`, `emergencyResponseRequests`, `doctorAssignments`, `doctorAccessRequests`, `hospitalAssignments`, `medicalRecords`, `caregiverSubmissions`, `voiceMessages`, `deviceTelemetry`, `deviceCommands`, `accessibilityPreferences`, `deviceAuthLogs`, and `auditLogs`.
- **Cryptographic Peppers & Fail-Closed Guardrails:** Device credentials (`clk_...`) and Emergency QR tokens (`qr_...`) are HMAC-SHA256 hashed using `DEVICE_TOKEN_PEPPER` and `QR_TOKEN_PEPPER` (`src/lib/deviceAuth.ts` and Cloud Functions Secret Manager `defineSecret()`). In `staging` and `production`, missing peppers or missing Admin credentials fail closed (`503`) rather than using development fallbacks.
- **In-Memory Store Limitation:** The local `Map`-based fallback in `src/lib/deviceAuth.ts` and `src/lib/mockDatabase.ts` is **non-durable** across serverless cold starts and horizontal scaling; production deployments must use configured Firestore Admin persistence.
- **Emergency QR Privacy:** Public QR resolution returns **only** scoped emergency fields (`fullName`, `bloodGroup`, `allergies`, `existingConditions`, `surgeriesAndImplants`, `emergencyContacts`, `organDonor`, `dnrStatus`, `verificationStatus`, `lastProfileUpdate`) — never Aadhaar numbers or full clinical history. Revoked tokens are rejected immediately.

---

## AI, Voice Accessibility & 3D CAD

- **AI Safety Notice:** MediSync's Gemini features (`/api/gemini/*`, `src/lib/gemini.ts`) are **assistive informational tools only** and must not be used as substitutes for licensed medical diagnosis, professional clinical judgement, or emergency medical services.
- **Voice & Accessibility:** `msedge-tts` provides neural narration in English, Hindi, and Bengali (`/api/tts/narrate`); `voiceCommandParser.ts` parses multilingual emergency/navigation intents; `asr-offline-module/` provides an optional local PyTorch/CUDA Svarah-Whisper FastAPI microservice (`WHISPER_ASR_ENDPOINT`).
- **3D CAD Visualization (`public/models/`):** `11` `.glb` assets render in a unified Three.js / React Three Fiber canvas (`src/components/three/`) with exterior, exploded-parts, and lazy-loading modes. CAD models are design visualizations, not physical clinical proof.

---

## Feature Reality Matrix

| Feature | Actual Status | Evidence |
| :--- | :--- | :--- |
| **Patient Health Vault (`/vault`) & Caregiver Portal (`/caregiver`)** | **IMPLEMENTED** | `src/app/vault/`, `src/app/caregiver/`, `src/components/ClientDashboard.tsx` |
| **Firebase Auth, Firestore Persistence & Security Rules** | **IMPLEMENTED** | `firestore.rules`, `src/lib/firebaseAdmin.ts`, `functions/src/` |
| **39 Cloud Functions v2 + Account Deletion (`deleteAccountAndData`)** | **IMPLEMENTED** | `functions/src/index.ts`, `functions/src/modules/auth.ts` |
| **Direct ESP32 HTTPS Auth, Telemetry & Offline Ring Buffer** | **IMPLEMENTED (Prototype)** | `firmware/esp32_carelink_main.ino`, `src/app/api/devices/*` |
| **Mobile App Phone OTP, Mode B (`SIMULATED`) & Auto-Sync Queue** | **IMPLEMENTED (Phone-Only V1)** | `mobile/src/`, `mobile/src/services/offlineSyncEngine.ts` |
| **Revocable Emergency QR (`qr_...`)** | **IMPLEMENTED** | `src/app/api/qr/route.ts`, `functions/src/modules/pairingAndQr.ts` |
| **Gemini AI Assistant & Edge Neural TTS** | **REQUIRES EXTERNAL CONFIG** | `GEMINI_API_KEY`, `src/app/api/gemini/*`, `src/app/api/tts/narrate/` |
| **Svarah-Whisper Offline ASR Microservice** | **REQUIRES EXTERNAL CONFIG** | `asr-offline-module/`, `WHISPER_ASR_ENDPOINT` |
| **Mode B Smartphone Vitals Monitoring** | **SIMULATED / DEMO MODE** | `mobile/src/screens/ParentDeviceScreens.tsx` (`SIMULATED` provenance) |
| **Physical PPG/IMU Biometric Clinical Accuracy** | **REQUIRES PHYSICAL VALIDATION** | `MAX30102` / `MPU6050` prototype firmware only |
| **Automated 108 Ambulance Dispatch & Exotel Voice Calls** | **PLANNED / DISABLED_STAGING** | `functions/src/lib/telephony.ts` (`DISABLED_STAGING`) |

---

## Local Installation

### Requirements
- **Node.js** `20+` (tested with Node `24` / Functions target `nodejs22`)
- **npm**, **Git**, and optionally **Firebase CLI** (`firebase-tools`) for emulator testing

### Setup & Run
```bash
git clone https://github.com/NAVNEEL-jpg/medisync.git
cd medisync
npm install
cp .env.example .env.local
```

Generate cryptographic development peppers locally using Node.js:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Run the development server or production build:
```bash
npm run dev
npm run lint
npm run build
npm run start
```

### Environment Variables (`.env.example`)
- **Public Firebase Web SDK:** `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`.
- **Server-Only Firebase Admin:** `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (never prefix with `NEXT_PUBLIC_`).
- **Server-Only Peppers:** `DEVICE_TOKEN_PEPPER`, `QR_TOKEN_PEPPER`.
- **Optional AI / Integrations:** `GEMINI_API_KEY`, `NEWS_API_KEY`, `WHISPER_ASR_ENDPOINT`, `WHISPER_ASR_API_KEY`, `OPENAI_API_KEY`.

---

## Vercel Deployment & Operations

- **Server-Only Secrets:** Configure `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `DEVICE_TOKEN_PEPPER`, and `QR_TOKEN_PEPPER` in Vercel Project Settings using a least-privilege GCP service account (`roles/datastore.user`).
- **Subdomain Proxy (`src/proxy.ts`):** Host-header rewrites for `hardware`, `arch`, `tour`, `live`, `vault`, `caregiver`, `er`, `asha`, `admin`, and `qr` are implemented in `src/proxy.ts`. Custom subdomain DNS records and Vercel domain bindings must be configured separately per [`docs/SUBDOMAIN_SETUP.md`](docs/SUBDOMAIN_SETUP.md).
- **Operational Runbooks:** See [`docs/deployment/VERCEL_AND_STORAGE_LAUNCH_PLAN.md`](docs/deployment/VERCEL_AND_STORAGE_LAUNCH_PLAN.md), [`docs/operations/PRIVATE_PRODUCTION_OPERATIONS.md`](docs/operations/PRIVATE_PRODUCTION_OPERATIONS.md), and [`infra/monitoring/`](infra/monitoring/setup-backup-monitoring-budget.ps1).

---

## Repository Structure & Documentation Index

```text
medisync/
├── src/
│   ├── app/                  # 14 Next.js App Router pages & 23 API routes
│   ├── components/           # Role workspaces, 3D Three.js viewers, AI/TTS UI
│   ├── context/              # AuthContext, TelemetryContext, AssistiveContext
│   └── lib/                  # Firebase Admin/Client, deviceAuth, Gemini, voice parser
├── functions/                # 39 Firebase Cloud Functions v2 (asia-south1) & emulator tests
├── mobile/                   # Expo SDK 58 Android CareLink app (com.medisync.carelink)
├── firmware/                 # ESP32-WROOM-32D Arduino firmware & provisioning template
├── asr-offline-module/       # Optional Python Svarah-Whisper FastAPI ASR service
├── infra/monitoring/         # GCP PITR, Cloud Monitoring alerts & billing budget scripts
├── scripts/                  # Production Vercel verification script
├── public/                   # 11 .glb CAD models, screenshots & India Duo / Studio audio
└── docs/                     # Architecture, API, BOM, Schema, Security & Compliance docs
```

### Documentation Index
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — System architecture overview
- [`docs/HARDWARE_BOM.md`](docs/HARDWARE_BOM.md) — Reconciled hardware BOM & CAD inventory
- [`docs/API_REFERENCE.md`](docs/API_REFERENCE.md) — Detailed REST API specifications
- [`docs/FIREBASE_SCHEMA.md`](docs/FIREBASE_SCHEMA.md) — Firestore collection schemas
- [`docs/SECURITY_MODEL.md`](docs/SECURITY_MODEL.md) — Device/QR cryptography & threat model
- [`docs/SUBDOMAIN_SETUP.md`](docs/SUBDOMAIN_SETUP.md) — Vercel subdomain & DNS setup
- [`firmware/README.md`](firmware/README.md) — ESP32 firmware setup & provisioning
- [`asr-offline-module/README.md`](asr-offline-module/README.md) — Offline Whisper ASR microservice
- [`docs/compliance/PRIVACY_TERMS_AND_CONSENT.md`](docs/compliance/PRIVACY_TERMS_AND_CONSENT.md) — Privacy policy, consent & deletion workflow
- [`docs/compliance/SAFETY_INCIDENT_AND_CDSCO_ASSESSMENT.md`](docs/compliance/SAFETY_INCIDENT_AND_CDSCO_ASSESSMENT.md) — Risk register & CDSCO readiness checklist

---

## Team & Attribution

- **Navneel Dutta** — Institute of Engineering and Management (IEM), 2nd Year, EEE  
  *Contributions:* MediSync digital platform, backend & REST API development, Firebase/Firestore database architecture, device authentication & security, and role-based healthcare workflows.
- **Saptarshi Adhikari** — Meghnad Saha Institute of Technology (MSIT), 2nd Year, AIML  
  *Contributions:* CareLink 3D hardware visualization, CAD modeling & wearable experience, and hardware concept presentation ([carelink-azure.vercel.app](https://carelink-azure.vercel.app/)).

---

## License

This project is currently a private/academic prototype repository (`"private": true` in [`package.json`](package.json)). Contact the repository maintainers for licensing and collaboration inquiries.
