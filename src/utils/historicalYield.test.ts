import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV } from './csv.ts';
import { DEFAULT_HISTORICAL_YIELD_CSV } from '../data/sampleYieldData.ts';
import {
  computeSimpleHistoricalYieldSummary,
  getHistoricalYieldOptions,
} from './historicalYield.ts';

test('getHistoricalYieldOptions filters crops and districts by selected state', () => {
  const records = parseCSV(DEFAULT_HISTORICAL_YIELD_CSV);
  const punjabOptions = getHistoricalYieldOptions(records, 'Punjab');

  assert.ok(punjabOptions.states.includes('Punjab'));
  assert.deepEqual(punjabOptions.crops, ['Cotton', 'Rice (Paddy)', 'Wheat']);
  assert.deepEqual(punjabOptions.districts, ['Bathinda', 'Ludhiana']);
});

test('computeSimpleHistoricalYieldSummary produces clear metrics, yearly trend, top places, and farmer summary', () => {
  const records = parseCSV(DEFAULT_HISTORICAL_YIELD_CSV);

  const summary = computeSimpleHistoricalYieldSummary(records, {
    state: 'Karnataka',
    crop: 'Sugarcane',
    district: 'All',
  });

  assert.equal(summary.hasData, true);
  assert.ok(summary.recordCount >= 10);
  assert.ok(summary.avgYieldTonnesPerHa > 80);
  assert.equal(summary.avgYieldKgPerHa, Math.round(summary.avgYieldTonnesPerHa * 1000));
  assert.ok(summary.bestYieldTonnesPerHa >= 85);
  assert.equal(summary.primarySeason, 'Whole Year');
  assert.ok(summary.yearlyTrend.length >= 2);
  assert.ok(summary.topPlaces.length > 0);
  assert.ok(summary.farmerSummaryLines.length >= 2);
  assert.ok(summary.farmerSummaryLines[0].includes('tonnes per hectare'));

  const empty = computeSimpleHistoricalYieldSummary(records, {
    state: 'Punjab',
    crop: 'Sugarcane',
    district: 'All',
  });
  assert.equal(empty.hasData, false);
  assert.equal(empty.recordCount, 0);
  assert.equal(empty.avgYieldTonnesPerHa, 0);
});
