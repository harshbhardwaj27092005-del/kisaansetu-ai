import type { RiskLevel, StorageCondition } from '@/types/kisansetu';

export interface CropProfile {
  id: string;
  labelEn: string;
  labelHi: string;
  /** Baseline safe shelf-life in days at ~20°C and ~55% RH in shaded crate storage */
  baseLifeDays: number;
  idealTempMaxC: number;
  idealHumidityMaxPct: number;
  coldStorageMultiplier: number;
}

export const CROP_PROFILES: Record<string, CropProfile> = {
  Tomato: {
    id: 'Tomato',
    labelEn: 'Tomato',
    labelHi: 'टमाटर',
    baseLifeDays: 4.5,
    idealTempMaxC: 22,
    idealHumidityMaxPct: 75,
    coldStorageMultiplier: 2.6,
  },
  Onion: {
    id: 'Onion',
    labelEn: 'Onion',
    labelHi: 'प्याज़',
    baseLifeDays: 21,
    idealTempMaxC: 28,
    idealHumidityMaxPct: 68,
    coldStorageMultiplier: 3.0,
  },
  Potato: {
    id: 'Potato',
    labelEn: 'Potato',
    labelHi: 'आलू',
    baseLifeDays: 18,
    idealTempMaxC: 24,
    idealHumidityMaxPct: 75,
    coldStorageMultiplier: 3.2,
  },
  Cauliflower: {
    id: 'Cauliflower',
    labelEn: 'Cauliflower',
    labelHi: 'फूलगोभी',
    baseLifeDays: 3.5,
    idealTempMaxC: 18,
    idealHumidityMaxPct: 80,
    coldStorageMultiplier: 2.8,
  },
  Mango: {
    id: 'Mango',
    labelEn: 'Mango',
    labelHi: 'आम',
    baseLifeDays: 5.5,
    idealTempMaxC: 24,
    idealHumidityMaxPct: 75,
    coldStorageMultiplier: 2.4,
  },
};

export interface SpoilageInput {
  crop: string;
  tempC: number;
  humidityPct: number;
  harvestDateIso: string;
  storageCondition: StorageCondition;
  referenceDateIso?: string;
}

export interface SpoilageEstimate {
  crop: CropProfile;
  daysSinceHarvest: number;
  riskLevel: RiskLevel;
  riskPctEstimate: number;
  uncertaintyPct: number;
  remainingDaysMin: number;
  remainingDaysMax: number;
  shelfLifeRangeEn: string;
  shelfLifeRangeHi: string;
  recommendation: 'SELL_NOW' | 'STORE_AND_WAIT';
  reasonEn: string;
  reasonHi: string;
  formulaEn: string;
  formulaHi: string;
  assumptionsEn: string[];
  assumptionsHi: string[];
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function getCropProfile(cropName: string): CropProfile {
  const key = Object.keys(CROP_PROFILES).find(
    (k) => k.toLowerCase() === cropName.trim().toLowerCase()
  );
  return key ? CROP_PROFILES[key] : CROP_PROFILES.Tomato;
}

export function computeDaysSinceHarvest(harvestDateIso: string, referenceDateIso?: string): number {
  const harvestMs = Date.parse(harvestDateIso);
  if (Number.isNaN(harvestMs)) return 0;
  const refMs = referenceDateIso ? Date.parse(referenceDateIso) : Date.now();
  const diffDays = Math.floor((refMs - harvestMs) / (1000 * 60 * 60 * 24));
  return clamp(diffDays, 0, 60);
}

export function estimateCropSpoilage(input: SpoilageInput): SpoilageEstimate {
  const crop = getCropProfile(input.crop);
  const daysSinceHarvest = computeDaysSinceHarvest(input.harvestDateIso, input.referenceDateIso);

  // Temperature stress factor (reduces shelf-life above crop's ideal temp)
  const tempExcess = Math.max(0, input.tempC - crop.idealTempMaxC);
  const tempFactor =
    input.storageCondition === 'cold_storage'
      ? 1.0
      : clamp(1 - tempExcess * 0.032, 0.38, 1.05);

  // Humidity stress factor (high humidity accelerates fungal decay; very low humidity dries out produce)
  const humidityExcess = Math.max(0, input.humidityPct - crop.idealHumidityMaxPct);
  const humidityFactor =
    input.storageCondition === 'cold_storage'
      ? 1.0
      : clamp(1 - humidityExcess * 0.015, 0.55, 1.0);

  // Storage condition multiplier
  const storageMultiplier =
    input.storageCondition === 'cold_storage'
      ? crop.coldStorageMultiplier
      : input.storageCondition === 'shaded_ventilated'
        ? 1.0
        : 0.72;

  const estimatedTotalDays = Math.max(
    0.8,
    crop.baseLifeDays * tempFactor * humidityFactor * storageMultiplier
  );
  const remainingMid = Math.max(0.3, estimatedTotalDays - daysSinceHarvest);

  // Always show uncertainty band (~±20%) rather than claiming exact precision
  const remainingDaysMin = Number(Math.max(0.2, remainingMid * 0.8).toFixed(1));
  const remainingDaysMax = Number(Math.max(remainingDaysMin + 0.4, remainingMid * 1.2).toFixed(1));

  // Risk score (5% to 95%)
  const consumedRatio = clamp(daysSinceHarvest / estimatedTotalDays, 0, 1.2);
  const envStress =
    input.storageCondition === 'cold_storage'
      ? 0.08
      : clamp((1 - tempFactor) * 0.85 + (1 - humidityFactor) * 0.55, 0, 0.75);

  const rawRisk = Math.round(clamp((consumedRatio * 0.65 + envStress * 0.55) * 100, 8, 95));
  const riskLevel: RiskLevel = rawRisk >= 60 ? 'high' : rawRisk >= 32 ? 'medium' : 'low';

  const recommendation: 'SELL_NOW' | 'STORE_AND_WAIT' =
    riskLevel === 'high' || remainingDaysMin <= 2.5 ? 'SELL_NOW' : 'STORE_AND_WAIT';

  const storageLabelEn =
    input.storageCondition === 'cold_storage'
      ? 'cold storage'
      : input.storageCondition === 'shaded_ventilated'
        ? 'shaded ventilated crates'
        : 'open ambient exposure';

  const storageLabelHi =
    input.storageCondition === 'cold_storage'
      ? 'कोल्ड स्टोरेज'
      : input.storageCondition === 'shaded_ventilated'
        ? 'छायादार हवादार क्रेट'
        : 'खुले सामान्य तापमान';

  const reasonEn =
    recommendation === 'SELL_NOW'
      ? `At ${Math.round(input.tempC)}°C & ${Math.round(input.humidityPct)}% RH in ${storageLabelEn} (${daysSinceHarvest}d post-harvest), estimated safe life is short (${remainingDaysMin}–${remainingDaysMax}d). Dispatching soon or moving to cold storage reduces spoilage loss.`
      : `With ${storageLabelEn} at ${Math.round(input.tempC)}°C & ${Math.round(input.humidityPct)}% RH (${daysSinceHarvest}d post-harvest), estimated safe window is ${remainingDaysMin}–${remainingDaysMax} days, giving room to compare mandi prices.`;

  const reasonHi =
    recommendation === 'SELL_NOW'
      ? `${Math.round(input.tempC)}°C तापमान व ${Math.round(input.humidityPct)}% नमी में (${storageLabelHi}, कटाई के ${daysSinceHarvest} दिन बाद) सुरक्षित समय कम (${remainingDaysMin}–${remainingDaysMax} दिन) बचा है। जल्दी बेचें या कोल्ड स्टोरेज में रखें।`
      : `${storageLabelHi} व ${Math.round(input.tempC)}°C / ${Math.round(input.humidityPct)}% नमी में लगभग ${remainingDaysMin}–${remainingDaysMax} दिन सुरक्षित समय है — बेहतर मंडी भाव की प्रतीक्षा कर सकते हैं।`;

  const formulaEn = `Base Life (${crop.baseLifeDays}d) × Temp (${tempFactor.toFixed(2)}) × Humidity (${humidityFactor.toFixed(2)}) × Storage (${storageMultiplier.toFixed(2)}) − Harvest Age (${daysSinceHarvest}d) ≈ ${remainingMid.toFixed(1)}d (±20% band).`;
  const formulaHi = `आधार समय (${crop.baseLifeDays} दिन) × तापमान (${tempFactor.toFixed(2)}) × नमी (${humidityFactor.toFixed(2)}) × भंडारण (${storageMultiplier.toFixed(2)}) − कटाई के दिन (${daysSinceHarvest}) ≈ ${remainingMid.toFixed(1)} दिन (±20% सीमा)।`;

  return {
    crop,
    daysSinceHarvest,
    riskLevel,
    riskPctEstimate: rawRisk,
    uncertaintyPct: 20,
    remainingDaysMin,
    remainingDaysMax,
    shelfLifeRangeEn: `${remainingDaysMin} – ${remainingDaysMax} days (model estimate)`,
    shelfLifeRangeHi: `${remainingDaysMin} – ${remainingDaysMax} दिन (मॉडल अनुमान)`,
    recommendation,
    reasonEn,
    reasonHi,
    formulaEn,
    formulaHi,
    assumptionsEn: [
      `Crop baseline: ${crop.labelEn} (~${crop.baseLifeDays} days at <=${crop.idealTempMaxC}°C).`,
      `Selected storage: ${storageLabelEn} (multiplier ×${storageMultiplier.toFixed(2)}).`,
      `Model uncertainty (±20%): Weather alone cannot predict exact spoilage; variety, harvest bruising & airflow matter.`,
    ],
    assumptionsHi: [
      `फसल आधार: ${crop.labelHi} (लगभग ${crop.baseLifeDays} दिन <=${crop.idealTempMaxC}°C पर)।`,
      `चयनित भंडारण: ${storageLabelHi} (गुणांक ×${storageMultiplier.toFixed(2)})।`,
      `मॉडल अनिश्चितता (±20%): केवल मौसम से सटीक खराबी तय नहीं होती; किस्म, कटाई चोट व हवा भी असर डालती है।`,
    ],
  };
}
