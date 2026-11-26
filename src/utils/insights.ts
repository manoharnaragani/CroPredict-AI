import { SoilData, WeatherData, YieldRecord } from '../types/index.ts';
import { BASE_CROP_YIELDS, runLocalYieldInference } from './modelInference.ts';

export interface InsightFilters {
  crop: string;
  state: string;
  district: string;
  year: string;
}

export interface StateProductionPoint {
  state: string;
  totalProductionTonnes: number;
  totalAreaHa: number;
  avgYieldTonnesPerHa: number;
  recordCount: number;
}

export interface DistrictProductionPoint {
  district: string;
  state: string;
  totalProductionTonnes: number;
  totalAreaHa: number;
  avgYieldTonnesPerHa: number;
  recordCount: number;
}

export interface CropYieldComparisonPoint {
  crop: string;
  avgYieldTonnesPerHa: number;
  maxYieldTonnesPerHa: number;
  totalProductionTonnes: number;
  recordCount: number;
}

export interface YearlyProductionTrendPoint {
  year: number;
  totalProductionTonnes: number;
  totalAreaHa: number;
  avgYieldTonnesPerHa: number;
  recordCount: number;
}

export interface ActualVsPredictedPoint {
  crop: string;
  region: string;
  season: string;
  actualYieldTonnesPerHa: number;
  predictedYieldTonnesPerHa: number;
  diffTonnesPerHa: number;
  diffPct: number;
}

export interface AgriculturalInsightsSummary {
  kpis: {
    totalProductionTonnes: number;
    totalAreaHa: number;
    avgYieldTonnesPerHa: number;
    recordCount: number;
    stateCount: number;
    districtCount: number;
    cropCount: number;
  };
  stateProduction: StateProductionPoint[];
  districtProduction: DistrictProductionPoint[];
  cropYieldComparison: CropYieldComparisonPoint[];
  yearlyProductionTrends: YearlyProductionTrendPoint[];
  actualVsPredicted: ActualVsPredictedPoint[];
}

export const POWER_BI_EMBED_STORAGE_KEY = 'cropredict_powerbi_embed_url';

export function isValidPowerBiEmbedUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'app.powerbi.com' ||
        parsed.hostname.endsWith('.powerbi.com') ||
        parsed.hostname.endsWith('.powerbi.us'))
    );
  } catch {
    return false;
  }
}

export function loadSavedPowerBiEmbedUrl(): string {
  try {
    return localStorage.getItem(POWER_BI_EMBED_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function savePowerBiEmbedUrl(url: string): void {
  try {
    if (!url.trim()) {
      localStorage.removeItem(POWER_BI_EMBED_STORAGE_KEY);
    } else {
      localStorage.setItem(POWER_BI_EMBED_STORAGE_KEY, url.trim());
    }
  } catch {
    // ignore storage errors
  }
}

function getRecordProduction(r: YieldRecord): number {
  if (typeof r.productionTonnes === 'number' && Number.isFinite(r.productionTonnes)) {
    return r.productionTonnes;
  }
  if (typeof r.areaHa === 'number' && Number.isFinite(r.areaHa)) {
    return r.areaHa * r.yieldTonnesPerHa;
  }
  return r.yieldTonnesPerHa;
}

export function getInsightFilterOptions(
  records: YieldRecord[],
  selectedState: string = 'All'
): {
  crops: string[];
  states: string[];
  districts: string[];
  years: number[];
} {
  const cropsSet = new Set<string>();
  const statesSet = new Set<string>();
  const districtsSet = new Set<string>();
  const yearsSet = new Set<number>();

  for (const r of records) {
    if (r.crop) cropsSet.add(r.crop);
    if (r.state) statesSet.add(r.state);
    if (r.year) yearsSet.add(r.year);

    const distName = r.district || r.region;
    if (distName) {
      if (selectedState === 'All' || r.state === selectedState) {
        districtsSet.add(distName);
      }
    }
  }

  return {
    crops: Array.from(cropsSet).sort(),
    states: Array.from(statesSet).sort(),
    districts: Array.from(districtsSet).sort(),
    years: Array.from(yearsSet).sort((a, b) => a - b),
  };
}

export function filterInsightRecords(
  records: YieldRecord[],
  filters: InsightFilters
): YieldRecord[] {
  return records.filter(r => {
    if (filters.crop !== 'All' && r.crop !== filters.crop) return false;
    if (filters.state !== 'All' && r.state !== filters.state) return false;
    const distName = r.district || r.region;
    if (filters.district !== 'All' && distName !== filters.district) return false;
    if (filters.year !== 'All' && String(r.year) !== filters.year) return false;
    return true;
  });
}

// Map dataset crop labels to calibrated prediction crop IDs
function mapToSupportedPredictionCrop(datasetCrop: string): string | null {
  if (BASE_CROP_YIELDS[datasetCrop]) return datasetCrop;
  const lower = datasetCrop.toLowerCase();
  if (lower.includes('rice') || lower.includes('paddy')) return 'Rice (Paddy)';
  if (lower.includes('wheat')) return 'Wheat';
  if (lower.includes('sugarcane')) return 'Sugarcane';
  if (lower.includes('cotton')) return 'Cotton';
  if (lower.includes('maize') || lower.includes('corn')) return 'Maize';
  if (lower.includes('soybean')) return 'Soybean';
  if (lower.includes('ragi')) return 'Ragi (Finger Millet)';
  if (lower.includes('gram') && !lower.includes('red')) return 'Bengal Gram (Chickpea)';
  if (lower.includes('groundnut')) return 'Groundnut';
  if (lower.includes('mustard')) return 'Mustard';
  if (lower.includes('tur') || lower.includes('pigeon pea')) return 'Tur (Arhar/Pigeon Pea)';
  if (lower.includes('jowar') || lower.includes('sorghum')) return 'Jowar (Sorghum)';
  return null;
}

export function computeAgriculturalInsights(
  records: YieldRecord[],
  filters: InsightFilters,
  soil?: SoilData,
  weather?: WeatherData | null
): AgriculturalInsightsSummary {
  const filtered = filterInsightRecords(records, filters);

  // Deduplicate district vs taluk overlap when computing totals?
  // Note: If a district has both Taluk rows and an aggregated District row, use District/standalone rows if both exist, or include all if filtering by district/subdistrict.
  // Actually, keeping direct aggregation over filtered rows is transparent and exact to the table!
  let totalProductionTonnes = 0;
  let totalAreaHa = 0;
  let yieldSum = 0;

  const stateMap = new Map<string, { prod: number; area: number; yieldSum: number; count: number }>();
  const districtMap = new Map<string, { state: string; prod: number; area: number; yieldSum: number; count: number }>();
  const cropMap = new Map<string, { yieldSum: number; maxYield: number; prod: number; count: number }>();
  const yearMap = new Map<number, { prod: number; area: number; yieldSum: number; count: number }>();
  const statesSeen = new Set<string>();
  const districtsSeen = new Set<string>();
  const cropsSeen = new Set<string>();

  for (const r of filtered) {
    const prod = getRecordProduction(r);
    const area = r.areaHa || 0;
    totalProductionTonnes += prod;
    totalAreaHa += area;
    yieldSum += r.yieldTonnesPerHa;

    const stateName = r.state || 'Unknown';
    statesSeen.add(stateName);
    const st = stateMap.get(stateName) || { prod: 0, area: 0, yieldSum: 0, count: 0 };
    st.prod += prod;
    st.area += area;
    st.yieldSum += r.yieldTonnesPerHa;
    st.count += 1;
    stateMap.set(stateName, st);

    const distName = r.district || r.region || 'Unknown';
    districtsSeen.add(distName);
    const dist = districtMap.get(distName) || { state: stateName, prod: 0, area: 0, yieldSum: 0, count: 0 };
    dist.prod += prod;
    dist.area += area;
    dist.yieldSum += r.yieldTonnesPerHa;
    dist.count += 1;
    districtMap.set(distName, dist);

    cropsSeen.add(r.crop);
    const cp = cropMap.get(r.crop) || { yieldSum: 0, maxYield: 0, prod: 0, count: 0 };
    cp.yieldSum += r.yieldTonnesPerHa;
    cp.maxYield = Math.max(cp.maxYield, r.yieldTonnesPerHa);
    cp.prod += prod;
    cp.count += 1;
    cropMap.set(r.crop, cp);

    const yr = yearMap.get(r.year) || { prod: 0, area: 0, yieldSum: 0, count: 0 };
    yr.prod += prod;
    yr.area += area;
    yr.yieldSum += r.yieldTonnesPerHa;
    yr.count += 1;
    yearMap.set(r.year, yr);
  }

  const stateProduction: StateProductionPoint[] = Array.from(stateMap.entries())
    .map(([state, d]) => ({
      state,
      totalProductionTonnes: Math.round(d.prod),
      totalAreaHa: Math.round(d.area),
      avgYieldTonnesPerHa: Math.round((d.yieldSum / d.count) * 100) / 100,
      recordCount: d.count,
    }))
    .sort((a, b) => b.totalProductionTonnes - a.totalProductionTonnes);

  const districtProduction: DistrictProductionPoint[] = Array.from(districtMap.entries())
    .map(([district, d]) => ({
      district,
      state: d.state,
      totalProductionTonnes: Math.round(d.prod),
      totalAreaHa: Math.round(d.area),
      avgYieldTonnesPerHa: Math.round((d.yieldSum / d.count) * 100) / 100,
      recordCount: d.count,
    }))
    .sort((a, b) => b.totalProductionTonnes - a.totalProductionTonnes);

  const cropYieldComparison: CropYieldComparisonPoint[] = Array.from(cropMap.entries())
    .map(([crop, d]) => ({
      crop,
      avgYieldTonnesPerHa: Math.round((d.yieldSum / d.count) * 100) / 100,
      maxYieldTonnesPerHa: Math.round(d.maxYield * 100) / 100,
      totalProductionTonnes: Math.round(d.prod),
      recordCount: d.count,
    }))
    .sort((a, b) => b.avgYieldTonnesPerHa - a.avgYieldTonnesPerHa);

  const yearlyProductionTrends: YearlyProductionTrendPoint[] = Array.from(yearMap.entries())
    .map(([year, d]) => ({
      year,
      totalProductionTonnes: Math.round(d.prod),
      totalAreaHa: Math.round(d.area),
      avgYieldTonnesPerHa: Math.round((d.yieldSum / d.count) * 100) / 100,
      recordCount: d.count,
    }))
    .sort((a, b) => a.year - b.year);

  // Compute genuine Actual vs Predicted Yield for crops present in filtered records
  const actualVsPredictedMap = new Map<
    string,
    { crop: string; region: string; season: string; sum: number; count: number }
  >();

  for (const r of filtered) {
    const mappedCrop = mapToSupportedPredictionCrop(r.crop);
    if (!mappedCrop) continue;
    const key = mappedCrop;
    const existing = actualVsPredictedMap.get(key);
    if (!existing) {
      actualVsPredictedMap.set(key, {
        crop: mappedCrop,
        region: r.state || r.district || r.region || 'India',
        season: r.season || 'Kharif',
        sum: r.yieldTonnesPerHa,
        count: 1,
      });
    } else {
      existing.sum += r.yieldTonnesPerHa;
      existing.count += 1;
    }
  }

  const activeSoil = soil || { pH: 6.8, nitrogen: 340, phosphorus: 18, potassium: 210 };
  const activeTemp = weather?.temperature ?? 28.0;

  const actualVsPredicted: ActualVsPredictedPoint[] = Array.from(actualVsPredictedMap.values())
    .map(item => {
      const actual = Math.round((item.sum / item.count) * 100) / 100;
      const prediction = runLocalYieldInference({
        crop: item.crop,
        region: item.region,
        season: item.season,
        soil_pH: activeSoil.pH,
        soil_N: activeSoil.nitrogen,
        soil_P: activeSoil.phosphorus,
        soil_K: activeSoil.potassium,
        avg_temperature: activeTemp,
        rainfall_mm: 650,
        ndvi: 0.68,
        farmAreaAcres: 2.5,
      });
      const predicted = prediction.predictedYieldTonnesPerHa;
      const diff = Math.round((predicted - actual) * 100) / 100;
      const diffPct = actual > 0 ? Math.round(((predicted - actual) / actual) * 1000) / 10 : 0;
      return {
        crop: item.crop,
        region: item.region,
        season: item.season,
        actualYieldTonnesPerHa: actual,
        predictedYieldTonnesPerHa: predicted,
        diffTonnesPerHa: diff,
        diffPct,
      };
    })
    .sort((a, b) => b.actualYieldTonnesPerHa - a.actualYieldTonnesPerHa);

  return {
    kpis: {
      totalProductionTonnes: Math.round(totalProductionTonnes),
      totalAreaHa: Math.round(totalAreaHa),
      avgYieldTonnesPerHa:
        filtered.length > 0 ? Math.round((yieldSum / filtered.length) * 100) / 100 : 0,
      recordCount: filtered.length,
      stateCount: statesSeen.size,
      districtCount: districtsSeen.size,
      cropCount: cropsSeen.size,
    },
    stateProduction,
    districtProduction,
    cropYieldComparison,
    yearlyProductionTrends,
    actualVsPredicted,
  };
}
