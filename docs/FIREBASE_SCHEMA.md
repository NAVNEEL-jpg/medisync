# MediSync CareLink — Firestore Schema & Security Collections

**Engine:** Cloud Firestore (`firebase-admin` server SDK + client read rules)  
**Production Env Vars:** `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`

```text
Firestore Root
├── users/                  # Role profiles (PATIENT, CAREGIVER, DOCTOR, CAMP_WORKER, ADMIN)
├── patients/               # HL7 FHIR R4 / ABDM schema-aligned patient vault
├── devices/                # CareLink unit metadata (lastSeen, registrationStatus, approvedConfig)
├── deviceCredentials/      # SERVER-ONLY: HMAC-SHA256 credentialHash + status (ACTIVE | REVOKED)
├── qrTokens/               # SERVER-ONLY: Salted QR tokenHash, patientId, revoked boolean
├── deviceTelemetry/        # Time-series vitals + simulationStatus ('LIVE_HARDWARE' | 'SIMULATED')
├── emergencyEvents/        # SOS/Fall lifecycle state machine + clientEventId idempotency key
├── deviceCommands/         # Queued BUZZ_LOCATE / SYNC_CONFIG commands (PENDING -> DELIVERED -> EXECUTED)
└── deviceAuthLogs/         # Append-only 401/403/SCOPE_DENIED/REVOKED security telemetry
```

> **Client Write Protection (`firestore.rules`):** `deviceCredentials`, `qrTokens`, `deviceCommands`, `deviceAuthLogs`, `deviceTelemetry`, and `emergencyEvents` set `allow write: if false;` so only server API routes (`firebase-admin`) can write or mutate security-critical records.
