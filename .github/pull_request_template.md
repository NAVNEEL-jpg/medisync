## 📋 Summary of Changes
Describe what changed, why it was needed, and any related issue links.

Closes #

## 🧩 Scope / Affected Areas
- [ ] Hardware / ESP32 Firmware (`firmware/`)
- [ ] Clinical Portals & Vault (`Patient`, `Caregiver`, `ER Triage`, `ASHA Kiosk`, `Admin Devices`)
- [ ] 3D CAD Explorer (`/hardware`, `src/components/three/`)
- [ ] Dual Voice / ASR (`src/lib/demoVoiceEngine.ts`, `/api/tts/narrate`, `/api/asr/transcribe`)
- [ ] Documentation & Templates (`README.md`, `docs/`, `.github/`)

## ✅ Required Verification Checklist
- [ ] `npm run lint` passes with **0 errors and 0 warnings**
- [ ] `npm run build` (`next build --webpack`) compiles cleanly with zero TypeScript or route errors
- [ ] Verified desktop (`1440px`) and mobile (`390px`) layouts render cleanly without horizontal overflow
- [ ] Simulated readings vs. `LIVE_HARDWARE` telemetry remain clearly labeled in UI payloads

## 🔒 Security & Secrets Audit
- [ ] **Zero secrets exposed:** Confirmed `.env*`, `firmware/carelink_provisioning.h`, `deviceCredentials` / `clk_...` bearer secrets, Firebase Admin keys, and service account JSONs are **not** committed
- [ ] Changes preserve Section 30 Bearer authentication, HMAC-SHA256 hashing, and `firestore.rules` server-only write locks
