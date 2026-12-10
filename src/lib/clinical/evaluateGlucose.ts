import { CLINICAL_REFERENCE_CONFIG } from './clinicalConfig';
import type {
  GlucoseEvaluation,
  GlucoseMeasurementContext,
  MeasurementSource,
} from './clinicalTypes';

export function parseGlucoseInput(
  raw?: number | string | null,
  explicitUnit?: 'mg/dL' | '%'
): { value: number | null; unit: 'mg/dL' | '%'; malformed: boolean } {
  if (raw === null || raw === undefined || raw === '') {
    return { value: null, unit: explicitUnit || 'mg/dL', malformed: false };
  }
  if (typeof raw === 'number') {
    if (Number.isNaN(raw)) return { value: null, unit: explicitUnit || 'mg/dL', malformed: true };
    return { value: raw, unit: explicitUnit || 'mg/dL', malformed: false };
  }
  const str = raw.trim();
  if (!str) return { value: null, unit: explicitUnit || 'mg/dL', malformed: false };
  const isPercent = explicitUnit === '%' || str.includes('%') || str.toLowerCase().includes('hba1c');
  const match = str.match(/(-?\d+(?:\.\d+)?)/);
  if (!match) {
    return { value: null, unit: isPercent ? '%' : 'mg/dL', malformed: true };
  }
  return {
    value: Number(match[1]),
    unit: isPercent ? '%' : 'mg/dL',
    malformed: false,
  };
}

export function evaluateGlucose(params: {
  value?: number | string | null;
  unit?: 'mg/dL' | '%';
  context?: GlucoseMeasurementContext;
  source?: MeasurementSource;
  measuredAt?: string | null;
  severeHypoglycemiaAssistanceRequired?: boolean;
}): GlucoseEvaluation {
  const source: MeasurementSource = params.source || 'MANUAL';
  const context: GlucoseMeasurementContext = params.context || 'UNKNOWN';

  if (params.severeHypoglycemiaAssistanceRequired) {
    return {
      value: typeof params.value === 'number' ? params.value : null,
      unit: params.unit || 'mg/dL',
      classification: 'HYPOGLYCEMIA_LEVEL_3',
      label: 'Level 3 Hypoglycaemia (Assistance Required)',
      severity: 'EMERGENCY',
      validity: 'VALID',
      source,
      context,
      measurementType: 'PLASMA_GLUCOSE',
      explanation: 'Level 3 hypoglycaemia is defined by severe cognitive/physical impairment requiring another person’s assistance, irrespective of numerical glucose.',
      guidance: 'Immediate emergency assistance required.',
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  const parsed = parseGlucoseInput(params.value, params.unit);

  if (parsed.malformed) {
    return {
      value: null,
      unit: parsed.unit,
      classification: 'INVALID',
      label: 'Invalid Format',
      severity: 'REVIEW',
      validity: 'INVALID',
      source,
      context,
      measurementType: parsed.unit === '%' ? 'HBA1C' : 'PLASMA_GLUCOSE',
      explanation: 'Glucose/HbA1c value could not be parsed.',
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  if (parsed.value === null) {
    return {
      value: null,
      unit: parsed.unit,
      classification: 'UNAVAILABLE',
      label: 'Unavailable',
      severity: 'UNKNOWN',
      validity: 'UNAVAILABLE',
      source,
      context,
      measurementType: parsed.unit === '%' ? 'HBA1C' : 'PLASMA_GLUCOSE',
      explanation: 'No recorded glucose or HbA1c reading.',
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  const val = parsed.value;
  const ada = CLINICAL_REFERENCE_CONFIG.glucoseAda2026;

  // HbA1c (%) evaluation
  if (parsed.unit === '%') {
    const bounds = CLINICAL_REFERENCE_CONFIG.technicalBounds.hba1cPercent;
    if (val < bounds.min || val > bounds.max) {
      return {
        value: val,
        unit: '%',
        classification: 'INVALID',
        label: 'Invalid HbA1c',
        severity: 'REVIEW',
        validity: 'INVALID',
        source,
        context,
        measurementType: 'HBA1C',
        explanation: `HbA1c ${val}% is outside valid bounds (${bounds.min}–${bounds.max}%).`,
        isProvisional: true,
        measuredAt: params.measuredAt ?? null,
      };
    }

    if (val >= ada.hba1c.diabetesMin) {
      return {
        value: val,
        unit: '%',
        classification: 'DIABETES_RANGE',
        label: 'Diabetes Diagnostic Range (HbA1c >=6.5%)',
        severity: 'REVIEW',
        validity: 'VALID',
        source,
        context,
        measurementType: 'HBA1C',
        explanation: `HbA1c ${val}% is in the ADA 2026 diabetes diagnostic range (>=6.5%). Individualized treatment targets differ from diagnostic thresholds.`,
        isProvisional: true,
        measuredAt: params.measuredAt ?? null,
      };
    }

    if (val > ada.hba1c.normalMax) {
      return {
        value: val,
        unit: '%',
        classification: 'PREDIABETES_RANGE',
        label: 'Prediabetes Range (HbA1c 5.7–6.4%)',
        severity: 'REVIEW',
        validity: 'VALID',
        source,
        context,
        measurementType: 'HBA1C',
        explanation: `HbA1c ${val}% is in the ADA 2026 prediabetes range (5.7–6.4%).`,
        isProvisional: true,
        measuredAt: params.measuredAt ?? null,
      };
    }

    return {
      value: val,
      unit: '%',
      classification: 'NORMAL',
      label: 'Normal Range (HbA1c <5.7%)',
      severity: 'INFORMATIONAL',
      validity: 'VALID',
      source,
      context,
      measurementType: 'HBA1C',
      explanation: `HbA1c ${val}% is below 5.7% (ADA 2026 normal diagnostic reference).`,
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  // Plasma Glucose (mg/dL) evaluation
  const bounds = CLINICAL_REFERENCE_CONFIG.technicalBounds.glucoseMgDl;
  if (val < bounds.min || val > bounds.max) {
    return {
      value: val,
      unit: 'mg/dL',
      classification: 'INVALID',
      label: 'Invalid Reading',
      severity: 'REVIEW',
      validity: 'INVALID',
      source,
      context,
      measurementType: 'PLASMA_GLUCOSE',
      explanation: `Glucose ${val} mg/dL is outside valid bounds (${bounds.min}–${bounds.max} mg/dL).`,
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  if (val < ada.hypoglycemia.level1Min) {
    return {
      value: val,
      unit: 'mg/dL',
      classification: 'HYPOGLYCEMIA_LEVEL_2',
      label: 'Level 2 Hypoglycaemia (<54 mg/dL)',
      severity: 'URGENT',
      validity: 'VALID',
      source,
      context,
      measurementType: 'PLASMA_GLUCOSE',
      explanation: `Glucose ${val} mg/dL is below 54 mg/dL (ADA 2026 Level 2 clinically significant hypoglycaemia).`,
      guidance: 'Immediate hypoglycaemia action per care plan; seek urgent help if symptomatic.',
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  if (val <= ada.hypoglycemia.level1Max) {
    return {
      value: val,
      unit: 'mg/dL',
      classification: 'HYPOGLYCEMIA_LEVEL_1',
      label: 'Level 1 Hypoglycaemia (54–69 mg/dL)',
      severity: 'HIGH',
      validity: 'VALID',
      source,
      context,
      measurementType: 'PLASMA_GLUCOSE',
      explanation: `Glucose ${val} mg/dL is in the ADA 2026 Level 1 hypoglycaemia alert range (54–69 mg/dL).`,
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  if (context === 'FASTING') {
    if (val >= ada.fasting.diabetesMin) {
      return {
        value: val,
        unit: 'mg/dL',
        classification: 'DIABETES_RANGE',
        label: 'Fasting Diabetes Range (>=126 mg/dL)',
        severity: 'REVIEW',
        validity: 'VALID',
        source,
        context,
        measurementType: 'PLASMA_GLUCOSE',
        explanation: `Fasting glucose ${val} mg/dL is >=126 mg/dL (ADA 2026 diabetes diagnostic range; requires >=8h fast and clinical confirmation).`,
        isProvisional: true,
        measuredAt: params.measuredAt ?? null,
      };
    }
    if (val > ada.fasting.normalMax) {
      return {
        value: val,
        unit: 'mg/dL',
        classification: 'PREDIABETES_RANGE',
        label: 'Fasting Prediabetes Range (100–125 mg/dL)',
        severity: 'REVIEW',
        validity: 'VALID',
        source,
        context,
        measurementType: 'PLASMA_GLUCOSE',
        explanation: `Fasting glucose ${val} mg/dL falls in the ADA 2026 prediabetes range (100–125 mg/dL).`,
        isProvisional: true,
        measuredAt: params.measuredAt ?? null,
      };
    }
    return {
      value: val,
      unit: 'mg/dL',
      classification: 'NORMAL',
      label: 'Fasting Normal (<100 mg/dL)',
      severity: 'INFORMATIONAL',
      validity: 'VALID',
      source,
      context,
      measurementType: 'PLASMA_GLUCOSE',
      explanation: `Fasting glucose ${val} mg/dL is below 100 mg/dL.`,
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  if (context === 'OGTT_2_HOUR') {
    if (val >= ada.ogtt2Hr.diabetesMin) {
      return {
        value: val,
        unit: 'mg/dL',
        classification: 'DIABETES_RANGE',
        label: '2h OGTT Diabetes Range (>=200 mg/dL)',
        severity: 'REVIEW',
        validity: 'VALID',
        source,
        context,
        measurementType: 'PLASMA_GLUCOSE',
        explanation: `2-hour 75 g OGTT ${val} mg/dL is >=200 mg/dL (ADA 2026 diabetes diagnostic range).`,
        isProvisional: true,
        measuredAt: params.measuredAt ?? null,
      };
    }
    if (val > ada.ogtt2Hr.normalMax) {
      return {
        value: val,
        unit: 'mg/dL',
        classification: 'PREDIABETES_RANGE',
        label: '2h OGTT Prediabetes Range (140–199 mg/dL)',
        severity: 'REVIEW',
        validity: 'VALID',
        source,
        context,
        measurementType: 'PLASMA_GLUCOSE',
        explanation: `2-hour 75 g OGTT ${val} mg/dL falls in the prediabetes range (140–199 mg/dL).`,
        isProvisional: true,
        measuredAt: params.measuredAt ?? null,
      };
    }
    return {
      value: val,
      unit: 'mg/dL',
      classification: 'NORMAL',
      label: '2h OGTT Normal (<140 mg/dL)',
      severity: 'INFORMATIONAL',
      validity: 'VALID',
      source,
      context,
      measurementType: 'PLASMA_GLUCOSE',
      explanation: `2-hour 75 g OGTT ${val} mg/dL is below 140 mg/dL.`,
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  if (val >= ada.randomUrgentMin) {
    return {
      value: val,
      unit: 'mg/dL',
      classification: 'ELEVATED_RANDOM',
      label: context === 'POST_MEAL' ? 'Elevated Post-Meal' : 'Elevated (>=200 mg/dL)',
      severity: 'REVIEW',
      validity: 'VALID',
      source,
      context,
      measurementType: 'PLASMA_GLUCOSE',
      explanation:
        context === 'POST_MEAL'
          ? `Post-meal glucose ${val} mg/dL is elevated; not automatically a medical emergency without acute symptoms.`
          : `Random glucose ${val} mg/dL is >=200 mg/dL; diagnostic only with classic hyperglycaemia symptoms or crisis.`,
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  return {
    value: val,
    unit: 'mg/dL',
    classification: 'CONTEXT_REQUIRED',
    label: 'Context Required',
    severity: 'INFORMATIONAL',
    validity: 'VALID',
    source,
    context,
    measurementType: 'PLASMA_GLUCOSE',
    explanation: `Glucose ${val} mg/dL (${context.toLowerCase().replace('_', ' ')}) — fasting criteria do not apply without an 8-hour fast.`,
    isProvisional: true,
    measuredAt: params.measuredAt ?? null,
  };
}
