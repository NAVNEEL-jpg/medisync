import { CLINICAL_REFERENCE_CONFIG } from './clinicalConfig';
import type {
  BaseVitalEvaluation,
  HeartRateClassification,
  MeasurementContext,
  MeasurementSource,
  SignalQualityStatus,
} from './clinicalTypes';
import { checkMeasurementFreshness, checkSignalQuality } from './measurementValidation';

export function evaluateHeartRate(params: {
  value?: number | null;
  context?: MeasurementContext;
  source?: MeasurementSource;
  signalQuality?: SignalQualityStatus | null;
  measuredAt?: string | null;
  nowMs?: number;
  staleAfterMs?: number;
  symptoms?: string[];
}): BaseVitalEvaluation<HeartRateClassification> {
  const source: MeasurementSource = params.source || 'MANUAL';
  const context: MeasurementContext = params.context || 'RESTING';
  const val = params.value;

  if (val === null || val === undefined || typeof val !== 'number' || Number.isNaN(val)) {
    return {
      value: null,
      unit: 'bpm',
      classification: 'UNAVAILABLE',
      label: 'Unavailable',
      severity: 'UNKNOWN',
      validity: 'UNAVAILABLE',
      source,
      explanation: 'No heart-rate measurement is currently available.',
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  const { min, max } = CLINICAL_REFERENCE_CONFIG.technicalBounds.heartRate;
  if (val <= 0 || val < min || val > max) {
    return {
      value: val,
      unit: 'bpm',
      classification: 'INVALID',
      label: 'Invalid Reading',
      severity: 'REVIEW',
      validity: 'INVALID',
      source,
      explanation: `Heart rate ${val} bpm is outside the technical acceptance window (${min}–${max} bpm).`,
      guidance: 'Check sensor placement or re-enter the measurement.',
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  const quality = checkSignalQuality(params.signalQuality);
  if (!quality.ok) {
    return {
      value: val,
      unit: 'bpm',
      classification: 'UNAVAILABLE',
      label: 'Low Signal Quality',
      severity: 'UNKNOWN',
      validity: quality.validity,
      source,
      explanation: quality.reason || 'Signal quality is insufficient for heart-rate classification.',
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  const freshness = checkMeasurementFreshness(
    params.measuredAt,
    source,
    params.nowMs,
    params.staleAfterMs
  );
  if (freshness.isStale) {
    return {
      value: val,
      unit: 'bpm',
      classification: 'CONTEXT_REQUIRED',
      label: 'Stale Reading',
      severity: 'REVIEW',
      validity: 'STALE',
      source,
      explanation: 'Heart-rate reading is stale; a fresh measurement is required.',
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  if (context === 'ACTIVE' || context === 'POST_EXERCISE' || context === 'UNKNOWN') {
    return {
      value: val,
      unit: 'bpm',
      classification: 'CONTEXT_REQUIRED',
      label: 'Context Required',
      severity: val >= CLINICAL_REFERENCE_CONFIG.heartRateAdultResting.urgentHigh ? 'HIGH' : 'INFORMATIONAL',
      validity: 'VALID',
      source,
      explanation: 'Context required — resting HR comparison may not apply during activity or unknown state.',
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  const { typicalMin, typicalMax, urgentHigh, urgentLow } =
    CLINICAL_REFERENCE_CONFIG.heartRateAdultResting;
  const hasUrgentSymptoms = Boolean(params.symptoms && params.symptoms.length > 0);

  if (val < typicalMin) {
    return {
      value: val,
      unit: 'bpm',
      classification: 'BELOW_TYPICAL',
      label: 'Below Typical Resting Range',
      severity: val <= urgentLow || hasUrgentSymptoms ? 'URGENT' : 'REVIEW',
      validity: 'VALID',
      source,
      explanation: `Resting heart rate ${val} bpm is below the provisional adult resting reference (${typicalMin}–${typicalMax} bpm).`,
      guidance: 'Does not automatically indicate dangerous bradycardia; assess symptoms, sleep, and medications.',
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  if (val > typicalMax) {
    return {
      value: val,
      unit: 'bpm',
      classification: 'ELEVATED',
      label: 'Elevated Resting HR',
      severity: val >= urgentHigh || hasUrgentSymptoms ? 'URGENT' : 'REVIEW',
      validity: 'VALID',
      source,
      explanation: `Resting heart rate ${val} bpm is above the provisional adult resting reference (${typicalMin}–${typicalMax} bpm).`,
      guidance: 'Repeat at rest; seek prompt clinical assessment if persistent or accompanied by chest pain or breathlessness.',
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  return {
    value: val,
    unit: 'bpm',
    classification: 'TYPICAL',
    label: 'Typical Adult Reference',
    severity: 'INFORMATIONAL',
    validity: 'VALID',
    source,
    explanation: `Within the provisional adult resting reference range (${typicalMin}–${typicalMax} bpm).`,
    isProvisional: true,
    measuredAt: params.measuredAt ?? null,
  };
}
