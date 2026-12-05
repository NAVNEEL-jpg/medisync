# MediSync CareLink — Backend API Reference

**Protocol:** HTTPS / REST (`application/json`)  
**Runtime:** Node.js Next.js App Router (`crypto`, `firebase-admin/firestore`)

---

## 1. Admin Device Registry Endpoints (Admin RBAC Only)

| Method & Path | Purpose | Auth & Guard |
| :--- | :--- | :--- |
| `POST /api/devices/register` | Provision device + issue CSPRNG `clk_...` token (shown once; stored HMAC-SHA256) | Dashboard `ADMIN` only (`403` for non-admin, `401` unauth) |
| `GET /api/devices/register` | List fleet devices (`lastSeen`, `registrationStatus`) & auth failure logs (never raw secrets) | Dashboard `ADMIN` (`401` unauth) |
| `POST /api/devices/credentials/rotate` | Issue fresh `clk_...` token and invalidate prior credential immediately | Dashboard `ADMIN` (`403`/`401`) |
| `POST /api/devices/credentials/revoke` | Mark device `REVOKED` so all subsequent hardware calls fail with `403` | Dashboard `ADMIN` (`403`/`401`) |
| `PATCH /api/devices/status` | Activate (`ACTIVE`) or pause (`DEACTIVATED`) hardware unit | Authenticated `ADMIN` |
| `POST /api/devices/commands` | Queue remote hardware action (`BUZZ_LOCATE`, `SYNC_CONFIG`, `PING`) | Authenticated operator |

---

## 2. ESP32 Hardware Endpoints (`Authorization: Bearer clk_...`)

Every endpoint enforces `authenticateDeviceBearer` with strict per-device and bound-patient isolation (`403 SCOPE_DENIED` on spoofing, `403` on revoked/deactivated devices, `401` on missing/bad token).

| Method & Path | Payload / Response Behavior |
| :--- | :--- |
| `POST /api/devices/telemetry` | Ingest `heartRate`, `spO2`, `motionMagnitude`, `batteryLevel`, `qualityStatus`, `simulationStatus`; updates `lastSeen` & flags fall threshold hits |
| `POST /api/devices/events` | Record `MANUAL_SOS` or `POTENTIAL_FALL` / `SUSPECTED_FALL` with `clientEventId` idempotency deduplication & emergency medical context snapshot |
| `POST /api/devices/heartbeat` | Report RSSI, battery, and offline queue depth; returns `configurationVersion` & `pendingCommandsCount` |
| `GET /api/devices/config` | Returns non-PHI hardware thresholds (`fallThresholdG`, `immobilityMs`, `telemetryIntervalMs`, `sosHoldMs`, `buzzerEnabled`) |
| `GET /api/devices/commands` | Polls pending remote device commands |
| `POST /api/devices/commands/acknowledge` | Marks a delivered command `EXECUTED` |

---

## 3. Clinical, Event Lifecycle & Revocable QR Endpoints

| Method & Path | Purpose |
| :--- | :--- |
| `POST /api/events/[eventId]/acknowledge` | Transitions event lifecycle (`DETECTED -> VERIFYING -> CONFIRMED -> ALERT_SENT -> ACKNOWLEDGED -> RESPONDER_ASSIGNED -> RESOLVED`) |
| `GET /api/patients/[patientId]/vitals` & `/events` | Role-scoped vitals & emergency timeline retrieval |
| `POST /api/qr` & `GET /api/qr?patientId=...&token=...` | Mint salted CSPRNG QR lookup token (revoking prior tokens) and verify token state (`200` valid / `403` revoked) |
| `POST /api/devices/sos` | Dashboard SOS trigger test (authenticated dashboard headers required; marks simulated notifications honestly) |
| `GET /api/news/live` | Epidemiological alert ticker (`NEWS_API_KEY` optional via env; zero hardcoded keys) |
