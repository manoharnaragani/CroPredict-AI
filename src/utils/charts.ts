import { YieldPredictionResult, YieldRecord } from '../types/index.ts';
import { runLocalYieldInference } from './modelInference.ts';

export type CropPieMetric = 'production' | 'area' | 'records';

export interface PieSlice {
  label: string;
  value: number;
  pct: number;
  color: string;
  startAngle: number;
  endAngle: number;
  recordCount: number;
  avgYield: number;
}

export interface CropYieldBarItem {
  crop: string;
  avgYield: number;
  maxYield: number;
  totalProduction: number;
  recordCount: number;
}

export interface HistoricalYieldTrendPoint {
  label: string;
  yieldTonnesPerHa: number;
  kind: 'historical' | 'predicted';
  recordCount?: number;
  ciLow?: number;
  ciHigh?: number;
}

export interface SensitivityTrendPoint {
  pctOffset: number;
  label: string;
  inputValue: number;
  predictedYield: number;
}

export interface YieldPredictionTrendBundle {
  cropMatchedLabel: string;
  historicalAvg: number | null;
  points: HistoricalYieldTrendPoint[];
  rainfallSensitivity: SensitivityTrendPoint[];
  nitrogenSensitivity: SensitivityTrendPoint[];
}

const PIE_PALETTE = [
  '#059669', // emerald-600
  '#0d9488', // teal-600
  '#d97706', // amber-600
  '#0284c7', // sky-600
  '#65a30d', // lime-600
  '#ea580c', // orange-600
  '#64748b', // slate-500 (Other)
];

const SEASON_COLORS: Record<string, string> = {
  Kharif: '#059669',
  Rabi: '#0284c7',
  'Whole Year': '#d97706',
  Zaid: '#0d9488',
  Summer: '#ea580c',
  Other: '#64748b',
};

function getRecordProduction(r: YieldRecord): number {
  if (typeof r.productionTonnes === 'number' && Number.isFinite(r.productionTonnes)) {
    return Math.max(0, r.productionTonnes);
  }
  if (typeof r.areaHa === 'number' && Number.isFinite(r.areaHa)) {
    return Math.max(0, r.areaHa * r.yieldTonnesPerHa);
  }
  return Math.max(0, r.yieldTonnesPerHa);
}

function normalizeCropKeyword(name: string): string {
  const lower = name.toLowerCase().trim();
  if (lower.includes('rice') || lower.includes('paddy')) return 'rice';
  if (lower.includes('wheat')) return 'wheat';
  if (lower.includes('sugarcane')) return 'sugarcane';
  if (lower.includes('cotton')) return 'cotton';
  if (lower.includes('maize') || lower.includes('corn')) return 'maize';
  if (lower.includes('groundnut') || lower.includes('peanut')) return 'groundnut';
  if (lower.includes('mustard') || lower.includes('rapeseed')) return 'mustard';
  if (lower.includes('chickpea') || lower.includes('bengal gram') || lower === 'gram') return 'gram';
  if (lower.includes('soybean')) return 'soybean';
  if (lower.includes('ragi') || lower.includes('finger millet')) return 'ragi';
  if (lower.includes('tur') || lower.includes('pigeon pea') || lower.includes('red gram')) return 'tur';
  if (lower.includes('jowar') || lower.includes('sorghum')) return 'jowar';
  return lower.split('(')[0].trim();
}

function buildPieSlicesFromTotals(
  entries: { label: string; value: number; recordCount: number; yieldSum: number; fixedColor?: string }[],
  maxSlices: number = 6
): PieSlice[] {
  const positive = entries
    .filter(e => e.value > 0)
    .sort((a, b) => b.value - a.value);

  if (positive.length === 0) return [];

  const grouped: typeof positive = [];
  if (positive.length <= maxSlices) {
    grouped.push(...positive);
  } else {
    grouped.push(...positive.slice(0, maxSlices - 1));
    const rest = positive.slice(maxSlices - 1);
    grouped.push({
      label: 'Other Crops',
      value: rest.reduce((acc, r) => acc + r.value, 0),
      recordCount: rest.reduce((acc, r) => acc + r.recordCount, 0),
      yieldSum: rest.reduce((acc, r) => acc + r.yieldSum, 0),
      fixedColor: PIE_PALETTE[PIE_PALETTE.length - 1],
    });
  }

  const total = grouped.reduce((acc, item) => acc + item.value, 0);
  if (total <= 0) return [];

  let currentAngle = 0;
  return grouped.map((item, idx) => {
    const fraction = item.value / total;
    const sweep = fraction * 360;
    const startAngle = currentAngle;
    const endAngle = idx === grouped.length - 1 ? 360 : currentAngle + sweep;
    currentAngle = endAngle;

    return {
      label: item.label,
      value: Math.round(item.value * 100) / 100,
      pct: Math.round(fraction * 1000) / 10,
      color: item.fixedColor || PIE_PALETTE[idx % PIE_PALETTE.length],
      startAngle,
      endAngle,
      recordCount: item.recordCount,
      avgYield: item.recordCount > 0 ? Math.round((item.yieldSum / item.recordCount) * 100) / 100 : 0,
    };
  });
}

/**
 * Generates an SVG donut ring sector path. Safely handles full-360° single-slice circles.
 */
export function describeDonutSlicePath(
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number,
  startAngleDeg: number,
  endAngleDeg: number
): string {
  const sweep = endAngleDeg - startAngleDeg;
  if (sweep >= 359.99) {
    return [
      `M ${cx} ${cy - outerRadius}`,
      `A ${outerRadius} ${outerRadius} 0 1 1 ${cx - 0.01} ${cy - outerRadius}`,
      `L ${cx - 0.01} ${cy - innerRadius}`,
      `A ${innerRadius} ${innerRadius} 0 1 0 ${cx} ${cy - innerRadius}`,
      'Z',
    ].join(' ');
  }

  const toRad = (deg: number) => ((deg - 90) * Math.PI) / 180;
  const startRad = toRad(startAngleDeg);
  const endRad = toRad(endAngleDeg);

  const x1Outer = cx + outerRadius * Math.cos(startRad);
  const y1Outer = cy + outerRadius * Math.sin(startRad);
  const x2Outer = cx + outerRadius * Math.cos(endRad);
  const y2Outer = cy + outerRadius * Math.sin(endRad);

  const x2Inner = cx + innerRadius * Math.cos(endRad);
  const y2Inner = cy + innerRadius * Math.sin(endRad);
  const x1Inner = cx + innerRadius * Math.cos(startRad);
  const y1Inner = cy + innerRadius * Math.sin(startRad);

  const largeArc = sweep > 180 ? 1 : 0;

  return [
    `M ${x1Outer.toFixed(2)} ${y1Outer.toFixed(2)}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${x2Outer.toFixed(2)} ${y2Outer.toFixed(2)}`,
    `L ${x2Inner.toFixed(2)} ${y2Inner.toFixed(2)}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${x1Inner.toFixed(2)} ${y1Inner.toFixed(2)}`,
    'Z',
  ].join(' ');
}

/**
 * Computes pie chart slices for previous crops in Overview.
 */
export function computePreviousCropsPieData(
  records: YieldRecord[],
  metric: CropPieMetric = 'production',
  maxSlices: number = 6
): PieSlice[] {
  const cropMap = new Map<string, { value: number; recordCount: number; yieldSum: number }>();

  for (const r of records) {
    const crop = r.crop || 'Unknown';
    const existing = cropMap.get(crop) || { value: 0, recordCount: 0, yieldSum: 0 };
    const inc =
      metric === 'production'
        ? getRecordProduction(r)
        : metric === 'area'
        ? r.areaHa || 0
        : 1;
    existing.value += inc;
    existing.recordCount += 1;
    existing.yieldSum += r.yieldTonnesPerHa;
    cropMap.set(crop, existing);
  }

  return buildPieSlicesFromTotals(
    Array.from(cropMap.entries()).map(([label, d]) => ({
      label,
      value: d.value,
      recordCount: d.recordCount,
      yieldSum: d.yieldSum,
    })),
    maxSlices
  );
}

/**
 * Computes seasonal breakdown pie slices (Kharif, Rabi, Whole Year, etc.) for previous crops.
 */
export function computeSeasonDistributionPieData(records: YieldRecord[]): PieSlice[] {
  const seasonMap = new Map<string, { value: number; recordCount: number; yieldSum: number }>();

  for (const r of records) {
    const rawSeason = (r.season || 'Other').trim();
    const label = rawSeason || 'Other';
    const existing = seasonMap.get(label) || { value: 0, recordCount: 0, yieldSum: 0 };
    existing.value += 1;
    existing.recordCount += 1;
    existing.yieldSum += r.yieldTonnesPerHa;
    seasonMap.set(label, existing);
  }

  return buildPieSlicesFromTotals(
    Array.from(seasonMap.entries()).map(([label, d]) => ({
      label,
      value: d.value,
      recordCount: d.recordCount,
      yieldSum: d.yieldSum,
      fixedColor: SEASON_COLORS[label] || SEASON_COLORS.Other,
    })),
    5
  );
}

/**
 * Computes top previous crops ranked by average yield (t/ha) for Overview bar visualization.
 */
export function computeTopPreviousCropsBarData(
  records: YieldRecord[],
  limit: number = 6
): CropYieldBarItem[] {
  const cropMap = new Map<string, { yieldSum: number; maxYield: number; totalProduction: number; recordCount: number }>();

  for (const r of records) {
    const crop = r.crop || 'Unknown';
    const existing = cropMap.get(crop) || {
      yieldSum: 0,
      maxYield: 0,
      totalProduction: 0,
      recordCount: 0,
    };
    existing.yieldSum += r.yieldTonnesPerHa;
    existing.maxYield = Math.max(existing.maxYield, r.yieldTonnesPerHa);
    existing.totalProduction += getRecordProduction(r);
    existing.recordCount += 1;
    cropMap.set(crop, existing);
  }

  return Array.from(cropMap.entries())
    .map(([crop, d]) => ({
      crop,
      avgYield: Math.round((d.yieldSum / d.recordCount) * 100) / 100,
      maxYield: Math.round(d.maxYield * 100) / 100,
      totalProduction: Math.round(d.totalProduction),
      recordCount: d.recordCount,
    }))
    .sort((a, b) => b.avgYield - a.avgYield)
    .slice(0, limit);
}

/**
 * Builds Historical vs Predicted Yield trend and genuine what-if input sensitivity curves
 * for display immediately after predicting crop yield.
 */
export function buildYieldPredictionTrendData(
  records: YieldRecord[],
  prediction: YieldPredictionResult,
  currentInputs: {
    crop: string;
    region: string;
    season: string;
    soilPH: number;
    soilN: number;
    soilP: number;
    soilK: number;
    temperature: number;
    rainfallMm: number;
    ndvi: number;
    farmAreaAcres: number;
  }
): YieldPredictionTrendBundle {
  const targetKeyword = normalizeCropKeyword(prediction.crop || currentInputs.crop);
  const matchingRecords = records.filter(
    r => normalizeCropKeyword(r.crop) === targetKeyword
  );

  // Aggregate by reporting year
  const yearMap = new Map<number, { sum: number; count: number }>();
  for (const r of matchingRecords) {
    const entry = yearMap.get(r.year) || { sum: 0, count: 0 };
    entry.sum += r.yieldTonnesPerHa;
    entry.count += 1;
    yearMap.set(r.year, entry);
  }

  const historicalPoints: HistoricalYieldTrendPoint[] = Array.from(yearMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([year, d]) => ({
      label: String(year),
      yieldTonnesPerHa: Math.round((d.sum / d.count) * 100) / 100,
      kind: 'historical',
      recordCount: d.count,
    }));

  const historicalAvg =
    matchingRecords.length > 0
      ? Math.round(
          (matchingRecords.reduce((acc, r) => acc + r.yieldTonnesPerHa, 0) /
            matchingRecords.length) *
            100
        ) / 100
      : null;

  const ciLow = prediction.confidenceInterval?.[0] ?? Math.round(prediction.predictedYieldTonnesPerHa * 0.94 * 100) / 100;
  const ciHigh = prediction.confidenceInterval?.[1] ?? Math.round(prediction.predictedYieldTonnesPerHa * 1.06 * 100) / 100;

  const points: HistoricalYieldTrendPoint[] = [
    ...historicalPoints,
    {
      label: 'Predicted',
      yieldTonnesPerHa: prediction.predictedYieldTonnesPerHa,
      kind: 'predicted',
      ciLow,
      ciHigh,
    },
  ];

  // Genuine model sensitivity curve across Rainfall and Nitrogen variations (-30% to +30%)
  const offsets = [-30, -15, 0, 15, 30];
  const baseInputForInference = {
    crop: currentInputs.crop,
    region: currentInputs.region,
    season: currentInputs.season,
    soil_pH: currentInputs.soilPH,
    soil_N: currentInputs.soilN,
    soil_P: currentInputs.soilP,
    soil_K: currentInputs.soilK,
    avg_temperature: currentInputs.temperature,
    rainfall_mm: currentInputs.rainfallMm,
    ndvi: currentInputs.ndvi,
    farmAreaAcres: currentInputs.farmAreaAcres,
  };

  // Preserve exact scaling relative to prediction (in case server returned slightly different value than local fallback)
  const localCurrent = runLocalYieldInference(baseInputForInference).predictedYieldTonnesPerHa;
  const scaleFactor = localCurrent > 0 ? prediction.predictedYieldTonnesPerHa / localCurrent : 1;

  const rainfallSensitivity: SensitivityTrendPoint[] = offsets.map(pctOffset => {
    const factor = 1 + pctOffset / 100;
    const val = Math.max(25, Math.round(currentInputs.rainfallMm * factor));
    const rawPred = runLocalYieldInference({
      ...baseInputForInference,
      rainfall_mm: val,
    }).predictedYieldTonnesPerHa;
    return {
      pctOffset,
      label: pctOffset === 0 ? 'Current' : `${pctOffset > 0 ? '+' : ''}${pctOffset}%`,
      inputValue: val,
      predictedYield:
        pctOffset === 0
          ? prediction.predictedYieldTonnesPerHa
          : Math.round(rawPred * scaleFactor * 100) / 100,
    };
  });

  const nitrogenSensitivity: SensitivityTrendPoint[] = offsets.map(pctOffset => {
    const factor = 1 + pctOffset / 100;
    const val = Math.max(40, Math.round(currentInputs.soilN * factor));
    const rawPred = runLocalYieldInference({
      ...baseInputForInference,
      soil_N: val,
    }).predictedYieldTonnesPerHa;
    return {
      pctOffset,
      label: pctOffset === 0 ? 'Current' : `${pctOffset > 0 ? '+' : ''}${pctOffset}%`,
      inputValue: val,
      predictedYield:
        pctOffset === 0
          ? prediction.predictedYieldTonnesPerHa
          : Math.round(rawPred * scaleFactor * 100) / 100,
    };
  });

  return {
    cropMatchedLabel: prediction.crop || currentInputs.crop,
    historicalAvg,
    points,
    rainfallSensitivity,
    nitrogenSensitivity,
  };
}
