import { CLINICAL_REFERENCE_CONFIG } from './clinicalConfig';
import type {
  BloodPressureClassification,
  BloodPressureEvaluation,
  MeasurementSource,
} from './clinicalTypes';

export function parseBloodPressureInput(
  input?: string | { systolic?: number | null; diastolic?: number | null } | null
): { systolic: number | null; diastolic: number | null; malformed: boolean } {
  if (input === null || input === undefined) {
    return { systolic: null, diastolic: null, malformed: false };
  }
  if (typeof input === 'object') {
    return {
      systolic: typeof input.systolic === 'number' && !Number.isNaN(input.systolic) ? input.systolic : null,
      diastolic: typeof input.diastolic === 'number' && !Number.isNaN(input.diastolic) ? input.diastolic : null,
      malformed: false,
    };
  }
  const trimmed = input.trim();
  if (!trimmed) return { systolic: null, diastolic: null, malformed: false };
  const match = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)/);
  if (!match) {
    return { systolic: null, diastolic: null, malformed: true };
  }
  return {
    systolic: Number(match[1]),
    diastolic: Number(match[2]),
    malformed: false,
  };
}

export function evaluateBloodPressure(params: {
  value?: string | { systolic?: number | null; diastolic?: number | null } | null;
  source?: MeasurementSource;
  measuredAt?: string | null;
  symptoms?: string[];
}): BloodPressureEvaluation {
  const source: MeasurementSource = params.source || 'MANUAL';
  const parsed = parseBloodPressureInput(params.value);

  if (parsed.malformed) {
    return {
      systolic: null,
      diastolic: null,
      unit: 'mmHg',
      classification: 'INVALID',
      label: 'Invalid Format',
      severity: 'REVIEW',
      validity: 'INVALID',
      source,
      explanation: 'Blood pressure string could not be parsed as systolic/diastolic mmHg.',
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  if (parsed.systolic === null || parsed.diastolic === null) {
    return {
      systolic: parsed.systolic,
      diastolic: parsed.diastolic,
      unit: 'mmHg',
      classification: 'UNAVAILABLE',
      label: 'Unavailable',
      severity: 'UNKNOWN',
      validity: 'UNAVAILABLE',
      source,
      explanation:
        parsed.systolic === null && parsed.diastolic === null
          ? 'No blood pressure reading recorded.'
          : 'Both systolic and diastolic values are required for classification.',
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  const sys = parsed.systolic;
  const dia = parsed.diastolic;
  const bounds = CLINICAL_REFERENCE_CONFIG.technicalBounds;

  if (
    sys <= 0 ||
    dia <= 0 ||
    sys < bounds.systolic.min ||
    sys > bounds.systolic.max ||
    dia < bounds.diastolic.min ||
    dia > bounds.diastolic.max ||
    dia >= sys
  ) {
    return {
      systolic: sys,
      diastolic: dia,
      unit: 'mmHg',
      classification: 'INVALID',
      label: 'Invalid Reading',
      severity: 'REVIEW',
      validity: 'INVALID',
      source,
      explanation: `Blood pressure ${sys}/${dia} mmHg is outside physiological bounds or has diastolic >= systolic.`,
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  const cfg = CLINICAL_REFERENCE_CONFIG.bloodPressureAdult;
  const hasSymptoms = Boolean(params.symptoms && params.symptoms.length > 0);

  let classification: BloodPressureClassification;
  let label: string;
  let severity: BloodPressureEvaluation['severity'];
  let explanation: string;
  let guidance: string | undefined;

  if (sys >= cfg.severeSysMin || dia >= cfg.severeDiaMin) {
    classification = 'SEVERE_RANGE';
    label = 'Severe Range';
    severity = hasSymptoms ? 'EMERGENCY' : 'URGENT';
    explanation = `Reading ${sys}/${dia} mmHg is in the severe range (>180 systolic or >120 diastolic).`;
    guidance = 'Repeat measurement after 5 minutes of rest and seek urgent clinical assessment (immediate care if symptomatic).';
  } else if (sys <= cfg.lowSysMax || dia <= cfg.lowDiaMax) {
    classification = 'LOW_BP_RANGE';
    label = 'Low BP Range';
    severity = hasSymptoms ? 'URGENT' : 'REVIEW';
    explanation = `Reading ${sys}/${dia} mmHg is below the adult low-BP reference (<90 systolic or <60 diastolic).`;
    guidance = 'Assess dizziness, fainting, or baseline; repeat measurement and consult a clinician if symptomatic.';
  } else if (sys >= cfg.stage2SysMin || dia >= cfg.stage2DiaMin) {
    classification = 'STAGE_2';
    label = 'Stage 2 Range';
    severity = 'HIGH';
    explanation = `Reading ${sys}/${dia} mmHg falls in the provisional AHA/ACC Stage 2 range (>=140 systolic or >=90 diastolic).`;
    guidance = 'Provisional category only; confirm with repeated standardized readings and clinician review.';
  } else if (
    (sys >= cfg.stage1SysMin && sys <= cfg.stage1SysMax) ||
    (dia >= cfg.stage1DiaMin && dia <= cfg.stage1DiaMax)
  ) {
    classification = 'STAGE_1';
    label = 'Stage 1 Range';
    severity = 'REVIEW';
    explanation = `Reading ${sys}/${dia} mmHg falls in the provisional AHA/ACC Stage 1 range (130–139 systolic or 80–89 diastolic).`;
    guidance = 'Provisional category only; confirm with repeated readings.';
  } else if (sys >= cfg.elevatedSysMin && sys <= cfg.elevatedSysMax && dia <= cfg.normalDiaMax) {
    classification = 'ELEVATED';
    label = 'Elevated';
    severity = 'REVIEW';
    explanation = `Reading ${sys}/${dia} mmHg falls in the provisional AHA/ACC Elevated range (120–129 and <80).`;
  } else {
    classification = 'NORMAL';
    label = 'Normal Range';
    severity = 'INFORMATIONAL';
    explanation = `Reading ${sys}/${dia} mmHg is within the provisional AHA/ACC Normal range (<120 and <80).`;
  }

  return {
    systolic: sys,
    diastolic: dia,
    unit: 'mmHg',
    classification,
    label,
    severity,
    validity: 'VALID',
    source,
    explanation,
    guidance,
    isProvisional: true,
    measuredAt: params.measuredAt ?? null,
  };
}
