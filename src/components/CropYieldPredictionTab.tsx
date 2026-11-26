import React, { useState } from 'react';
import {
  TrendingUp,
  Settings,
  AlertOctagon,
  Sparkles,
  ShieldCheck,
  CheckCircle,
  Clock,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Scale,
  Sprout,
} from 'lucide-react';
import { LanguageCode, ModelEndpointConfig, SoilData, WeatherData, YieldPredictionResult } from '../types/index.ts';
import { executeYieldPipeline } from '../utils/pipeline.ts';
import { t } from '../utils/i18n.ts';

interface CropYieldPredictionTabProps {
  endpointConfig: ModelEndpointConfig;
  onUpdateConfig?: (updated: ModelEndpointConfig) => void;
  currentSoil: SoilData;
  currentWeather: WeatherData | null;
  onOpenSettings: () => void;
  onOpenPipelineInfo?: () => void;
  lang?: LanguageCode;
}

export const CropYieldPredictionTab: React.FC<CropYieldPredictionTabProps> = ({
  endpointConfig,
  onUpdateConfig,
  currentSoil,
  currentWeather,
  onOpenSettings,
  lang = 'en',
}) => {
  // Input fields
  const [crop, setCrop] = useState<string>('Rice (Paddy)');
  const [region, setRegion] = useState<string>('Punjab');
  const [season, setSeason] = useState<string>('Kharif');
  const [farmAreaAcres, setFarmAreaAcres] = useState<number>(2.5);
  const [soilPH, setSoilPH] = useState<number>(currentSoil.pH || 6.8);
  const [soilN, setSoilN] = useState<number>(currentSoil.nitrogen || 380);
  const [soilP, setSoilP] = useState<number>(currentSoil.phosphorus || 18);
  const [soilK, setSoilK] = useState<number>(currentSoil.potassium || 210);
  const [temperature, setTemperature] = useState<number>(currentWeather?.temperature || 28.5);
  const [rainfallMm, setRainfallMm] = useState<number>(180);
  const [ndvi, setNdvi] = useState<number>(0.68);

  // Execution state
  const [loading, setLoading] = useState<boolean>(false);
  const [executionResult, setExecutionResult] = useState<YieldPredictionResult | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ text: string; details?: string; isError: boolean } | null>(null);

  const isYieldConnected = endpointConfig.verifiedConnections?.yield?.isConnected === true;

  const handlePredict = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMessage(null);

    const result = await executeYieldPipeline(
      endpointConfig,
      {
        crop,
        region,
        season,
        soil_pH: soilPH,
        soil_N: soilN,
        soil_P: soilP,
        soil_K: soilK,
        avg_temperature: temperature,
        rainfall_mm: rainfallMm,
        ndvi,
        farmAreaAcres,
      },
      updated => {
        onUpdateConfig?.(updated);
      }
    );

    setLoading(false);

    if (result.requiresModelOrData) {
      setExecutionResult(null);
      setStatusMessage({
        text: 'Model or data required.',
        details: result.missingDetails,
        isError: true,
      });
      return;
    }

    if (result.success && result.data) {
      setExecutionResult(result.data);
      setStatusMessage({
        text: result.message,
        isError: false,
      });
    } else {
      setExecutionResult(null);
      setStatusMessage({
        text: 'Model or data required.',
        details: result.missingDetails,
        isError: true,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Farmer-Friendly Yield Estimation Banner */}
      <div className="bg-gradient-to-r from-emerald-900 to-teal-950 dark:from-emerald-950 dark:to-stone-900 text-white rounded-xl p-4 sm:p-5 shadow-xs border border-emerald-800 dark:border-stone-800">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-300" />
              <span>{t('navYieldPrediction', lang)}</span>
            </h3>
            <p className="text-xs text-emerald-100/90 mt-1 max-w-2xl">
              Estimate expected crop yield per hectare and total harvest in tonnes based on your crop, region, season, soil readings, and local weather.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isYieldConnected ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-900/90 text-emerald-300 border border-emerald-600 rounded-lg text-xs font-bold shadow-xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Service Ready</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-950/80 text-amber-300 border border-amber-700 rounded-lg text-xs font-bold shadow-xs cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 text-amber-400" />
                <span>{t('modelOrDataRequired', lang)}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Grid: Form Inputs and Prediction Output */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Input Parameters (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-stone-900 rounded-xl shadow-xs border border-stone-200 dark:border-stone-800 p-4 sm:p-5 transition-colors">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
            <div>
              <h4 className="text-base font-bold text-stone-900 dark:text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Farm, Soil & Weather Details
              </h4>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Enter your field conditions to estimate harvest output
              </p>
            </div>
          </div>

          <form onSubmit={handlePredict} className="mt-4 space-y-4">
            {/* Crop & Region */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  Target Crop
                </label>
                <select
                  value={crop}
                  onChange={e => setCrop(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-lg focus:ring-2 focus:ring-emerald-500 text-stone-800 dark:text-stone-100"
                >
                  <option value="Rice (Paddy)">Rice (Paddy)</option>
                  <option value="Wheat">Wheat</option>
                  <option value="Cotton">Cotton</option>
                  <option value="Maize (Corn)">Maize (Corn)</option>
                  <option value="Sugarcane">Sugarcane</option>
                  <option value="Chickpea (Gram)">Chickpea (Gram)</option>
                  <option value="Groundnut (Peanut)">Groundnut (Peanut)</option>
                  <option value="Mustard (Rapeseed)">Mustard (Rapeseed)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  Region / State
                </label>
                <select
                  value={region}
                  onChange={e => setRegion(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-lg focus:ring-2 focus:ring-emerald-500 text-stone-800 dark:text-stone-100"
                >
                  <optgroup label="Karnataka (Taluk-Level Coverage)">
                    <option value="Karnataka - Mandya Taluk">Mandya Taluk, Mandya</option>
                    <option value="Karnataka - Maddur Taluk">Maddur Taluk, Mandya</option>
                    <option value="Karnataka - Dharwad Taluk">Dharwad Taluk, Dharwad</option>
                    <option value="Karnataka - Chikkodi Taluk">Chikkodi Taluk, Belagavi</option>
                    <option value="Karnataka - Kalaburagi Taluk">Kalaburagi Taluk, Kalaburagi</option>
                    <option value="Karnataka - Byadgi Taluk">Byadgi Taluk, Haveri</option>
                    <option value="Karnataka - Siruguppa Taluk">Siruguppa Taluk, Ballari</option>
                    <option value="Karnataka">Karnataka (State Average)</option>
                  </optgroup>
                  <optgroup label="Other States (District-Level)">
                    <option value="Punjab">Punjab (Ludhiana / Bathinda)</option>
                    <option value="Haryana">Haryana (Karnal / Hisar)</option>
                    <option value="Maharashtra">Maharashtra (Nagpur / Nashik)</option>
                    <option value="Gujarat">Gujarat (Rajkot / Surat)</option>
                    <option value="Uttar Pradesh">Uttar Pradesh (Varanasi)</option>
                    <option value="Andhra Pradesh">Andhra Pradesh (Guntur)</option>
                    <option value="Madhya Pradesh">Madhya Pradesh (Indore)</option>
                    <option value="West Bengal">West Bengal (Purba Bardhaman)</option>
                  </optgroup>
                </select>
              </div>
            </div>

            {/* Season & Soil pH */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  Cropping Season
                </label>
                <select
                  value={season}
                  onChange={e => setSeason(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-lg focus:ring-2 focus:ring-emerald-500 text-stone-800 dark:text-stone-100"
                >
                  <option value="Kharif">Kharif (Monsoon: Jun - Oct)</option>
                  <option value="Rabi">Rabi (Winter: Nov - Apr)</option>
                  <option value="Zaid">Zaid (Summer: Mar - Jun)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  Soil pH: <span className="font-bold text-emerald-700 dark:text-emerald-400">{soilPH}</span>
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="4.0"
                  max="9.5"
                  value={soilPH}
                  onChange={e => setSoilPH(parseFloat(e.target.value) || 6.8)}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-lg focus:ring-2 focus:ring-emerald-500 text-stone-800 dark:text-stone-100"
                />
              </div>
            </div>

            {/* Farm Operational Area (Acres) & Validation */}
            <div className="bg-stone-50 dark:bg-stone-800/60 p-3 rounded-lg border border-stone-200 dark:border-stone-700/80 space-y-2">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                    Farm Area (Acres)
                  </label>
                  <span className="text-[11px] text-stone-500 dark:text-stone-400">
                    Total harvest calculated as: <code className="font-mono text-emerald-700 dark:text-emerald-400">t/ha × acres × 0.404686</code>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative w-28 sm:w-32">
                    <input
                      type="number"
                      step="any"
                      min="0.1"
                      max="5000"
                      value={farmAreaAcres}
                      onChange={e => setFarmAreaAcres(Math.max(0.1, parseFloat(e.target.value) || 1.0))}
                      className="w-full px-2.5 py-1.5 text-xs sm:text-sm font-bold bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-600 rounded-lg focus:ring-2 focus:ring-emerald-500 text-stone-900 dark:text-white"
                    />
                    <span className="absolute right-2 top-2 text-[10px] font-semibold text-stone-400">
                      Acres
                    </span>
                  </div>
                  <span className="text-[11px] text-stone-500 dark:text-stone-400 whitespace-nowrap">
                    ≈ {(farmAreaAcres * 0.404686).toFixed(2)} Ha
                  </span>
                </div>
              </div>

              {farmAreaAcres > 54 && (
                <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-md text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Agricultural Land Ceiling Notice (&gt; 54 Acres):</span>{' '}
                    This operational holding exceeds the statutory 54-acre limit defined under Indian Land Ceiling Acts and the Agricultural Census for single-ownership non-irrigated dry holdings. Production estimates are calculated proportionally for commercial or collective holdings.
                  </div>
                </div>
              )}
            </div>

            {/* Soil N-P-K */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400 mb-1">
                  Nitrogen (N)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="50"
                    max="900"
                    value={soilN}
                    onChange={e => setSoilN(parseFloat(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-md focus:ring-2 focus:ring-emerald-500 text-stone-800 dark:text-stone-100"
                  />
                  <span className="absolute right-2 top-1.5 text-[10px] text-stone-400">kg/ha</span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400 mb-1">
                  Phosphorus (P)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="2"
                    max="100"
                    value={soilP}
                    onChange={e => setSoilP(parseFloat(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-md focus:ring-2 focus:ring-emerald-500 text-stone-800 dark:text-stone-100"
                  />
                  <span className="absolute right-2 top-1.5 text-[10px] text-stone-400">kg/ha</span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400 mb-1">
                  Potassium (K)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="30"
                    max="600"
                    value={soilK}
                    onChange={e => setSoilK(parseFloat(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-md focus:ring-2 focus:ring-emerald-500 text-stone-800 dark:text-stone-100"
                  />
                  <span className="absolute right-2 top-1.5 text-[10px] text-stone-400">kg/ha</span>
                </div>
              </div>
            </div>

            {/* Weather & Crop Vegetation Health */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400 mb-1">
                  Avg Temperature (°C)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={temperature}
                  onChange={e => setTemperature(parseFloat(e.target.value) || 25)}
                  className="w-full px-2.5 py-1.5 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-md focus:ring-2 focus:ring-emerald-500 text-stone-800 dark:text-stone-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400 mb-1">
                  Season Rainfall (mm)
                </label>
                <input
                  type="number"
                  value={rainfallMm}
                  onChange={e => setRainfallMm(parseFloat(e.target.value) || 0)}
                  className="w-full px-2.5 py-1.5 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-md focus:ring-2 focus:ring-emerald-500 text-stone-800 dark:text-stone-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-400 mb-1">
                  Crop Greenness Index (NDVI)
                </label>
                <input
                  type="number"
                  step="0.02"
                  min="0.1"
                  max="0.95"
                  value={ndvi}
                  onChange={e => setNdvi(parseFloat(e.target.value) || 0.5)}
                  className="w-full px-2.5 py-1.5 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-md focus:ring-2 focus:ring-emerald-500 text-stone-800 dark:text-stone-100"
                />
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-sm shadow-xs disabled:opacity-50 flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <TrendingUp className="w-4 h-4" />
                <span>{loading ? 'Calculating Expected Yield...' : t('executePipeline', lang)}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right: Prediction Output / Result Card (5 cols) */}
        <div className="lg:col-span-5 flex flex-col justify-start">
          {statusMessage?.isError && (
            <div className="bg-red-50 dark:bg-red-950/40 border-2 border-red-300 dark:border-red-900 rounded-xl p-5 text-red-900 dark:text-red-200 shadow-xs mb-4">
              <div className="flex items-center gap-2 font-bold text-base text-red-700 dark:text-red-400">
                <AlertOctagon className="w-5 h-5" />
                <span>{t('modelOrDataRequired', lang)}</span>
              </div>
              <p className="text-xs text-red-800 dark:text-red-300 mt-2 leading-relaxed">
                {statusMessage.details || 'Please connect a yield service endpoint in Settings to generate predictions.'}
              </p>
              <div className="mt-4 pt-3 border-t border-red-200 dark:border-red-800 flex items-center justify-between">
                <span className="text-[11px] text-red-700 dark:text-red-300">Configure in Settings</span>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="px-3 py-1 bg-red-600 text-white text-xs font-semibold rounded-md hover:bg-red-700 cursor-pointer"
                >
                  Open Settings
                </button>
              </div>
            </div>
          )}

          {executionResult ? (
            <div className="bg-white dark:bg-stone-900 rounded-xl shadow-xs border border-emerald-300 dark:border-emerald-800 p-5 space-y-4 transition-colors">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider">
                    Expected Harvest Estimate
                  </span>
                </div>
                <span className="text-[11px] text-stone-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {executionResult.timestamp}
                </span>
              </div>

              {/* Dual Metrics: Yield per Hectare & Total Farm Production in Tonnes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-gradient-to-br from-emerald-50 to-green-100/70 dark:from-emerald-950/60 dark:to-stone-900 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4 text-center flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider block">
                      {t('predictedYield', lang)}
                    </span>
                    <div className="mt-1 flex items-baseline justify-center gap-1.5">
                      <span className="text-3xl sm:text-4xl font-black text-emerald-900 dark:text-white">
                        {executionResult.predictedYieldTonnesPerHa}
                      </span>
                      <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                        {t('tonnesPerHa', lang)}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-emerald-700 dark:text-emerald-300">
                      ≈ {executionResult.yieldKgPerHa ?? Math.round(executionResult.predictedYieldTonnesPerHa * 1000)} kg/ha
                    </span>
                  </div>
                  {executionResult.confidenceInterval && (
                    <div className="mt-2 inline-flex items-center justify-center gap-1 px-2 py-0.5 bg-white/80 dark:bg-stone-800 rounded-full text-[11px] font-medium text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800">
                      <span>Range:</span>
                      <span className="font-bold">
                        {executionResult.confidenceInterval[0]} - {executionResult.confidenceInterval[1]} t/ha
                      </span>
                    </div>
                  )}
                </div>

                <div className="bg-gradient-to-br from-teal-50 to-emerald-100/70 dark:from-teal-950/60 dark:to-stone-900 border border-teal-200 dark:border-teal-800 rounded-xl p-4 text-center flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] font-semibold text-teal-800 dark:text-teal-400 uppercase tracking-wider block">
                      Total Farm Harvest
                    </span>
                    <div className="mt-1 flex items-baseline justify-center gap-1.5">
                      <span className="text-3xl sm:text-4xl font-black text-teal-900 dark:text-white">
                        {executionResult.totalProductionTonnes ??
                          Math.round(executionResult.predictedYieldTonnesPerHa * farmAreaAcres * 0.404686 * 100) / 100}
                      </span>
                      <span className="text-sm font-bold text-teal-700 dark:text-teal-400">
                        Tonnes
                      </span>
                    </div>
                    <span className="text-xs text-teal-700 dark:text-teal-300">
                      Across {farmAreaAcres} Acres ({(farmAreaAcres * 0.404686).toFixed(2)} Ha)
                    </span>
                  </div>
                  <div className="mt-2 inline-flex items-center justify-center gap-1 px-2 py-0.5 bg-white/80 dark:bg-stone-800 rounded-full text-[11px] font-medium text-teal-900 dark:text-teal-200 border border-teal-200 dark:border-teal-800">
                    <span>Range:</span>
                    <span className="font-bold">
                      {executionResult.totalProductionConfidenceInterval
                        ? `${executionResult.totalProductionConfidenceInterval[0]} - ${executionResult.totalProductionConfidenceInterval[1]} T`
                        : `${Math.round(executionResult.confidenceInterval[0] * farmAreaAcres * 0.404686 * 100) / 100} - ${Math.round(executionResult.confidenceInterval[1] * farmAreaAcres * 0.404686 * 100) / 100} T`}
                    </span>
                  </div>
                </div>
              </div>

              {/* Exact Formula Banner */}
              <div className="bg-stone-50 dark:bg-stone-800/80 px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 text-xs flex items-center justify-between text-stone-600 dark:text-stone-300">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Scale className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Harvest Calculation:
                </span>
                <code className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 font-bold">
                  {executionResult.predictedYieldTonnesPerHa} t/ha × {farmAreaAcres} ac × 0.404686 = {executionResult.totalProductionTonnes ?? Math.round(executionResult.predictedYieldTonnesPerHa * farmAreaAcres * 0.404686 * 100) / 100} Tonnes
                </code>
              </div>

              {executionResult.acreageValidationNote || (executionResult.farmAreaAcres ? executionResult.farmAreaAcres > 54 : farmAreaAcres > 54) ? (
                <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-lg text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Agricultural Land Ceiling Notice:</span>{' '}
                    {executionResult.acreageValidationNote ||
                      'Holding exceeds the 54-acre statutory ceiling established under Indian Land Ceiling Acts and Agricultural Census guidelines for non-irrigated dry holdings. Production estimates are computed proportionally for commercial or collective holdings.'}
                  </div>
                </div>
              ) : null}

              {/* Key Factors Considered */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    {t('selectedFeatures', lang)}:
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {executionResult.selectedFeatures.map((feat, idx) => (
                    <li
                      key={idx}
                      className="text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-md px-2.5 py-1.5 text-stone-800 dark:text-stone-200 flex items-center gap-2"
                    >
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="truncate">{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-stone-100 dark:border-stone-800 text-[11px] text-stone-500 dark:text-stone-400 flex items-center justify-between">
                <span>Crop: <b>{executionResult.crop}</b></span>
                <span>Season: <b>{executionResult.season}</b></span>
              </div>
            </div>
          ) : !statusMessage?.isError ? (
            <div className="bg-stone-50 dark:bg-stone-900 border border-dashed border-stone-300 dark:border-stone-700 rounded-xl p-8 text-center flex flex-col items-center justify-center min-h-[320px]">
              <Sprout className="w-10 h-10 text-emerald-600/70 mb-3" />
              <h5 className="font-bold text-stone-700 dark:text-stone-300 text-sm">
                Ready for Yield Estimation
              </h5>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 max-w-xs">
                Fill in your crop, soil, and weather details on the left and click Predict Crop Yield to see expected harvest output.
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
