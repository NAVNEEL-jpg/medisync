# MediSync CareLink — Vital Measurement & Provenance Status

| Vital / Signal | Hardware Sensor | Current Firmware / Backend Status | Validated? |
| :--- | :--- | :--- | :--- |
| **Heart Rate (BPM)** | `MAX30102` PPG | Basic beat detection (`0` initial until valid beat); `35–210 bpm` firmware window | **No** (Requires clinical validation) |
| **$\text{SpO}_2$ (%)** | `MAX30102` Red/IR | **`NOT_IMPLEMENTED`** (`spo2: null`, `spo2Status: "NOT_IMPLEMENTED"`) | **No** (No verified algorithm yet) |
| **Blood Pressure (mmHg)** | None | `MANUAL` / `IMPORTED` / `SIMULATED` only (no continuous BP hardware) | **No** |
| **Blood Glucose / HbA1c** | None | `MANUAL` / `IMPORTED` / `SIMULATED` only (no glucose hardware) | **No** |
| **Motion / Suspected Fall** | `MPU6050` IMU | Prototype `2.45g` impact + `2000ms` delay + `10s` cancel window | **No** (Requires real fall testing) |
