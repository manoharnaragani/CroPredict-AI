import { NavigationSection } from '../types/index.ts';

export interface GuideWorkflowStage {
  stepNumber: number;
  title: string;
  summary: string;
  relatedSections: NavigationSection[];
}

export interface WebsiteSectionGuide {
  id: NavigationSection;
  title: string;
  tagline: string;
  whatItDoes: string;
  howToUse: string[];
  connectedTo: string;
}

export interface GuideFaqItem {
  question: string;
  answer: string;
}

export const GUIDE_WORKFLOW_STAGES: GuideWorkflowStage[] = [
  {
    stepNumber: 1,
    title: 'Pick Your Location & Live Weather',
    summary:
      'Choose a city or use GPS in Overview or Weather. Live temperature, rainfall forecast, and humidity sync across the whole app automatically.',
    relatedSections: ['overview', 'weather'],
  },
  {
    stepNumber: 2,
    title: 'Set Your Soil Health Values',
    summary:
      'Enter soil pH, Nitrogen (N), Phosphorus (P), and Potassium (K) once in Soil Health. Every prediction and recommendation screen reuses these values live.',
    relatedSections: ['soil', 'recommendations'],
  },
  {
    stepNumber: 3,
    title: 'Check Insights, Past Yields & Predict',
    summary:
      'Review past farm harvests in Historical Yield, check State & Crop benchmarks in Agricultural Insights, forecast harvests in Yield Prediction, or scan leaf photos.',
    relatedSections: ['historical', 'insights', 'yield-predict', 'disease'],
  },
  {
    stepNumber: 4,
    title: 'Smart Feature Optimization',
    summary:
      'Behind the scenes, Smart Optimization keeps only the highest-signal soil, weather, satellite, and leaf measurements so predictions stay fast and accurate.',
    relatedSections: ['optimization'],
  },
];

export const WEBSITE_SECTION_GUIDES: WebsiteSectionGuide[] = [
  {
    id: 'overview',
    title: 'Overview',
    tagline: 'Your daily command center for weather, historical crop mix, and quick shortcuts',
    whatItDoes:
      'Summarizes live weather over the next 24 hours, visualizes previous crop and seasonal breakdowns with interactive charts, and gives one-click access to every advisory tool.',
    howToUse: [
      'Check the 24-hour temperature and rain chart at the top before planning field work.',
      'Hover over the previous crops and season charts to compare historical crop averages.',
      'Use any Quick Action card to jump directly into Yield Prediction, Disease Detection, Soil Health, or Insights.',
    ],
    connectedTo: 'Reads live Weather location and Agricultural Dataset records automatically.',
  },
  {
    id: 'weather',
    title: 'Weather',
    tagline: 'City search, GPS detection, and 7-day field forecast',
    whatItDoes:
      'Fetches live meteorological readings (temperature, humidity, wind, precipitation, and 7-day forecasts) for any Indian town or farm GPS coordinates.',
    howToUse: [
      'Search for your town/district name or click Use My Location for GPS weather.',
      'Inspect hourly rain probability and 7-day daily high/low trends.',
      'Once updated, this weather automatically feeds Yield Prediction, Recommendations, and Insights.',
    ],
    connectedTo: 'Supplies live temperature and weather context to Overview, Yield Prediction, Insights, and Crop Recommendations.',
  },
  {
    id: 'historical',
    title: 'Historical Yield',
    tagline: 'Easy-to-read past harvest yields, top districts, and yearly trends',
    whatItDoes:
      'Shows past crop harvests in simple farmer-friendly numbers (tonnes/ha and kg/ha), compares top districts, and explains multi-year yield changes in plain language.',
    howToUse: [
      'Pick your State, Crop, and District (or tap a quick preset like Karnataka · Sugarcane).',
      'Read the plain-English summary cards, yearly chart, and top-places bar graph.',
      'Browse past harvest records below or upload your own CSV farm sheet anytime.',
    ],
    connectedTo: 'Feeds historical crop yield records into Overview charts, Agricultural Insights, and Yield Prediction trends.',
  },
  {
    id: 'insights',
    title: 'Agricultural Insights',
    tagline: 'State & Crop explorer with benchmark yields, top districts, and multi-year trends',
    whatItDoes:
      'Lets you select a State and Crop (plus optional District and Year filters) to check local vs national yield benchmarks, top performing districts/taluks, seasonal share, and actual vs predicted yields.',
    howToUse: [
      'Pick a State / UT and Crop (or click a quick pair like Karnataka · Sugarcane) and click Check Insights.',
      'Review the State & Crop Spotlight card for average yield, peak yield district, and season mix.',
      'Click any state, district, crop bar, or year in the 4 interactive charts to drill down further.',
    ],
    connectedTo: 'Combines historical agricultural CSV records with your live Soil Health & Weather in Actual vs Predicted comparisons.',
  },
  {
    id: 'yield-predict',
    title: 'Yield Prediction',
    tagline: 'Estimate harvest yield (t/ha & total tonnes) with historical trend comparison',
    whatItDoes:
      'Forecasts expected yield for your chosen crop, region, season, soil nutrients, weather, and farm area (in acres), alongside a historical yield trend chart.',
    howToUse: [
      'Select your Crop, Region, Season, and farm size in acres (pre-filled with live Soil & Weather).',
      'Click Predict Yield to calculate expected tonnes/hectare and total harvest output.',
      'Inspect the Historical Yield Trends chart below the result to see how recent years compare to your forecast.',
    ],
    connectedTo: 'Syncs with live Soil Health values, Weather temperature, and historical crop records.',
  },
  {
    id: 'disease',
    title: 'Crop Disease Detection',
    tagline: 'Analyze leaf photos or built-in crop samples for instant foliar diagnosis',
    whatItDoes:
      'Inspects leaf color, chlorosis, necrosis, and lesion patterns from uploaded photos or sample leaf images to identify healthy leaves or specific fungal/bacterial/viral diseases.',
    howToUse: [
      'Upload a clear photo of a crop leaf or select one of the built-in sample leaf photos (filterable by Rice, Cotton, or Tomato).',
      'Review the diagnosed condition, confidence score, lesion indicators, and organic/chemical treatment steps.',
      'Compare different sample photos anytime to see how leaf biomarkers change the diagnosis.',
    ],
    connectedTo: 'Uses the selected optimal foliar biomarkers shown in Smart Optimization (Foliar Disease Classifier).',
  },
  {
    id: 'soil',
    title: 'Soil Health',
    tagline: 'Test soil pH & N-P-K balance and calculate exact Urea, DAP & MOP fertilizer bags',
    whatItDoes:
      'Evaluates Nitrogen, Phosphorus, Potassium, and pH against ICAR fertility standards to flag both deficiencies and excesses, then computes field-ready fertilizer amounts in kg and bags.',
    howToUse: [
      'Adjust soil pH, Nitrogen (N), Phosphorus (P), Potassium (K), target crop, and farm area.',
      'Check the Nutrient Status readout to spot Low deficits or High excesses immediately.',
      'Tune Urea, DAP, and MOP application rates (kg/ha) or reset to recommended doses to see required 45 kg / 50 kg bags and crop-specific warnings.',
    ],
    connectedTo: 'Shared live soil state automatically updates Yield Prediction, Crop Recommendations, and Agricultural Insights.',
  },
  {
    id: 'recommendations',
    title: 'Crop Recommendations',
    tagline: 'Best-fit crop rankings and fertilizer plans tailored to your soil and climate',
    whatItDoes:
      'Matches your live soil chemistry and weather conditions against agronomic suitability ranges to recommend top crops and balanced fertilization steps.',
    howToUse: [
      'Select your target Region and verify active soil & weather inputs shown at the top.',
      'Review ranked crop suitability scores, soil match notes, and expected output.',
      'Follow the fertilizer schedule and crop management tips for your selected region.',
    ],
    connectedTo: 'Driven directly by your Soil Health settings and live Weather readings.',
  },
  {
    id: 'optimization',
    title: 'Smart Optimization',
    tagline: 'Feature selection engine that keeps predictions focused on reliable signals',
    whatItDoes:
      'Shows which soil, weather, satellite, and leaf-image measurements are kept vs removed during model optimization, along with before-and-after accuracy improvements.',
    howToUse: [
      'Switch between Crop Yield Regressor and Foliar Disease Classifier to inspect each model’s retained inputs.',
      'Use - Exclude / + Restore on individual features to see what each agronomic signal contributes.',
      'Open Guide Me anytime to review how all 8 sections of the website connect together.',
    ],
    connectedTo: 'Powers the feature sets used behind Yield Prediction and Crop Disease Detection.',
  },
];

export const GUIDE_FAQS: GuideFaqItem[] = [
  {
    question: 'Do I need to re-enter soil or weather details on every page?',
    answer:
      'No. Updating your city/GPS in Weather or your N, P, K, and pH values in Soil Health automatically keeps Yield Prediction, Crop Recommendations, Overview, and Agricultural Insights synchronized.',
  },
  {
    question: 'Why does Smart Optimization exclude some features?',
    answer:
      'Removing redundant or noisy measurements reduces prediction error and improves reliability across different Indian regions, while keeping the essential soil, climate, satellite, and leaf-lesion inputs.',
  },
  {
    question: 'Can I test Crop Disease Detection without uploading my own photo?',
    answer:
      'Yes. Crop Disease Detection includes six ready-to-test sample leaf photos across Rice, Cotton, and Tomato so you can inspect diagnoses and treatment guidance right away.',
  },
];

export function getGuideStepById(sectionId: NavigationSection): WebsiteSectionGuide {
  return (
    WEBSITE_SECTION_GUIDES.find(step => step.id === sectionId) || WEBSITE_SECTION_GUIDES[0]
  );
}

export function getNextGuideStepId(currentId: NavigationSection): NavigationSection {
  const idx = WEBSITE_SECTION_GUIDES.findIndex(step => step.id === currentId);
  if (idx === -1 || idx >= WEBSITE_SECTION_GUIDES.length - 1) {
    return WEBSITE_SECTION_GUIDES[0].id;
  }
  return WEBSITE_SECTION_GUIDES[idx + 1].id;
}

export function getPrevGuideStepId(currentId: NavigationSection): NavigationSection {
  const idx = WEBSITE_SECTION_GUIDES.findIndex(step => step.id === currentId);
  if (idx <= 0) {
    return WEBSITE_SECTION_GUIDES[WEBSITE_SECTION_GUIDES.length - 1].id;
  }
  return WEBSITE_SECTION_GUIDES[idx - 1].id;
}
