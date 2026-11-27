import React from 'react';
import {
  LayoutDashboard,
  CloudSun,
  BarChart3,
  PieChart,
  TrendingUp,
  Bug,
  Droplets,
  Sparkles,
  Sliders,
  Settings,
  X,
  Sprout,
  CheckCircle2,
} from 'lucide-react';
import { NavigationSection, ModelEndpointConfig, LanguageCode } from '../types/index.ts';
import { t } from '../utils/i18n.ts';

interface SidebarProps {
  currentSection: NavigationSection;
  onSelectSection: (section: NavigationSection) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  endpointConfig: ModelEndpointConfig;
  lang: LanguageCode;
}

interface NavItem {
  id: NavigationSection;
  labelKey: Parameters<typeof t>[0];
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', labelKey: 'navOverview', icon: LayoutDashboard },
  { id: 'weather', labelKey: 'navWeather', icon: CloudSun },
  { id: 'yield-history', labelKey: 'navHistoricalYield', icon: BarChart3 },
  { id: 'insights', labelKey: 'navInsights', icon: PieChart },
  { id: 'yield-predict', labelKey: 'navYieldPrediction', icon: TrendingUp },
  { id: 'disease', labelKey: 'navDiseaseDetection', icon: Bug },
  { id: 'soil', labelKey: 'navSoilHealth', icon: Droplets },
  { id: 'recommendations', labelKey: 'navRecommendations', icon: Sparkles },
  { id: 'optimization', labelKey: 'navSmartOptimization', icon: Sliders },
  { id: 'settings', labelKey: 'navSettings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentSection,
  onSelectSection,
  isOpenMobile,
  onCloseMobile,
  endpointConfig,
  lang,
}) => {
  const isYieldConnected = endpointConfig.verifiedConnections?.yield?.isConnected === true;
  const isDiseaseConnected = endpointConfig.verifiedConnections?.disease?.isConnected === true;

  const handleNavClick = (section: NavigationSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden transition-opacity"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        id="main-sidebar"
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-stone-900 dark:bg-stone-950 text-stone-100 flex flex-col border-r border-stone-800 transition-transform duration-200 ease-in-out ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
        aria-label="Sidebar Navigation"
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-stone-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center shadow-inner text-white font-bold ring-2 ring-emerald-400/30">
              <Sprout className="w-5 h-5 text-emerald-100" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-white block">
                {t('appName', lang)}
              </span>
              <span className="text-[10px] text-emerald-400 font-medium block">
                Agri Decision System
              </span>
            </div>
          </div>

          {/* Close button on mobile */}
          <button
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-stone-800 lg:hidden"
            aria-label="Close sidebar menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links List */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto no-scrollbar">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            const isActive = currentSection === item.id;
            const label = t(item.labelKey, lang);

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-150 text-left cursor-pointer ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-xs font-bold'
                    : 'text-stone-300 hover:text-white hover:bg-stone-800/80'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-white' : 'text-emerald-400'
                  }`}
                />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Clean Farmer-Friendly Advisory Status Footer */}
        <div className="p-3 m-3 rounded-xl bg-stone-800/80 dark:bg-stone-900 border border-stone-700/60 text-xs shrink-0 space-y-1.5">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">
              Field Advisory Tools
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400">
              <CheckCircle2 className="w-3 h-3" />
              {isYieldConnected && isDiseaseConnected ? 'Ready' : 'Active'}
            </span>
          </div>
          <p className="text-[11px] text-stone-400 leading-snug">
            Live weather, yield records, soil fertility & crop health tools ready.
          </p>
        </div>
      </aside>
    </>
  );
};
