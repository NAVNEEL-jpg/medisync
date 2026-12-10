export type MeasurementSource =
  | 'LIVE_HARDWARE'
  | 'MANUAL'
  | 'SIMULATED'
  | 'IMPORTED';

export type MeasurementValidity =
  | 'VALID'
  | 'INVALID'
  | 'STALE'
  | 'UNAVAILABLE'
  | 'NOT_IMPLEMENTED'
  | 'SIGNAL_QUALITY_LOW';

export type AlertPriority =
  | 'INFORMATIONAL'
  | 'REVIEW'
  | 'HIGH'
  | 'URGENT'
  | 'EMERGENCY'
  | 'UNKNOWN';

export type MeasurementContext =
  | 'RESTING'
  | 'ACTIVE'
  | 'POST_EXERCISE'
  | 'SLEEP'
  | 'UNKNOWN';

export type GlucoseMeasurementContext =
  | 'FASTING'
  | 'RANDOM'
  | 'POST_MEAL'
  | 'OGTT_2_HOUR'
  | 'CGM'
  | 'UNKNOWN';

export type SignalQualityStatus =
  | 'valid'
  | 'poor_signal'
  | 'motion_artifact'
  | 'sensor_detached';

export type HeartRateClassification =
  | 'TYPICAL'
  | 'BELOW_TYPICAL'
  | 'ELEVATED'
  | 'CONTEXT_REQUIRED'
  | 'UNAVAILABLE'
  | 'INVALID';

export type BloodPressureClassification =
  | 'NORMAL'
  | 'ELEVATED'
  | 'STAGE_1'
  | 'STAGE_2'
  | 'SEVERE_RANGE'
  | 'LOW_BP_RANGE'
  | 'UNAVAILABLE'
  | 'INVALID';

export type SpO2Classification =
  | 'TYPICAL'
  | 'BELOW_TYPICAL'
  | 'CONCERNING'
  | 'HYPOXAEMIA_RANGE'
  | 'IMMEDIATE_ATTENTION_RANGE'
  | 'UNAVAILABLE'
  | 'INVALID';

export type GlucoseClassification =
  | 'NORMAL'
  | 'PREDIABETES_RANGE'
  | 'DIABETES_RANGE'
  | 'HYPOGLYCEMIA_LEVEL_1'
  | 'HYPOGLYCEMIA_LEVEL_2'
  | 'HYPOGLYCEMIA_LEVEL_3'
  | 'ELEVATED_RANDOM'
  | 'CONTEXT_REQUIRED'
  | 'UNAVAILABLE'
  | 'INVALID';

export interface BaseVitalEvaluation<TClass extends string> {
  value: number | null;
  unit: string;
  classification: TClass;
  label: string;
  severity: AlertPriority;
  validity: MeasurementValidity;
  source: MeasurementSource;
  explanation: string;
  guidance?: string;
  isProvisional: true;
  measuredAt?: string | null;
}

export interface BloodPressureEvaluation {
  systolic: number | null;
  diastolic: number | null;
  unit: 'mmHg';
  classification: BloodPressureClassification;
  label: string;
  severity: AlertPriority;
  validity: MeasurementValidity;
  source: MeasurementSource;
  explanation: string;
  guidance?: string;
  isProvisional: true;
  measuredAt?: string | null;
}

export interface GlucoseEvaluation extends BaseVitalEvaluation<GlucoseClassification> {
  context: GlucoseMeasurementContext;
  measurementType: 'PLASMA_GLUCOSE' | 'HBA1C';
}

export interface VitalsEvaluationInput {
  heartRate?: number | null;
  spo2?: number | null;
  spo2Status?: 'MEASURED' | 'NOT_IMPLEMENTED' | 'UNAVAILABLE' | 'SIMULATED';
  bloodPressure?: string | { systolic?: number | null; diastolic?: number | null } | null;
  glucose?: number | string | null;
  glucoseUnit?: 'mg/dL' | '%';
  glucoseContext?: GlucoseMeasurementContext;
  severeHypoglycemiaAssistanceRequired?: boolean;
  measurementContext?: MeasurementContext;
  measurementSource?: MeasurementSource;
  signalQuality?: SignalQualityStatus | null;
  measuredAt?: string | null;
  nowMs?: number;
  staleAfterMs?: number;
  symptoms?: string[];
}

export interface VitalsEvaluationResult {
  heartRate: BaseVitalEvaluation<HeartRateClassification>;
  spo2: BaseVitalEvaluation<SpO2Classification>;
  bloodPressure: BloodPressureEvaluation;
  glucose: GlucoseEvaluation;
  overallSeverity: AlertPriority;
  disclaimer: string;
}
