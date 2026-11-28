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

function getRecordProduction(r: YieldRecord): number {
  if (typeof r.productionTonnes === 'number' && Number.isFinite(r.productionTonnes)) {
    return r.productionTonnes;
  }
  if (typeof r.areaHa === 'number' && Number.isFinite(r.areaHa)) {
    return r.areaHa * r.yieldTonnesPerHa;
  }
  return r.yieldTonnesPerHa;
}

export interface StateCropRegionRank {
  name: string;
  parentLabel: string;
  totalProductionTonnes: number;
  totalAreaHa: number;
  avgYieldTonnesPerHa: number;
  peakYieldTonnesPerHa: number;
  recordCount: number;
}

export interface SeasonInsightBreakdown {
  season: string;
  totalProductionTonnes: number;
  avgYieldTonnesPerHa: number;
  sharePct: number;
  recordCount: number;
}

export interface StateCropSpotlight {
  hasData: boolean;
  scope: 'state-crop' | 'state-only' | 'crop-only' | 'all-india';
  state: string;
  crop: string;
  recordCount: number;
  totalProductionTonnes: number;
  totalAreaHa: number;
  avgYieldTonnesPerHa: number;
  peakYieldTonnesPerHa: number;
  topLocationLabel: string;
  nationalCropAvgYield: number | null;
  vsNationalPct: number | null;
  stateCropProductionRank: number | null;
  stateCropTotalCrops: number | null;
  predictedYieldTonnesPerHa: number | null;
  topSubRegions: StateCropRegionRank[];
  seasonBreakdown: SeasonInsightBreakdown[];
  availableCropsInState: string[];
  highlights: string[];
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
    if (r.state) statesSet.add(r.state);
    if (r.year) yearsSet.add(r.year);

    if (r.crop && (selectedState === 'All' || r.state === selectedState)) {
      cropsSet.add(r.crop);
    }

    const distName = r.district || r.region;
    if (distName && (selectedState === 'All' || r.state === selectedState)) {
      districtsSet.add(distName);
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

export function buildStateCropSpotlightInsights(
  records: YieldRecord[],
  selectedState: string,
  selectedCrop: string,
  soil?: SoilData,
  weather?: WeatherData | null
): StateCropSpotlight {
  const scope: StateCropSpotlight['scope'] =
    selectedState !== 'All' && selectedCrop !== 'All'
      ? 'state-crop'
      : selectedState !== 'All'
      ? 'state-only'
      : selectedCrop !== 'All'
      ? 'crop-only'
      : 'all-india';

  const matching = records.filter(r => {
    if (selectedState !== 'All' && r.state !== selectedState) return false;
    if (selectedCrop !== 'All' && r.crop !== selectedCrop) return false;
    return true;
  });

  const availableCropsInStateSet = new Set<string>();
  const stateCropProdMap = new Map<string, number>();

  if (selectedState !== 'All') {
    for (const r of records) {
      if (r.state !== selectedState) continue;
      if (r.crop) {
        availableCropsInStateSet.add(r.crop);
        stateCropProdMap.set(r.crop, (stateCropProdMap.get(r.crop) || 0) + getRecordProduction(r));
      }
    }
  }

  const availableCropsInState = Array.from(availableCropsInStateSet).sort();

  if (matching.length === 0) {
    return {
      hasData: false,
      scope,
      state: selectedState,
      crop: selectedCrop,
      recordCount: 0,
      totalProductionTonnes: 0,
      totalAreaHa: 0,
      avgYieldTonnesPerHa: 0,
      peakYieldTonnesPerHa: 0,
      topLocationLabel: 'N/A',
      nationalCropAvgYield: null,
      vsNationalPct: null,
      stateCropProductionRank: null,
      stateCropTotalCrops: availableCropsInState.length || null,
      predictedYieldTonnesPerHa: null,
      topSubRegions: [],
      seasonBreakdown: [],
      availableCropsInState,
      highlights: [
        selectedState !== 'All' && selectedCrop !== 'All'
          ? `No dataset records found for ${selectedCrop} in ${selectedState}. Select one of the available crops in ${selectedState} to inspect insights.`
          : 'No dataset records matched your current State and Crop selection.',
      ],
    };
  }

  let totalProductionTonnes = 0;
  let totalAreaHa = 0;
  let yieldSum = 0;
  let peakYield = -Infinity;
  let topLocationLabel = 'N/A';

  const subRegionMap = new Map<
    string,
    { parentLabel: string; prod: number; area: number; yieldSum: number; maxYield: number; count: number }
  >();
  const seasonMap = new Map<string, { prod: number; yieldSum: number; count: number }>();

  for (const r of matching) {
    const prod = getRecordProduction(r);
    const area = r.areaHa || 0;
    totalProductionTonnes += prod;
    totalAreaHa += area;
    yieldSum += r.yieldTonnesPerHa;

    const locationParts = [r.subdistrict, r.district || r.region, r.state].filter(Boolean);
    const locLabel = locationParts.slice(0, 2).join(', ') || r.state || 'Region';

    if (r.yieldTonnesPerHa > peakYield) {
      peakYield = r.yieldTonnesPerHa;
      topLocationLabel = locLabel;
    }

    const subKey =
      selectedState === 'All'
        ? r.state || 'Unknown'
        : r.subdistrict || r.district || r.region || r.state || 'Unknown';
    const parentLabel =
      selectedState === 'All' ? `${r.district || r.region || 'Statewide'}` : r.district || r.state || '';

    const sub = subRegionMap.get(subKey) || {
      parentLabel,
      prod: 0,
      area: 0,
      yieldSum: 0,
      maxYield: 0,
      count: 0,
    };
    sub.prod += prod;
    sub.area += area;
    sub.yieldSum += r.yieldTonnesPerHa;
    sub.maxYield = Math.max(sub.maxYield, r.yieldTonnesPerHa);
    sub.count += 1;
    subRegionMap.set(subKey, sub);

    const seasonName = r.season || 'Annual';
    const sea = seasonMap.get(seasonName) || { prod: 0, yieldSum: 0, count: 0 };
    sea.prod += prod;
    sea.yieldSum += r.yieldTonnesPerHa;
    sea.count += 1;
    seasonMap.set(seasonName, sea);
  }

  const avgYieldTonnesPerHa = Math.round((yieldSum / matching.length) * 100) / 100;
  const peakYieldTonnesPerHa = Math.round(peakYield * 100) / 100;

  let nationalCropAvgYield: number | null = null;
  let vsNationalPct: number | null = null;
  if (selectedCrop !== 'All') {
    const nationalRows = records.filter(r => r.crop === selectedCrop);
    if (nationalRows.length > 0) {
      const natAvg =
        nationalRows.reduce((acc, r) => acc + r.yieldTonnesPerHa, 0) / nationalRows.length;
      nationalCropAvgYield = Math.round(natAvg * 100) / 100;
      if (selectedState !== 'All' && natAvg > 0) {
        vsNationalPct = Math.round(((avgYieldTonnesPerHa - natAvg) / natAvg) * 1000) / 10;
      }
    }
  }

  let stateCropProductionRank: number | null = null;
  let stateCropTotalCrops: number | null = null;
  if (selectedState !== 'All' && stateCropProdMap.size > 0) {
    stateCropTotalCrops = stateCropProdMap.size;
    if (selectedCrop !== 'All') {
      const ranked = Array.from(stateCropProdMap.entries()).sort((a, b) => b[1] - a[1]);
      const idx = ranked.findIndex(([c]) => c === selectedCrop);
      stateCropProductionRank = idx >= 0 ? idx + 1 : null;
    }
  }

  const topSubRegions: StateCropRegionRank[] = Array.from(subRegionMap.entries())
    .map(([name, d]) => ({
      name,
      parentLabel: d.parentLabel,
      totalProductionTonnes: Math.round(d.prod),
      totalAreaHa: Math.round(d.area),
      avgYieldTonnesPerHa: Math.round((d.yieldSum / d.count) * 100) / 100,
      peakYieldTonnesPerHa: Math.round(d.maxYield * 100) / 100,
      recordCount: d.count,
    }))
    .sort((a, b) => b.totalProductionTonnes - a.totalProductionTonnes)
    .slice(0, 6);

  const seasonBreakdown: SeasonInsightBreakdown[] = Array.from(seasonMap.entries())
    .map(([season, d]) => ({
      season,
      totalProductionTonnes: Math.round(d.prod),
      avgYieldTonnesPerHa: Math.round((d.yieldSum / d.count) * 100) / 100,
      sharePct:
        totalProductionTonnes > 0 ? Math.round((d.prod / totalProductionTonnes) * 1000) / 10 : 0,
      recordCount: d.count,
    }))
    .sort((a, b) => b.totalProductionTonnes - a.totalProductionTonnes);

  let predictedYieldTonnesPerHa: number | null = null;
  if (selectedCrop !== 'All') {
    const mappedCrop = mapToSupportedPredictionCrop(selectedCrop);
    if (mappedCrop) {
      const activeSoil = soil || { pH: 6.8, nitrogen: 340, phosphorus: 18, potassium: 210 };
      const activeTemp = weather?.temperature ?? 28.0;
      const prediction = runLocalYieldInference({
        crop: mappedCrop,
        region: selectedState !== 'All' ? selectedState : 'India',
        season: seasonBreakdown[0]?.season || 'Kharif',
        soil_pH: activeSoil.pH,
        soil_N: activeSoil.nitrogen,
        soil_P: activeSoil.phosphorus,
        soil_K: activeSoil.potassium,
        avg_temperature: activeTemp,
        rainfall_mm: 650,
        ndvi: 0.68,
        farmAreaAcres: 2.5,
      });
      predictedYieldTonnesPerHa = prediction.predictedYieldTonnesPerHa;
    }
  }

  const highlights: string[] = [];
  if (scope === 'state-crop') {
    if (vsNationalPct !== null && nationalCropAvgYield !== null) {
      const direction = vsNationalPct >= 0 ? 'above' : 'below';
      highlights.push(
        `${selectedState} averages ${avgYieldTonnesPerHa} t/ha for ${selectedCrop}, which is ${Math.abs(vsNationalPct)}% ${direction} the all-India dataset benchmark (${nationalCropAvgYield} t/ha).`
      );
    }
    if (topSubRegions.length > 0) {
      const top = topSubRegions[0];
      highlights.push(
        `${top.name} leads output in ${selectedState} with ${top.totalProductionTonnes.toLocaleString()} tonnes and ${top.avgYieldTonnesPerHa} t/ha average yield (peak ${peakYieldTonnesPerHa} t/ha at ${topLocationLabel}).`
      );
    }
    if (seasonBreakdown.length > 0) {
      const topSeason = seasonBreakdown[0];
      highlights.push(
        `${topSeason.season} accounts for ${topSeason.sharePct}% of recorded ${selectedCrop} production in ${selectedState}${
          predictedYieldTonnesPerHa !== null
            ? `, with ${predictedYieldTonnesPerHa} t/ha expected under active soil & weather settings`
            : ''
        }.`
      );
    }
  } else if (scope === 'state-only') {
    const rankedCrops = Array.from(stateCropProdMap.entries()).sort((a, b) => b[1] - a[1]);
    if (rankedCrops.length > 0) {
      highlights.push(
        `${selectedState} covers ${availableCropsInState.length} recorded crop${availableCropsInState.length === 1 ? '' : 's'}, led by ${rankedCrops[0][0]} (${Math.round(rankedCrops[0][1]).toLocaleString()} tonnes).`
      );
    }
    if (topSubRegions.length > 0) {
      highlights.push(
        `${topSubRegions[0].name} recorded the highest combined volume (${topSubRegions[0].totalProductionTonnes.toLocaleString()} tonnes), with peak field productivity at ${topLocationLabel} (${peakYieldTonnesPerHa} t/ha).`
      );
    }
  } else if (scope === 'crop-only') {
    if (topSubRegions.length > 0) {
      highlights.push(
        `${topSubRegions[0].name} leads recorded ${selectedCrop} production at ${topSubRegions[0].totalProductionTonnes.toLocaleString()} tonnes (${topSubRegions[0].avgYieldTonnesPerHa} t/ha avg).`
      );
    }
    highlights.push(
      `National average for ${selectedCrop} is ${avgYieldTonnesPerHa} t/ha, peaking at ${peakYieldTonnesPerHa} t/ha in ${topLocationLabel}.`
    );
  } else {
    highlights.push(
      `Dataset spans ${subRegionMap.size} states and territories. Select a State and Crop above to inspect local productivity benchmarks, top districts, and seasonal output.`
    );
  }

  return {
    hasData: true,
    scope,
    state: selectedState,
    crop: selectedCrop,
    recordCount: matching.length,
    totalProductionTonnes: Math.round(totalProductionTonnes),
    totalAreaHa: Math.round(totalAreaHa),
    avgYieldTonnesPerHa,
    peakYieldTonnesPerHa,
    topLocationLabel,
    nationalCropAvgYield,
    vsNationalPct,
    stateCropProductionRank,
    stateCropTotalCrops,
    predictedYieldTonnesPerHa,
    topSubRegions,
    seasonBreakdown,
    availableCropsInState,
    highlights,
  };
}
