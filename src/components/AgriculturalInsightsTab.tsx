import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Filter,
  RotateCcw,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Layers,
  TrendingUp,
  MapPin,
  Sprout,
  Calendar,
  Link2,
  X,
} from 'lucide-react';
import { LanguageCode, SoilData, WeatherData, YieldRecord } from '../types/index.ts';
import {
  computeAgriculturalInsights,
  getInsightFilterOptions,
  InsightFilters,
  isValidPowerBiEmbedUrl,
  loadSavedPowerBiEmbedUrl,
  savePowerBiEmbedUrl,
} from '../utils/insights.ts';

interface AgriculturalInsightsTabProps {
  records: YieldRecord[];
  soil: SoilData;
  weather: WeatherData | null;
  lang?: LanguageCode;
}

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

  // Power BI embed configuration state (transparently kept separate from built-in interactive charts)
  const [savedEmbedUrl, setSavedEmbedUrl] = useState<string>(() => loadSavedPowerBiEmbedUrl());
  const [draftEmbedUrl, setDraftEmbedUrl] = useState<string>(() => loadSavedPowerBiEmbedUrl());
  const [showEmbedConfig, setShowEmbedConfig] = useState<boolean>(false);
  const [embedError, setEmbedError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'builtin' | 'powerbi'>(() =>
    loadSavedPowerBiEmbedUrl() ? 'powerbi' : 'builtin'
  );

  const filterOptions = useMemo(
    () => getInsightFilterOptions(records, filters.state),
    [records, filters.state]
  );

  const insights = useMemo(
    () => computeAgriculturalInsights(records, filters, soil, weather),
    [records, filters, soil, weather]
  );

  const handleStateChange = (newState: string) => {
    setFilters(prev => ({
      ...prev,
      state: newState,
      district: 'All', // reset district when state changes
    }));
  };

  const handleResetFilters = () => {
    setFilters({
      crop: 'All',
      state: 'All',
      district: 'All',
      year: 'All',
    });
  };

  const hasActiveFilters =
    filters.crop !== 'All' ||
    filters.state !== 'All' ||
    filters.district !== 'All' ||
    filters.year !== 'All';

  const handleSaveEmbedUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftEmbedUrl.trim();
    if (!trimmed) {
      savePowerBiEmbedUrl('');
      setSavedEmbedUrl('');
      setViewMode('builtin');
      setEmbedError(null);
      setShowEmbedConfig(false);
      return;
    }

    if (!isValidPowerBiEmbedUrl(trimmed)) {
      setEmbedError(
        'Please enter a valid HTTPS Microsoft Power BI embed link (e.g., https://app.powerbi.com/reportEmbed?reportId=...).'
      );
      return;
    }

    savePowerBiEmbedUrl(trimmed);
    setSavedEmbedUrl(trimmed);
    setViewMode('powerbi');
    setEmbedError(null);
    setShowEmbedConfig(false);
  };

  const handleClearEmbedUrl = () => {
    savePowerBiEmbedUrl('');
    setSavedEmbedUrl('');
    setDraftEmbedUrl('');
    setViewMode('builtin');
    setEmbedError(null);
  };

  // Slice top items for clean Power BI-style chart readability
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

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white dark:bg-stone-900 rounded-xl shadow-xs border border-stone-200 dark:border-stone-800 p-4 sm:p-5 transition-colors">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-4 border-b border-stone-100 dark:border-stone-800">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-white flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <span>Agricultural Insights Dashboard</span>
              </h3>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                Built-in Interactive Charts • Power BI Embed Ready
              </span>
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
              Explore state & district crop production, historical yield comparisons, yearly trends, and actual vs expected yield from your agricultural dataset.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {savedEmbedUrl && (
              <div className="inline-flex rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-100 dark:bg-stone-800 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setViewMode('builtin')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    viewMode === 'builtin'
                      ? 'bg-white dark:bg-stone-700 text-emerald-700 dark:text-emerald-300 shadow-xs'
                      : 'text-stone-600 dark:text-stone-400'
                  }`}
                >
                  Built-in Analytics
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('powerbi')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    viewMode === 'powerbi'
                      ? 'bg-white dark:bg-stone-700 text-emerald-700 dark:text-emerald-300 shadow-xs'
                      : 'text-stone-600 dark:text-stone-400'
                  }`}
                >
                  Power BI Embed
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowEmbedConfig(prev => !prev)}
              className="px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 hover:bg-emerald-50 dark:hover:bg-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-200 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Link2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{savedEmbedUrl ? 'Power BI Settings' : 'Connect Power BI Embed'}</span>
            </button>
          </div>
        </div>

        {/* Power BI Embed Configuration Panel */}
        {showEmbedConfig && (
          <form
            onSubmit={handleSaveEmbedUrl}
            className="mt-4 p-4 rounded-xl bg-stone-50 dark:bg-stone-800/70 border border-stone-200 dark:border-stone-700 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-stone-900 dark:text-white flex items-center gap-1.5">
                  <ExternalLink className="w-3.5 h-3.5 text-amber-600" />
                  Connect External Power BI Workspace Report (Optional)
                </h4>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                  No external Power BI URL is configured by default, so the built-in interactive analytics charts below display live data from your dataset. Paste a verified Power BI embed URL if you want to display your published Power BI report here.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEmbedConfig(false)}
                className="p-1 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 cursor-pointer"
                aria-label="Close Power BI settings"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={draftEmbedUrl}
                onChange={e => setDraftEmbedUrl(e.target.value)}
                placeholder="https://app.powerbi.com/reportEmbed?reportId=..."
                className="flex-1 px-3 py-2 text-xs bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 rounded-lg focus:ring-2 focus:ring-emerald-500 text-stone-900 dark:text-stone-100 font-mono"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0"
              >
                Save Embed URL
              </button>
              {savedEmbedUrl && (
                <button
                  type="button"
                  onClick={handleClearEmbedUrl}
                  className="px-3 py-2 bg-stone-200 dark:bg-stone-700 hover:bg-stone-300 dark:hover:bg-stone-600 text-stone-800 dark:text-stone-200 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0"
                >
                  Disconnect
                </button>
              )}
            </div>

            {embedError && (
              <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1.5 font-medium">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{embedError}</span>
              </p>
            )}
          </form>
        )}

        {/* Active Power BI Embed View (only shown when user configured a valid Power BI URL & selected it) */}
        {viewMode === 'powerbi' && savedEmbedUrl && isValidPowerBiEmbedUrl(savedEmbedUrl) ? (
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Live Power BI Embedded Report
              </span>
              <span className="text-[11px] font-mono text-stone-400 truncate max-w-md">
                {savedEmbedUrl}
              </span>
            </div>
            <div className="w-full h-[640px] rounded-xl overflow-hidden border border-stone-200 dark:border-stone-700 bg-stone-100 dark:bg-stone-950">
              <iframe
                title="Power BI Agricultural Insights Report"
                src={savedEmbedUrl}
                className="w-full h-full border-0"
                allowFullScreen
              />
            </div>
          </div>
        ) : (
          /* Built-in Power BI-Style Interactive Slicers */
          <div className="mt-4 pt-1">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-600 dark:text-stone-300 flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Interactive Data Slicers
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

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Crop Filter */}
              <div>
                <label
                  htmlFor="insights-crop-filter"
                  className="block text-[11px] font-semibold text-stone-500 dark:text-stone-400 mb-1"
                >
                  Crop
                </label>
                <select
                  id="insights-crop-filter"
                  value={filters.crop}
                  onChange={e => setFilters(prev => ({ ...prev, crop: e.target.value }))}
                  className="w-full px-3 py-2 text-xs font-medium bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-lg focus:ring-2 focus:ring-emerald-500 text-stone-900 dark:text-stone-100"
                >
                  <option value="All">All Crops ({filterOptions.crops.length})</option>
                  {filterOptions.crops.map(crop => (
                    <option key={crop} value={crop}>
                      {crop}
                    </option>
                  ))}
                </select>
              </div>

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
            </div>
          </div>
        )}
      </div>

      {/* Render Built-in Charts when not viewing external Power BI iframe */}
      {(viewMode !== 'powerbi' || !savedEmbedUrl) && (
        <>
          {/* 4 Power BI-Style Summary KPI Tiles */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-4 shadow-xs border-l-4 border-l-emerald-600">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block">
                Total Production
              </span>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl sm:text-3xl font-black text-stone-900 dark:text-white">
                  {formatCompactNumber(insights.kpis.totalProductionTonnes)}
                </span>
                <span className="text-xs font-semibold text-stone-500">Tonnes</span>
              </div>
              <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium block mt-1">
                From {insights.kpis.recordCount} filtered records
              </span>
            </div>

            <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-4 shadow-xs border-l-4 border-l-teal-600">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block">
                Cultivated Area
              </span>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl sm:text-3xl font-black text-stone-900 dark:text-white">
                  {formatCompactNumber(insights.kpis.totalAreaHa)}
                </span>
                <span className="text-xs font-semibold text-stone-500">Ha</span>
              </div>
              <span className="text-[11px] text-teal-700 dark:text-teal-400 font-medium block mt-1">
                Recorded cropped acreage
              </span>
            </div>

            <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-4 shadow-xs border-l-4 border-l-amber-500">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block">
                Average Crop Yield
              </span>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl sm:text-3xl font-black text-stone-900 dark:text-white">
                  {insights.kpis.avgYieldTonnesPerHa}
                </span>
                <span className="text-xs font-semibold text-stone-500">t / ha</span>
              </div>
              <span className="text-[11px] text-amber-700 dark:text-amber-400 font-medium block mt-1">
                Mean productivity rate
              </span>
            </div>

            <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-4 shadow-xs border-l-4 border-l-blue-600">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block">
                Geographic Coverage
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black text-stone-900 dark:text-white">
                  {insights.kpis.stateCount}
                </span>
                <span className="text-xs font-semibold text-stone-500">States / UTs</span>
              </div>
              <span className="text-[11px] text-blue-700 dark:text-blue-400 font-medium block mt-1">
                {insights.kpis.districtCount} districts • {insights.kpis.cropCount} crops
              </span>
            </div>
          </div>

          {insights.kpis.recordCount === 0 ? (
            <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-10 text-center space-y-3">
              <Filter className="w-8 h-8 text-stone-400 mx-auto" />
              <h4 className="text-sm font-bold text-stone-800 dark:text-stone-200">
                No records match the current filter selection
              </h4>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Adjust the Crop, State, District, or Year filter above to inspect available agricultural data.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer"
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
                    <h4 className="text-sm font-bold text-stone-900 dark:text-white flex items-center gap-1.5">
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
                    <h4 className="text-sm font-bold text-stone-900 dark:text-white flex items-center gap-1.5">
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
                    <h4 className="text-sm font-bold text-stone-900 dark:text-white flex items-center gap-1.5">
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
                    <h4 className="text-sm font-bold text-stone-900 dark:text-white flex items-center gap-1.5">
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
                <span className="font-bold">Live Dataset Synchronization:</span> Charts automatically reflect any CSV uploaded in the Historical Yield tab and current Soil/Weather conditions ({soil.pH} pH, N:{soil.nitrogen} / P:{soil.phosphorus} / K:{soil.potassium} kg/ha{weather ? `, ${weather.temperature}°C` : ''}).
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
