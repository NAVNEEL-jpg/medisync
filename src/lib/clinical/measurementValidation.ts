import { CLINICAL_REFERENCE_CONFIG } from './clinicalConfig';
import type { MeasurementSource, MeasurementValidity, SignalQualityStatus } from './clinicalTypes';

export function checkMeasurementFreshness(
  measuredAt?: string | null,
  source: MeasurementSource = 'MANUAL',
  nowMs: number = Date.now(),
  staleAfterMs: number = CLINICAL_REFERENCE_CONFIG.defaultStaleAfterMs
): { isStale: boolean; ageMs: number | null } {
  if (!measuredAt || source === 'SIMULATED' || source === 'MANUAL' || source === 'IMPORTED') {
    return { isStale: false, ageMs: null };
  }
  const parsed = Date.parse(measuredAt);
  if (Number.isNaN(parsed)) {
    return { isStale: false, ageMs: null };
  }
  const ageMs = nowMs - parsed;
  return {
    isStale: ageMs > staleAfterMs,
    ageMs,
  };
}

export function checkSignalQuality(
  signalQuality?: SignalQualityStatus | null
): { ok: boolean; validity: MeasurementValidity; reason?: string } {
  if (!signalQuality || signalQuality === 'valid') {
    return { ok: true, validity: 'VALID' };
  }
  if (signalQuality === 'sensor_detached') {
    return {
      ok: false,
      validity: 'UNAVAILABLE',
      reason: 'Sensor is detached or not in skin contact.',
    };
  }
  return {
    ok: false,
    validity: 'SIGNAL_QUALITY_LOW',
    reason:
      signalQuality === 'motion_artifact'
        ? 'Motion artifact detected; reading quality is low.'
        : 'Poor optical/sensor signal quality; repeat measurement at rest.',
  };
}
