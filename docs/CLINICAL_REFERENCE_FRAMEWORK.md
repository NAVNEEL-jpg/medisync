# MediSync CareLink — Provisional Clinical Reference Framework

**Last Verified:** 2026-12-10  
**Status:** Provisional Prototype Reference Only (Not Clinically Validated / Not Certified Medical Device Software)

> **Disclaimer:** These adult reference ranges are engineering defaults implemented in `src/lib/clinical/`. They are **not** a substitute for clinician-approved patient targets, paediatric/pregnancy ranges, or licensed medical diagnosis.

---

## 1. Adult Resting Heart Rate (HR)
- **Below Typical:** `< 60 bpm` (`BELOW_TYPICAL`) — not automatically dangerous bradycardia (consider sleep, fitness, medications).
- **Typical Adult Resting Range:** `60–100 bpm` (`TYPICAL`)
- **Elevated:** `> 100 bpm` (`ELEVATED`) — not automatically an emergency; persistent tachycardia or urgent symptoms require escalation.
- **Technical Validation Window:** Firmware `35–210 bpm`; API `25–240 bpm` (distinct from clinical thresholds).
- **Context Rule:** Activity, post-exercise, or unknown context yields `CONTEXT_REQUIRED`.
- **Source:** American Heart Association — https://www.heart.org/

## 2. Adult Blood Pressure (BP)
Implemented per 2025 AHA/ACC categories (higher category applies when systolic and diastolic differ):
- **Normal:** `< 120` AND `< 80 mmHg`
- **Elevated:** `120–129` AND `< 80 mmHg`
- **Stage 1 Range:** `130–139` OR `80–89 mmHg`
- **Stage 2 Range:** `>= 140` OR `>= 90 mmHg`
- **Severe Range:** `> 180` OR `> 120 mmHg` (repeat measurement & urgent clinical assessment; emergency if symptomatic)
- **Low BP Reference:** `< 90` systolic OR `< 60` diastolic (`LOW_BP_RANGE`)
- **Source:** 2025 AHA/ACC High Blood Pressure Guideline — https://www.jacc.org/doi/10.1016/j.jacc.2025.05.007

## 3. Peripheral Oxygen Saturation ($\text{SpO}_2$)
- **Firmware Status:** `NOT_IMPLEMENTED` (`spo2: null`, `spo2Status: "NOT_IMPLEMENTED"`). Hardware firmware no longer transmits a hardcoded `98%` placeholder.
- **Provisional Adult Reference (when valid measured/manual value exists):**
  - `95–100%`: Typical for many adults near sea level
  - `93–94%`: Below typical; context & reassessment needed
  - `90–92%`: Concerning; prompt clinical assessment
  - `< 90%`: Hypoxaemia reference range
  - `<= 88%`: Immediate medical attention reference in home-monitoring guidance
- **Sources:**
  - MedlinePlus Pulse Oximetry — https://medlineplus.gov/lab-tests/pulse-oximetry/
  - FDA Pulse Oximeter Basics — https://www.fda.gov/consumers/consumer-updates/pulse-oximeter-basics

## 4. Blood Glucose & HbA1c (ADA 2026)
- **Hardware Status:** No glucose sensor exists in the CareLink hardware BOM. All glucose values are `MANUAL`, `IMPORTED`, or `SIMULATED`.
- **Fasting Plasma Glucose (>=8h fast):** `< 100` Normal | `100–125` Prediabetes range | `>= 126 mg/dL` Diabetes diagnostic range
- **2-hour 75 g OGTT:** `< 140` Normal | `140–199` Prediabetes range | `>= 200 mg/dL` Diabetes diagnostic range
- **HbA1c (%):** `< 5.7%` Normal | `5.7–6.4%` Prediabetes range | `>= 6.5%` Diabetes diagnostic range
- **Random / Post-Meal:** `>= 200 mg/dL` requires symptom/clinical context; fasting criteria never apply to random readings.
- **Hypoglycaemia Levels:** Level 1 (`54–69 mg/dL`), Level 2 (`< 54 mg/dL`), Level 3 (severe impairment requiring another person's assistance, regardless of numeric value).
- **Sources:**
  - ADA 2026 Diagnosis & Classification — https://doi.org/10.2337/dc26-s002
  - ADA 2026 Glycemic Goals & Hypoglycemia — https://doi.org/10.2337/dc26-s006

## 5. Fall Detection & Anaphylaxis Notes
- **Firmware Fall Logic (`esp32_carelink_main.ino`):** `2.45g` impact threshold, `2,000 ms` post-impact delay, `1.0 ± 0.35g` near-resting check, `10,000 ms` cancellation window, `450 ms` button debounce. Not clinically validated (Fall-detection review: https://pubmed.ncbi.nlm.nih.gov/31450081/).
- **Anaphylaxis Warning:** Throat/tongue swelling, breathing difficulty, airway compromise, or fainting are classified strictly as `CRITICAL` emergency warnings (NHS Anaphylaxis: https://www.nhs.uk/conditions/anaphylaxis/).
