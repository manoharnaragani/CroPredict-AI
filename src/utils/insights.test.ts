import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assessSoil,
  calculateFertilizerApplication,
  getRecommendedFertilizerDose,
} from './soil.ts';
import {
  buildStateCropSpotlightInsights,
  computeAgriculturalInsights,
  filterInsightRecords,
  getInsightFilterOptions,
} from './insights.ts';
import { parseCSV } from './csv.ts';
import { DEFAULT_HISTORICAL_YIELD_CSV } from '../data/sampleYieldData.ts';

test('assessSoil identifies nutrient excesses as well as deficits', () => {
  const highNPKSoil = assessSoil({
    pH: 6.9,
    nitrogen: 620,
    phosphorus: 40,
    potassium: 350,
  });

  assert.equal(highNPKSoil.nitrogenStatus, 'High');
  assert.equal(highNPKSoil.phosphorusStatus, 'High');
  assert.equal(highNPKSoil.potassiumStatus, 'High');
  assert.equal(highNPKSoil.deficits.nDeficit, 0);
  assert.equal(highNPKSoil.deficits.pDeficit, 0);
  assert.equal(highNPKSoil.deficits.kDeficit, 0);
  assert.equal(highNPKSoil.excesses?.nExcess, 60);
  assert.equal(highNPKSoil.excesses?.pExcess, 15);
  assert.equal(highNPKSoil.excesses?.kExcess, 70);
  assert.ok(highNPKSoil.summary.toLowerCase().includes('excess'));
});

test('calculateFertilizerApplication computes stoichiometry, field bags, and crop-specific warnings', () => {
  const lowNSoil = { pH: 5.6, nitrogen: 210, phosphorus: 8, potassium: 190 };
  const rec = getRecommendedFertilizerDose(lowNSoil, 'Rice (Paddy)');

  assert.ok(rec.recommendedUreaKgHa > 0);
  assert.ok(rec.recommendedDapKgHa > 0);
  assert.ok(rec.recommendedMopKgHa > 0);

  const calc = calculateFertilizerApplication({
    soil: lowNSoil,
    crop: 'Rice (Paddy)',
    areaAcres: 2.5,
    ureaKgHa: rec.recommendedUreaKgHa,
    dapKgHa: rec.recommendedDapKgHa,
    mopKgHa: rec.recommendedMopKgHa,
  });

  // Check exact stoichiometry: supplied P2O5 = dapKgHa * 0.46
  assert.equal(calc.suppliedP2O5KgHa, Math.round(rec.recommendedDapKgHa * 0.46 * 10) / 10);
  assert.equal(calc.suppliedK2OKgHa, Math.round(rec.recommendedMopKgHa * 0.6 * 10) / 10);
  assert.equal(calc.areaHectares, Math.round(2.5 * 0.404686 * 1000) / 1000);
  assert.ok(calc.ureaBags45Kg > 0);
  assert.ok(calc.dapBags50Kg > 0);
  assert.ok(calc.guidanceNotes.some(n => n.toLowerCase().includes('lime')));

  // Pulse crop excessive urea check
  const pulseExcess = calculateFertilizerApplication({
    soil: { pH: 6.8, nitrogen: 340, phosphorus: 18, potassium: 210 },
    crop: 'Bengal Gram (Chickpea)',
    areaAcres: 2,
    ureaKgHa: 120,
    dapKgHa: 80,
    mopKgHa: 30,
  });
  assert.equal(pulseExcess.balances[0].status, 'Excess');
  assert.ok(pulseExcess.guidanceNotes.some(n => n.toLowerCase().includes('rhizobium')));
});

test('insights analytics compute genuine state, district, crop, year, and actual-vs-predicted summaries', () => {
  const records = parseCSV(DEFAULT_HISTORICAL_YIELD_CSV);
  const options = getInsightFilterOptions(records, 'Karnataka');

  assert.ok(options.states.includes('Karnataka'));
  assert.ok(options.crops.includes('Rice (Paddy)'));
  assert.ok(options.districts.length > 0);
  assert.ok(options.years.includes(2023));

  const karnatakaRecords = filterInsightRecords(records, {
    crop: 'All',
    state: 'Karnataka',
    district: 'All',
    year: 'All',
  });
  assert.ok(karnatakaRecords.length > 0);
  assert.ok(karnatakaRecords.every(r => r.state === 'Karnataka'));

  const summary = computeAgriculturalInsights(
    records,
    { crop: 'All', state: 'All', district: 'All', year: 'All' },
    { pH: 6.8, nitrogen: 340, phosphorus: 18, potassium: 210 },
    null
  );

  assert.ok(summary.kpis.totalProductionTonnes > 0);
  assert.ok(summary.kpis.totalAreaHa > 0);
  assert.ok(summary.kpis.avgYieldTonnesPerHa > 0);
  assert.equal(summary.kpis.stateCount, 36);
  assert.ok(summary.stateProduction.length === 36);
  assert.ok(summary.districtProduction.length > 0);
  assert.ok(summary.cropYieldComparison.length > 0);
  assert.ok(summary.yearlyProductionTrends.length >= 2);
  assert.ok(summary.actualVsPredicted.length > 0);
  assert.ok(summary.actualVsPredicted.every(p => p.predictedYieldTonnesPerHa > 0));
});

test('state-crop selector options and spotlight insights work for valid, partial, and empty selections', () => {
  const records = parseCSV(DEFAULT_HISTORICAL_YIELD_CSV);
  const soil = { pH: 6.8, nitrogen: 340, phosphorus: 18, potassium: 210 };

  const punjabOptions = getInsightFilterOptions(records, 'Punjab');
  assert.deepEqual(punjabOptions.crops, ['Cotton', 'Rice (Paddy)', 'Wheat']);

  const stateCrop = buildStateCropSpotlightInsights(
    records,
    'Karnataka',
    'Sugarcane',
    soil,
    null
  );
  assert.equal(stateCrop.hasData, true);
  assert.equal(stateCrop.scope, 'state-crop');
  assert.ok(stateCrop.totalProductionTonnes > 0);
  assert.ok(stateCrop.peakYieldTonnesPerHa >= 85);
  assert.ok(stateCrop.topSubRegions.length > 0);
  assert.ok(stateCrop.seasonBreakdown.some(s => s.season === 'Whole Year'));
  assert.ok(typeof stateCrop.predictedYieldTonnesPerHa === 'number');
  assert.ok(stateCrop.highlights.length >= 2);

  const cropOnly = buildStateCropSpotlightInsights(records, 'All', 'Rice (Paddy)', soil, null);
  assert.equal(cropOnly.hasData, true);
  assert.equal(cropOnly.scope, 'crop-only');
  assert.ok(cropOnly.topSubRegions.some(r => r.name === 'Punjab' || r.name === 'West Bengal'));

  const mismatched = buildStateCropSpotlightInsights(records, 'Punjab', 'Sugarcane', soil, null);
  assert.equal(mismatched.hasData, false);
  assert.deepEqual(mismatched.availableCropsInState, ['Cotton', 'Rice (Paddy)', 'Wheat']);
  assert.equal(mismatched.avgYieldTonnesPerHa, 0);
});
