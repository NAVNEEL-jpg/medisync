# MediSync CareLink — Backend REST API Reference (`23` Endpoints)

**Protocol:** HTTPS / JSON (`audio/mpeg` for TTS streams) · **Runtime:** Node.js Next.js App Router (`crypto`, `firebase-admin/firestore`, `@google/genai`, `msedge-tts`)

---

## 1. Admin Fleet & Section 30 Credentials (`ADMIN` RBAC)

| Endpoint | Purpose | Auth & Audit Enforcement |
| :--- | :--- | :--- |
| `POST /api/devices/register` | Bind device ID (`CARELINK-ESP32-001`) to patient (`MS1024`); mint CSPRNG `clk_...` secret (shown once, stored HMAC-SHA256) | `ADMIN` session headers (`401`/`403`) |
| `GET /api/devices/register` | Return registered device summaries (`lastSeen`, `registrationStatus`) + `deviceAuthLogs` (never raw secrets) | `ADMIN` session headers (`401`) |
| `POST /api/devices/credentials/rotate` | Mint replacement `clk_...` token & invalidate previous credential hash immediately | `ADMIN` session (`401`/`403`) |
| `POST /api/devices/credentials/revoke` | Transition device to `REVOKED`; blocks all subsequent hardware calls with `403` | `ADMIN` session (`401`/`403`) |
| `PATCH /api/devices/status` | Activate (`ACTIVE`) or pause (`DEACTIVATED`) hardware device | Authenticated `ADMIN` |
| `POST /api/devices/commands` | Queue remote action (`BUZZ_LOCATE`, `SYNC_CONFIG`, `PING`) for next hardware poll | Authenticated operator |

---

## 2. Direct ESP32 Hardware Endpoints (`Authorization: Bearer clk_...`)

Every hardware endpoint validates credentials via `authenticateDeviceBearer` in [`src/lib/deviceAuth.ts`](../src/lib/deviceAuth.ts): missing/malformed headers return **`401`**, revoked/paused devices return **`403`**, and cross-device/patient spoofing returns **`403 SCOPE_DENIED`** logged immutably to `deviceAuthLogs`.

| Endpoint | Request / Response Behavior |
| :--- | :--- |
| `POST /api/devices/telemetry` | Ingest `heartRate`, `spO2`, `motionMagnitude`, `batteryLevel`, `qualityStatus`, `simulationStatus` (`LIVE_HARDWARE` \| `SIMULATED`); updates `lastSeen` & flags fall spikes |
| `POST /api/devices/events` | Record `MANUAL_SOS` or `POTENTIAL_FALL` / `SUSPECTED_FALL` with `clientEventId` idempotent deduplication; enriches responder alerts with patient allergies/implants |
| `POST /api/devices/heartbeat` | Report Wi-Fi RSSI, battery, and offline buffer depth; responds with `configurationVersion` & `pendingCommandsCount` |
| `GET /api/devices/config` | Return **zero-PHI** threshold settings (`fallThresholdG`, `immobilityMs`, `telemetryIntervalMs`, `sosHoldMs`, `buzzerEnabled`, HR/SpO₂ bounds) |
| `GET /api/devices/commands` | Poll pending remote commands queued for this authenticated device |
| `POST /api/devices/commands/acknowledge` | Transition delivered hardware command to `EXECUTED` |

---

## 3. Emergency Event Lifecycle, Patients & Revocable QR (`7` Route Paths)

| Endpoint | Purpose |
| :--- | :--- |
| `POST /api/events/[eventId]/acknowledge` | Advance lifecycle (`DETECTED -> VERIFYING -> CONFIRMED -> ALERT_SENT -> ACKNOWLEDGED -> RESPONDER_ASSIGNED -> RESOLVED` / `CANCELLED`) |
| `POST /api/devices/sos` | Trigger dashboard simulation SOS drill (authenticated dashboard context; explicitly tagged simulated) |
| `POST /api/patients/lookup` | ER doctor / triage lookup by Vault ID, Aadhaar, or Phone |
| `POST /api/patients/update` | Authorized updates to baseline vitals, prescriptions, diagnostics, surgeries, allergies |
| `GET /api/patients/[patientId]/vitals` | Retrieve scoped longitudinal vital signs history |
| `GET /api/patients/[patientId]/events` | Retrieve scoped SOS & fall emergency timeline |
| `POST /api/qr` | Mint salted CSPRNG QR token (`qr_...`, hashed via `QR_TOKEN_PEPPER`), revoking previous QR cards |
| `GET /api/qr?patientId=...&token=...` | Verify scanned QR credential server-side (`200` emergency snapshot or `403` revoked gate) |

---

## 4. Gemini AI, Biosurveillance & Dual Voice Engine (`6` Endpoints)

| Endpoint | Behavior & Resilient Cascades |
| :--- | :--- |
| `POST /api/gemini/chat` | Clinical explainer & patient navigator (`gemini-3.7-flash` → `3.5-flash-lite` → `3.8-flash` → `3.5-flash`); strictly non-diagnostic |
| `POST /api/gemini/analyze` | Structures natural-language symptoms/records into JSON categories (`Diagnostics`, `Prescriptions`, `Surgeries`) |
| `POST /api/gemini/interactions` | Drug-allergy interaction safety cross-checks against active patient profile |
| `GET /api/news/live` | Global medical outbreak wire (`NEWS_API_KEY` optional via env; strict clinical filter & curated `CLINICAL_DISPATCHES` fallback) |
| `POST /api/tts/narrate` | Microsoft Edge Neural TTS (`msedge-tts`, `audio/mpeg`, 24 ranked voices, SSML XML escaping, 128-entry SHA-256 cache, `en-US-AndrewNeural` drop fallback) |
| `POST /api/asr/transcribe` | 4-tier Emergency ASR: external Svarah-tuned Whisper (`WHISPER_ASR_ENDPOINT`) → OpenAI `whisper-1` → Gemini multimodal audio → browser `SpeechRecognition` (`en-IN`) + `parseEmergencyVoiceCommand()` |
