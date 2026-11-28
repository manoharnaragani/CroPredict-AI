import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildYieldPredictionTrendData,
  computePreviousCropsPieData,
  computeSeasonDistributionPieData,
  computeTopPreviousCropsBarData,
  describeDonutSlicePath,
} from './charts.ts';
import { parseCSV } from './csv.ts';
import { DEFAULT_HISTORICAL_YIELD_CSV } from '../data/sampleYieldData.ts';

test('computePreviousCropsPieData aggregates crops, caps slices with Other Crops, and sums to 100%', () => {
  const records = parseCSV(DEFAULT_HISTORICAL_YIELD_CSV);
  const slices = computePreviousCropsPieData(records, 'production', 6);

  assert.equal(slices.length, 6);
  const totalPct = slices.reduce((sum, s) => sum + s.pct, 0);
  assert.ok(Math.abs(totalPct - 100) < 0.5, `Expected ~100%, got ${totalPct}`);
  assert.equal(slices[slices.length - 1].label, 'Other Crops');
  assert.equal(slices[slices.length - 1].endAngle, 360);

  const areaSlices = computePreviousCropsPieData(records, 'area', 5);
  assert.equal(areaSlices.length, 5);
  assert.ok(areaSlices[0].value > 0);
});

test('computeSeasonDistributionPieData computes Kharif/Rabi/Whole Year slices accurately', () => {
  const records = parseCSV(DEFAULT_HISTORICAL_YIELD_CSV);
  const seasonSlices = computeSeasonDistributionPieData(records);

  assert.ok(seasonSlices.length >= 2);
  const totalRecordsCounted = seasonSlices.reduce((sum, s) => sum + s.recordCount, 0);
  assert.equal(totalRecordsCounted, records.length);
});

test('computeTopPreviousCropsBarData ranks previous crops by descending average yield', () => {
  const records = parseCSV(DEFAULT_HISTORICAL_YIELD_CSV);
  const bars = computeTopPreviousCropsBarData(records, 6);

  assert.equal(bars.length, 6);
  for (let i = 1; i < bars.length; i++) {
    assert.ok(bars[i - 1].avgYield >= bars[i].avgYield);
  }
});

test('describeDonutSlicePath handles partial slices and full-circle 360 degree single slice', () => {
  const partial = describeDonutSlicePath(80, 80, 70, 40, 0, 90);
  assert.ok(partial.startsWith('M '));
  assert.ok(partial.endsWith(' Z'));

  const fullCircle = describeDonutSlicePath(80, 80, 70, 40, 0, 360);
  assert.ok(fullCircle.includes('A 70 70 0 1 1'));
  assert.ok(fullCircle.includes('A 40 40 0 1 0'));
});

test('buildYieldPredictionTrendData combines matching historical crop records with predicted yield and sensitivity curves', () => {
  const records = parseCSV(DEFAULT_HISTORICAL_YIELD_CSV);
  const trend = buildYieldPredictionTrendData(
    records,
    {
      predictedYieldTonnesPerHa: 4.42,
      confidenceInterval: [4.15, 4.69],
      crop: 'Rice (Paddy)',
      region: 'Punjab',
      season: 'Kharif',
      selectedFeatures: ['soil_N', 'rainfall_mm'],
      cnnBigruLatentDim: 24,
      psoOptimalFitness: 0.618,
      timestamp: '10:00 AM',
    },
    {
      crop: 'Rice (Paddy)',
      region: 'Punjab',
      season: 'Kharif',
      soilPH: 6.8,
      soilN: 340,
      soilP: 18,
      soilK: 210,
      temperature: 28.5,
      rainfallMm: 650,
      ndvi: 0.68,
      farmAreaAcres: 2.5,
    }
  );

  assert.ok(trend.historicalAvg !== null && trend.historicalAvg > 0);
  assert.ok(trend.points.length >= 2);
  const lastPoint = trend.points[trend.points.length - 1];
  assert.equal(lastPoint.kind, 'predicted');
  assert.equal(lastPoint.yieldTonnesPerHa, 4.42);
  assert.equal(trend.rainfallSensitivity.length, 5);
  assert.equal(trend.nitrogenSensitivity.length, 5);
  assert.equal(trend.rainfallSensitivity[2].predictedYield, 4.42);
  assert.equal(trend.nitrogenSensitivity[2].predictedYield, 4.42);
});
