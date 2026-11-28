import React, { useState, useEffect, useMemo } from 'react';
import {
  CloudSun,
  BarChart3,
  TrendingUp,
  Bug,
  Droplets,
  ArrowRight,
  MapPin,
  RefreshCw,
  Search,
  Thermometer,
  Wind,
  CloudRain,
  ExternalLink,
  Navigation,
  Clock,
  PieChart,
  Sprout,
  Crosshair,
  AlertCircle,
  Sparkles,
  Sliders,
} from 'lucide-react';
import {
  LanguageCode,
  NavigationSection,
  WeatherData,
  YieldRecord,
} from '../types/index.ts';
import { t } from '../utils/i18n.ts';
import {
  buildOverviewWeatherSeries,
  computePreviousCropsPieData,
  computeSeasonDistributionPieData,
  computeTopPreviousCropsBarData,
  CropPieMetric,
  describeDonutSlicePath,
} from '../utils/charts.ts';
import { POPULAR_INDIAN_FARM_HUBS, searchVillagesAndTowns } from '../utils/weather.ts';

interface OverviewSectionProps {
  weather: WeatherData | null;
  weatherLoading: boolean;
  weatherError: string | null;
  onRefreshWeather: () => void;
  onSelectLocation: (lat: number, lon: number, name: string) => void;
  onUseCurrentLocation?: () => void;
  geoLocating?: boolean;
  geoError?: string | null;
  yieldRecords: YieldRecord[];
  onNavigate: (section: NavigationSection) => void;
  lang: LanguageCode;
}

export const OverviewSection: React.FC<OverviewSectionProps> = ({
  weather,
  weatherLoading,
  weatherError,
  onRefreshWeather,
  onSelectLocation,
  onUseCurrentLocation,
  geoLocating = false,
  geoError = null,
  yieldRecords,
  onNavigate,
  lang,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<
    { name: string; admin1?: string; country?: string; latitude: number; longitude: number }[]
  >([]);
  const [isSearching, setIsSearching] = useState(false);
  const [cropPieMetric, setCropPieMetric] = useState<CropPieMetric>('production');
  const [hoveredCropSlice, setHoveredCropSlice] = useState<string | null>(null);
  const [hoveredSeasonSlice, setHoveredSeasonSlice] = useState<string | null>(null);
  const [hoveredWeatherHour, setHoveredWeatherHour] = useState<number | null>(null);

  // Search debouncing
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      const results = await searchVillagesAndTowns(searchQuery);
      setSearchResults(results);
      setIsSearching(false);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSelectSearchResult = (item: {
    name: string;
    admin1?: string;
    latitude: number;
    longitude: number;
  }) => {
    const fullName = item.admin1 ? `${item.name}, ${item.admin1}` : item.name;
    onSelectLocation(item.latitude, item.longitude, fullName);
    setSearchQuery('');
    setSearchResults([]);
  };

  // Previous crops pie, season distribution pie, and top yield bars
  const previousCropSlices = useMemo(
    () => computePreviousCropsPieData(yieldRecords, cropPieMetric, 6),
    [yieldRecords, cropPieMetric]
  );

  const seasonSlices = useMemo(
    () => computeSeasonDistributionPieData(yieldRecords),
    [yieldRecords]
  );

  const topPreviousCrops = useMemo(
    () => computeTopPreviousCropsBarData(yieldRecords, 6),
    [yieldRecords]
  );

  const maxTopCropAvg = useMemo(
    () => Math.max(1, ...topPreviousCrops.map(c => c.avgYield)),
    [topPreviousCrops]
  );

  const activeCropSlice =
    previousCropSlices.find(s => s.label === hoveredCropSlice) || null;
  const activeSeasonSlice =
    seasonSlices.find(s => s.label === hoveredSeasonSlice) || null;

  const weatherSeries = useMemo(
    () => buildOverviewWeatherSeries(weather, 24),
    [weather]
  );

  return (
    <div className="space-y-6">
      {/* Welcome Hero Banner */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-900 dark:from-emerald-950 dark:to-stone-900 text-white rounded-2xl p-5 sm:p-6 shadow-xs border border-emerald-700/60 dark:border-stone-800">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-medium text-emerald-200 bg-emerald-950/70 px-2.5 py-0.5 rounded-full border border-emerald-600/50">
              {t('appName', lang)} • Farm Overview
            </span>
            <h2 className="text-xl sm:text-2xl font-semibold mt-2">
              Crop, Soil & Weather Overview
            </h2>
            <p className="text-xs sm:text-sm text-emerald-100/90 mt-1 max-w-2xl leading-relaxed">
              Live local weather forecasts, previous crop records, soil fertility calculators, and crop recommendations in one place.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => onNavigate('insights')}
              className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <BarChart3 className="w-4 h-4 text-emerald-200" />
              <span>{t('navInsights', lang)}</span>
            </button>
            <button
              onClick={() => onNavigate('yield-predict')}
              className="px-3.5 py-2 bg-white text-emerald-900 hover:bg-emerald-50 rounded-xl text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <TrendingUp className="w-4 h-4 text-emerald-700" />
              <span>{t('predictYield', lang)}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Grid: Live Weather Summary & Farm Advisory Tools */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Live Weather Summary (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-stone-800 dark:text-stone-200 flex items-center gap-2">
              <CloudSun className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>{t('weatherSummary', lang)}</span>
            </h3>
            {/* View Full Forecast Button */}
            <button
              onClick={() => onNavigate('weather')}
              className="px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold rounded-lg border border-emerald-200 dark:border-emerald-800 flex items-center gap-1.5 transition-colors cursor-pointer group"
            >
              <span>{t('viewFullForecast', lang)}</span>
              <ArrowRight className="w-3.5 h-3.5 text-emerald-600 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

          {/* Weather Summary Card */}
          <div className="bg-white dark:bg-stone-900 rounded-2xl shadow-xs border border-stone-200 dark:border-stone-800 p-4 sm:p-5 space-y-4 transition-colors">
            {/* Search & Location Bar */}
            <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center justify-between">
              <div className="flex-1">
                {/* Search Input Wrapper */}
                <div className="relative">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder={t('searchPlaceholder', lang)}
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-9 py-2 text-xs sm:text-sm bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-stone-900 dark:text-stone-100"
                  />
                  {isSearching && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                      <RefreshCw className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                    </div>
                  )}

                  {/* Dropdown Results */}
                  {searchResults.length > 0 && (
                    <ul className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-lg shadow-lg z-20 max-h-56 overflow-y-auto divide-y divide-stone-100 dark:divide-stone-700">
                      {searchResults.map((res, i) => (
                        <li key={`${res.latitude}-${res.longitude}-${i}`}>
                          <button
                            type="button"
                            onClick={() => handleSelectSearchResult(res)}
                            className="w-full text-left px-3 py-2 text-xs hover:bg-emerald-50 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span className="font-semibold">{res.name}</span>
                              {res.admin1 && (
                                <span className="text-stone-400 truncate">({res.admin1})</span>
                              )}
                            </span>
                            <span className="text-[10px] text-stone-400 shrink-0">
                              {res.latitude.toFixed(2)}°, {res.longitude.toFixed(2)}°
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* "Use current location" button directly below Weather search */}
                <div className="mt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <button
                    type="button"
                    onClick={onUseCurrentLocation}
                    disabled={geoLocating}
                    className="flex-1 py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs disabled:opacity-60"
                  >
                    <Crosshair className={`w-3.5 h-3.5 ${geoLocating ? 'animate-spin' : ''}`} />
                    <span>
                      {geoLocating ? 'Detecting high-accuracy browser GPS...' : 'Use current location'}
                    </span>
                  </button>

                  {weather?.locationDetails?.accuracyMeters !== undefined && (
                    <div className="px-2 py-1 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-md text-[10px] font-mono flex items-center gap-1 shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span>±{Math.round(weather.locationDetails.accuracyMeters)}m precision</span>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onRefreshWeather}
                disabled={weatherLoading}
                className="px-3 py-2 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-50 border border-stone-200 dark:border-stone-700 self-start sm:self-auto"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${weatherLoading ? 'animate-spin' : ''}`} />
                <span>{t('retry', lang)}</span>
              </button>
            </div>

            {/* GPS Error Alert */}
            {geoError && (
              <div className="p-2.5 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900 rounded-lg flex items-start justify-between gap-2 text-amber-900 dark:text-amber-200 text-xs">
                <div className="flex items-start gap-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">GPS Warning: </span>
                    <span className="text-[11px] text-amber-800 dark:text-amber-300">{geoError}</span>
                  </div>
                </div>
                {onUseCurrentLocation && (
                  <button
                    type="button"
                    onClick={onUseCurrentLocation}
                    className="px-2 py-0.5 bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-100 rounded text-[10px] font-bold shrink-0"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            {/* Farm Belts Shortcuts */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs pb-1">
              <span className="text-[11px] text-stone-400 font-medium whitespace-nowrap flex items-center gap-1">
                <Navigation className="w-3 h-3 text-stone-400" /> Belts:
              </span>
              {POPULAR_INDIAN_FARM_HUBS.slice(0, 5).map(hub => (
                <button
                  key={hub.name}
                  type="button"
                  onClick={() => onSelectLocation(hub.lat, hub.lon, hub.name)}
                  className="px-2.5 py-1 bg-stone-100 dark:bg-stone-800 hover:bg-emerald-50 dark:hover:bg-stone-700 hover:text-emerald-700 dark:hover:text-emerald-400 text-stone-700 dark:text-stone-300 rounded-md whitespace-nowrap border border-stone-200 dark:border-stone-700 text-xs transition-colors"
                >
                  {hub.name.split(' (')[0]}
                </button>
              ))}
            </div>

            {/* Weather Error State */}
            {weatherError && (
              <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl text-xs text-red-800 dark:text-red-300">
                <p className="font-semibold">{weatherError}</p>
                <button
                  onClick={onRefreshWeather}
                  className="mt-1 font-bold underline text-red-700 dark:text-red-400"
                >
                  {t('retry', lang)}
                </button>
              </div>
            )}

            {/* Live Conditions Snapshot */}
            {weather && (
              <div className="space-y-3">
                {/* Location Title Banner */}
                <div className="flex flex-wrap items-center justify-between pb-2 border-b border-stone-100 dark:border-stone-800 text-xs gap-2">
                  <div className="flex items-center gap-2 truncate">
                    <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="font-bold text-stone-900 dark:text-white truncate">
                      {weather.locationDetails?.village ? (
                        <span>Village {weather.locationDetails.village}, {weather.locationDetails.district || ''}</span>
                      ) : (
                        weather.area
                      )}
                    </span>
                    {weather.locationDetails?.state && (
                      <span className="text-[11px] text-stone-500 font-medium">({weather.locationDetails.state})</span>
                    )}
                    <span className="text-[10px] text-stone-400 font-mono hidden sm:inline">
                      ({weather.latitude.toFixed(2)}°N, {weather.longitude.toFixed(2)}°E)
                    </span>
                    {weather.locationDetails?.accuracyMeters !== undefined && (
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold hidden md:inline">
                        ±{Math.round(weather.locationDetails.accuracyMeters)}m accuracy
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-stone-400 shrink-0">
                    <Clock className="w-3 h-3 text-stone-400" />
                    <span>{weather.lastUpdated}</span>
                  </div>
                </div>

                {/* 4 Metric Chips */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {/* Temperature */}
                  <div className="bg-amber-50/80 dark:bg-stone-800/80 border border-amber-200 dark:border-stone-700 rounded-xl p-3">
                    <div className="flex items-center justify-between text-amber-800 dark:text-amber-400 text-xs">
                      <span className="font-semibold">{t('temperature', lang)}</span>
                      <Thermometer className="w-3.5 h-3.5" />
                    </div>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white">
                        {weather.temperature}
                      </span>
                      <span className="text-xs font-bold text-stone-500">°C</span>
                    </div>
                    <span className="text-[11px] font-medium text-amber-800 dark:text-amber-300 block truncate mt-0.5">
                      {weather.condition}
                    </span>
                  </div>

                  {/* Humidity */}
                  <div className="bg-blue-50/80 dark:bg-stone-800/80 border border-blue-200 dark:border-stone-700 rounded-xl p-3">
                    <div className="flex items-center justify-between text-blue-800 dark:text-blue-400 text-xs">
                      <span className="font-semibold">{t('humidity', lang)}</span>
                      <Droplets className="w-3.5 h-3.5" />
                    </div>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white">
                        {weather.humidity}
                      </span>
                      <span className="text-xs font-bold text-stone-500">%</span>
                    </div>
                    <span className="text-[11px] font-medium text-blue-700 dark:text-blue-300 block truncate mt-0.5">
                      {weather.humidity > 70 ? 'High moisture' : 'Optimal'}
                    </span>
                  </div>

                  {/* Wind */}
                  <div className="bg-teal-50/80 dark:bg-stone-800/80 border border-teal-200 dark:border-stone-700 rounded-xl p-3 col-span-2 sm:col-span-1">
                    <div className="flex items-center justify-between text-teal-800 dark:text-teal-400 text-xs">
                      <span className="font-semibold">{t('wind', lang)}</span>
                      <Wind className="w-3.5 h-3.5" />
                    </div>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white">
                        {weather.windSpeed}
                      </span>
                      <span className="text-xs font-bold text-stone-500">km/h</span>
                    </div>
                    <span className="text-[11px] font-medium text-teal-700 dark:text-teal-300 block truncate mt-0.5">
                      {weather.windSpeed > 20 ? 'Strong wind' : 'Calm breeze'}
                    </span>
                  </div>
                </div>

                {/* Current Weather Graph (24-Hour Temperature & Rain Trend) */}
                {weatherSeries.points.length >= 2 && (() => {
                  const pts = weatherSeries.points;
                  const svgW = 540;
                  const svgH = 160;
                  const padL = 42;
                  const padR = 16;
                  const padT = 18;
                  const padB = 26;
                  const plotW = svgW - padL - padR;
                  const plotH = svgH - padT - padB;
                  const innerPadL = 12;
                  const innerPadR = 10;
                  const xStart = padL + innerPadL;
                  const dataW = plotW - innerPadL - innerPadR;

                  const yMin = Math.floor(weatherSeries.minTemp - 2);
                  const yMax = Math.ceil(weatherSeries.maxTemp + 2);
                  const yRange = Math.max(2, yMax - yMin);

                  const getWX = (idx: number) =>
                    xStart + (idx / Math.max(1, pts.length - 1)) * dataW;
                  const getWY = (temp: number) =>
                    padT + plotH - ((temp - yMin) / yRange) * plotH;

                  const lineD = pts
                    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getWX(i).toFixed(1)} ${getWY(p.temperature).toFixed(1)}`)
                    .join(' ');
                  const areaD = `${lineD} L ${getWX(pts.length - 1).toFixed(1)} ${padT + plotH} L ${getWX(0).toFixed(1)} ${padT + plotH} Z`;

                  const activeIdx =
                    hoveredWeatherHour !== null && pts[hoveredWeatherHour]
                      ? hoveredWeatherHour
                      : 0;
                  const activePt = pts[activeIdx];
                  const barW = Math.max(6, Math.min(14, (dataW / pts.length) * 0.6));

                  return (
                    <div className="bg-stone-50/80 dark:bg-stone-800/40 border border-stone-200/80 dark:border-stone-800 rounded-xl p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <CloudRain className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                            24-Hour Weather Graph
                          </span>
                          <span className="text-[11px] text-stone-500 dark:text-stone-400">
                            ({weatherSeries.minTemp}°C – {weatherSeries.maxTemp}°C)
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-[11px]">
                          <span className="font-medium text-stone-700 dark:text-stone-300 bg-white dark:bg-stone-900 px-2 py-0.5 rounded border border-stone-200 dark:border-stone-700">
                            {activePt.timeLabel}: <b className="text-amber-600 dark:text-amber-400">{activePt.temperature}°C</b> • Rain <b className="text-blue-600 dark:text-blue-400">{activePt.rainProbability}%</b>
                          </span>
                          <button
                            type="button"
                            onClick={() => onNavigate('weather')}
                            className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <span>Details</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      <svg
                        viewBox={`0 0 ${svgW} ${svgH}`}
                        className="w-full h-40 select-none overflow-visible"
                        role="img"
                        aria-label="Current 24-hour temperature and rain probability weather graph"
                        onMouseLeave={() => setHoveredWeatherHour(null)}
                      >
                        <defs>
                          <linearGradient id="overviewWeatherTempGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.28" />
                            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.02" />
                          </linearGradient>
                          <linearGradient id="overviewWeatherRainGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.65" />
                            <stop offset="100%" stopColor="#93c5fd" stopOpacity="0.25" />
                          </linearGradient>
                        </defs>

                        {/* Grid Lines & Y-Axis Temp Ticks */}
                        {[0, 0.5, 1].map((frac, idx) => {
                          const val = yMin + frac * yRange;
                          const y = getWY(val);
                          return (
                            <g key={idx}>
                              <line
                                x1={padL}
                                y1={y}
                                x2={svgW - padR}
                                y2={y}
                                stroke="currentColor"
                                className="text-stone-200 dark:text-stone-700"
                                strokeDasharray="3 3"
                                strokeWidth="1"
                              />
                              <text
                                x={padL - 6}
                                y={y + 3.5}
                                textAnchor="end"
                                fontSize="10"
                                fill="currentColor"
                                className="text-stone-500 dark:text-stone-400"
                              >
                                {Math.round(val)}°C
                              </text>
                            </g>
                          );
                        })}

                        {/* Rain Probability Bars */}
                        {pts.map((p, idx) => {
                          const barH = (p.rainProbability / 100) * (plotH * 0.45);
                          const x = getWX(idx) - barW / 2;
                          const y = padT + plotH - barH;
                          return (
                            <rect
                              key={`bar-${idx}`}
                              x={x}
                              y={y}
                              width={barW}
                              height={Math.max(1.5, barH)}
                              rx={2}
                              fill="url(#overviewWeatherRainGrad)"
                              opacity={p.rainProbability > 0 ? 0.85 : 0.15}
                            />
                          );
                        })}

                        {/* Area Fill + Temperature Line */}
                        <path d={areaD} fill="url(#overviewWeatherTempGrad)" />
                        <path
                          d={lineD}
                          fill="none"
                          stroke="#d97706"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />

                        {/* Active / Highlighted Hour Marker */}
                        <line
                          x1={getWX(activeIdx)}
                          y1={padT}
                          x2={getWX(activeIdx)}
                          y2={padT + plotH}
                          stroke="#d97706"
                          strokeDasharray="3 3"
                          strokeWidth="1"
                          opacity="0.55"
                        />
                        <circle
                          cx={getWX(activeIdx)}
                          cy={getWY(activePt.temperature)}
                          r="4.5"
                          fill="#f59e0b"
                          stroke="#ffffff"
                          strokeWidth="2"
                        />

                        {/* X-Axis Time Labels + Invisible Hover Targets */}
                        {pts.map((p, idx) => {
                          const cx = getWX(idx);
                          const showLabel =
                            idx === 0 ||
                            idx === pts.length - 1 ||
                            (pts.length >= 12 ? idx % 4 === 0 : idx % 2 === 0);
                          const hitW = dataW / Math.max(1, pts.length);
                          return (
                            <g key={`x-${idx}`}>
                              {showLabel && (
                                <text
                                  x={cx}
                                  y={svgH - 6}
                                  textAnchor="middle"
                                  fontSize="9.5"
                                  fontWeight={idx === activeIdx ? '700' : '500'}
                                  fill="currentColor"
                                  className={
                                    idx === activeIdx
                                      ? 'text-amber-700 dark:text-amber-400'
                                      : 'text-stone-500 dark:text-stone-400'
                                  }
                                >
                                  {p.timeLabel}
                                </text>
                              )}
                              <rect
                                x={cx - hitW / 2}
                                y={padT}
                                width={hitW}
                                height={plotH}
                                fill="transparent"
                                className="cursor-crosshair"
                                onMouseEnter={() => setHoveredWeatherHour(idx)}
                              />
                            </g>
                          );
                        })}
                      </svg>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Farm Advisory Tools (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-stone-800 dark:text-stone-200 flex items-center gap-2">
                <Sprout className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Farm Advisory Tools</span>
              </h3>
              <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                Quick access to predictions, soil, and crop care
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('insights')}
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{t('navInsights', lang)}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('yield-predict')}
              className="p-3.5 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl text-left hover:border-emerald-400 transition-colors shadow-xs group cursor-pointer flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-stone-800 dark:text-stone-100 block">
                    {t('navYieldPrediction', lang)}
                  </span>
                  <span className="text-[11px] text-stone-500 dark:text-stone-400 block truncate">
                    Estimate expected yield (t/ha) & total harvest
                  </span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-emerald-600 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('insights')}
              className="p-3.5 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl text-left hover:border-emerald-400 transition-colors shadow-xs group cursor-pointer flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 flex items-center justify-center shrink-0">
                  <BarChart3 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-stone-800 dark:text-stone-100 block">
                    {t('navInsights', lang)}
                  </span>
                  <span className="text-[11px] text-stone-500 dark:text-stone-400 block truncate">
                    State, district & crop-wise production trends
                  </span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-emerald-600 shrink-0" />
            </button>

            <div className="grid grid-cols-2 gap-3 sm:col-span-2 lg:col-span-1">
              <button
                type="button"
                onClick={() => onNavigate('disease')}
                className="p-3 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl text-left hover:border-emerald-400 transition-colors shadow-xs group cursor-pointer"
              >
                <Bug className="w-5 h-5 text-amber-500 mb-1.5 group-hover:scale-110 transition-transform" />
                <span className="text-xs font-semibold text-stone-800 dark:text-stone-100 block">
                  {t('navDiseaseDetection', lang)}
                </span>
                <span className="text-[10px] text-stone-500 dark:text-stone-400 block mt-0.5">
                  Upload leaf photo for diagnosis
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('soil')}
                className="p-3 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl text-left hover:border-emerald-400 transition-colors shadow-xs group cursor-pointer"
              >
                <Droplets className="w-5 h-5 text-teal-500 mb-1.5 group-hover:scale-110 transition-transform" />
                <span className="text-xs font-semibold text-stone-800 dark:text-stone-100 block">
                  {t('navSoilHealth', lang)}
                </span>
                <span className="text-[10px] text-stone-500 dark:text-stone-400 block mt-0.5">
                  Check SHC pH & NPK benchmarks
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('recommendations')}
                className="p-3 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl text-left hover:border-emerald-400 transition-colors shadow-xs group cursor-pointer"
              >
                <Sparkles className="w-5 h-5 text-emerald-500 mb-1.5 group-hover:scale-110 transition-transform" />
                <span className="text-xs font-semibold text-stone-800 dark:text-stone-100 block">
                  {t('navRecommendations', lang)}
                </span>
                <span className="text-[10px] text-stone-500 dark:text-stone-400 block mt-0.5">
                  Crop & fertilizer guidance
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('optimization')}
                className="p-3 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl text-left hover:border-emerald-400 transition-colors shadow-xs group cursor-pointer"
              >
                <Sliders className="w-5 h-5 text-indigo-500 mb-1.5 group-hover:scale-110 transition-transform" />
                <span className="text-xs font-semibold text-stone-800 dark:text-stone-100 block">
                  {t('navSmartOptimization', lang)}
                </span>
                <span className="text-[10px] text-stone-500 dark:text-stone-400 block mt-0.5">
                  Feature balance & optimization
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Previous Crops Visual Breakdown: Pie Charts & Yield Bars */}
      <div className="bg-white dark:bg-stone-900 rounded-2xl shadow-xs border border-stone-200 dark:border-stone-800 p-4 sm:p-6 space-y-5 transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100 dark:border-stone-800">
          <div>
            <h3 className="text-base font-semibold text-stone-900 dark:text-white flex items-center gap-2">
              <PieChart className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Previous Crops Breakdown</span>
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Clear visual summary of previous crops by share, cropping season, and average yield ({yieldRecords.length} records)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('insights')}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              Agricultural Insights
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Donut Chart 1: Previous Crops Share */}
          <div className="lg:col-span-5 bg-stone-50/70 dark:bg-stone-800/40 rounded-xl border border-stone-200/80 dark:border-stone-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-stone-900 dark:text-white">
                Previous Crops Share
              </h4>
              <div className="inline-flex rounded-lg bg-stone-200/80 dark:bg-stone-800 p-0.5 text-[11px]">
                {(['production', 'area', 'records'] as CropPieMetric[]).map(metric => (
                  <button
                    key={metric}
                    type="button"
                    onClick={() => setCropPieMetric(metric)}
                    className={`px-2 py-0.5 rounded-md font-medium capitalize cursor-pointer transition-colors ${
                      cropPieMetric === metric
                        ? 'bg-white dark:bg-stone-700 text-emerald-700 dark:text-emerald-300 shadow-xs'
                        : 'text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    {metric}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="w-40 h-40 shrink-0 relative">
                <svg viewBox="0 0 180 180" className="w-full h-full" role="img" aria-label="Previous crops share pie chart">
                  {previousCropSlices.map(slice => {
                    const isHovered = hoveredCropSlice === slice.label;
                    return (
                      <path
                        key={slice.label}
                        d={describeDonutSlicePath(
                          90,
                          90,
                          isHovered ? 77 : 72,
                          43,
                          slice.startAngle,
                          slice.endAngle
                        )}
                        fill={slice.color}
                        stroke="#ffffff"
                        strokeWidth="1.5"
                        className="transition-all duration-150 cursor-pointer dark:stroke-stone-900"
                        onMouseEnter={() => setHoveredCropSlice(slice.label)}
                        onMouseLeave={() => setHoveredCropSlice(null)}
                      />
                    );
                  })}
                  <text
                    x="90"
                    y="86"
                    textAnchor="middle"
                    fontSize="14"
                    fontWeight="700"
                    fill="currentColor"
                    className="text-stone-900 dark:text-white"
                  >
                    {activeCropSlice ? `${activeCropSlice.pct}%` : `${previousCropSlices.length} Groups`}
                  </text>
                  <text
                    x="90"
                    y="102"
                    textAnchor="middle"
                    fontSize="9.5"
                    fill="currentColor"
                    className="text-stone-500 dark:text-stone-400"
                  >
                    {activeCropSlice
                      ? activeCropSlice.label.slice(0, 14)
                      : `By ${cropPieMetric}`}
                  </text>
                </svg>
              </div>

              <div className="flex-1 w-full space-y-1.5">
                {previousCropSlices.map(slice => (
                  <div
                    key={slice.label}
                    onMouseEnter={() => setHoveredCropSlice(slice.label)}
                    onMouseLeave={() => setHoveredCropSlice(null)}
                    className={`flex items-center justify-between text-xs px-2 py-1 rounded-md transition-colors cursor-pointer ${
                      hoveredCropSlice === slice.label
                        ? 'bg-emerald-50 dark:bg-emerald-950/40'
                        : ''
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0 pr-2">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: slice.color }}
                      />
                      <span className="font-medium text-stone-800 dark:text-stone-200 truncate">
                        {slice.label}
                      </span>
                    </span>
                    <span className="font-mono font-semibold text-stone-700 dark:text-stone-300 shrink-0">
                      {slice.pct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Donut Chart 2: Season Distribution */}
          <div className="lg:col-span-3 bg-stone-50/70 dark:bg-stone-800/40 rounded-xl border border-stone-200/80 dark:border-stone-800 p-4 space-y-3">
            <div>
              <h4 className="text-sm font-semibold text-stone-900 dark:text-white">
                Season Mix
              </h4>
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                Records by cropping season
              </p>
            </div>

            <div className="flex flex-col items-center gap-3">
              <div className="w-36 h-36">
                <svg viewBox="0 0 180 180" className="w-full h-full" role="img" aria-label="Cropping season distribution pie chart">
                  {seasonSlices.map(slice => {
                    const isHovered = hoveredSeasonSlice === slice.label;
                    return (
                      <path
                        key={slice.label}
                        d={describeDonutSlicePath(
                          90,
                          90,
                          isHovered ? 75 : 70,
                          42,
                          slice.startAngle,
                          slice.endAngle
                        )}
                        fill={slice.color}
                        stroke="#ffffff"
                        strokeWidth="1.5"
                        className="transition-all duration-150 cursor-pointer dark:stroke-stone-900"
                        onMouseEnter={() => setHoveredSeasonSlice(slice.label)}
                        onMouseLeave={() => setHoveredSeasonSlice(null)}
                      />
                    );
                  })}
                  <text
                    x="90"
                    y="86"
                    textAnchor="middle"
                    fontSize="14"
                    fontWeight="700"
                    fill="currentColor"
                    className="text-stone-900 dark:text-white"
                  >
                    {activeSeasonSlice ? `${activeSeasonSlice.pct}%` : `${seasonSlices.length}`}
                  </text>
                  <text
                    x="90"
                    y="102"
                    textAnchor="middle"
                    fontSize="9.5"
                    fill="currentColor"
                    className="text-stone-500 dark:text-stone-400"
                  >
                    {activeSeasonSlice ? activeSeasonSlice.label : 'Seasons'}
                  </text>
                </svg>
              </div>

              <div className="w-full space-y-1">
                {seasonSlices.map(slice => (
                  <div
                    key={slice.label}
                    onMouseEnter={() => setHoveredSeasonSlice(slice.label)}
                    onMouseLeave={() => setHoveredSeasonSlice(null)}
                    className={`flex items-center justify-between text-xs px-2 py-1 rounded-md transition-colors cursor-pointer ${
                      hoveredSeasonSlice === slice.label
                        ? 'bg-emerald-50 dark:bg-emerald-950/40'
                        : ''
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: slice.color }}
                      />
                      <span className="font-medium text-stone-800 dark:text-stone-200 truncate">
                        {slice.label}
                      </span>
                    </span>
                    <span className="text-[11px] font-mono text-stone-600 dark:text-stone-300 shrink-0">
                      {slice.pct}% ({slice.recordCount})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Horizontal Bar Chart: Top Previous Crops by Average Yield */}
          <div className="lg:col-span-4 bg-stone-50/70 dark:bg-stone-800/40 rounded-xl border border-stone-200/80 dark:border-stone-800 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-semibold text-stone-900 dark:text-white flex items-center gap-1.5">
                  <Sprout className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Top Previous Crops by Yield</span>
                </h4>
                <p className="text-[11px] text-stone-500 dark:text-stone-400">
                  Average recorded yield (t/ha)
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {topPreviousCrops.map(item => {
                const widthPct = Math.max(8, Math.round((item.avgYield / maxTopCropAvg) * 100));
                return (
                  <div key={item.crop} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-stone-800 dark:text-stone-200 truncate pr-2">
                        {item.crop}{' '}
                        <span className="text-[10px] text-stone-400 font-normal">
                          ({item.recordCount} rec)
                        </span>
                      </span>
                      <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                        {item.avgYield} t/ha
                      </span>
                    </div>
                    <div className="w-full h-2 bg-stone-200 dark:bg-stone-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
