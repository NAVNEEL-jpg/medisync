---
name: Bug Report
about: Report a regression or issue in CareLink hardware/firmware, clinical portals, 3D CAD, or voice/ASR
title: '[BUG] '
labels: bug
assignees: ''
---

**Affected Subsystem**
- [ ] CareLink Hardware / ESP32 Firmware (`firmware/esp32_carelink_main.ino`)
- [ ] Clinical Portals & Health Vault (`/vault`, `/caregiver`, `/er-triage`, `/asha`, `/admin/devices`)
- [ ] Interactive 3D CAD Explorer (`/hardware`, `public/models/`)
- [ ] Voice / Edge Neural TTS / Svarah-Whisper ASR (`/api/tts/narrate`, `/api/asr/transcribe`)
- [ ] Subdomain Proxy Routing or REST APIs (`src/proxy.ts`, `/api/*`)

**Describe the Bug**
A clear and concise summary of what went wrong and what was expected instead.

**Steps to Reproduce**
1. Open route / persona (`Patient`, `Caregiver`, `Doctor`, `ASHA Kiosk`, or `Admin`)
2. Interact with component or hardware endpoint (`...`)
3. Observe actual behavior or error response

**Environment**
- OS & Browser (if UI): [e.g., Windows 11, Chrome 134 / Mobile 390px]
- Node.js / ESP32 Board Core (if firmware): [e.g., Node 22 LTS / Arduino ESP32 Core 3.x]

**Additional Context / Logs**
Paste browser console output, server JSON payload, or Serial Monitor trace (strip any real tokens or credentials).
