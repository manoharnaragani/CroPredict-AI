import React, { useState } from 'react';
import {
  BookOpen,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Link2,
} from 'lucide-react';
import { NavigationSection } from '../types/index.ts';
import {
  GUIDE_FAQS,
  GUIDE_WORKFLOW_STAGES,
  WEBSITE_SECTION_GUIDES,
  getGuideStepById,
  getNextGuideStepId,
  getPrevGuideStepId,
} from '../utils/websiteGuide.ts';

interface GuideMeTabProps {
  onNavigate?: (section: NavigationSection) => void;
}

export const GuideMeTab: React.FC<GuideMeTabProps> = ({ onNavigate }) => {
  const [selectedGuideId, setSelectedGuideId] = useState<NavigationSection>('overview');
  const selectedGuide = getGuideStepById(selectedGuideId);
  const selectedGuideIndex = WEBSITE_SECTION_GUIDES.findIndex(s => s.id === selectedGuideId);

  return (
    <div data-testid="guide-me-page" className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white dark:bg-stone-900 rounded-xl shadow-xs border border-stone-200 dark:border-stone-800 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-stone-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>Guide Me — How CroPredict AI Works</span>
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-1 max-w-3xl">
              See how live weather, soil nutrients, historical records, leaf analysis, and predictions work together across every section of the website.
            </p>
          </div>
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('overview')}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-center shrink-0 cursor-pointer"
            >
              <span>Go to Overview</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* End-to-End 4-Step Flow */}
      <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-5 shadow-xs space-y-4">
        <div className="pb-3 border-b border-stone-100 dark:border-stone-800">
          <h3 className="text-sm sm:text-base font-semibold text-stone-900 dark:text-white">
            End-to-End Website Workflow
          </h3>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
            Follow these 4 connected stages to get the most out of every dashboard tool without re-entering data.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {GUIDE_WORKFLOW_STAGES.map(stage => (
            <div
              key={stage.stepNumber}
              className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/40 p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 tabular-nums block mb-1.5">
                  Step {stage.stepNumber}
                </span>
                <h4 className="text-sm font-semibold text-stone-900 dark:text-white">
                  {stage.title}
                </h4>
                <p className="text-xs text-stone-600 dark:text-stone-300 mt-1.5 leading-relaxed">
                  {stage.summary}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-stone-200/70 dark:border-stone-700/70">
                {stage.relatedSections.map(secId => {
                  const info = getGuideStepById(secId);
                  return (
                    <button
                      key={secId}
                      type="button"
                      onClick={() => setSelectedGuideId(secId)}
                      className="text-[11px] font-medium px-2 py-1 rounded-md bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:border-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-400 cursor-pointer"
                    >
                      {info.title}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Section-by-Section Walkthrough */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Section Index */}
        <div className="lg:col-span-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-xs space-y-2">
          <div className="pb-2 border-b border-stone-100 dark:border-stone-800">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-white">
              Explore Website Sections
            </h3>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">
              Click any section to see what it does and how to use it
            </p>
          </div>

          <div className="space-y-1">
            {WEBSITE_SECTION_GUIDES.map((step, idx) => {
              const isSelected = step.id === selectedGuideId;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setSelectedGuideId(step.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-200'
                      : 'bg-transparent border-transparent hover:bg-stone-50 dark:hover:bg-stone-800/60 text-stone-700 dark:text-stone-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums ${
                        isSelected
                          ? 'bg-emerald-600 text-white'
                          : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="text-xs sm:text-sm font-semibold truncate">
                      {step.title}
                    </span>
                  </div>
                  <ArrowRight
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isSelected ? 'text-emerald-600 dark:text-emerald-400' : 'text-stone-400'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Section Detail Card */}
        <div
          data-testid="guide-active-step"
          className="lg:col-span-8 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-5 shadow-xs flex flex-col justify-between gap-5"
        >
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100 dark:border-stone-800">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 tabular-nums">
                  Section {selectedGuideIndex + 1} of {WEBSITE_SECTION_GUIDES.length}
                </span>
                <h4 className="text-lg font-bold text-stone-900 dark:text-white mt-0.5">
                  {selectedGuide.title}
                </h4>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  {selectedGuide.tagline}
                </p>
              </div>

              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate(selectedGuide.id)}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <span>Open {selectedGuide.title}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/40 p-4">
              <span className="text-xs font-semibold text-stone-800 dark:text-stone-200 block mb-1">
                What This Section Does
              </span>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                {selectedGuide.whatItDoes}
              </p>
            </div>

            <div>
              <span className="text-xs font-semibold text-stone-800 dark:text-stone-200 block mb-2">
                How to Use It Step by Step
              </span>
              <ol className="space-y-2">
                {selectedGuide.howToUse.map((instruction, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-xs sm:text-sm text-stone-700 dark:text-stone-300"
                  >
                    <span className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                      {i + 1}
                    </span>
                    <span>{instruction}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/30 p-3.5 flex items-start gap-2.5 text-xs text-emerald-950 dark:text-emerald-200">
              <Link2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">How It Connects:</span>{' '}
                {selectedGuide.connectedTo}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-stone-100 dark:border-stone-800">
            <button
              type="button"
              onClick={() => setSelectedGuideId(getPrevGuideStepId(selectedGuideId))}
              className="px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous Section</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedGuideId(getNextGuideStepId(selectedGuideId))}
              className="px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Next Section</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-5 shadow-xs space-y-3">
        <h3 className="text-sm font-semibold text-stone-900 dark:text-white flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Frequently Asked Questions</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {GUIDE_FAQS.map(faq => (
            <div
              key={faq.question}
              className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-800/40 p-3.5 space-y-1.5"
            >
              <h4 className="text-xs font-semibold text-stone-900 dark:text-white">
                {faq.question}
              </h4>
              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
