import { CLINICAL_REFERENCE_CONFIG } from './clinicalConfig';
import type {
  BaseVitalEvaluation,
  MeasurementSource,
  SignalQualityStatus,
  SpO2Classification,
} from './clinicalTypes';
import { checkMeasurementFreshness, checkSignalQuality } from './measurementValidation';

export function evaluateSpO2(params: {
  value?: number | null;
  spo2Status?: 'MEASURED' | 'NOT_IMPLEMENTED' | 'UNAVAILABLE' | 'SIMULATED';
  source?: MeasurementSource;
  signalQuality?: SignalQualityStatus | null;
  measuredAt?: string | null;
  nowMs?: number;
  staleAfterMs?: number;
}): BaseVitalEvaluation<SpO2Classification> {
  const source: MeasurementSource = params.source || 'MANUAL';

  if (params.spo2Status === 'NOT_IMPLEMENTED') {
    return {
      value: null,
      unit: '%',
      classification: 'UNAVAILABLE',
      label: 'Not Implemented',
      severity: 'UNKNOWN',
      validity: 'NOT_IMPLEMENTED',
      source,
      explanation: 'SpO₂ calculation is not available in the current firmware.',
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  const val = params.value;
  if (val === null || val === undefined || typeof val !== 'number' || Number.isNaN(val)) {
    return {
      value: null,
      unit: '%',
      classification: 'UNAVAILABLE',
      label: 'Unavailable',
      severity: 'UNKNOWN',
      validity: 'UNAVAILABLE',
      source,
      explanation: 'No SpO₂ measurement is currently available.',
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  const { min, max } = CLINICAL_REFERENCE_CONFIG.technicalBounds.spo2;
  if (val < min || val > max) {
    return {
      value: val,
      unit: '%',
      classification: 'INVALID',
      label: 'Invalid Reading',
      severity: 'REVIEW',
      validity: 'INVALID',
      source,
      explanation: `SpO₂ ${val}% is outside valid bounds (${min}–${max}%).`,
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  const quality = checkSignalQuality(params.signalQuality);
  if (!quality.ok) {
    return {
      value: val,
      unit: '%',
      classification: 'UNAVAILABLE',
      label: 'Low Signal Quality',
      severity: 'UNKNOWN',
      validity: quality.validity,
      source,
      explanation: quality.reason || 'Signal quality is insufficient for SpO₂ interpretation.',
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
      unit: '%',
      classification: 'UNAVAILABLE',
      label: 'Stale Reading',
      severity: 'REVIEW',
      validity: 'STALE',
      source,
      explanation: 'SpO₂ reading is stale; a fresh measurement is required.',
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  const cfg = CLINICAL_REFERENCE_CONFIG.spo2Adult;

  if (val <= cfg.immediateAttentionMax) {
    return {
      value: val,
      unit: '%',
      classification: 'IMMEDIATE_ATTENTION_RANGE',
      label: 'Urgent Attention Range (<=88%)',
      severity: 'URGENT',
      validity: 'VALID',
      source,
      explanation: `SpO₂ ${val}% is at or below 88% (immediate medical attention reference in home-monitoring guidance).`,
      guidance: 'Check sensor placement/warmth promptly, but seek immediate medical care if urgent symptoms are present.',
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  if (val < cfg.concerningMin) {
    return {
      value: val,
      unit: '%',
      classification: 'HYPOXAEMIA_RANGE',
      label: 'Hypoxaemia Range (<90%)',
      severity: 'URGENT',
      validity: 'VALID',
      source,
      explanation: `SpO₂ ${val}% is below 90% (hypoxaemia reference range).`,
      guidance: 'Verify finger placement/signal quality and seek prompt clinical evaluation.',
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  if (val < cfg.belowTypicalMin) {
    return {
      value: val,
      unit: '%',
      classification: 'CONCERNING',
      label: 'Concerning (90–92%)',
      severity: 'HIGH',
      validity: 'VALID',
      source,
      explanation: `SpO₂ ${val}% is in the 90–92% range; prompt clinical assessment is recommended.`,
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  if (val < cfg.typicalMin) {
    return {
      value: val,
      unit: '%',
      classification: 'BELOW_TYPICAL',
      label: 'Below Typical (93–94%)',
      severity: 'REVIEW',
      validity: 'VALID',
      source,
      explanation: `SpO₂ ${val}% is slightly below typical sea-level adult reference (95–100%); context and reassessment needed.`,
      isProvisional: true,
      measuredAt: params.measuredAt ?? null,
    };
  }

  return {
    value: val,
    unit: '%',
    classification: 'TYPICAL',
    label: 'Typical Reference (95–100%)',
    severity: 'INFORMATIONAL',
    validity: 'VALID',
    source,
    explanation: `SpO₂ ${val}% is within the typical sea-level adult reference (95–100%). Individual targets vary in chronic lung disease or altitude.`,
    isProvisional: true,
    measuredAt: params.measuredAt ?? null,
  };
}
