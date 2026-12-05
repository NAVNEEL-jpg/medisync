# MediSync CareLink — Security Model & Section 30 Device Auth

**Schema Alignment:** HL7 FHIR R4, ABDM Conventions (Pre-Sandbox Prototype), DPDP Act Data Minimization Principles

---

## 1. Core Security Principles

1. **Zero Secret Exposure in Repo/Frontend:** Never commit API keys or shared secrets (`carelink_provisioning.h`, `.env` are git-ignored; `firmware/carelink_provisioning.example.h` holds template placeholders only).
2. **Section 30 CSPRNG Per-Device Credentials:** Admin operators provision each physical ESP32 inside **Admin Device Management** (`AdminDeviceManager.tsx`). The backend generates a 24-byte `crypto.randomBytes` secret prefixed `clk_`, displays the raw token **once**, and persists only an **HMAC-SHA256** hash (`DEVICE_TOKEN_PEPPER`).
3. **Least-Privilege Device Scope Isolation:** Every hardware endpoint (`/telemetry`, `/events`, `/heartbeat`, `/config`, `/commands`, `/commands/acknowledge`) enforces `authenticateDeviceBearer`:
   - Missing or malformed Bearer header -> `401 Unauthorized`
   - Cross-device or cross-patient spoofing -> `403 SCOPE_DENIED` (logged to `deviceAuthLogs`)
   - Revoked (`REVOKED`) or disabled (`DEACTIVATED`) hardware -> `403 Forbidden`
   - `/api/devices/config` returns **zero PHI** (thresholds and polling intervals only; no patient name or clinical history leaves the server to the MCU).
4. **Revocable CSPRNG QR Tokens:** Physical emergency QR codes encode only `/emergency/{patientId}?token={rawToken}` with **zero plaintext medical fields**. Rotating a token hashes the new token (`QR_TOKEN_PEPPER`), revokes prior tokens, and blocks stale physical printouts with `403` / *"Emergency QR Token Revoked"*.
5. **Firebase Admin Fail-Safe:** `src/lib/firebaseAdmin.ts` reads `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`, logging a clear non-fatal warning in local dev if omitted until production secrets are set in Vercel.
6. **Firestore Rules Hardening:** Server-owned collections (`deviceCredentials`, `qrTokens`, `deviceCommands`, `deviceAuthLogs`, `deviceTelemetry`, `emergencyEvents`) set `allow write: if false;` on direct client SDK writes.
