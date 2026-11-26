import React, { useMemo, useState } from 'react';
import {
  Droplets,
  Activity,
  Flame,
  Leaf,
  Layers,
  Sparkles,
  Info,
  Calculator,
  AlertTriangle,
  CheckCircle2,
  Sprout,
  RefreshCw,
} from 'lucide-react';
import { LanguageCode, SoilAssessment, SoilData } from '../types/index.ts';
import {
  assessSoil,
  calculateFertilizerApplication,
  CROP_NUTRIENT_TARGETS,
  getRecommendedFertilizerDose,
  SHC_THRESHOLDS,
} from '../utils/soil.ts';
import { t } from '../utils/i18n.ts';

interface SoilHealthTabProps {
  soil: SoilData;
  onChangeSoil: (updated: SoilData) => void;
  lang?: LanguageCode;
}

export const SoilHealthTab: React.FC<SoilHealthTabProps> = ({
  soil,
  onChangeSoil,
  lang = 'en',
}) => {
  const assessment: SoilAssessment = assessSoil(soil);

  // Interactive Fertilizer Application Calculator State
  const [selectedCrop, setSelectedCrop] = useState<string>('Rice (Paddy)');
  const [areaAcres, setAreaAcres] = useState<number>(2.5);

  const initialDose = useMemo(
    () => getRecommendedFertilizerDose(soil, selectedCrop),
    [soil, selectedCrop]
  );

  const [ureaKgHa, setUreaKgHa] = useState<number>(initialDose.recommendedUreaKgHa);
  const [dapKgHa, setDapKgHa] = useState<number>(initialDose.recommendedDapKgHa);
  const [mopKgHa, setMopKgHa] = useState<number>(initialDose.recommendedMopKgHa);

  const handleUpdate = (field: keyof SoilData, value: number) => {
    const safeValue = Number.isFinite(value) ? Math.max(0, value) : 0;
    onChangeSoil({
      ...soil,
      [field]: safeValue,
    });
  };

  const applyPreset = (preset: {
    name: string;
    pH: number;
    nitrogen: number;
    phosphorus: number;
    potassium: number;
  }) => {
    const nextSoil: SoilData = {
      pH: preset.pH,
      nitrogen: preset.nitrogen,
      phosphorus: preset.phosphorus,
      potassium: preset.potassium,
    };
    onChangeSoil(nextSoil);
    const dose = getRecommendedFertilizerDose(nextSoil, selectedCrop);
    setUreaKgHa(dose.recommendedUreaKgHa);
    setDapKgHa(dose.recommendedDapKgHa);
    setMopKgHa(dose.recommendedMopKgHa);
  };

  const handleCropChange = (cropName: string) => {
    setSelectedCrop(cropName);
    const dose = getRecommendedFertilizerDose(soil, cropName);
    setUreaKgHa(dose.recommendedUreaKgHa);
    setDapKgHa(dose.recommendedDapKgHa);
    setMopKgHa(dose.recommendedMopKgHa);
  };

  const handleMatchRecommended = () => {
    const dose = getRecommendedFertilizerDose(soil, selectedCrop);
    setUreaKgHa(dose.recommendedUreaKgHa);
    setDapKgHa(dose.recommendedDapKgHa);
    setMopKgHa(dose.recommendedMopKgHa);
  };

  const fertilizerCalc = useMemo(
    () =>
      calculateFertilizerApplication({
        soil,
        crop: selectedCrop,
        areaAcres,
        ureaKgHa,
        dapKgHa,
        mopKgHa,
      }),
    [soil, selectedCrop, areaAcres, ureaKgHa, dapKgHa, mopKgHa]
  );

  const excesses = assessment.excesses || { nExcess: 0, pExcess: 0, kExcess: 0 };

  const renderNutrientStatusTracker = (
    label: string,
    value: number,
    status: 'Low' | 'Medium' | 'High',
    deficit: number,
    excess: number,
    mediumRange: string
  ) => {
    const isLow = status === 'Low';
    const isHigh = status === 'High';
    return (
      <div className="bg-stone-50 dark:bg-stone-800/60 p-3 rounded-lg border border-stone-200 dark:border-stone-700/80 space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-stone-600 dark:text-stone-300">{label}</span>
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              isLow
                ? 'bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-300'
                : isHigh
                ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
            }`}
          >
            {isLow ? 'Deficient (Low)' : isHigh ? 'Excess (High)' : 'Optimal (Medium)'}
          </span>
        </div>

        <div className="font-bold text-sm text-stone-900 dark:text-white">
          {isLow
            ? `Deficit: ${deficit} kg/ha`
            : isHigh
            ? `Excess: +${excess} kg/ha`
            : 'Balanced (No Deficit/Excess)'}
        </div>
        <span className="text-[10px] text-stone-500 dark:text-stone-400 block">
          Soil reading: {value} kg/ha • Target band: {mediumRange}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Info Banner */}
      <div className="bg-white dark:bg-stone-900 rounded-xl shadow-xs border border-stone-200 dark:border-stone-800 p-4 sm:p-5 transition-colors">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-stone-100 dark:border-stone-800">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-white flex items-center gap-2">
              <Droplets className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              {t('soilHealthTitle', lang)}
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Enter your Soil Health Card test values (pH, N, P, K in kg/ha) below to detect deficiencies or excesses and calculate exact field fertilizer doses.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              {t('score', lang)}: {assessment.overallHealthScore}/100
            </span>
          </div>
        </div>

        {/* Quick Regional Presets */}
        <div className="mt-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs">
          <span className="text-stone-400 font-medium whitespace-nowrap text-[11px] flex items-center gap-1">
            <Layers className="w-3 h-3" /> Quick Soil Presets:
          </span>
          <button
            type="button"
            onClick={() =>
              applyPreset({
                name: 'Alluvial Loam',
                pH: 7.2,
                nitrogen: 380,
                phosphorus: 22,
                potassium: 230,
              })
            }
            className="px-2.5 py-1 bg-stone-100 dark:bg-stone-800 hover:bg-emerald-50 dark:hover:bg-stone-700 hover:text-emerald-700 dark:hover:text-emerald-400 text-stone-700 dark:text-stone-300 rounded-md whitespace-nowrap border border-stone-200 dark:border-stone-700 text-xs transition-colors cursor-pointer"
          >
            Alluvial Loam (Indo-Gangetic)
          </button>
          <button
            type="button"
            onClick={() =>
              applyPreset({
                name: 'Black Cotton',
                pH: 7.8,
                nitrogen: 240,
                phosphorus: 12,
                potassium: 310,
              })
            }
            className="px-2.5 py-1 bg-stone-100 dark:bg-stone-800 hover:bg-emerald-50 dark:hover:bg-stone-700 hover:text-emerald-700 dark:hover:text-emerald-400 text-stone-700 dark:text-stone-300 rounded-md whitespace-nowrap border border-stone-200 dark:border-stone-700 text-xs transition-colors cursor-pointer"
          >
            Black Cotton (Deccan Regur)
          </button>
          <button
            type="button"
            onClick={() =>
              applyPreset({
                name: 'Red Sandy Loam',
                pH: 6.2,
                nitrogen: 210,
                phosphorus: 9,
                potassium: 160,
              })
            }
            className="px-2.5 py-1 bg-stone-100 dark:bg-stone-800 hover:bg-emerald-50 dark:hover:bg-stone-700 hover:text-emerald-700 dark:hover:text-emerald-400 text-stone-700 dark:text-stone-300 rounded-md whitespace-nowrap border border-stone-200 dark:border-stone-700 text-xs transition-colors cursor-pointer"
          >
            Red Sandy Loam (Southern Plateau)
          </button>
          <button
            type="button"
            onClick={() =>
              applyPreset({
                name: 'Acidic Laterite',
                pH: 5.3,
                nitrogen: 190,
                phosphorus: 7,
                potassium: 140,
              })
            }
            className="px-2.5 py-1 bg-stone-100 dark:bg-stone-800 hover:bg-emerald-50 dark:hover:bg-stone-700 hover:text-emerald-700 dark:hover:text-emerald-400 text-stone-700 dark:text-stone-300 rounded-md whitespace-nowrap border border-stone-200 dark:border-stone-700 text-xs transition-colors cursor-pointer"
          >
            Acidic Laterite (Coastal / High Rainfall)
          </button>
        </div>
      </div>

      {/* Step 1: Soil Test Readings (4 Parameter Inputs) */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-600 dark:text-stone-300">
            Step 1 • Soil Test Readings (Soil Health Card Inputs)
          </span>
          <span className="text-[11px] text-stone-500 dark:text-stone-400">
            Adjust sliders or type values from your lab report
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* pH Card */}
          <div className="bg-white dark:bg-stone-900 rounded-xl shadow-xs border border-stone-200 dark:border-stone-800 p-4 space-y-2.5 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
                {t('soilReaction', lang)}
              </span>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  assessment.pHRating === 'optimal'
                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                    : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                }`}
              >
                {assessment.pHStatus}
              </span>
            </div>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">
              Measures soil acidity/alkalinity that controls nutrient absorption.
            </p>

            <div className="flex items-baseline gap-2">
              <input
                aria-label="Soil pH reading"
                type="number"
                step="0.1"
                min="3.5"
                max="10.0"
                value={soil.pH}
                onChange={e => handleUpdate('pH', parseFloat(e.target.value) || 7.0)}
                className="text-3xl font-extrabold text-stone-900 dark:text-white w-24 px-2 py-0.5 border border-stone-300 dark:border-stone-700 rounded-lg focus:ring-2 focus:ring-emerald-500 text-left bg-stone-50 dark:bg-stone-800"
              />
              <span className="text-xs font-semibold text-stone-500">pH scale</span>
            </div>

            <input
              aria-label="Soil pH slider"
              type="range"
              min="4.5"
              max="9.5"
              step="0.1"
              value={soil.pH}
              onChange={e => handleUpdate('pH', parseFloat(e.target.value) || 7.0)}
              className="w-full accent-emerald-600 cursor-pointer"
            />

            <div className="flex justify-between text-[10px] text-stone-400 font-medium">
              <span>Acidic (&lt;6.5)</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-bold">Optimal (6.5–7.5)</span>
              <span>Alkaline (&gt;7.5)</span>
            </div>
          </div>

          {/* Nitrogen (N) Card */}
          <div className="bg-white dark:bg-stone-900 rounded-xl shadow-xs border border-stone-200 dark:border-stone-800 p-4 space-y-2.5 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider flex items-center gap-1">
                <Leaf className="w-3.5 h-3.5 text-emerald-600" /> {t('nitrogen', lang)}
              </span>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  assessment.nitrogenStatus === 'Low'
                    ? 'bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-300'
                    : assessment.nitrogenStatus === 'Medium'
                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                    : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                }`}
              >
                {assessment.nitrogenStatus === 'Low'
                  ? 'Low (Deficit)'
                  : assessment.nitrogenStatus === 'High'
                  ? 'High (Excess)'
                  : 'Optimal'}
              </span>
            </div>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">
              Available soil Nitrogen driving leafy growth and tillering.
            </p>

            <div className="flex items-baseline gap-2">
              <input
                aria-label="Soil Nitrogen kg per ha"
                type="number"
                min="0"
                max="900"
                value={soil.nitrogen}
                onChange={e => handleUpdate('nitrogen', parseFloat(e.target.value))}
                className="text-3xl font-extrabold text-stone-900 dark:text-white w-28 px-2 py-0.5 border border-stone-300 dark:border-stone-700 rounded-lg focus:ring-2 focus:ring-emerald-500 text-left bg-stone-50 dark:bg-stone-800"
              />
              <span className="text-xs font-semibold text-stone-500">kg / ha</span>
            </div>

            <input
              aria-label="Soil Nitrogen slider"
              type="range"
              min="80"
              max="800"
              step="10"
              value={Math.min(800, soil.nitrogen)}
              onChange={e => handleUpdate('nitrogen', parseFloat(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer"
            />

            <div className="flex justify-between text-[10px] text-stone-400 font-medium">
              <span>Low (&lt;280)</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-bold">Optimal (280–560)</span>
              <span>Excess (&gt;560)</span>
            </div>
          </div>

          {/* Phosphorus (P) Card */}
          <div className="bg-white dark:bg-stone-900 rounded-xl shadow-xs border border-stone-200 dark:border-stone-800 p-4 space-y-2.5 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amber-600" /> {t('phosphorus', lang)}
              </span>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  assessment.phosphorusStatus === 'Low'
                    ? 'bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-300'
                    : assessment.phosphorusStatus === 'Medium'
                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                    : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                }`}
              >
                {assessment.phosphorusStatus === 'Low'
                  ? 'Low (Deficit)'
                  : assessment.phosphorusStatus === 'High'
                  ? 'High (Excess)'
                  : 'Optimal'}
              </span>
            </div>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">
              Available soil Phosphorus for root strength and flowering.
            </p>

            <div className="flex items-baseline gap-2">
              <input
                aria-label="Soil Phosphorus kg per ha"
                type="number"
                min="0"
                max="100"
                value={soil.phosphorus}
                onChange={e => handleUpdate('phosphorus', parseFloat(e.target.value))}
                className="text-3xl font-extrabold text-stone-900 dark:text-white w-24 px-2 py-0.5 border border-stone-300 dark:border-stone-700 rounded-lg focus:ring-2 focus:ring-emerald-500 text-left bg-stone-50 dark:bg-stone-800"
              />
              <span className="text-xs font-semibold text-stone-500">kg / ha</span>
            </div>

            <input
              aria-label="Soil Phosphorus slider"
              type="range"
              min="2"
              max="60"
              step="1"
              value={Math.min(60, soil.phosphorus)}
              onChange={e => handleUpdate('phosphorus', parseFloat(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer"
            />

            <div className="flex justify-between text-[10px] text-stone-400 font-medium">
              <span>Low (&lt;10)</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-bold">Optimal (10–25)</span>
              <span>Excess (&gt;25)</span>
            </div>
          </div>

          {/* Potassium (K) Card */}
          <div className="bg-white dark:bg-stone-900 rounded-xl shadow-xs border border-stone-200 dark:border-stone-800 p-4 space-y-2.5 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-teal-600" /> {t('potassium', lang)}
              </span>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  assessment.potassiumStatus === 'Low'
                    ? 'bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-300'
                    : assessment.potassiumStatus === 'Medium'
                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                    : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                }`}
              >
                {assessment.potassiumStatus === 'Low'
                  ? 'Low (Deficit)'
                  : assessment.potassiumStatus === 'High'
                  ? 'High (Excess)'
                  : 'Optimal'}
              </span>
            </div>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">
              Available soil Potassium for grain filling and drought resilience.
            </p>

            <div className="flex items-baseline gap-2">
              <input
                aria-label="Soil Potassium kg per ha"
                type="number"
                min="0"
                max="700"
                value={soil.potassium}
                onChange={e => handleUpdate('potassium', parseFloat(e.target.value))}
                className="text-3xl font-extrabold text-stone-900 dark:text-white w-28 px-2 py-0.5 border border-stone-300 dark:border-stone-700 rounded-lg focus:ring-2 focus:ring-emerald-500 text-left bg-stone-50 dark:bg-stone-800"
              />
              <span className="text-xs font-semibold text-stone-500">kg / ha</span>
            </div>

            <input
              aria-label="Soil Potassium slider"
              type="range"
              min="40"
              max="500"
              step="10"
              value={Math.min(500, soil.potassium)}
              onChange={e => handleUpdate('potassium', parseFloat(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer"
            />

            <div className="flex justify-between text-[10px] text-stone-400 font-medium">
              <span>Low (&lt;110)</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-bold">Optimal (110–280)</span>
              <span>Excess (&gt;280)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Diagnostic Assessment & Live Deficiency / Excess Tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white dark:bg-stone-900 rounded-xl shadow-xs border border-stone-200 dark:border-stone-800 p-5 space-y-3 transition-colors">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h4 className="font-bold text-sm sm:text-base text-stone-900 dark:text-white">
              Soil Fertility Diagnosis (Deficiencies & Excesses)
            </h4>
          </div>
          <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
            {assessment.summary}
          </p>

          <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {renderNutrientStatusTracker(
              'Nitrogen (N)',
              soil.nitrogen,
              assessment.nitrogenStatus,
              assessment.deficits.nDeficit,
              excesses.nExcess,
              `${SHC_THRESHOLDS.nitrogen.lowMax}–${SHC_THRESHOLDS.nitrogen.mediumMax} kg/ha`
            )}
            {renderNutrientStatusTracker(
              'Phosphorus (P)',
              soil.phosphorus,
              assessment.phosphorusStatus,
              assessment.deficits.pDeficit,
              excesses.pExcess,
              `${SHC_THRESHOLDS.phosphorus.lowMax}–${SHC_THRESHOLDS.phosphorus.mediumMax} kg/ha`
            )}
            {renderNutrientStatusTracker(
              'Potassium (K)',
              soil.potassium,
              assessment.potassiumStatus,
              assessment.deficits.kDeficit,
              excesses.kExcess,
              `${SHC_THRESHOLDS.potassium.lowMax}–${SHC_THRESHOLDS.potassium.mediumMax} kg/ha`
            )}
          </div>
        </div>

        {/* Indian Soil Health Card Reference Norms */}
        <div className="bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-xl p-5 space-y-2.5 text-xs text-emerald-950 dark:text-emerald-200">
          <div className="flex items-center gap-1.5 font-bold text-emerald-900 dark:text-emerald-100">
            <Info className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <span>Govt. of India SHC Standards</span>
          </div>
          <ul className="space-y-1.5 text-[11px] text-emerald-900/90 dark:text-emerald-300 leading-tight">
            <li>• <b>pH:</b> 6.5 – 7.5 (Optimal nutrient availability)</li>
            <li>• <b>Nitrogen:</b> 280 – 560 kg/ha optimal; &gt;560 kg/ha indicates excess N</li>
            <li>• <b>Phosphorus:</b> 10 – 25 kg/ha optimal; &gt;25 kg/ha indicates excess P</li>
            <li>• <b>Potassium:</b> 110 – 280 kg/ha optimal; &gt;280 kg/ha indicates excess K</li>
          </ul>
        </div>
      </div>

      {/* Step 2: Fertilizer Quantity & Field Application Calculator */}
      <div className="bg-white dark:bg-stone-900 rounded-xl shadow-xs border border-stone-200 dark:border-stone-800 p-5 space-y-5 transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100 dark:border-stone-800">
          <div>
            <h4 className="text-base font-bold text-stone-900 dark:text-white flex items-center gap-2">
              <Calculator className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              Step 2 • Fertilizer Quantity & Crop Application Calculator
            </h4>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Select your target crop and farm area to see recommended Urea, DAP & MOP rates, or adjust the fertilizer quantities below to calculate total field bags and nutrient supply.
            </p>
          </div>
          <button
            type="button"
            onClick={handleMatchRecommended}
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Set to Recommended Dose</span>
          </button>
        </div>

        {/* Crop & Field Area Selectors */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-stone-50 dark:bg-stone-800/60 p-4 rounded-xl border border-stone-200 dark:border-stone-700/80">
          <div>
            <label
              htmlFor="soil-target-crop"
              className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1"
            >
              Target Crop (Adjusts N-P-K Target for Soil Level)
            </label>
            <select
              id="soil-target-crop"
              value={selectedCrop}
              onChange={e => handleCropChange(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 rounded-lg focus:ring-2 focus:ring-emerald-500 text-stone-900 dark:text-stone-100 font-semibold"
            >
              {CROP_NUTRIENT_TARGETS.map(c => (
                <option key={c.crop} value={c.crop}>
                  {c.crop} (ICAR Base {c.baseNKgHa}:{c.baseP2O5KgHa}:{c.baseK2OKgHa} kg/ha)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="soil-area-acres"
              className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1"
            >
              Field Area to Fertilize (Acres)
            </label>
            <div className="flex items-center gap-3">
              <input
                id="soil-area-acres"
                type="number"
                step="0.25"
                min="0.1"
                max="500"
                value={areaAcres}
                onChange={e => setAreaAcres(Math.max(0.1, parseFloat(e.target.value) || 1))}
                className="w-32 px-3 py-2 text-xs sm:text-sm font-bold bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 rounded-lg focus:ring-2 focus:ring-emerald-500 text-stone-900 dark:text-stone-100"
              />
              <span className="text-xs font-semibold text-stone-600 dark:text-stone-300">
                Acres = <b>{fertilizerCalc.areaHectares} Hectares</b> (1 Acre = 0.4047 Ha)
              </span>
            </div>
          </div>
        </div>

        {/* Adjustable Fertilizer Quantities (Urea, DAP, MOP) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Urea Input */}
          <div className="p-4 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-800/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-800 dark:text-stone-200">
                Urea Rate (46% N)
              </span>
              <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                Rec: {initialDose.recommendedUreaKgHa} kg/ha
              </span>
            </div>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">
              Primary Nitrogen source applied per hectare.
            </p>
            <div className="flex items-baseline gap-2">
              <input
                aria-label="Urea quantity kg per ha"
                type="number"
                min="0"
                max="600"
                value={ureaKgHa}
                onChange={e => setUreaKgHa(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-28 px-2.5 py-1.5 text-xl font-extrabold bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-600 rounded-lg text-stone-900 dark:text-white"
              />
              <span className="text-xs font-semibold text-stone-500">kg / ha</span>
            </div>
            <div className="pt-2 border-t border-stone-200 dark:border-stone-700 text-xs flex items-center justify-between">
              <span className="text-stone-600 dark:text-stone-300">For {fertilizerCalc.areaAcres} ac:</span>
              <span className="font-bold text-emerald-700 dark:text-emerald-400">
                {fertilizerCalc.totalUreaKg} kg ({fertilizerCalc.ureaBags45Kg} × 45kg bags)
              </span>
            </div>
          </div>

          {/* DAP Input */}
          <div className="p-4 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-800/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-800 dark:text-stone-200">
                DAP Rate (18% N, 46% P₂O₅)
              </span>
              <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                Rec: {initialDose.recommendedDapKgHa} kg/ha
              </span>
            </div>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">
              Basal Phosphorus & starter Nitrogen fertilizer.
            </p>
            <div className="flex items-baseline gap-2">
              <input
                aria-label="DAP quantity kg per ha"
                type="number"
                min="0"
                max="400"
                value={dapKgHa}
                onChange={e => setDapKgHa(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-28 px-2.5 py-1.5 text-xl font-extrabold bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-600 rounded-lg text-stone-900 dark:text-white"
              />
              <span className="text-xs font-semibold text-stone-500">kg / ha</span>
            </div>
            <div className="pt-2 border-t border-stone-200 dark:border-stone-700 text-xs flex items-center justify-between">
              <span className="text-stone-600 dark:text-stone-300">For {fertilizerCalc.areaAcres} ac:</span>
              <span className="font-bold text-emerald-700 dark:text-emerald-400">
                {fertilizerCalc.totalDapKg} kg ({fertilizerCalc.dapBags50Kg} × 50kg bags)
              </span>
            </div>
          </div>

          {/* MOP Input */}
          <div className="p-4 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-800/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-800 dark:text-stone-200">
                MOP Rate (60% K₂O)
              </span>
              <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                Rec: {initialDose.recommendedMopKgHa} kg/ha
              </span>
            </div>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">
              Muriate of Potash applied per hectare for K supply.
            </p>
            <div className="flex items-baseline gap-2">
              <input
                aria-label="MOP quantity kg per ha"
                type="number"
                min="0"
                max="400"
                value={mopKgHa}
                onChange={e => setMopKgHa(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-28 px-2.5 py-1.5 text-xl font-extrabold bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-600 rounded-lg text-stone-900 dark:text-white"
              />
              <span className="text-xs font-semibold text-stone-500">kg / ha</span>
            </div>
            <div className="pt-2 border-t border-stone-200 dark:border-stone-700 text-xs flex items-center justify-between">
              <span className="text-stone-600 dark:text-stone-300">For {fertilizerCalc.areaAcres} ac:</span>
              <span className="font-bold text-emerald-700 dark:text-emerald-400">
                {fertilizerCalc.totalMopKg} kg ({fertilizerCalc.mopBags50Kg} × 50kg bags)
              </span>
            </div>
          </div>
        </div>

        {/* Resulting Nutrient Delivery vs Crop Target */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {fertilizerCalc.balances.map(bal => (
            <div
              key={bal.nutrient}
              className={`p-3.5 rounded-xl border text-xs ${
                bal.status === 'On Target'
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                  : bal.status === 'Excess'
                  ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
                  : 'bg-red-50/70 dark:bg-red-950/30 border-red-200 dark:border-red-800'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-stone-900 dark:text-white">{bal.nutrient}</span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    bal.status === 'On Target'
                      ? 'bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200'
                      : bal.status === 'Excess'
                      ? 'bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200'
                      : 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
                  }`}
                >
                  {bal.status}
                </span>
              </div>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-stone-600 dark:text-stone-300">
                  Supplied: <b className="text-stone-900 dark:text-white">{bal.suppliedKgHa} kg/ha</b>
                </span>
                <span className="text-stone-500 dark:text-stone-400">
                  Target: <b>{bal.targetKgHa} kg/ha</b>
                </span>
              </div>
              <span className="text-[11px] font-mono block mt-1 text-stone-600 dark:text-stone-300">
                Variance: {bal.differenceKgHa >= 0 ? '+' : ''}
                {bal.differenceKgHa} kg/ha
              </span>
            </div>
          ))}
        </div>

        {/* Crop-Specific Fertilizer Guidance & pH Amendment Notes */}
        <div className="bg-stone-50 dark:bg-stone-800/50 border border-stone-200 dark:border-stone-700 rounded-xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-stone-800 dark:text-stone-100">
            <Sprout className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Crop-Specific Guidance for {selectedCrop}</span>
          </div>
          <ul className="space-y-1.5 text-xs text-stone-700 dark:text-stone-300">
            {fertilizerCalc.guidanceNotes.map((note, idx) => (
              <li key={idx} className="flex items-start gap-2">
                {idx === 0 ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                )}
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
