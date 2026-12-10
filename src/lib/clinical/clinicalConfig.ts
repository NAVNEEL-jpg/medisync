/**
 * Provisional adult reference thresholds and technical sensor bounds.
 * IMPORTANT: Provisional engineering defaults only — NOT a substitute for
 * clinician-approved patient thresholds or medical-device certification.
 */
export const CLINICAL_REFERENCE_CONFIG = {
  disclaimer:
    'Provisional adult reference ranges only. Not a medical diagnosis; individual targets vary by age, pregnancy, comorbidities, and clinician guidance.',

  technicalBounds: {
    heartRate: { min: 25, max: 240 },
    spo2: { min: 50, max: 100 },
    systolic: { min: 40, max: 300 },
    diastolic: { min: 20, max: 200 },
    glucoseMgDl: { min: 10, max: 1200 },
    hba1cPercent: { min: 2, max: 20 },
  },

  defaultStaleAfterMs: 15 * 60 * 1000, // 15 minutes for live hardware telemetry

  heartRateAdultResting: {
    typicalMin: 60,
    typicalMax: 100,
    urgentHigh: 150,
    urgentLow: 40,
  },

  bloodPressureAdult: {
    normalSysMax: 119,
    normalDiaMax: 79,
    elevatedSysMin: 120,
    elevatedSysMax: 129,
    stage1SysMin: 130,
    stage1SysMax: 139,
    stage1DiaMin: 80,
    stage1DiaMax: 89,
    stage2SysMin: 140,
    stage2DiaMin: 90,
    severeSysMin: 181, // > 180 mmHg
    severeDiaMin: 121, // > 120 mmHg
    lowSysMax: 89,     // < 90 mmHg
    lowDiaMax: 59,     // < 60 mmHg
  },

  spo2Adult: {
    typicalMin: 95,
    belowTypicalMin: 93,
    concerningMin: 90,
    immediateAttentionMax: 88,
  },

  glucoseAda2026: {
    fasting: { normalMax: 99, prediabetesMax: 125, diabetesMin: 126 },
    ogtt2Hr: { normalMax: 139, prediabetesMax: 199, diabetesMin: 200 },
    hba1c: { normalMax: 5.6, prediabetesMax: 6.4, diabetesMin: 6.5 },
    randomUrgentMin: 200,
    hypoglycemia: {
      level1Min: 54,
      level1Max: 69,
      level2Max: 53, // < 54 mg/dL
    },
  },
} as const;
