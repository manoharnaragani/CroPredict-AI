import React, { useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Filter,
  RotateCcw,
  Layers,
  TrendingUp,
  MapPin,
  Sprout,
  Calendar,
  Search,
  Award,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { LanguageCode, SoilData, WeatherData, YieldRecord } from '../types/index.ts';
import {
  buildStateCropSpotlightInsights,
  computeAgriculturalInsights,
  getInsightFilterOptions,
  InsightFilters,
} from '../utils/insights.ts';

interface AgriculturalInsightsTabProps {
  records: YieldRecord[];
  soil: SoilData;
  weather: WeatherData | null;
  lang?: LanguageCode;
}

const QUICK_STATE_CROP_PAIRS = [
  { state: 'Karnataka', crop: 'Sugarcane' },
  { state: 'Karnataka', crop: 'Rice (Paddy)' },
  { state: 'Punjab', crop: 'Wheat' },
  { state: 'Maharashtra', crop: 'Cotton' },
];

function formatCompactNumber(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return value.toLocaleString();
}

export const AgriculturalInsightsTab: React.FC<AgriculturalInsightsTabProps> = ({
  records,
  soil,
  weather,
}) => {
  const [filters, setFilters] = useState<InsightFilters>({
    crop: 'All',
    state: 'All',
    district: 'All',
    year: 'All',
  });

  // Chart toggles
  const [geoLevelView, setGeoLevelView] = useState<'state' | 'district'>('state');
  const [geoMetric, setGeoMetric] = useState<'production' | 'yield'>('production');
  const [cropMetric, setCropMetric] = useState<'yield' | 'production'>('yield');

  // Hover tooltips
  const [hoveredGeo, setHoveredGeo] = useState<string | null>(null);
  const [hoveredCrop, setHoveredCrop] = useState<string | null>(null);
  const [hoveredYear, setHoveredYear] = useState<number | null>(null);
  const [hoveredAvp, setHoveredAvp] = useState<string | null>(null);

  const spotlightRef = useRef<HTMLDivElement | null>(null);

  const filterOptions = useMemo(
    () => getInsightFilterOptions(records, filters.state),
    [records, filters.state]
  );

  const spotlight = useMemo(
    () => buildStateCropSpotlightInsights(records, filters.state, filters.crop, soil, weather),
    [records, filters.state, filters.crop, soil, weather]
  );

  const insights = useMemo(
    () => computeAgriculturalInsights(records, filters, soil, weather),
    [records, filters, soil, weather]
  );

  const handleStateChange = (newState: string) => {
    const nextOptions = getInsightFilterOptions(records, newState);
    setFilters(prev => ({
      ...prev,
      state: newState,
      crop: prev.crop !== 'All' && !nextOptions.crops.includes(prev.crop) ? 'All' : prev.crop,
      district: 'All',
    }));
  };

  const handleSelectStateAndCrop = (state: string, crop: string) => {
    setFilters(prev => ({
      ...prev,
      state,
      crop,
      district: 'All',
    }));
    if (state !== 'All') {
      setGeoLevelView('district');
    }
  };

  const handleCheckInsights = () => {
    if (filters.state !== 'All') {
      setGeoLevelView('district');
    }
    spotlightRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleResetFilters = () => {
    setFilters({
      crop: 'All',
      state: 'All',
      district: 'All',
      year: 'All',
    });
    setGeoLevelView('state');
  };

  const hasActiveFilters =
    filters.crop !== 'All' ||
    filters.state !== 'All' ||
    filters.district !== 'All' ||
    filters.year !== 'All';

  // Slice top items for clean chart readability
  const geoChartItems = useMemo(() => {
    if (geoLevelView === 'state') {
      const sorted = [...insights.stateProduction].sort((a, b) =>
        geoMetric === 'production'
          ? b.totalProductionTonnes - a.totalProductionTonnes
          : b.avgYieldTonnesPerHa - a.avgYieldTonnesPerHa
      );
      return sorted.slice(0, 10).map(item => ({
        key: item.state,
        label: item.state,
        subLabel: `${item.recordCount} rec`,
        value: geoMetric === 'production' ? item.totalProductionTonnes : item.avgYieldTonnesPerHa,
        production: item.totalProductionTonnes,
        avgYield: item.avgYieldTonnesPerHa,
        area: item.totalAreaHa,
        stateName: item.state,
      }));
    }
    const sorted = [...insights.districtProduction].sort((a, b) =>
      geoMetric === 'production'
        ? b.totalProductionTonnes - a.totalProductionTonnes
        : b.avgYieldTonnesPerHa - a.avgYieldTonnesPerHa
    );
    return sorted.slice(0, 10).map(item => ({
      key: `${item.district}-${item.state}`,
      label: item.district,
      subLabel: item.state,
      value: geoMetric === 'production' ? item.totalProductionTonnes : item.avgYieldTonnesPerHa,
      production: item.totalProductionTonnes,
      avgYield: item.avgYieldTonnesPerHa,
      area: item.totalAreaHa,
      stateName: item.state,
    }));
  }, [insights, geoLevelView, geoMetric]);

  const maxGeoValue = useMemo(
    () => Math.max(1, ...geoChartItems.map(i => i.value)),
    [geoChartItems]
  );

  const cropChartItems = useMemo(() => {
    const sorted = [...insights.cropYieldComparison].sort((a, b) =>
      cropMetric === 'yield'
        ? b.avgYieldTonnesPerHa - a.avgYieldTonnesPerHa
        : b.totalProductionTonnes - a.totalProductionTonnes
    );
    return sorted.slice(0, 10);
  }, [insights.cropYieldComparison, cropMetric]);

  const maxCropValue = useMemo(
    () =>
      Math.max(
        1,
        ...cropChartItems.map(c =>
          cropMetric === 'yield' ? c.avgYieldTonnesPerHa : c.totalProductionTonnes
        )
      ),
    [cropChartItems, cropMetric]
  );

  const yearlyItems = insights.yearlyProductionTrends;
  const maxYearProd = useMemo(
    () => Math.max(1, ...yearlyItems.map(y => y.totalProductionTonnes)),
    [yearlyItems]
  );
  const maxYearYield = useMemo(
    () => Math.max(1, ...yearlyItems.map(y => y.avgYieldTonnesPerHa)),
    [yearlyItems]
  );

  const avpItems = useMemo(() => insights.actualVsPredicted.slice(0, 8), [insights.actualVsPredicted]);
  const maxAvpValue = useMemo(
    () =>
      Math.max(
        1,
        ...avpItems.flatMap(a => [a.actualYieldTonnesPerHa, a.predictedYieldTonnesPerHa])
      ),
    [avpItems]
  );

  const maxSpotlightSubRegionProd = useMemo(
    () => Math.max(1, ...spotlight.topSubRegions.map(r => r.totalProductionTonnes)),
    [spotlight.topSubRegions]
  );

  const spotlightHeading =
    spotlight.scope === 'state-crop'
      ? `${spotlight.state} — ${spotlight.crop} Insights`
      : spotlight.scope === 'state-only'
      ? `${spotlight.state} — Agricultural Overview`
      : spotlight.scope === 'crop-only'
      ? `${spotlight.crop} — National Insights`
      : 'State & Crop Insights';

  return (
    <div className="space-y-6">
      {/* Header & State / Crop Selector */}
      <div className="bg-white dark:bg-stone-900 rounded-xl shadow-xs border border-stone-200 dark:border-stone-800 p-4 sm:p-5 transition-colors">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-4 border-b border-stone-100 dark:border-stone-800">
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>Agricultural Insights</span>
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
              Select a State and Crop below to check local yield benchmarks, top districts, seasonal output, and historical trends.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_STATE_CROP_PAIRS.map(pair => {
              const isSelected = filters.state === pair.state && filters.crop === pair.crop;
              return (
                <button
                  key={`${pair.state}-${pair.crop}`}
                  type="button"
                  onClick={() => handleSelectStateAndCrop(pair.state, pair.crop)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-stone-50 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:border-emerald-400 dark:hover:border-emerald-700'
                  }`}
                >
                  {pair.state} · {pair.crop}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive State, Crop & Refinement Slicers */}
        <div className="mt-4 pt-1">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold text-stone-700 dark:text-stone-300 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Select State & Crop to Check Insights
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset All Filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            {/* State Filter */}
            <div>
              <label
                htmlFor="insights-state-filter"
                className="block text-[11px] font-semibold text-stone-500 dark:text-stone-400 mb-1"
              >
                State / UT
              </label>
              <select
                id="insights-state-filter"
                value={filters.state}
                onChange={e => handleStateChange(e.target.value)}
                className="w-full px-3 py-2 text-xs font-medium bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-lg focus:ring-2 focus:ring-emerald-500 text-stone-900 dark:text-stone-100"
              >
                <option value="All">All States ({filterOptions.states.length})</option>
                {filterOptions.states.map(st => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {/* Crop Filter (dynamically filtered by selected State) */}
            <div>
              <label
                htmlFor="insights-crop-filter"
                className="block text-[11px] font-semibold text-stone-500 dark:text-stone-400 mb-1"
              >
                Crop {filters.state !== 'All' ? `in ${filters.state}` : ''}
              </label>
              <select
                id="insights-crop-filter"
                value={filters.crop}
                onChange={e => setFilters(prev => ({ ...prev, crop: e.target.value }))}
                className="w-full px-3 py-2 text-xs font-medium bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-lg focus:ring-2 focus:ring-emerald-500 text-stone-900 dark:text-stone-100"
              >
                <option value="All">
                  {filters.state !== 'All'
                    ? `All ${filters.state} Crops (${filterOptions.crops.length})`
                    : `All Crops (${filterOptions.crops.length})`}
                </option>
                {filterOptions.crops.map(crop => (
                  <option key={crop} value={crop}>
                    {crop}
                  </option>
                ))}
              </select>
            </div>

            {/* District Filter */}
            <div>
              <label
                htmlFor="insights-district-filter"
                className="block text-[11px] font-semibold text-stone-500 dark:text-stone-400 mb-1"
              >
                District / Region
              </label>
              <select
                id="insights-district-filter"
                value={filters.district}
                onChange={e => setFilters(prev => ({ ...prev, district: e.target.value }))}
                className="w-full px-3 py-2 text-xs font-medium bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-lg focus:ring-2 focus:ring-emerald-500 text-stone-900 dark:text-stone-100"
              >
                <option value="All">All Districts ({filterOptions.districts.length})</option>
                {filterOptions.districts.map(dist => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>

            {/* Year Filter */}
            <div>
              <label
                htmlFor="insights-year-filter"
                className="block text-[11px] font-semibold text-stone-500 dark:text-stone-400 mb-1"
              >
                Reporting Year
              </label>
              <select
                id="insights-year-filter"
                value={filters.year}
                onChange={e => setFilters(prev => ({ ...prev, year: e.target.value }))}
                className="w-full px-3 py-2 text-xs font-medium bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-lg focus:ring-2 focus:ring-emerald-500 text-stone-900 dark:text-stone-100"
              >
                <option value="All">All Years ({filterOptions.years.length})</option>
                {filterOptions.years.map(yr => (
                  <option key={yr} value={String(yr)}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            {/* Check Insights Button */}
            <div>
              <button
                type="button"
                onClick={handleCheckInsights}
                className="w-full px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Check Insights</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* State & Crop Spotlight Insights Card */}
      <div
        ref={spotlightRef}
        data-testid="state-crop-spotlight"
        className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-5 shadow-xs space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100 dark:border-stone-800">
          <div>
            <h4 className="text-sm sm:text-base font-semibold text-stone-900 dark:text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>{spotlightHeading}</span>
            </h4>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              {spotlight.scope === 'state-crop'
                ? `Regional productivity benchmark, top producing belts, and seasonal distribution (${spotlight.recordCount} records)`
                : spotlight.scope === 'state-only'
                ? `Showing all recorded crops in ${spotlight.state}. Pick a crop below or in the selector above to drill into crop-level benchmarks.`
                : spotlight.scope === 'crop-only'
                ? `Cross-state production leaders and productivity comparison for ${spotlight.crop}`
                : 'National summary across all states and crops. Pick a State and Crop above to check specific regional insights.'}
            </p>
          </div>

          {spotlight.stateCropProductionRank !== null && spotlight.stateCropTotalCrops !== null && (
            <div className="text-xs font-medium text-stone-600 dark:text-stone-300 bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-lg px-3 py-1.5 tabular-nums shrink-0">
              Output Rank in {spotlight.state}:{' '}
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                #{spotlight.stateCropProductionRank}
              </span>{' '}
              of {spotlight.stateCropTotalCrops} crops
            </div>
          )}
        </div>

        {!spotlight.hasData ? (
          <div className="rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-800/40 p-4 space-y-3">
            <p className="text-xs text-stone-600 dark:text-stone-300">
              {spotlight.highlights[0]}
            </p>
            {spotlight.availableCropsInState.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {spotlight.availableCropsInState.map(cropName => (
                  <button
                    key={cropName}
                    type="button"
                    onClick={() => handleSelectStateAndCrop(spotlight.state, cropName)}
                    className="px-2.5 py-1 rounded-md text-xs font-medium bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-emerald-700 dark:text-emerald-400 hover:border-emerald-500 cursor-pointer"
                  >
                    Check {cropName}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Spotlight Benchmark Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-800/40 p-3">
                <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400 block">
                  {spotlight.scope === 'state-crop' ? `${spotlight.state} Avg Yield` : 'Average Yield'}
                </span>
                <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-xl font-bold text-stone-900 dark:text-white">
                    {spotlight.avgYieldTonnesPerHa}
                  </span>
                  <span className="text-xs text-stone-500">t/ha</span>
                </div>
                {spotlight.vsNationalPct !== null && spotlight.nationalCropAvgYield !== null ? (
                  <span
                    className={`mt-1 inline-flex items-center gap-0.5 text-[11px] font-semibold tabular-nums ${
                      spotlight.vsNationalPct >= 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {spotlight.vsNationalPct >= 0 ? (
                      <ArrowUpRight className="w-3 h-3" />
                    ) : (
                      <ArrowDownRight className="w-3 h-3" />
                    )}
                    {Math.abs(spotlight.vsNationalPct)}% vs national ({spotlight.nationalCropAvgYield} t/ha)
                  </span>
                ) : (
                  <span className="mt-1 text-[11px] text-stone-500 dark:text-stone-400 block">
                    Across {spotlight.recordCount} record{spotlight.recordCount === 1 ? '' : 's'}
                  </span>
                )}
              </div>

              <div className="rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-800/40 p-3">
                <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400 block">
                  Peak Recorded Yield
                </span>
                <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-xl font-bold text-stone-900 dark:text-white">
                    {spotlight.peakYieldTonnesPerHa}
                  </span>
                  <span className="text-xs text-stone-500">t/ha</span>
                </div>
                <span className="mt-1 text-[11px] text-stone-600 dark:text-stone-300 block truncate">
                  Top: {spotlight.topLocationLabel}
                </span>
              </div>

              <div className="rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-800/40 p-3">
                <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400 block">
                  Total Production
                </span>
                <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-xl font-bold text-stone-900 dark:text-white">
                    {formatCompactNumber(spotlight.totalProductionTonnes)}
                  </span>
                  <span className="text-xs text-stone-500">Tonnes</span>
                </div>
                <span className="mt-1 text-[11px] text-stone-500 dark:text-stone-400 block tabular-nums">
                  Area: {formatCompactNumber(spotlight.totalAreaHa)} Ha
                </span>
              </div>

              <div className="rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-800/40 p-3">
                <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400 block">
                  {spotlight.predictedYieldTonnesPerHa !== null
                    ? 'Expected Yield (Soil & Weather)'
                    : 'Primary Growing Season'}
                </span>
                {spotlight.predictedYieldTonnesPerHa !== null ? (
                  <>
                    <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
                      <span className="text-xl font-bold text-emerald-700 dark:text-emerald-400">
                        {spotlight.predictedYieldTonnesPerHa}
                      </span>
                      <span className="text-xs text-stone-500">t/ha</span>
                    </div>
                    <span className="mt-1 text-[11px] text-stone-500 dark:text-stone-400 block">
                      Season: {spotlight.seasonBreakdown[0]?.season || 'Kharif'}
                    </span>
                  </>
                ) : (
                  <>
                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span className="text-xl font-bold text-stone-900 dark:text-white">
                        {spotlight.seasonBreakdown[0]?.season || 'Kharif'}
                      </span>
                    </div>
                    <span className="mt-1 text-[11px] text-stone-500 dark:text-stone-400 block tabular-nums">
                      {spotlight.seasonBreakdown[0]?.sharePct ?? 100}% of recorded volume
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Available Crops quick-drill bar when State is chosen and Crop is All */}
            {spotlight.scope === 'state-only' && spotlight.availableCropsInState.length > 0 && (
              <div className="pt-1">
                <span className="text-[11px] font-semibold text-stone-600 dark:text-stone-300 block mb-2">
                  Crops grown in {spotlight.state} — click a crop to check detailed insights:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {spotlight.availableCropsInState.map(cropName => (
                    <button
                      key={cropName}
                      type="button"
                      onClick={() => handleSelectStateAndCrop(spotlight.state, cropName)}
                      className="px-2.5 py-1 rounded-lg text-xs font-medium bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:border-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer"
                    >
                      {cropName}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Top Locations & Seasonal Insights */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
              {/* Top Regions List */}
              <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-3.5 space-y-2.5">
                <span className="text-xs font-semibold text-stone-800 dark:text-stone-200 block">
                  {spotlight.state === 'All'
                    ? `Top States${spotlight.crop !== 'All' ? ` for ${spotlight.crop}` : ''}`
                    : `Top Districts & Taluks in ${spotlight.state}${
                        spotlight.crop !== 'All' ? ` (${spotlight.crop})` : ''
                      }`}
                </span>
                <div className="space-y-2">
                  {spotlight.topSubRegions.slice(0, 5).map(regionItem => {
                    const barPct = Math.max(
                      6,
                      Math.round((regionItem.totalProductionTonnes / maxSpotlightSubRegionProd) * 100)
                    );
                    return (
                      <div key={`${regionItem.name}-${regionItem.parentLabel}`} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-stone-800 dark:text-stone-200 truncate pr-2">
                            {regionItem.name}
                            {regionItem.parentLabel && regionItem.parentLabel !== regionItem.name && (
                              <span className="text-[11px] font-normal text-stone-400 ml-1">
                                ({regionItem.parentLabel})
                              </span>
                            )}
                          </span>
                          <span className="font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 shrink-0 tabular-nums">
                            {formatCompactNumber(regionItem.totalProductionTonnes)} T •{' '}
                            {regionItem.avgYieldTonnesPerHa} t/ha
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-stone-100 dark:bg-stone-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-600 rounded-full"
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Season Breakdown & Takeaways */}
              <div className="rounded-lg border border-stone-200 dark:border-stone-800 p-3.5 space-y-3">
                <div>
                  <span className="text-xs font-semibold text-stone-800 dark:text-stone-200 block mb-2">
                    Season Mix & Key Takeaways
                  </span>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {spotlight.seasonBreakdown.map(seasonRow => (
                      <div
                        key={seasonRow.season}
                        className="px-2.5 py-1.5 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-[11px] tabular-nums"
                      >
                        <span className="font-semibold text-stone-800 dark:text-stone-200">
                          {seasonRow.season}:
                        </span>{' '}
                        <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                          {seasonRow.sharePct}%
                        </span>{' '}
                        <span className="text-stone-500 dark:text-stone-400">
                          ({seasonRow.avgYieldTonnesPerHa} t/ha)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <ul className="space-y-1.5 text-xs text-stone-600 dark:text-stone-300">
                  {spotlight.highlights.map((note, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 mt-1.5 shrink-0" />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </>
        )}
      </div>

      {/* 4 Summary KPI Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-4 shadow-xs">
          <span className="text-xs font-medium text-stone-500 dark:text-stone-400 block">
            Total Production
          </span>
          <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
            <span className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white">
              {formatCompactNumber(insights.kpis.totalProductionTonnes)}
            </span>
            <span className="text-xs font-semibold text-stone-500">Tonnes</span>
          </div>
          <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium block mt-1 tabular-nums">
            From {insights.kpis.recordCount} filtered records
          </span>
        </div>

        <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-4 shadow-xs">
          <span className="text-xs font-medium text-stone-500 dark:text-stone-400 block">
            Cultivated Area
          </span>
          <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
            <span className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white">
              {formatCompactNumber(insights.kpis.totalAreaHa)}
            </span>
            <span className="text-xs font-semibold text-stone-500">Ha</span>
          </div>
          <span className="text-[11px] text-teal-700 dark:text-teal-400 font-medium block mt-1">
            Recorded cropped acreage
          </span>
        </div>

        <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-4 shadow-xs">
          <span className="text-xs font-medium text-stone-500 dark:text-stone-400 block">
            Average Crop Yield
          </span>
          <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
            <span className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white">
              {insights.kpis.avgYieldTonnesPerHa}
            </span>
            <span className="text-xs font-semibold text-stone-500">t / ha</span>
          </div>
          <span className="text-[11px] text-amber-700 dark:text-amber-400 font-medium block mt-1">
            Mean productivity rate
          </span>
        </div>

        <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-4 shadow-xs">
          <span className="text-xs font-medium text-stone-500 dark:text-stone-400 block">
            Geographic Coverage
          </span>
          <div className="mt-1 flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white">
              {insights.kpis.stateCount}
            </span>
            <span className="text-xs font-semibold text-stone-500">States / UTs</span>
          </div>
          <span className="text-[11px] text-blue-700 dark:text-blue-400 font-medium block mt-1 tabular-nums">
            {insights.kpis.districtCount} districts • {insights.kpis.cropCount} crops
          </span>
        </div>
      </div>

      {insights.kpis.recordCount === 0 ? (
        <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-10 text-center space-y-3">
          <Filter className="w-8 h-8 text-stone-400 mx-auto" />
          <h4 className="text-sm font-semibold text-stone-800 dark:text-stone-200">
            No records match the current filter selection
          </h4>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Adjust the State, Crop, District, or Year filter above to inspect available agricultural data.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Chart 1: State-wise and District-wise Crop Production */}
              <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-5 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100 dark:border-stone-800">
                  <div>
                    <h4 className="text-sm font-semibold text-stone-900 dark:text-white flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>
                        {geoLevelView === 'state'
                          ? 'State-wise Crop Production'
                          : 'District-wise Crop Production'}
                      </span>
                    </h4>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      Top {geoChartItems.length} {geoLevelView === 'state' ? 'states' : 'districts'} • Click a bar to filter by state
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <div className="inline-flex rounded-lg bg-stone-100 dark:bg-stone-800 p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setGeoLevelView('state')}
                        className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                          geoLevelView === 'state'
                            ? 'bg-white dark:bg-stone-700 text-emerald-700 dark:text-emerald-300 shadow-xs'
                            : 'text-stone-500'
                        }`}
                      >
                        States
                      </button>
                      <button
                        type="button"
                        onClick={() => setGeoLevelView('district')}
                        className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                          geoLevelView === 'district'
                            ? 'bg-white dark:bg-stone-700 text-emerald-700 dark:text-emerald-300 shadow-xs'
                            : 'text-stone-500'
                        }`}
                      >
                        Districts
                      </button>
                    </div>

                    <select
                      aria-label="Geographic metric"
                      value={geoMetric}
                      onChange={e => setGeoMetric(e.target.value as 'production' | 'yield')}
                      className="px-2 py-1 text-[11px] font-semibold bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-lg text-stone-700 dark:text-stone-200"
                    >
                      <option value="production">Production (T)</option>
                      <option value="yield">Avg Yield (t/ha)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {geoChartItems.map(item => {
                    const widthPct = Math.max(4, Math.round((item.value / maxGeoValue) * 100));
                    const isHovered = hoveredGeo === item.key;
                    const isSelectedState = filters.state === item.stateName;
                    return (
                      <div
                        key={item.key}
                        onMouseEnter={() => setHoveredGeo(item.key)}
                        onMouseLeave={() => setHoveredGeo(null)}
                        onClick={() => {
                          if (geoLevelView === 'state') {
                            handleStateChange(
                              filters.state === item.stateName ? 'All' : item.stateName
                            );
                          } else {
                            setFilters(prev => ({
                              ...prev,
                              state: item.stateName,
                              district: prev.district === item.label ? 'All' : item.label,
                            }));
                          }
                        }}
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                          isHovered || isSelectedState
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
                            : ''
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-semibold text-stone-800 dark:text-stone-200 truncate pr-2">
                            {item.label}{' '}
                            <span className="text-[10px] font-normal text-stone-400">
                              ({item.subLabel})
                            </span>
                          </span>
                          <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                            {geoMetric === 'production'
                              ? `${formatCompactNumber(item.production)} T`
                              : `${item.avgYield} t/ha`}
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-stone-100 dark:bg-stone-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isSelectedState
                                ? 'bg-amber-500'
                                : geoLevelView === 'state'
                                ? 'bg-emerald-600'
                                : 'bg-teal-600'
                            }`}
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                        {isHovered && (
                          <div className="mt-1 text-[10px] text-stone-500 dark:text-stone-400 flex items-center justify-between">
                            <span>Area: {formatCompactNumber(item.area)} Ha</span>
                            <span>
                              Prod: {item.production.toLocaleString()} T • Avg Yield: {item.avgYield} t/ha
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chart 2: Crop-wise Historical Yield Comparison */}
              <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-5 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100 dark:border-stone-800">
                  <div>
                    <h4 className="text-sm font-semibold text-stone-900 dark:text-white flex items-center gap-1.5">
                      <Sprout className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                      <span>Crop-wise Historical Yield Comparison</span>
                    </h4>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      Click any crop bar to slice the entire dashboard by that crop
                    </p>
                  </div>

                  <select
                    aria-label="Crop comparison metric"
                    value={cropMetric}
                    onChange={e => setCropMetric(e.target.value as 'yield' | 'production')}
                    className="px-2 py-1 text-[11px] font-semibold bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-lg text-stone-700 dark:text-stone-200"
                  >
                    <option value="yield">Avg Yield (t/ha)</option>
                    <option value="production">Total Production (T)</option>
                  </select>
                </div>

                <div className="space-y-2.5">
                  {cropChartItems.map(item => {
                    const val =
                      cropMetric === 'yield'
                        ? item.avgYieldTonnesPerHa
                        : item.totalProductionTonnes;
                    const widthPct = Math.max(4, Math.round((val / maxCropValue) * 100));
                    const isHovered = hoveredCrop === item.crop;
                    const isSelectedCrop = filters.crop === item.crop;
                    return (
                      <div
                        key={item.crop}
                        onMouseEnter={() => setHoveredCrop(item.crop)}
                        onMouseLeave={() => setHoveredCrop(null)}
                        onClick={() =>
                          setFilters(prev => ({
                            ...prev,
                            crop: prev.crop === item.crop ? 'All' : item.crop,
                          }))
                        }
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                          isHovered || isSelectedCrop
                            ? 'bg-teal-50/70 dark:bg-teal-950/30'
                            : ''
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-semibold text-stone-800 dark:text-stone-200 truncate pr-2">
                            {item.crop}{' '}
                            <span className="text-[10px] font-normal text-stone-400">
                              ({item.recordCount} rec)
                            </span>
                          </span>
                          <span className="font-mono font-bold text-teal-700 dark:text-teal-400 shrink-0">
                            {cropMetric === 'yield'
                              ? `${item.avgYieldTonnesPerHa} t/ha`
                              : `${formatCompactNumber(item.totalProductionTonnes)} T`}
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-stone-100 dark:bg-stone-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isSelectedCrop ? 'bg-amber-500' : 'bg-teal-600'
                            }`}
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                        {isHovered && (
                          <div className="mt-1 text-[10px] text-stone-500 dark:text-stone-400 flex items-center justify-between">
                            <span>Peak Yield: {item.maxYieldTonnesPerHa} t/ha</span>
                            <span>Total Prod: {item.totalProductionTonnes.toLocaleString()} T</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chart 3: Year-wise Agricultural Production Trends */}
              <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
                  <div>
                    <h4 className="text-sm font-semibold text-stone-900 dark:text-white flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <span>Year-wise Agricultural Production Trends</span>
                    </h4>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      Production volume (bars) and average yield rate (t/ha) across reporting years
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-semibold">
                    <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                      <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" /> Production
                    </span>
                    <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> Yield (t/ha)
                    </span>
                  </div>
                </div>

                <div className="bg-stone-50 dark:bg-stone-800/40 rounded-xl border border-stone-100 dark:border-stone-800 p-3">
                  <svg viewBox="0 0 460 210" className="w-full h-52 overflow-visible">
                    {/* Horizontal grid */}
                    {[0, 1, 2, 3].map(step => {
                      const y = 165 - (step / 3) * 130;
                      return (
                        <line
                          key={step}
                          x1="40"
                          y1={y}
                          x2="430"
                          y2={y}
                          stroke="currentColor"
                          className="text-stone-200 dark:text-stone-700"
                          strokeDasharray="3 3"
                          strokeWidth="1"
                        />
                      );
                    })}

                    {/* Bars + Trend Line */}
                    {yearlyItems.map((pt, idx) => {
                      const slotWidth = 370 / Math.max(1, yearlyItems.length);
                      const barWidth = Math.min(48, Math.max(20, slotWidth * 0.45));
                      const cx = 55 + idx * slotWidth + slotWidth / 2;
                      const barH = Math.max(6, (pt.totalProductionTonnes / maxYearProd) * 125);
                      const barY = 165 - barH;
                      const yieldY = 165 - (pt.avgYieldTonnesPerHa / maxYearYield) * 125;

                      return (
                        <g
                          key={pt.year}
                          onMouseEnter={() => setHoveredYear(pt.year)}
                          onMouseLeave={() => setHoveredYear(null)}
                          onClick={() =>
                            setFilters(prev => ({
                              ...prev,
                              year: prev.year === String(pt.year) ? 'All' : String(pt.year),
                            }))
                          }
                          className="cursor-pointer"
                        >
                          <rect
                            x={cx - barWidth / 2}
                            y={barY}
                            width={barWidth}
                            height={barH}
                            rx="4"
                            fill={
                              filters.year === String(pt.year) || hoveredYear === pt.year
                                ? '#047857'
                                : '#10b981'
                            }
                            opacity={0.85}
                          />
                          <circle
                            cx={cx}
                            cy={yieldY}
                            r={hoveredYear === pt.year ? 6 : 4.5}
                            fill="#f59e0b"
                            stroke="#ffffff"
                            strokeWidth="1.5"
                          />
                          <text
                            x={cx}
                            y={184}
                            textAnchor="middle"
                            fontSize="11"
                            fontWeight="700"
                            fill="currentColor"
                            className="text-stone-700 dark:text-stone-300"
                          >
                            {pt.year}
                          </text>
                          <text
                            x={cx}
                            y={barY - 6}
                            textAnchor="middle"
                            fontSize="9.5"
                            fontWeight="600"
                            fill="currentColor"
                            className="text-stone-600 dark:text-stone-300"
                          >
                            {formatCompactNumber(pt.totalProductionTonnes)}T
                          </text>
                        </g>
                      );
                    })}

                    {/* Connect Yield Points if > 1 year */}
                    {yearlyItems.length > 1 && (
                      <path
                        d={yearlyItems
                          .map((pt, idx) => {
                            const slotWidth = 370 / yearlyItems.length;
                            const cx = 55 + idx * slotWidth + slotWidth / 2;
                            const yieldY = 165 - (pt.avgYieldTonnesPerHa / maxYearYield) * 125;
                            return `${idx === 0 ? 'M' : 'L'} ${cx} ${yieldY}`;
                          })
                          .join(' ')}
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    )}
                  </svg>

                  {/* Interactive breakdown strip below chart */}
                  <div className="mt-2 pt-2 border-t border-stone-200 dark:border-stone-700 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-600 dark:text-stone-300">
                    {yearlyItems.map(pt => (
                      <div
                        key={pt.year}
                        className={`px-2.5 py-1 rounded-md border ${
                          hoveredYear === pt.year || filters.year === String(pt.year)
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 font-semibold'
                            : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-700'
                        }`}
                      >
                        <b>{pt.year}:</b> {formatCompactNumber(pt.totalProductionTonnes)} T •{' '}
                        <span className="text-amber-700 dark:text-amber-400">
                          {pt.avgYieldTonnesPerHa} t/ha
                        </span>{' '}
                        ({pt.recordCount} rec)
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Chart 4: Actual vs Predicted Crop Yield */}
              <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-5 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100 dark:border-stone-800">
                  <div>
                    <h4 className="text-sm font-semibold text-stone-900 dark:text-white flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Actual vs Predicted Crop Yield (t/ha)</span>
                    </h4>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      Compares recorded dataset yields against predicted yield under current soil & weather
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-semibold shrink-0">
                    <span className="flex items-center gap-1 text-stone-700 dark:text-stone-300">
                      <span className="w-2.5 h-2.5 rounded-xs bg-stone-500 inline-block" /> Actual
                    </span>
                    <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                      <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" /> Predicted
                    </span>
                  </div>
                </div>

                {avpItems.length === 0 ? (
                  <div className="p-6 text-center text-xs text-stone-500 dark:text-stone-400 bg-stone-50 dark:bg-stone-800/40 rounded-lg border border-dashed border-stone-200 dark:border-stone-700">
                    Yield predictions are not calibrated for the currently filtered specialty crop(s). Clear the crop filter to view Actual vs Predicted benchmarks for major crops.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {avpItems.map(item => {
                      const actualPct = Math.max(
                        4,
                        Math.round((item.actualYieldTonnesPerHa / maxAvpValue) * 100)
                      );
                      const predPct = Math.max(
                        4,
                        Math.round((item.predictedYieldTonnesPerHa / maxAvpValue) * 100)
                      );
                      const isHovered = hoveredAvp === item.crop;

                      return (
                        <div
                          key={item.crop}
                          onMouseEnter={() => setHoveredAvp(item.crop)}
                          onMouseLeave={() => setHoveredAvp(null)}
                          className={`p-2 rounded-lg border transition-colors ${
                            isHovered
                              ? 'bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                              : 'bg-stone-50/60 dark:bg-stone-800/40 border-stone-100 dark:border-stone-800'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="font-bold text-stone-800 dark:text-stone-200">
                              {item.crop}
                            </span>
                            <span
                              className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full ${
                                Math.abs(item.diffPct) <= 15
                                  ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                                  : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                              }`}
                            >
                              {item.diffTonnesPerHa >= 0 ? '+' : ''}
                              {item.diffTonnesPerHa} t/ha ({item.diffPct >= 0 ? '+' : ''}
                              {item.diffPct}%)
                            </span>
                          </div>

                          {/* Actual Bar */}
                          <div className="flex items-center gap-2 text-[11px] mb-1">
                            <span className="w-16 text-stone-500 dark:text-stone-400 shrink-0">
                              Actual
                            </span>
                            <div className="flex-1 h-2 bg-stone-200 dark:bg-stone-700 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-stone-500 dark:bg-stone-400 rounded-full"
                                style={{ width: `${actualPct}%` }}
                              />
                            </div>
                            <span className="w-16 text-right font-mono font-semibold text-stone-700 dark:text-stone-300">
                              {item.actualYieldTonnesPerHa} t/ha
                            </span>
                          </div>

                          {/* Predicted Bar */}
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className="w-16 text-emerald-700 dark:text-emerald-400 font-semibold shrink-0">
                              Predicted
                            </span>
                            <div className="flex-1 h-2 bg-stone-200 dark:bg-stone-700 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-emerald-600 rounded-full"
                                style={{ width: `${predPct}%` }}
                              />
                            </div>
                            <span className="w-16 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                              {item.predictedYieldTonnesPerHa} t/ha
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Data Source Transparency Footer Card */}
          <div className="bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5">
              <Layers className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-emerald-950 dark:text-emerald-200">
                <span className="font-bold">Live Dataset Synchronization:</span> Charts automatically reflect your active agricultural dataset and current Soil/Weather conditions ({soil.pH} pH, N:{soil.nitrogen} / P:{soil.phosphorus} / K:{soil.potassium} kg/ha{weather ? `, ${weather.temperature}°C` : ''}).
              </div>
            </div>
          </div>
    </div>
  );
};
