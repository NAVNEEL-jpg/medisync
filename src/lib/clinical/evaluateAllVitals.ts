import { CLINICAL_REFERENCE_CONFIG } from './clinicalConfig';
import type {
  AlertPriority,
  VitalsEvaluationInput,
  VitalsEvaluationResult,
} from './clinicalTypes';
import { evaluateBloodPressure } from './evaluateBloodPressure';
import { evaluateGlucose } from './evaluateGlucose';
import { evaluateHeartRate } from './evaluateHeartRate';
import { evaluateSpO2 } from './evaluateSpO2';

const PRIORITY_RANK: Record<AlertPriority, number> = {
  UNKNOWN: 0,
  INFORMATIONAL: 1,
  REVIEW: 2,
  HIGH: 3,
  URGENT: 4,
  EMERGENCY: 5,
};

export function evaluateVitals(input: VitalsEvaluationInput): VitalsEvaluationResult {
  const heartRate = evaluateHeartRate({
    value: input.heartRate,
    context: input.measurementContext,
    source: input.measurementSource,
    signalQuality: input.signalQuality,
    measuredAt: input.measuredAt,
    nowMs: input.nowMs,
    staleAfterMs: input.staleAfterMs,
    symptoms: input.symptoms,
  });

  const spo2 = evaluateSpO2({
    value: input.spo2,
    spo2Status: input.spo2Status,
    source: input.measurementSource,
    signalQuality: input.signalQuality,
    measuredAt: input.measuredAt,
    nowMs: input.nowMs,
    staleAfterMs: input.staleAfterMs,
  });

  const bloodPressure = evaluateBloodPressure({
    value: input.bloodPressure,
    source: input.measurementSource,
    measuredAt: input.measuredAt,
    symptoms: input.symptoms,
  });

  const glucose = evaluateGlucose({
    value: input.glucose,
    unit: input.glucoseUnit,
    context: input.glucoseContext,
    source: input.measurementSource,
    measuredAt: input.measuredAt,
    severeHypoglycemiaAssistanceRequired: input.severeHypoglycemiaAssistanceRequired,
  });

  const severities: AlertPriority[] = [
    heartRate.severity,
    spo2.severity,
    bloodPressure.severity,
    glucose.severity,
  ];
  const overallSeverity = severities.reduce<AlertPriority>(
    (best, cur) => (PRIORITY_RANK[cur] > PRIORITY_RANK[best] ? cur : best),
    'UNKNOWN'
  );

  return {
    heartRate,
    spo2,
    bloodPressure,
    glucose,
    overallSeverity,
    disclaimer: CLINICAL_REFERENCE_CONFIG.disclaimer,
  };
}
