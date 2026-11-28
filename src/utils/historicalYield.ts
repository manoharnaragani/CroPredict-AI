import { YieldRecord } from '../types/index.ts';

export interface HistoricalYieldSelection {
  state: string;
  crop: string;
  district: string;
}

export interface HistoricalYearlyPoint {
  year: string;
  avgYieldTonnesPerHa: number;
  totalProductionTonnes: number;
  recordCount: number;
}

export interface HistoricalPlaceRank {
  place: string;
  parentPlace: string;
  avgYieldTonnesPerHa: number;
  totalProductionTonnes: number;
  recordCount: number;
}

export interface HistoricalYieldSummary {
  hasData: boolean;
  recordCount: number;
  avgYieldTonnesPerHa: number;
  avgYieldKgPerHa: number;
  bestYieldTonnesPerHa: number;
  bestLocationLabel: string;
  totalProductionTonnes: number;
  totalAreaHa: number;
  primarySeason: string;
  yearRangeLabel: string;
  yearlyTrend: HistoricalYearlyPoint[];
  topPlaces: HistoricalPlaceRank[];
  farmerSummaryLines: string[];
  filteredRecords: YieldRecord[];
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

export function getHistoricalYieldOptions(
  records: YieldRecord[],
  selectedState: string = 'All'
): {
  states: string[];
  crops: string[];
  districts: string[];
} {
  const statesSet = new Set<string>();
  const cropsSet = new Set<string>();
  const districtsSet = new Set<string>();

  for (const r of records) {
    if (r.state) statesSet.add(r.state);
    if (selectedState === 'All' || r.state === selectedState) {
      if (r.crop) cropsSet.add(r.crop);
      const dist = r.district || r.region;
      if (dist) districtsSet.add(dist);
    }
  }

  return {
    states: Array.from(statesSet).sort(),
    crops: Array.from(cropsSet).sort(),
    districts: Array.from(districtsSet).sort(),
  };
}

export function computeSimpleHistoricalYieldSummary(
  records: YieldRecord[],
  selection: HistoricalYieldSelection
): HistoricalYieldSummary {
  const filtered = records.filter(r => {
    if (selection.state !== 'All' && r.state !== selection.state) return false;
    if (selection.crop !== 'All' && r.crop !== selection.crop) return false;
    const dist = r.district || r.region;
    if (selection.district !== 'All' && dist !== selection.district) return false;
    return true;
  });

  if (filtered.length === 0) {
    return {
      hasData: false,
      recordCount: 0,
      avgYieldTonnesPerHa: 0,
      avgYieldKgPerHa: 0,
      bestYieldTonnesPerHa: 0,
      bestLocationLabel: 'N/A',
      totalProductionTonnes: 0,
      totalAreaHa: 0,
      primarySeason: 'N/A',
      yearRangeLabel: 'N/A',
      yearlyTrend: [],
      topPlaces: [],
      farmerSummaryLines: [
        'No past harvest records matched this combination. Try choosing All Crops or Reset to view all available records.',
      ],
      filteredRecords: [],
    };
  }

  let yieldSum = 0;
  let totalProductionTonnes = 0;
  let totalAreaHa = 0;
  let bestYield = -Infinity;
  let bestLocationLabel = 'N/A';

  const yearMap = new Map<number, { yieldSum: number; prodSum: number; count: number }>();
  const placeMap = new Map<
    string,
    { parentPlace: string; yieldSum: number; prodSum: number; count: number }
  >();
  const seasonCount = new Map<string, number>();

  for (const r of filtered) {
    const prod = getRecordProduction(r);
    yieldSum += r.yieldTonnesPerHa;
    totalProductionTonnes += prod;
    totalAreaHa += r.areaHa || 0;

    const placeParts = [r.subdistrict, r.district || r.region, r.state].filter(Boolean);
    const fullPlaceLabel = placeParts.slice(0, 2).join(', ') || r.state || 'Region';

    if (r.yieldTonnesPerHa > bestYield) {
      bestYield = r.yieldTonnesPerHa;
      bestLocationLabel = fullPlaceLabel;
    }

    const yr = yearMap.get(r.year) || { yieldSum: 0, prodSum: 0, count: 0 };
    yr.yieldSum += r.yieldTonnesPerHa;
    yr.prodSum += prod;
    yr.count += 1;
    yearMap.set(r.year, yr);

    const placeKey =
      selection.state === 'All'
        ? r.state || r.district || r.region
        : r.subdistrict || r.district || r.region;
    const parentPlace =
      selection.state === 'All'
        ? r.district || r.region
        : r.subdistrict && r.district
        ? r.district
        : r.state || '';

    const pl = placeMap.get(placeKey) || {
      parentPlace,
      yieldSum: 0,
      prodSum: 0,
      count: 0,
    };
    pl.yieldSum += r.yieldTonnesPerHa;
    pl.prodSum += prod;
    pl.count += 1;
    placeMap.set(placeKey, pl);

    const seasonName = r.season || 'Annual';
    seasonCount.set(seasonName, (seasonCount.get(seasonName) || 0) + 1);
  }

  const avgYieldTonnesPerHa = Math.round((yieldSum / filtered.length) * 100) / 100;
  const avgYieldKgPerHa = Math.round(avgYieldTonnesPerHa * 1000);
  const bestYieldTonnesPerHa = Math.round(bestYield * 100) / 100;

  const yearlyTrend: HistoricalYearlyPoint[] = Array.from(yearMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([year, d]) => ({
      year: String(year),
      avgYieldTonnesPerHa: Math.round((d.yieldSum / d.count) * 100) / 100,
      totalProductionTonnes: Math.round(d.prodSum),
      recordCount: d.count,
    }));

  const topPlaces: HistoricalPlaceRank[] = Array.from(placeMap.entries())
    .map(([place, d]) => ({
      place,
      parentPlace: d.parentPlace,
      avgYieldTonnesPerHa: Math.round((d.yieldSum / d.count) * 100) / 100,
      totalProductionTonnes: Math.round(d.prodSum),
      recordCount: d.count,
    }))
    .sort((a, b) => b.avgYieldTonnesPerHa - a.avgYieldTonnesPerHa)
    .slice(0, 6);

  const primarySeason =
    Array.from(seasonCount.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Kharif';

  const yearsSorted = yearlyTrend.map(y => Number(y.year));
  const yearRangeLabel =
    yearsSorted.length > 1
      ? `${yearsSorted[0]} – ${yearsSorted[yearsSorted.length - 1]}`
      : yearsSorted.length === 1
      ? `${yearsSorted[0]}`
      : 'N/A';

  const cropWord = selection.crop === 'All' ? 'all recorded crops' : selection.crop;
  const placeWord =
    selection.district !== 'All'
      ? `${selection.district}, ${selection.state}`
      : selection.state !== 'All'
      ? selection.state
      : 'India';

  const farmerSummaryLines: string[] = [
    `Across ${filtered.length} recorded harvest${filtered.length === 1 ? '' : 's'} for ${cropWord} in ${placeWord}, farms averaged ${avgYieldTonnesPerHa} tonnes per hectare (about ${avgYieldKgPerHa.toLocaleString()} kg/ha).`,
    `The highest recorded harvest reached ${bestYieldTonnesPerHa} tonnes/ha in ${bestLocationLabel}, mostly during the ${primarySeason} season.`,
  ];

  if (yearlyTrend.length >= 2) {
    const first = yearlyTrend[0];
    const last = yearlyTrend[yearlyTrend.length - 1];
    const delta = Math.round((last.avgYieldTonnesPerHa - first.avgYieldTonnesPerHa) * 100) / 100;
    if (Math.abs(delta) >= 0.05) {
      const verb = delta > 0 ? 'increased' : 'changed';
      farmerSummaryLines.push(
        `From ${first.year} to ${last.year}, average yield ${verb} from ${first.avgYieldTonnesPerHa} t/ha to ${last.avgYieldTonnesPerHa} t/ha.`
      );
    }
  }

  return {
    hasData: true,
    recordCount: filtered.length,
    avgYieldTonnesPerHa,
    avgYieldKgPerHa,
    bestYieldTonnesPerHa,
    bestLocationLabel,
    totalProductionTonnes: Math.round(totalProductionTonnes),
    totalAreaHa: Math.round(totalAreaHa),
    primarySeason,
    yearRangeLabel,
    yearlyTrend,
    topPlaces,
    farmerSummaryLines,
    filteredRecords: filtered,
  };
}
