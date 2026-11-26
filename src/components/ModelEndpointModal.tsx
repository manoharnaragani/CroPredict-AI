import React, { useState } from 'react';
import {
  X,
  Settings,
  Server,
  Key,
  RefreshCw,
  CheckCircle2,
  AlertOctagon,
} from 'lucide-react';
import { LanguageCode, ModelEndpointConfig } from '../types/index.ts';
import { testConnectionWithInput } from '../utils/pipeline.ts';
import { t } from '../utils/i18n.ts';

interface ModelEndpointModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ModelEndpointConfig;
  onSaveConfig: (updated: ModelEndpointConfig) => void;
  lang?: LanguageCode;
}

export const ModelEndpointModal: React.FC<ModelEndpointModalProps> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  lang = 'en',
}) => {
  const [yieldUrl, setYieldUrl] = useState(config.yieldEndpointUrl || '');
  const [diseaseUrl, setDiseaseUrl] = useState(config.diseaseEndpointUrl || '');
  const [apiKey, setApiKey] = useState(config.apiKey || '');

  const [testingYield, setTestingYield] = useState(false);
  const [testingDisease, setTestingDisease] = useState(false);
  const [yieldTestResult, setYieldTestResult] = useState<{
    success: boolean;
    message: string;
    endpoint: string;
    details: string;
  } | null>(null);
  const [diseaseTestResult, setDiseaseTestResult] = useState<{
    success: boolean;
    message: string;
    endpoint: string;
    details: string;
  } | null>(null);

  if (!isOpen) return null;

  const currentVerified = config.verifiedConnections || {
    yield: { isConnected: false },
    disease: { isConnected: false },
  };

  const handleSave = () => {
    const updated: ModelEndpointConfig = {
      ...config,
      yieldEndpointUrl: yieldUrl.trim(),
      diseaseEndpointUrl: diseaseUrl.trim(),
      apiKey: apiKey.trim(),
      status: {
        yield:
          currentVerified.yield?.isConnected && currentVerified.yield.sourceEndpoint === yieldUrl.trim()
            ? 'connected'
            : 'disconnected',
        disease:
          currentVerified.disease?.isConnected && currentVerified.disease.sourceEndpoint === diseaseUrl.trim()
            ? 'connected'
            : 'disconnected',
      },
    };
    onSaveConfig(updated);
    onClose();
  };

  const handleTestYield = async () => {
    setTestingYield(true);
    setYieldTestResult(null);

    const tempConfig: ModelEndpointConfig = {
      ...config,
      yieldEndpointUrl: yieldUrl.trim(),
      apiKey: apiKey.trim(),
    };

    const res = await testConnectionWithInput('yield', tempConfig);
    setTestingYield(false);

    setYieldTestResult({
      success: res.success,
      message: res.message,
      endpoint: res.endpointTested,
      details: res.details,
    });

    if (res.success) {
      onSaveConfig({
        ...tempConfig,
        status: { ...tempConfig.status, yield: 'connected' },
        verifiedConnections: {
          ...tempConfig.verifiedConnections,
          yield: {
            isConnected: true,
            sourceEndpoint: yieldUrl.trim(),
            modelName: 'Crop Yield Prediction Service',
            lastSuccessTimestamp: new Date().toLocaleTimeString(),
            lastPredictionSummary: res.resultSummary,
          },
        },
      });
    }
  };

  const handleTestDisease = async () => {
    setTestingDisease(true);
    setDiseaseTestResult(null);

    const tempConfig: ModelEndpointConfig = {
      ...config,
      diseaseEndpointUrl: diseaseUrl.trim(),
      apiKey: apiKey.trim(),
    };

    const res = await testConnectionWithInput('disease', tempConfig);
    setTestingDisease(false);

    setDiseaseTestResult({
      success: res.success,
      message: res.message,
      endpoint: res.endpointTested,
      details: res.details,
    });

    if (res.success) {
      onSaveConfig({
        ...tempConfig,
        status: { ...tempConfig.status, disease: 'connected' },
        verifiedConnections: {
          ...tempConfig.verifiedConnections,
          disease: {
            isConnected: true,
            sourceEndpoint: diseaseUrl.trim(),
            modelName: 'Crop Disease Detection Service',
            lastSuccessTimestamp: new Date().toLocaleTimeString(),
            lastPredictionSummary: res.resultSummary,
          },
        },
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-stone-900 rounded-2xl shadow-2xl border border-stone-200 dark:border-stone-800 max-w-xl w-full max-h-[90vh] overflow-y-auto transition-colors">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between bg-stone-50 dark:bg-stone-800/60 rounded-t-2xl">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h3 className="font-bold text-base sm:text-lg text-stone-900 dark:text-white">
              {t('settingsTitle', lang)} • Service Connections
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-700 transition-colors cursor-pointer"
            aria-label="Close settings modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-5 space-y-5 text-xs sm:text-sm">
          {/* Section 1: Yield Service URL */}
          <div className="space-y-2 border border-stone-200 dark:border-stone-800 rounded-xl p-3.5 bg-stone-50/50 dark:bg-stone-800/40">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
                <Server className="w-3.5 h-3.5 text-emerald-600" /> 1. Yield Prediction Service URL
              </label>
              {currentVerified.yield?.isConnected ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-700">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Connected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950 px-2 py-0.5 rounded-full border border-amber-300 dark:border-amber-700">
                  <AlertOctagon className="w-3 h-3 text-amber-600" /> Not Connected
                </span>
              )}
            </div>

            <input
              type="url"
              placeholder="/api/predict/yield"
              value={yieldUrl}
              onChange={e => setYieldUrl(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-lg focus:ring-2 focus:ring-emerald-500 text-stone-900 dark:text-stone-100 font-mono"
            />

            <div className="flex items-center justify-end pt-1">
              <button
                type="button"
                onClick={handleTestYield}
                disabled={testingYield}
                className="px-2.5 py-1 bg-stone-200 dark:bg-stone-700 hover:bg-stone-300 dark:hover:bg-stone-600 text-stone-800 dark:text-stone-200 rounded-md text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
              >
                <RefreshCw className={`w-3 h-3 ${testingYield ? 'animate-spin' : ''}`} />
                <span>Test Yield Service</span>
              </button>
            </div>

            {yieldTestResult && (
              <div
                className={`p-2.5 rounded-lg text-xs border ${
                  yieldTestResult.success
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 text-emerald-900 dark:text-emerald-200'
                    : 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 text-amber-900 dark:text-amber-200'
                }`}
              >
                <span className="font-bold block">
                  {yieldTestResult.success ? '✓ Service Connected' : '✗ Connection Failed'}
                </span>
                <p className="text-[11px] mt-0.5">{yieldTestResult.details}</p>
              </div>
            )}
          </div>

          {/* Section 2: Disease Service URL */}
          <div className="space-y-2 border border-stone-200 dark:border-stone-800 rounded-xl p-3.5 bg-stone-50/50 dark:bg-stone-800/40">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
                <Server className="w-3.5 h-3.5 text-emerald-600" /> 2. Crop Disease Detection Service URL
              </label>
              {currentVerified.disease?.isConnected ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-700">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Connected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950 px-2 py-0.5 rounded-full border border-amber-300 dark:border-amber-700">
                  <AlertOctagon className="w-3 h-3 text-amber-600" /> Not Connected
                </span>
              )}
            </div>

            <input
              type="url"
              placeholder="/api/detect/disease"
              value={diseaseUrl}
              onChange={e => setDiseaseUrl(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-lg focus:ring-2 focus:ring-emerald-500 text-stone-900 dark:text-stone-100 font-mono"
            />

            <div className="flex items-center justify-end pt-1">
              <button
                type="button"
                onClick={handleTestDisease}
                disabled={testingDisease}
                className="px-2.5 py-1 bg-stone-200 dark:bg-stone-700 hover:bg-stone-300 dark:hover:bg-stone-600 text-stone-800 dark:text-stone-200 rounded-md text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
              >
                <RefreshCw className={`w-3 h-3 ${testingDisease ? 'animate-spin' : ''}`} />
                <span>Test Disease Service</span>
              </button>
            </div>

            {diseaseTestResult && (
              <div
                className={`p-2.5 rounded-lg text-xs border ${
                  diseaseTestResult.success
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 text-emerald-900 dark:text-emerald-200'
                    : 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 text-amber-900 dark:text-amber-200'
                }`}
              >
                <span className="font-bold block">
                  {diseaseTestResult.success ? '✓ Service Connected' : '✗ Connection Failed'}
                </span>
                <p className="text-[11px] mt-0.5">{diseaseTestResult.details}</p>
              </div>
            )}
          </div>

          {/* Section 3: Optional Bearer Auth Token */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-stone-500" /> Optional API Access Token
            </label>
            <input
              type="password"
              placeholder="Access token (only if using a custom external server)"
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-lg focus:ring-2 focus:ring-emerald-500 text-stone-900 dark:text-stone-100 font-mono"
            />
          </div>

          {/* Actions */}
          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 text-xs font-semibold text-stone-600 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 cursor-pointer"
            >
              {t('close', lang)}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              {t('save', lang)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
