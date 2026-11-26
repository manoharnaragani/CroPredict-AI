import { SoilAssessment, SoilData } from '../types/index.ts';

// Standard Indian Soil Health Card (SHC) reference ranges:
export const SHC_THRESHOLDS = {
  pH: {
    stronglyAcidicMax: 5.5,
    moderatelyAcidicMax: 6.5,
    optimalMin: 6.5,
    optimalMax: 7.5,
    moderatelyAlkalineMax: 8.5,
  },
  nitrogen: {
    unit: 'kg/ha',
    lowMax: 280,
    mediumMax: 560,
    optimalTarget: 420,
  },
  phosphorus: {
    unit: 'kg/ha',
    lowMax: 10,
    mediumMax: 25,
    optimalTarget: 20,
  },
  potassium: {
    unit: 'kg/ha',
    lowMax: 110,
    mediumMax: 280,
    optimalTarget: 220,
  },
};

export const ACRE_TO_HECTARE = 0.404686;

export interface CropNutrientTarget {
  crop: string;
  baseNKgHa: number;
  baseP2O5KgHa: number;
  baseK2OKgHa: number;
  isPulse?: boolean;
  splitNote: string;
}

// Standard ICAR / State Agricultural University baseline nutrient targets (kg/ha)
export const CROP_NUTRIENT_TARGETS: CropNutrientTarget[] = [
  {
    crop: 'Rice (Paddy)',
    baseNKgHa: 120,
    baseP2O5KgHa: 60,
    baseK2OKgHa: 40,
    splitNote: 'Apply Urea in 3 splits (basal, active tillering, panicle initiation); DAP & MOP as basal dose.',
  },
  {
    crop: 'Wheat',
    baseNKgHa: 120,
    baseP2O5KgHa: 60,
    baseK2OKgHa: 40,
    splitNote: 'Apply half Urea + full DAP & MOP at sowing; remaining Urea after first irrigation (21 days).',
  },
  {
    crop: 'Cotton',
    baseNKgHa: 100,
    baseP2O5KgHa: 50,
    baseK2OKgHa: 50,
    splitNote: 'Split Urea across thinning, squaring, and boll development; DAP & MOP at sowing.',
  },
  {
    crop: 'Maize (Corn)',
    baseNKgHa: 120,
    baseP2O5KgHa: 60,
    baseK2OKgHa: 40,
    splitNote: 'Apply Urea in 3 splits (sowing, knee-high, tasseling); DAP & MOP as basal placement.',
  },
  {
    crop: 'Sugarcane',
    baseNKgHa: 250,
    baseP2O5KgHa: 100,
    baseK2OKgHa: 120,
    splitNote: 'Apply Urea in 4 splits across planting, 45, 90, and 120 days with earthing up.',
  },
  {
    crop: 'Bengal Gram (Chickpea)',
    baseNKgHa: 20,
    baseP2O5KgHa: 40,
    baseK2OKgHa: 20,
    isPulse: true,
    splitNote: 'Pulse crop: apply starter Nitrogen only at sowing with Rhizobium seed inoculation; avoid top-dressing Urea.',
  },
  {
    crop: 'Groundnut (Peanut)',
    baseNKgHa: 25,
    baseP2O5KgHa: 50,
    baseK2OKgHa: 45,
    isPulse: true,
    splitNote: 'Oilseed legume: apply starter N, P, K as basal dose and Gypsum (400 kg/ha) at pegging stage.',
  },
  {
    crop: 'Mustard',
    baseNKgHa: 80,
    baseP2O5KgHa: 40,
    baseK2OKgHa: 30,
    splitNote: 'Apply 50% Urea + full DAP & MOP at sowing; remaining 50% Urea at first irrigation (30-35 days).',
  },
];

export function assessSoil(soil: SoilData): SoilAssessment {
  const { pH, nitrogen, phosphorus, potassium } = soil;

  // 1. pH evaluation
  let pHStatus: SoilAssessment['pHStatus'] = 'Neutral (Optimal)';
  let pHRating: SoilAssessment['pHRating'] = 'optimal';

  if (pH < SHC_THRESHOLDS.pH.stronglyAcidicMax) {
    pHStatus = 'Very Acidic';
    pHRating = 'low';
  } else if (pH < SHC_THRESHOLDS.pH.moderatelyAcidicMax) {
    pHStatus = 'Moderately Acidic';
    pHRating = 'low';
  } else if (pH <= SHC_THRESHOLDS.pH.optimalMax) {
    pHStatus = 'Neutral (Optimal)';
    pHRating = 'optimal';
  } else if (pH <= SHC_THRESHOLDS.pH.moderatelyAlkalineMax) {
    pHStatus = 'Moderately Alkaline';
    pHRating = 'high';
  } else {
    pHStatus = 'Strongly Alkaline';
    pHRating = 'high';
  }

  // 2. Nitrogen status
  let nitrogenStatus: 'Low' | 'Medium' | 'High' = 'Medium';
  if (nitrogen < SHC_THRESHOLDS.nitrogen.lowMax) {
    nitrogenStatus = 'Low';
  } else if (nitrogen > SHC_THRESHOLDS.nitrogen.mediumMax) {
    nitrogenStatus = 'High';
  }

  // 3. Phosphorus status
  let phosphorusStatus: 'Low' | 'Medium' | 'High' = 'Medium';
  if (phosphorus < SHC_THRESHOLDS.phosphorus.lowMax) {
    phosphorusStatus = 'Low';
  } else if (phosphorus > SHC_THRESHOLDS.phosphorus.mediumMax) {
    phosphorusStatus = 'High';
  }

  // 4. Potassium status
  let potassiumStatus: 'Low' | 'Medium' | 'High' = 'Medium';
  if (potassium < SHC_THRESHOLDS.potassium.lowMax) {
    potassiumStatus = 'Low';
  } else if (potassium > SHC_THRESHOLDS.potassium.mediumMax) {
    potassiumStatus = 'High';
  }

  // Deficits relative to optimal targets (when below SHC low/optimal threshold)
  const nDeficit = Math.max(0, Math.round((SHC_THRESHOLDS.nitrogen.optimalTarget - nitrogen) * 10) / 10);
  const pDeficit = Math.max(0, Math.round((SHC_THRESHOLDS.phosphorus.optimalTarget - phosphorus) * 10) / 10);
  const kDeficit = Math.max(0, Math.round((SHC_THRESHOLDS.potassium.optimalTarget - potassium) * 10) / 10);

  // Excesses relative to SHC upper medium thresholds
  const nExcess = Math.max(0, Math.round((nitrogen - SHC_THRESHOLDS.nitrogen.mediumMax) * 10) / 10);
  const pExcess = Math.max(0, Math.round((phosphorus - SHC_THRESHOLDS.phosphorus.mediumMax) * 10) / 10);
  const kExcess = Math.max(0, Math.round((potassium - SHC_THRESHOLDS.potassium.mediumMax) * 10) / 10);

  // Health score (0 - 100)
  let score = 100;
  if (pHRating !== 'optimal') {
    const diff = Math.abs(pH - 7.0);
    score -= Math.min(30, diff * 12);
  }
  if (nitrogenStatus === 'Low') score -= 20;
  else if (nitrogenStatus === 'High') score -= 8;

  if (phosphorusStatus === 'Low') score -= 18;
  else if (phosphorusStatus === 'High') score -= 6;

  if (potassiumStatus === 'Low') score -= 18;
  else if (potassiumStatus === 'High') score -= 6;

  score = Math.max(10, Math.min(100, Math.round(score)));

  const lowList = [
    nitrogenStatus === 'Low' ? 'Nitrogen (N)' : '',
    phosphorusStatus === 'Low' ? 'Phosphorus (P)' : '',
    potassiumStatus === 'Low' ? 'Potassium (K)' : '',
  ].filter(Boolean);

  const highList = [
    nitrogenStatus === 'High' ? 'Nitrogen (N)' : '',
    phosphorusStatus === 'High' ? 'Phosphorus (P)' : '',
    potassiumStatus === 'High' ? 'Potassium (K)' : '',
  ].filter(Boolean);

  // Diagnostic summary
  let summary = '';
  if (score >= 80 && lowList.length === 0 && highList.length === 0) {
    summary = 'Soil fertility is well-balanced with optimal pH and adequate primary macronutrients.';
  } else if (highList.length > 0 && lowList.length === 0 && pHRating === 'optimal') {
    summary = `Soil pH is optimal, but excess level detected in ${highList.join(', ')}. Reduce corresponding fertilizer application to save cost and prevent nutrient runoff.`;
  } else if (score >= 60) {
    const parts: string[] = [];
    if (lowList.length > 0) parts.push(`deficit in ${lowList.join(', ')}`);
    if (highList.length > 0) parts.push(`excess in ${highList.join(', ')}`);
    if (pHRating !== 'optimal') parts.push(`${pHStatus.toLowerCase()} soil pH`);
    summary = `Soil is moderately fertile with ${parts.join(' and ')}.`;
  } else {
    summary = `Critical nutrient imbalance detected (${[
      lowList.length > 0 ? `low ${lowList.join(', ')}` : '',
      highList.length > 0 ? `excess ${highList.join(', ')}` : '',
      pHRating !== 'optimal' ? `${pHStatus.toLowerCase()} pH` : '',
    ].filter(Boolean).join('; ')}). Apply targeted soil amendments and balanced N-P-K replenishment before sowing.`;
  }

  return {
    pHStatus,
    pHRating,
    nitrogenStatus,
    phosphorusStatus,
    potassiumStatus,
    overallHealthScore: score,
    summary,
    deficits: {
      nDeficit,
      pDeficit,
      kDeficit,
    },
    excesses: {
      nExcess,
      pExcess,
      kExcess,
    },
  };
}

export interface CropAdjustedRequirement {
  crop: string;
  targetNKgHa: number;
  targetP2O5KgHa: number;
  targetK2OKgHa: number;
  recommendedUreaKgHa: number;
  recommendedDapKgHa: number;
  recommendedMopKgHa: number;
  splitNote: string;
  isPulse: boolean;
}

/**
 * Adjusts standard ICAR crop nutrient requirements (kg/ha) based on the farmer's
 * Soil Health Card N, P, K test classification (Low = +25%, Medium = 100%, High = -35%).
 * Converts nutrient targets into equivalent DAP (18-46-0), Urea (46-0-0), and MOP (0-0-60) doses.
 */
export function getRecommendedFertilizerDose(
  soil: SoilData,
  cropName: string
): CropAdjustedRequirement {
  const assessment = assessSoil(soil);
  const profile =
    CROP_NUTRIENT_TARGETS.find(c => c.crop.toLowerCase() === cropName.toLowerCase()) ||
    CROP_NUTRIENT_TARGETS[0];

  const factorFor = (status: 'Low' | 'Medium' | 'High') =>
    status === 'Low' ? 1.25 : status === 'High' ? 0.65 : 1.0;

  // Pulses fix atmospheric N; if soil N is already Medium/High, keep starter N minimal
  const nFactor = profile.isPulse
    ? assessment.nitrogenStatus === 'Low'
      ? 1.0
      : 0.5
    : factorFor(assessment.nitrogenStatus);
  const pFactor = factorFor(assessment.phosphorusStatus);
  const kFactor = factorFor(assessment.potassiumStatus);

  const targetNKgHa = Math.round(profile.baseNKgHa * nFactor);
  const targetP2O5KgHa = Math.round(profile.baseP2O5KgHa * pFactor);
  const targetK2OKgHa = Math.round(profile.baseK2OKgHa * kFactor);

  // Convert P2O5 target to DAP (46% P2O5, 18% N)
  const recommendedDapKgHa = Math.round(targetP2O5KgHa / 0.46);
  const nFromDap = recommendedDapKgHa * 0.18;

  // Remaining N supplied by Urea (46% N)
  const remainingN = Math.max(0, targetNKgHa - nFromDap);
  const recommendedUreaKgHa = Math.round(remainingN / 0.46);

  // K2O supplied by MOP (60% K2O)
  const recommendedMopKgHa = Math.round(targetK2OKgHa / 0.6);

  return {
    crop: profile.crop,
    targetNKgHa,
    targetP2O5KgHa,
    targetK2OKgHa,
    recommendedUreaKgHa,
    recommendedDapKgHa,
    recommendedMopKgHa,
    splitNote: profile.splitNote,
    isPulse: Boolean(profile.isPulse),
  };
}

export interface NutrientBalanceItem {
  nutrient: 'Nitrogen (N)' | 'Phosphorus (P₂O₅)' | 'Potassium (K₂O)';
  targetKgHa: number;
  suppliedKgHa: number;
  differenceKgHa: number;
  status: 'Under-applied' | 'On Target' | 'Excess';
}

export interface FertilizerCalculationResult {
  areaAcres: number;
  areaHectares: number;
  ureaKgHa: number;
  dapKgHa: number;
  mopKgHa: number;
  totalUreaKg: number;
  totalDapKg: number;
  totalMopKg: number;
  ureaBags45Kg: number;
  dapBags50Kg: number;
  mopBags50Kg: number;
  suppliedNKgHa: number;
  suppliedP2O5KgHa: number;
  suppliedK2OKgHa: number;
  balances: NutrientBalanceItem[];
  guidanceNotes: string[];
}

export function calculateFertilizerApplication(params: {
  soil: SoilData;
  crop: string;
  areaAcres: number;
  ureaKgHa: number;
  dapKgHa: number;
  mopKgHa: number;
}): FertilizerCalculationResult {
  const areaAcres = Math.max(0.1, Number.isFinite(params.areaAcres) ? params.areaAcres : 1);
  const areaHectares = Math.round(areaAcres * ACRE_TO_HECTARE * 1000) / 1000;

  const ureaKgHa = Math.max(0, Number.isFinite(params.ureaKgHa) ? params.ureaKgHa : 0);
  const dapKgHa = Math.max(0, Number.isFinite(params.dapKgHa) ? params.dapKgHa : 0);
  const mopKgHa = Math.max(0, Number.isFinite(params.mopKgHa) ? params.mopKgHa : 0);

  // Actual nutrient stoichiometry:
  // Urea = 46% N; DAP = 18% N & 46% P2O5; MOP = 60% K2O
  const suppliedNKgHa = Math.round((ureaKgHa * 0.46 + dapKgHa * 0.18) * 10) / 10;
  const suppliedP2O5KgHa = Math.round(dapKgHa * 0.46 * 10) / 10;
  const suppliedK2OKgHa = Math.round(mopKgHa * 0.6 * 10) / 10;

  const totalUreaKg = Math.round(ureaKgHa * areaHectares * 10) / 10;
  const totalDapKg = Math.round(dapKgHa * areaHectares * 10) / 10;
  const totalMopKg = Math.round(mopKgHa * areaHectares * 10) / 10;

  const ureaBags45Kg = Math.round((totalUreaKg / 45) * 10) / 10;
  const dapBags50Kg = Math.round((totalDapKg / 50) * 10) / 10;
  const mopBags50Kg = Math.round((totalMopKg / 50) * 10) / 10;

  const target = getRecommendedFertilizerDose(params.soil, params.crop);
  const assessment = assessSoil(params.soil);

  const classify = (supplied: number, needed: number): NutrientBalanceItem['status'] => {
    const diff = supplied - needed;
    const tolerance = Math.max(8, needed * 0.15);
    if (diff < -tolerance) return 'Under-applied';
    if (diff > tolerance) return 'Excess';
    return 'On Target';
  };

  const balances: NutrientBalanceItem[] = [
    {
      nutrient: 'Nitrogen (N)',
      targetKgHa: target.targetNKgHa,
      suppliedKgHa: suppliedNKgHa,
      differenceKgHa: Math.round((suppliedNKgHa - target.targetNKgHa) * 10) / 10,
      status: classify(suppliedNKgHa, target.targetNKgHa),
    },
    {
      nutrient: 'Phosphorus (P₂O₅)',
      targetKgHa: target.targetP2O5KgHa,
      suppliedKgHa: suppliedP2O5KgHa,
      differenceKgHa: Math.round((suppliedP2O5KgHa - target.targetP2O5KgHa) * 10) / 10,
      status: classify(suppliedP2O5KgHa, target.targetP2O5KgHa),
    },
    {
      nutrient: 'Potassium (K₂O)',
      targetKgHa: target.targetK2OKgHa,
      suppliedKgHa: suppliedK2OKgHa,
      differenceKgHa: Math.round((suppliedK2OKgHa - target.targetK2OKgHa) * 10) / 10,
      status: classify(suppliedK2OKgHa, target.targetK2OKgHa),
    },
  ];

  const guidanceNotes: string[] = [target.splitNote];

  if (target.isPulse && ureaKgHa > 35) {
    guidanceNotes.push(
      `Caution for ${target.crop}: Entering ${ureaKgHa} kg/ha Urea supplies excess Nitrogen (${suppliedNKgHa} kg N/ha), which suppresses natural Rhizobium root nodulation and reduces pod yield.`
    );
  }
  if (balances[0].status === 'Excess' && !target.isPulse) {
    guidanceNotes.push(
      `Excess Nitrogen (+${balances[0].differenceKgHa} kg N/ha over target) increases vegetative lodging, pest/disease susceptibility, and fertilizer expense.`
    );
  }
  if (assessment.nitrogenStatus === 'High' && ureaKgHa > 0) {
    guidanceNotes.push(
      `Soil test Nitrogen is already High (${params.soil.nitrogen} kg/ha). Consider reducing Urea to avoid leaching.`
    );
  }
  if (params.soil.pH < 6.0) {
    guidanceNotes.push(
      `Soil is acidic (pH ${params.soil.pH}). Incorporate 300–450 kg/ha Agricultural Lime 2–3 weeks before sowing so Phosphorus and Nitrogen stay available to roots.`
    );
  } else if (params.soil.pH > 8.0) {
    guidanceNotes.push(
      `Soil is alkaline (pH ${params.soil.pH}). Incorporate 500–800 kg/ha Agricultural Gypsum and apply Zinc Sulphate (25 kg/ha) if growing paddy or wheat.`
    );
  }

  return {
    areaAcres,
    areaHectares,
    ureaKgHa,
    dapKgHa,
    mopKgHa,
    totalUreaKg,
    totalDapKg,
    totalMopKg,
    ureaBags45Kg,
    dapBags50Kg,
    mopBags50Kg,
    suppliedNKgHa,
    suppliedP2O5KgHa,
    suppliedK2OKgHa,
    balances,
    guidanceNotes,
  };
}
