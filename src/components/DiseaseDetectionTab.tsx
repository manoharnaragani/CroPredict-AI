import React, { useState } from 'react';
import {
  Bug,
  Upload,
  AlertOctagon,
  CheckCircle,
  ShieldAlert,
  Sparkles,
  Image as ImageIcon,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { DiseaseDetectionResult, LanguageCode, ModelEndpointConfig } from '../types/index.ts';
import { executeDiseasePipeline } from '../utils/pipeline.ts';
import { t } from '../utils/i18n.ts';
import { PRESET_SAMPLE_LEAVES, PresetSampleLeaf } from '../utils/sampleLeafImages.ts';
import {
  SAMPLE_LEAF_CROP_FILTERS,
  SampleLeafCropFilter,
  filterSampleLeavesByCrop,
} from '../utils/sampleLeafFilters.ts';

interface DiseaseDetectionTabProps {
  endpointConfig: ModelEndpointConfig;
  onUpdateConfig?: (updated: ModelEndpointConfig) => void;
  onOpenPipelineInfo?: () => void;
  lang?: LanguageCode;
}

export const DiseaseDetectionTab: React.FC<DiseaseDetectionTabProps> = ({
  endpointConfig,
  onUpdateConfig,
  lang = 'en',
}) => {
  const [selectedCrop, setSelectedCrop] = useState<string>('Rice (Paddy)');
  const [leafFile, setLeafFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(null);
  const [sampleCropFilter, setSampleCropFilter] = useState<SampleLeafCropFilter>('All');
  const [failedImageIds, setFailedImageIds] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<DiseaseDetectionResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<{ text: string; details?: string } | null>(null);

  const isDiseaseConnected = endpointConfig.verifiedConnections?.disease?.isConnected === true;
  const filteredSamples = filterSampleLeavesByCrop(PRESET_SAMPLE_LEAVES, sampleCropFilter);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLeafFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setSelectedSampleId(null);
      setResult(null);
      setErrorMessage(null);
    }
  };

  const handleSelectSample = (sample: PresetSampleLeaf) => {
    setSelectedCrop(sample.crop);
    setPreviewUrl(sample.dataUrl);
    setLeafFile(null);
    setSelectedSampleId(sample.id);
    setResult(null);
    setErrorMessage(null);
  };

  const handleAnalyze = async () => {
    if (!leafFile && !previewUrl) {
      setErrorMessage({
        text: 'Model or data required.',
        details: 'No leaf photo provided. Upload or pick a leaf photo to diagnose.',
      });
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    const res = await executeDiseasePipeline(
      endpointConfig,
      leafFile,
      previewUrl,
      selectedCrop,
      updated => {
        onUpdateConfig?.(updated);
      }
    );

    setLoading(false);

    if (res.requiresModelOrData) {
      setResult(null);
      setErrorMessage({
        text: 'Model or data required.',
        details: res.missingDetails,
      });
      return;
    }

    if (res.success && res.data) {
      setResult(res.data);
    } else {
      setResult(null);
      setErrorMessage({
        text: 'Model or data required.',
        details: res.missingDetails,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Farmer-Friendly Leaf Disease Detection Banner */}
      <div className="bg-gradient-to-r from-emerald-900 to-teal-950 dark:from-emerald-950 dark:to-stone-900 text-white rounded-xl p-4 sm:p-5 shadow-xs border border-emerald-800 dark:border-stone-800">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-white flex items-center gap-2">
              <Bug className="w-5 h-5 text-emerald-300" />
              <span>{t('navDiseaseDetection', lang)}</span>
            </h3>
            <p className="text-xs text-emerald-100/90 mt-1 max-w-2xl">
              Upload a clear close-up photo of an affected crop leaf to identify common diseases and view field management advice.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isDiseaseConnected ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-900/90 text-emerald-300 border border-emerald-600 rounded-lg text-xs font-bold shadow-xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Service Ready</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-950/80 text-amber-300 border border-amber-700 rounded-lg text-xs font-bold shadow-xs">
                <AlertOctagon className="w-3.5 h-3.5 text-amber-400" />
                <span>{t('modelOrDataRequired', lang)}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Supported Crops & Verified Diseases Specification Card */}
      <div className="bg-white dark:bg-stone-900 rounded-xl shadow-xs border border-stone-200 dark:border-stone-800 p-4 sm:p-5 transition-colors">
        <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h4 className="text-sm font-semibold text-stone-900 dark:text-white">
              Supported Crops & Leaf Conditions
            </h4>
          </div>
          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
            Field-Tested Pilot
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Verified Pilot */}
          <div className="p-3 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-emerald-900 dark:text-emerald-200">
              <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Rice (Paddy) — 3 Diseases + Healthy</span>
            </div>
            <p className="text-[11px] text-emerald-800 dark:text-emerald-300">
              Calibrated for visual leaf symptoms:
            </p>
            <ul className="space-y-1 text-[11px] text-stone-700 dark:text-stone-300 pl-4 list-disc">
              <li><b>Rice Blast</b> — Spindle or diamond-shaped spots</li>
              <li><b>Bacterial Leaf Blight</b> — Wavy yellowing along leaf edges</li>
              <li><b>Brown Spot</b> — Scattered circular brown spots</li>
              <li><b>Healthy Rice Foliage</b> — Uniform green leaf blade without spots</li>
            </ul>
          </div>

          {/* Uncertainty Policy */}
          <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Other Crops & Uncertain Patterns</span>
            </div>
            <p className="text-[11px] text-amber-900 dark:text-amber-300">
              <b>Additional Crops:</b> Cotton (Leaf Curl, Bacterial Blight) & Tomato (Early/Late Blight) are supported at pilot level.
            </p>
            <p className="text-[11px] text-amber-800 dark:text-amber-300">
              <b>Safety Check:</b> If a photo does not clearly show a leaf or symptoms are unclear, the tool flags it as uncertain and advises visiting your local Krishi Vigyan Kendra (KVK).
            </p>
          </div>
        </div>
      </div>

      {/* Main Grid: Upload on Left, Results on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Leaf Image Input (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-stone-900 rounded-xl shadow-xs border border-stone-200 dark:border-stone-800 p-4 sm:p-5 space-y-4 transition-colors">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
            <div>
              <h4 className="text-base font-semibold text-stone-900 dark:text-white flex items-center gap-2">
                <Bug className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                {t('diseaseTitle', lang)}
              </h4>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Take a close-up photo of the affected leaf showing visible spots or lesions
              </p>
            </div>
          </div>

          {/* Crop Selector */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
              Select Host Crop
            </label>
            <select
              value={selectedCrop}
              onChange={e => setSelectedCrop(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-lg focus:ring-2 focus:ring-emerald-500 text-stone-800 dark:text-stone-100"
            >
              <option value="Rice (Paddy)">Rice (Paddy)</option>
              <option value="Cotton">Cotton</option>
              <option value="Tomato">Tomato</option>
              <option value="Wheat">Wheat</option>
              <option value="Maize (Corn)">Maize (Corn)</option>
            </select>
          </div>

          {/* Photo Dropzone / Upload Box */}
          <div className="border-2 border-dashed border-stone-300 dark:border-stone-700 rounded-xl p-4 sm:p-6 text-center hover:border-emerald-500 transition-colors bg-stone-50/50 dark:bg-stone-800/40">
            {previewUrl ? (
              <div className="space-y-3">
                <div className="relative inline-block max-h-64 rounded-lg overflow-hidden border border-stone-200 dark:border-stone-700 shadow-xs">
                  <img
                    src={previewUrl}
                    alt="Uploaded leaf preview"
                    referrerPolicy="no-referrer"
                    className="max-h-56 max-w-full object-contain mx-auto"
                  />
                </div>
                <div className="flex items-center justify-center gap-3">
                  <label className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 cursor-pointer">
                    Change Photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                  <span className="text-stone-300 dark:text-stone-600">•</span>
                  <button
                    type="button"
                    onClick={() => {
                      setLeafFile(null);
                      setPreviewUrl(null);
                      setSelectedSampleId(null);
                      setResult(null);
                    }}
                    className="text-xs font-semibold text-red-600 dark:text-red-400 hover:text-red-700 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 py-4">
                <div className="w-12 h-12 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                  <ImageIcon className="w-6 h-6" />
                </div>
                <div>
                  <label className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-xs transition-colors">
                    <Upload className="w-4 h-4" />
                    <span>{t('uploadLeaf', lang)}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-2">
                    JPG, PNG or WebP up to 10MB • Clear focus on leaf symptoms
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Sample Preset Leaf Images */}
          <div className="space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                Or pick a sample leaf photo:
              </span>
              <div className="inline-flex flex-wrap items-center gap-1 p-0.5 rounded-lg bg-stone-100 dark:bg-stone-800 text-[11px]">
                {SAMPLE_LEAF_CROP_FILTERS.map(cropFilter => (
                  <button
                    key={cropFilter}
                    type="button"
                    onClick={() => setSampleCropFilter(cropFilter)}
                    className={`px-2.5 py-1 rounded-md font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      sampleCropFilter === cropFilter
                        ? 'bg-white dark:bg-stone-700 text-emerald-700 dark:text-emerald-300 shadow-xs'
                        : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                    }`}
                  >
                    {cropFilter}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5" data-testid="sample-leaf-gallery">
              {filteredSamples.map(sample => {
                const isSelected = selectedSampleId === sample.id;
                const hasImgError = failedImageIds[sample.id];
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleSelectSample(sample)}
                    aria-pressed={isSelected}
                    className={`p-2 border rounded-lg text-left transition-colors group cursor-pointer ${
                      isSelected
                        ? 'border-emerald-600 ring-2 ring-emerald-500/25 bg-emerald-50/60 dark:bg-emerald-950/30 dark:border-emerald-500'
                        : 'border-stone-200 dark:border-stone-700 hover:border-emerald-500 hover:bg-emerald-50/40 dark:hover:bg-stone-800'
                    }`}
                  >
                    <div className="aspect-[4/3] w-full rounded-md overflow-hidden bg-stone-100 dark:bg-stone-800 mb-2 flex items-center justify-center border border-stone-200/60 dark:border-stone-700">
                      {!hasImgError ? (
                        <img
                          src={sample.dataUrl}
                          alt={`${sample.crop} — ${sample.name}`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImageIds(prev => ({ ...prev, [sample.id]: true }))
                          }
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-1 p-2 text-center bg-gradient-to-br from-emerald-50 to-stone-100 dark:from-emerald-950/40 dark:to-stone-800 w-full h-full">
                          <ImageIcon className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                          <span className="text-[10px] font-medium text-stone-600 dark:text-stone-300">
                            {sample.name}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-stone-500 dark:text-stone-400 truncate">
                      <span className="font-medium text-emerald-700 dark:text-emerald-400">
                        {sample.crop}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{sample.symptomTag}</span>
                    </div>
                    <span className="text-xs font-semibold text-stone-900 dark:text-stone-100 block truncate mt-0.5">
                      {sample.name}
                    </span>
                    <span className="text-[10px] text-stone-500 dark:text-stone-400 line-clamp-1 mt-0.5">
                      {sample.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Analyze Button */}
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading}
            className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-sm shadow-xs disabled:opacity-50 flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Bug className="w-4 h-4" />
            <span>{loading ? 'Inspecting Leaf Symptoms...' : t('analyzeLeaf', lang)}</span>
          </button>
        </div>

        {/* Right: Diagnosis Result Card (5 cols) */}
        <div className="lg:col-span-5 flex flex-col justify-start">
          {errorMessage && (
            <div className="bg-red-50 dark:bg-red-950/40 border-2 border-red-300 dark:border-red-900 rounded-xl p-5 text-red-900 dark:text-red-200 shadow-xs mb-4">
              <div className="flex items-center gap-2 font-bold text-base text-red-700 dark:text-red-400">
                <AlertOctagon className="w-5 h-5" />
                <span>{t('modelOrDataRequired', lang)}</span>
              </div>
              <p className="text-xs text-red-800 dark:text-red-300 mt-2 leading-relaxed">
                {errorMessage.details || 'Please upload or select a clear leaf photo to run disease diagnosis.'}
              </p>
            </div>
          )}

          {result ? (
            <div className="bg-white dark:bg-stone-900 rounded-xl shadow-xs border border-emerald-300 dark:border-emerald-800 p-5 space-y-4 transition-colors">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-sm font-semibold text-emerald-800 dark:text-emerald-400">
                    Leaf Diagnosis Result
                  </span>
                </div>
                <span className="text-[11px] text-stone-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {result.timestamp}
                </span>
              </div>

              {/* Non-Leaf Image Detected Alert Banner */}
              {result.isFoliarLeaf === false && (
                <div className="bg-red-50 dark:bg-red-950/50 border-2 border-red-400 dark:border-red-800 rounded-xl p-4 text-red-900 dark:text-red-200 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-sm text-red-800 dark:text-red-300">
                    <AlertOctagon className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />
                    <span>Non-Leaf Image Detected</span>
                  </div>
                  <p className="text-xs leading-relaxed text-red-700 dark:text-red-300">
                    The uploaded photo does not show enough green leaf area. Please upload a clear close-up photo of a crop leaf blade to diagnose diseases accurately.
                  </p>
                </div>
              )}

              {/* Uncertain Banner */}
              {result.isFoliarLeaf !== false && result.isUncertain && (
                <div className="bg-amber-50 dark:bg-amber-950/50 border-2 border-amber-400 dark:border-amber-700 rounded-xl p-4 text-amber-900 dark:text-amber-200 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-sm text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>Crop Recognizable — Disease Pattern Uncertain</span>
                  </div>
                  <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                    A crop leaf was detected, but symptoms do not match our verified conditions with high certainty. Please consult your local Krishi Vigyan Kendra (KVK) for physical leaf testing.
                  </p>
                </div>
              )}

              {/* Disease Name & Confidence Score */}
              <div className="bg-gradient-to-br from-emerald-50 to-teal-100/60 dark:from-emerald-950/60 dark:to-stone-900 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-emerald-800 dark:text-emerald-400">
                      {t('diagnosedPathogen', lang)}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                      result.severity === 'Severe'
                        ? 'bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800'
                        : result.severity === 'Healthy'
                        ? 'bg-green-100 dark:bg-green-950 text-green-800 dark:text-green-300 border border-green-200 dark:border-green-800'
                        : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                    }`}
                  >
                    {result.severity}
                  </span>
                </div>
                <h5 className="text-lg sm:text-xl font-bold text-stone-900 dark:text-white mt-1">
                  {result.diseaseName}
                </h5>

                {/* Confidence Bar */}
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs font-semibold mb-1">
                    <span className="text-stone-600 dark:text-stone-300">{t('modelConfidence', lang)}:</span>
                    <span className="text-emerald-800 dark:text-emerald-400 font-bold">
                      {(result.confidenceScore * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full bg-stone-200 dark:bg-stone-700 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, result.confidenceScore * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Farmer-Friendly Leaf Condition Breakdown */}
              {result.pixelAnalysisSummary && (
                <div className="bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 rounded-xl p-3.5 space-y-2">
                  <span className="text-xs font-bold text-stone-800 dark:text-stone-200 block">
                    Visible Leaf Indicators
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                    <div className="bg-white dark:bg-stone-900 p-2 rounded border border-stone-100 dark:border-stone-800">
                      <span className="text-stone-400 block text-[10px]">Green Leaf Area</span>
                      <span className="font-bold text-stone-800 dark:text-stone-200">
                        {result.pixelAnalysisSummary.vegetativeRatioPct}%
                      </span>
                    </div>
                    <div className="bg-white dark:bg-stone-900 p-2 rounded border border-stone-100 dark:border-stone-800">
                      <span className="text-stone-400 block text-[10px]">Greenness Level</span>
                      <span className="font-bold text-stone-800 dark:text-stone-200">
                        {result.pixelAnalysisSummary.chlorophyllLevel}
                      </span>
                    </div>
                    <div className="bg-white dark:bg-stone-900 p-2 rounded border border-stone-100 dark:border-stone-800">
                      <span className="text-stone-400 block text-[10px]">Dead Spot Area</span>
                      <span className="font-bold text-stone-800 dark:text-stone-200">
                        {result.pixelAnalysisSummary.necrosisAreaPct}%
                      </span>
                    </div>
                    <div className="bg-white dark:bg-stone-900 p-2 rounded border border-stone-100 dark:border-stone-800">
                      <span className="text-stone-400 block text-[10px]">Yellowing Area</span>
                      <span className="font-bold text-stone-800 dark:text-stone-200">
                        {result.pixelAnalysisSummary.chlorosisAreaPct}%
                      </span>
                    </div>
                    <div className="bg-white dark:bg-stone-900 p-2 rounded border border-stone-100 dark:border-stone-800 col-span-2">
                      <span className="text-stone-400 block text-[10px]">Spot Pattern</span>
                      <span className="font-bold text-stone-800 dark:text-stone-200 truncate block">
                        {result.pixelAnalysisSummary.lesionShape}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Observed Visual Symptoms */}
              <div>
                <span className="text-xs font-bold text-stone-800 dark:text-stone-200 flex items-center gap-1.5 mb-2">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  Observed Leaf Indicators:
                </span>
                <ul className="space-y-1.5">
                  {result.psoSelectedFeatures.map((feat, idx) => (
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

              {/* Recommended Field Management Action */}
              <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg p-3 text-xs text-amber-900 dark:text-amber-200">
                <span className="font-bold flex items-center gap-1.5 text-amber-950 dark:text-amber-100 mb-1">
                  <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400" /> {t('treatment', lang)}:
                </span>
                <p className="leading-relaxed">{result.recommendedAction}</p>
              </div>
            </div>
          ) : !errorMessage ? (
            <div className="bg-stone-50 dark:bg-stone-900 border border-dashed border-stone-300 dark:border-stone-700 rounded-xl p-8 text-center flex flex-col items-center justify-center min-h-[320px]">
              <Bug className="w-10 h-10 text-stone-400 mb-3" />
              <h5 className="font-semibold text-stone-700 dark:text-stone-300 text-sm">
                Awaiting Leaf Photo
              </h5>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 max-w-xs">
                Upload or pick a leaf photo on the left and click {t('analyzeLeaf', lang)} to check plant health and view treatment advice.
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
