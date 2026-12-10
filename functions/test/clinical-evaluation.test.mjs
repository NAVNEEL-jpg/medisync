import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateHeartRate,
  evaluateBloodPressure,
  evaluateSpO2,
  evaluateGlucose,
  evaluateVitals,
} from '../lib/clinical_test/index.js';

test('Heart Rate classification covers resting, boundary, invalid, stale, and simulated cases', () => {
  assert.equal(evaluateHeartRate({ value: 59, context: 'RESTING' }).classification, 'BELOW_TYPICAL');
  assert.equal(evaluateHeartRate({ value: 60, context: 'RESTING' }).classification, 'TYPICAL');
  assert.equal(evaluateHeartRate({ value: 78, context: 'RESTING' }).classification, 'TYPICAL');
  assert.equal(evaluateHeartRate({ value: 100, context: 'RESTING' }).classification, 'TYPICAL');
  assert.equal(evaluateHeartRate({ value: 101, context: 'RESTING' }).classification, 'ELEVATED');
  assert.equal(evaluateHeartRate({ value: 115, context: 'RESTING' }).classification, 'ELEVATED');
  assert.equal(evaluateHeartRate({ value: 124, context: 'RESTING', source: 'SIMULATED' }).source, 'SIMULATED');
  assert.equal(evaluateHeartRate({ value: 150, context: 'RESTING' }).severity, 'URGENT');
  assert.notEqual(evaluateHeartRate({ value: 150, context: 'RESTING' }).label, 'Normal');
  assert.equal(evaluateHeartRate({ value: 0 }).classification, 'INVALID');
  assert.equal(evaluateHeartRate({ value: -5 }).classification, 'INVALID');
  assert.equal(evaluateHeartRate({ value: null }).classification, 'UNAVAILABLE');
  const stale = evaluateHeartRate({
    value: 78,
    source: 'LIVE_HARDWARE',
    measuredAt: '2026-12-10T00:00:00.000Z',
    nowMs: Date.parse('2026-12-10T01:00:00.000Z'),
  });
  assert.equal(stale.validity, 'STALE');
});

test('Blood Pressure classification enforces AHA/ACC systolic OR diastolic rules and low/invalid bounds', () => {
  assert.equal(evaluateBloodPressure({ value: '119/79' }).classification, 'NORMAL');
  assert.equal(evaluateBloodPressure({ value: '120/79' }).classification, 'ELEVATED');
  assert.equal(evaluateBloodPressure({ value: '120/80' }).classification, 'STAGE_1');
  assert.equal(evaluateBloodPressure({ value: '126/82' }).classification, 'STAGE_1');
  assert.equal(evaluateBloodPressure({ value: '124/78' }).classification, 'ELEVATED');
  assert.equal(evaluateBloodPressure({ value: '136/84' }).classification, 'STAGE_1');
  assert.equal(evaluateBloodPressure({ value: '138/86' }).classification, 'STAGE_1');
  assert.equal(evaluateBloodPressure({ value: '144/90' }).classification, 'STAGE_2');
  assert.equal(evaluateBloodPressure({ value: '180/120' }).classification, 'STAGE_2');
  assert.equal(evaluateBloodPressure({ value: '181/121' }).classification, 'SEVERE_RANGE');
  assert.equal(evaluateBloodPressure({ value: '89/59' }).classification, 'LOW_BP_RANGE');
  assert.equal(evaluateBloodPressure({ value: { systolic: null, diastolic: 80 } }).classification, 'UNAVAILABLE');
  assert.equal(evaluateBloodPressure({ value: { systolic: 120, diastolic: null } }).classification, 'UNAVAILABLE');
  assert.equal(evaluateBloodPressure({ value: 'bad-bp' }).classification, 'INVALID');
  assert.equal(evaluateBloodPressure({ value: '-10/80' }).classification, 'INVALID');
});

test('SpO2 classification handles NOT_IMPLEMENTED, signal quality, and MedlinePlus/clinical ranges', () => {
  assert.equal(evaluateSpO2({ value: 98 }).classification, 'TYPICAL');
  assert.equal(evaluateSpO2({ value: 95 }).classification, 'TYPICAL');
  assert.equal(evaluateSpO2({ value: 94 }).classification, 'BELOW_TYPICAL');
  assert.equal(evaluateSpO2({ value: 93 }).classification, 'BELOW_TYPICAL');
  assert.equal(evaluateSpO2({ value: 92 }).classification, 'CONCERNING');
  assert.equal(evaluateSpO2({ value: 90 }).classification, 'CONCERNING');
  assert.equal(evaluateSpO2({ value: 89 }).classification, 'HYPOXAEMIA_RANGE');
  assert.equal(evaluateSpO2({ value: 88 }).classification, 'IMMEDIATE_ATTENTION_RANGE');
  assert.equal(evaluateSpO2({ value: 101 }).classification, 'INVALID');
  assert.equal(evaluateSpO2({ value: 49 }).classification, 'INVALID');
  assert.equal(evaluateSpO2({ value: null }).classification, 'UNAVAILABLE');
  assert.equal(evaluateSpO2({ value: 98, spo2Status: 'NOT_IMPLEMENTED' }).validity, 'NOT_IMPLEMENTED');
  assert.equal(evaluateSpO2({ value: 98, signalQuality: 'sensor_detached' }).validity, 'UNAVAILABLE');
  assert.equal(evaluateSpO2({ value: 98, signalQuality: 'poor_signal' }).validity, 'SIGNAL_QUALITY_LOW');
});

test('Glucose & HbA1c classification enforces ADA 2026 context and hypoglycaemia levels', () => {
  assert.equal(evaluateGlucose({ value: 99, context: 'FASTING' }).classification, 'NORMAL');
  assert.equal(evaluateGlucose({ value: 100, context: 'FASTING' }).classification, 'PREDIABETES_RANGE');
  assert.equal(evaluateGlucose({ value: 112, context: 'FASTING' }).classification, 'PREDIABETES_RANGE');
  assert.equal(evaluateGlucose({ value: 126, context: 'FASTING' }).classification, 'DIABETES_RANGE');
  assert.equal(evaluateGlucose({ value: 139, context: 'OGTT_2_HOUR' }).classification, 'NORMAL');
  assert.equal(evaluateGlucose({ value: 140, context: 'OGTT_2_HOUR' }).classification, 'PREDIABETES_RANGE');
  assert.equal(evaluateGlucose({ value: 200, context: 'OGTT_2_HOUR' }).classification, 'DIABETES_RANGE');
  assert.equal(evaluateGlucose({ value: 112, context: 'RANDOM' }).classification, 'CONTEXT_REQUIRED');
  assert.equal(evaluateGlucose({ value: 248, context: 'RANDOM' }).classification, 'ELEVATED_RANDOM');
  assert.equal(evaluateGlucose({ value: '5.6%', unit: '%' }).classification, 'NORMAL');
  assert.equal(evaluateGlucose({ value: '5.7%', unit: '%' }).classification, 'PREDIABETES_RANGE');
  assert.equal(evaluateGlucose({ value: '6.5%', unit: '%' }).classification, 'DIABETES_RANGE');
  assert.equal(evaluateGlucose({ value: 54 }).classification, 'HYPOGLYCEMIA_LEVEL_1');
  assert.equal(evaluateGlucose({ value: 53 }).classification, 'HYPOGLYCEMIA_LEVEL_2');
  assert.equal(evaluateGlucose({ value: null }).classification, 'UNAVAILABLE');
  assert.equal(evaluateGlucose({ value: 112, context: 'UNKNOWN' }).classification, 'CONTEXT_REQUIRED');
});

test('Combined evaluateVitals never masks missing SpO2 as normal and preserves manual/simulated provenance', () => {
  const res = evaluateVitals({
    heartRate: 150,
    spo2: null,
    spo2Status: 'NOT_IMPLEMENTED',
    bloodPressure: '200/130',
    glucose: 112,
    glucoseContext: 'RANDOM',
    measurementSource: 'MANUAL',
    measurementContext: 'RESTING',
  });
  assert.notEqual(res.heartRate.label, 'Normal');
  assert.equal(res.spo2.validity, 'NOT_IMPLEMENTED');
  assert.equal(res.bloodPressure.classification, 'SEVERE_RANGE');
  assert.equal(res.bloodPressure.source, 'MANUAL');
  assert.equal(res.overallSeverity, 'URGENT');
});
