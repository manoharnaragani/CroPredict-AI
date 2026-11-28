import React, { useMemo, useRef, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Info,
  MapPin,
  RotateCcw,
  Sprout,
  TrendingUp,
  Upload,
  Wheat,
} from 'lucide-react';
import { LanguageCode, YieldRecord } from '../types/index.ts';
import { parseCSV } from '../utils/csv.ts';
import { DEFAULT_HISTORICAL_YIELD_CSV } from '../data/sampleYieldData.ts';
import {
  computeSimpleHistoricalYieldSummary,
  getHistoricalYieldOptions,
} from '../utils/historicalYield.ts';
import { t } from '../utils/i18n.ts';

interface HistoricalYieldTabProps {
  initialRecords: YieldRecord[];
  onRecordsChanged: (records: YieldRecord[]) => void;
  lang: LanguageCode;
}

const QUICK_PICKS = [
  { label: 'Karnataka · Sugarcane', state: 'Karnataka', crop: 'Sugarcane' },
  { label: 'Punjab · Wheat', state: 'Punjab', crop: 'Wheat' },
  { label: 'Karnataka · Rice (Paddy)', state: 'Karnataka', crop: 'Rice (Paddy)' },
  { label: 'Maharashtra · Cotton', state: 'Maharashtra', crop: 'Cotton' },
];

const ROWS_PER_PAGE = 10;

function formatCompact(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return value.toLocaleString();
}

export const HistoricalYieldTab: React.FC<HistoricalYieldTabProps> = ({
  initialRecords,
  onRecordsChanged,
  lang,
}) => {
  const [selectedState, setSelectedState] = useState<string>('All');
  const [selectedCrop, setSelectedCrop] = useState<string>('All');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('All');
  const [page, setPage] = useState<number>(1);
  const [uploadNotice, setUploadNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const options = useMemo(
    () => getHistoricalYieldOptions(initialRecords, selectedState),
    [initialRecords, selectedState]
  );

  const summary = useMemo(
    () =>
      computeSimpleHistoricalYieldSummary(initialRecords, {
        state: selectedState,
        crop: selectedCrop,
        district: selectedDistrict,
      }),
    [initialRecords, selectedState, selectedCrop, selectedDistrict]
  );

  const totalPages = Math.max(1, Math.ceil(summary.filteredRecords.length / ROWS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pagedRecords = useMemo(() => {
    const start = (safePage - 1) * ROWS_PER_PAGE;
    return summary.filteredRecords.slice(start, start + ROWS_PER_PAGE);
  }, [summary.filteredRecords, safePage]);

  const handleStateChange = (newState: string) => {
    const nextOptions = getHistoricalYieldOptions(initialRecords, newState);
    setSelectedState(newState);
    setSelectedDistrict('All');
    if (selectedCrop !== 'All' && !nextOptions.crops.includes(selectedCrop)) {
      setSelectedCrop('All');
    }
    setPage(1);
  };

  const handleCropChange = (newCrop: string) => {
    setSelectedCrop(newCrop);
    setPage(1);
  };

  const handleDistrictChange = (newDistrict: string) => {
    setSelectedDistrict(newDistrict);
    setPage(1);
  };

  const handleQuickPick = (state: string, crop: string) => {
    setSelectedState(state);
    setSelectedCrop(crop);
    setSelectedDistrict('All');
    setPage(1);
  };

  const handleResetFilters = () => {
    setSelectedState('All');
    setSelectedCrop('All');
    setSelectedDistrict('All');
    setPage(1);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      const content = String(event.target?.result || '');
      const parsed = parseCSV(content);
      if (parsed.length === 0) {
        setUploadNotice({
          type: 'error',
          text: 'Could not read crop rows from that CSV. Make sure it has Crop, Year, and Yield columns.',
        });
      } else {
        onRecordsChanged(parsed);
        handleResetFilters();
        setUploadNotice({
          type: 'success',
          text: `Loaded ${parsed.length} harvest records from "${file.name}".`,
        });
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleRestoreDefaultData = () => {
    const defaults = parseCSV(DEFAULT_HISTORICAL_YIELD_CSV);
    onRecordsChanged(defaults);
    handleResetFilters();
    setUploadNotice({
      type: 'success',
      text: `Restored ${defaults.length} built-in harvest records.`,
    });
  };

  const isFiltered =
    selectedState !== 'All' || selectedCrop !== 'All' || selectedDistrict !== 'All';

  const startIndex = summary.filteredRecords.length === 0 ? 0 : (safePage - 1) * ROWS_PER_PAGE + 1;
  const endIndex = Math.min(safePage * ROWS_PER_PAGE, summary.filteredRecords.length);

  return (
    <div className="space-y-6">
      {/* Header & Discreet CSV Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 shadow-xs">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-white tracking-tight">
            {t('historicalYieldTitle', lang)}
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
            See past crop yields across states, districts, and years in clear numbers and easy charts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            id="historical-csv-upload"
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileUpload}
            className="hidden"
          />
          <label
            htmlFor="historical-csv-upload"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-200 cursor-pointer transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{t('importCsv', lang)}</span>
          </label>
          <button
            type="button"
            onClick={handleRestoreDefaultData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-50 dark:hover:bg-stone-800 text-xs font-semibold text-stone-700 dark:text-stone-300 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-stone-500" />
            <span>{t('reset', lang)}</span>
          </button>
        </div>
      </div>

      {uploadNotice && (
        <div
          role="status"
          className={`px-4 py-3 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-between gap-3 ${
            uploadNotice.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          <span>{uploadNotice.text}</span>
          <button
            type="button"
            onClick={() => setUploadNotice(null)}
            className="text-xs font-bold underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Simple Filters + Quick Picks */}
      <section className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-stone-500 dark:text-stone-400 mr-1">
              Quick Check:
            </span>
            {QUICK_PICKS.map(pair => {
              const isActive =
                selectedState === pair.state &&
                selectedCrop === pair.crop &&
                selectedDistrict === 'All';
              return (
                <button
                  key={pair.label}
                  type="button"
                  onClick={() => handleQuickPick(pair.state, pair.crop)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-stone-50 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:border-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-300'
                  }`}
                >
                  {pair.label}
                </button>
              );
            })}
          </div>

          {isFiltered && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Show All</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="historical-state-select"
              className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1.5"
            >
              State
            </label>
            <select
              id="historical-state-select"
              value={selectedState}
              onChange={e => handleStateChange(e.target.value)}
              className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 px-3 py-2.5 text-sm font-medium text-stone-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            >
              <option value="All">All States ({options.states.length})</option>
              {options.states.map(st => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="historical-crop-select"
              className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1.5"
            >
              Crop
            </label>
            <select
              id="historical-crop-select"
              value={selectedCrop}
              onChange={e => handleCropChange(e.target.value)}
              className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 px-3 py-2.5 text-sm font-medium text-stone-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            >
              <option value="All">All Crops ({options.crops.length})</option>
              {options.crops.map(crop => (
                <option key={crop} value={crop}>
                  {crop}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="historical-district-select"
              className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1.5"
            >
              District
            </label>
            <select
              id="historical-district-select"
              value={selectedDistrict}
              onChange={e => handleDistrictChange(e.target.value)}
              className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 px-3 py-2.5 text-sm font-medium text-stone-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            >
              <option value="All">All Districts ({options.districts.length})</option>
              {options.districts.map(dist => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {!summary.hasData ? (
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-8 text-center space-y-3 shadow-xs">
          <p className="text-base font-bold text-stone-900 dark:text-white">
            No matching harvest records found
          </p>
          <p className="text-sm text-stone-600 dark:text-stone-400 max-w-md mx-auto">
            {summary.farmerSummaryLines[0]}
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Show All Records</span>
          </button>
        </div>
      ) : (
        <>
          {/* 4 Clear Summary Tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-500 dark:text-stone-400">
                <span>Average Yield</span>
                <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="mt-2 text-2xl font-bold text-stone-900 dark:text-white tabular-nums">
                {summary.avgYieldTonnesPerHa} <span className="text-sm font-semibold text-stone-500">t/ha</span>
              </div>
              <p className="mt-1 text-xs text-stone-600 dark:text-stone-400 tabular-nums">
                About {summary.avgYieldKgPerHa.toLocaleString()} kg per hectare
              </p>
            </div>

            <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-500 dark:text-stone-400">
                <span>Best Harvest Recorded</span>
                <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              </div>
              <div className="mt-2 text-2xl font-bold text-stone-900 dark:text-white tabular-nums">
                {summary.bestYieldTonnesPerHa} <span className="text-sm font-semibold text-stone-500">t/ha</span>
              </div>
              <p className="mt-1 text-xs text-stone-600 dark:text-stone-400 truncate">
                Top place: {summary.bestLocationLabel}
              </p>
            </div>

            <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-500 dark:text-stone-400">
                <span>Total Harvest Volume</span>
                <Wheat className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="mt-2 text-2xl font-bold text-stone-900 dark:text-white tabular-nums">
                {formatCompact(summary.totalProductionTonnes)}{' '}
                <span className="text-sm font-semibold text-stone-500">Tonnes</span>
              </div>
              <p className="mt-1 text-xs text-stone-600 dark:text-stone-400 tabular-nums">
                Across {formatCompact(summary.totalAreaHa)} Hectares
              </p>
            </div>

            <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-500 dark:text-stone-400">
                <span>Main Growing Season</span>
                <Calendar className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              </div>
              <div className="mt-2 text-2xl font-bold text-stone-900 dark:text-white truncate">
                {summary.primarySeason}
              </div>
              <p className="mt-1 text-xs text-stone-600 dark:text-stone-400 tabular-nums">
                Years: {summary.yearRangeLabel} ({summary.recordCount} records)
              </p>
            </div>
          </div>

          {/* Plain-Language Farmer Summary */}
          <section className="bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/60 rounded-2xl p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-900 dark:text-emerald-200 mb-2">
              <Info className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <h2>What This Shows You</h2>
            </div>
            <ul className="space-y-1.5 text-sm text-stone-800 dark:text-stone-200">
              {summary.farmerSummaryLines.map((line, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 mt-2 shrink-0" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* 2 Clear Visual Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Yearly Yield History */}
            <section className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 shadow-xs">
              <div className="mb-4">
                <h2 className="text-base font-bold text-stone-900 dark:text-white">
                  Yearly Yield History (t/ha)
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Higher bars or lines mean more crop harvested per hectare in that year.
                </p>
              </div>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {summary.yearlyTrend.length > 1 ? (
                    <AreaChart
                      data={summary.yearlyTrend}
                      margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="historicalYieldFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
                          <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" vertical={false} />
                      <XAxis
                        dataKey="year"
                        tick={{ fontSize: 12, fill: '#78716c' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        domain={[0, 'auto']}
                        tick={{ fontSize: 12, fill: '#78716c' }}
                        axisLine={false}
                        tickLine={false}
                        width={42}
                      />
                      <Tooltip
                        formatter={value => [`${value ?? ''} t/ha`, 'Average Yield']}
                        labelFormatter={label => `Year ${label}`}
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid #e7e5e4',
                          fontSize: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="avgYieldTonnesPerHa"
                        stroke="#059669"
                        strokeWidth={2.5}
                        fill="url(#historicalYieldFill)"
                        dot={{ r: 4, fill: '#059669', strokeWidth: 2, stroke: '#ffffff' }}
                        activeDot={{ r: 6 }}
                      />
                    </AreaChart>
                  ) : (
                    <BarChart
                      data={summary.yearlyTrend}
                      margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" vertical={false} />
                      <XAxis
                        dataKey="year"
                        tick={{ fontSize: 12, fill: '#78716c' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        domain={[0, 'auto']}
                        tick={{ fontSize: 12, fill: '#78716c' }}
                        axisLine={false}
                        tickLine={false}
                        width={42}
                      />
                      <Tooltip
                        formatter={value => [`${value ?? ''} t/ha`, 'Average Yield']}
                        labelFormatter={label => `Year ${label}`}
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid #e7e5e4',
                          fontSize: '12px',
                        }}
                      />
                      <Bar
                        dataKey="avgYieldTonnesPerHa"
                        fill="#059669"
                        radius={[8, 8, 0, 0]}
                        maxBarSize={64}
                      />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            </section>

            {/* Highest-Yield Places */}
            <section className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 shadow-xs">
              <div className="mb-4">
                <h2 className="text-base font-bold text-stone-900 dark:text-white">
                  Best Performing Places (t/ha)
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {selectedState === 'All'
                    ? 'States with the highest average yield for your selection.'
                    : `Top local areas in ${selectedState} by average yield.`}
                </p>
              </div>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={summary.topPlaces}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" horizontal={false} />
                    <XAxis
                      type="number"
                      domain={[0, 'auto']}
                      tick={{ fontSize: 12, fill: '#78716c' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="place"
                      width={125}
                      tick={{ fontSize: 11, fill: '#57534e' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={value => [`${value ?? ''} t/ha`, 'Average Yield']}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e7e5e4',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="avgYieldTonnesPerHa"
                      fill="#10b981"
                      radius={[0, 6, 6, 0]}
                      maxBarSize={24}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Clean 5-Column Past Harvest Records Table */}
          <section className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-stone-900 dark:text-white flex items-center gap-2">
                  <Sprout className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Past Harvest Records</span>
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Simple list showing each crop, place, year, and harvest per hectare.
                </p>
              </div>
              <span className="text-xs font-medium text-stone-500 dark:text-stone-400 tabular-nums">
                Showing {startIndex}–{endIndex} of {summary.filteredRecords.length}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-stone-50 dark:bg-stone-800/70 border-b border-stone-200 dark:border-stone-800 text-xs font-semibold text-stone-600 dark:text-stone-300">
                    <th className="py-3 px-4">Crop & Season</th>
                    <th className="py-3 px-4">Place</th>
                    <th className="py-3 px-4">Year</th>
                    <th className="py-3 px-4 text-right">Yield</th>
                    <th className="py-3 px-4 text-right">Area & Total Harvest</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                  {pagedRecords.map((rec, idx) => {
                    const yieldKg = rec.yieldKgPerHa ?? Math.round(rec.yieldTonnesPerHa * 1000);
                    const placeMain = [rec.subdistrict, rec.district || rec.region]
                      .filter(Boolean)
                      .join(', ');
                    return (
                      <tr
                        key={`${rec.state || ''}-${rec.district || rec.region}-${rec.subdistrict || ''}-${rec.crop}-${rec.year}-${idx}`}
                        className="hover:bg-stone-50/80 dark:hover:bg-stone-800/40 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="font-semibold text-stone-900 dark:text-white">
                            {rec.crop}
                          </div>
                          <div className="text-xs text-stone-500 dark:text-stone-400">
                            {rec.season || 'Annual'} Season
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>{placeMain || rec.state || 'Region'}</span>
                          </div>
                          {rec.state && (
                            <div className="text-xs text-stone-500 dark:text-stone-400 pl-5">
                              {rec.state}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 font-medium text-stone-700 dark:text-stone-300 tabular-nums">
                          {rec.year}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          <div className="font-bold text-emerald-700 dark:text-emerald-400">
                            {rec.yieldTonnesPerHa.toFixed(2)} t/ha
                          </div>
                          <div className="text-xs text-stone-500 dark:text-stone-400">
                            {yieldKg.toLocaleString()} kg/ha
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          <div className="font-medium text-stone-800 dark:text-stone-200">
                            {typeof rec.productionTonnes === 'number'
                              ? `${formatCompact(rec.productionTonnes)} t`
                              : '—'}
                          </div>
                          <div className="text-xs text-stone-500 dark:text-stone-400">
                            {typeof rec.areaHa === 'number'
                              ? `${formatCompact(rec.areaHa)} ha`
                              : 'Area not listed'}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="px-5 py-3 border-t border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/40 flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={safePage === 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 font-semibold text-stone-700 dark:text-stone-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>
                <span className="font-medium text-stone-600 dark:text-stone-300 tabular-nums">
                  Page {safePage} of {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={safePage === totalPages}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 font-semibold text-stone-700 dark:text-stone-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
