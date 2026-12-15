export interface MandiRateEntry {
  id: string;
  mandiNameEn: string;
  mandiNameHi: string;
  district: string;
  distanceKm: number;
  crop: string;
  modalPricePerQtl: number;
  minPricePerQtl: number;
  maxPricePerQtl: number;
  handlingPerQtl: number;
  mandiFeePct: number;
  isDemo: boolean;
  sourceLabelEn: string;
  sourceLabelHi: string;
  updatedAtIso: string;
}

const REFERENCE_TIMESTAMP_ISO = '2026-12-15T09:30:00+05:30';
const DEMO_SOURCE_EN = 'DEMO Reference Dataset (Not Live Agmarknet)';
const DEMO_SOURCE_HI = 'DEMO संदर्भ मंडी डेटा (लाइव नहीं)';

interface DistrictMandiTemplate {
  id: string;
  mandiNameEn: string;
  mandiNameHi: string;
  distanceKm: number;
  priceFactor: number;
  handlingPerQtl: number;
  mandiFeePct: number;
}

const DISTRICT_MANDIS: Record<string, DistrictMandiTemplate[]> = {
  Jaipur: [
    { id: 'jp-muhana', mandiNameEn: 'Muhana Mandi, Jaipur', mandiNameHi: 'मुहाना मंडी, जयपुर', distanceKm: 28, priceFactor: 1.04, handlingPerQtl: 25, mandiFeePct: 1.0 },
    { id: 'jp-chomu', mandiNameEn: 'Chomu Mandi', mandiNameHi: 'चौमू मंडी', distanceKm: 36, priceFactor: 1.0, handlingPerQtl: 22, mandiFeePct: 1.0 },
    { id: 'jp-bassi', mandiNameEn: 'Bassi Krishi Mandi', mandiNameHi: 'बस्सी कृषि मंडी', distanceKm: 18, priceFactor: 0.94, handlingPerQtl: 20, mandiFeePct: 1.0 },
    { id: 'jp-dausa', mandiNameEn: 'Dausa Regional Mandi', mandiNameHi: 'दौसा क्षेत्रीय मंडी', distanceKm: 58, priceFactor: 1.06, handlingPerQtl: 28, mandiFeePct: 1.25 },
  ],
  Sikar: [
    { id: 'sk-main', mandiNameEn: 'Sikar Krishi Upaj Mandi', mandiNameHi: 'सीकर कृषि उपज मंडी', distanceKm: 22, priceFactor: 1.02, handlingPerQtl: 22, mandiFeePct: 1.0 },
    { id: 'sk-ringas', mandiNameEn: 'Reengus Mandi', mandiNameHi: 'रींगस मंडी', distanceKm: 14, priceFactor: 0.96, handlingPerQtl: 18, mandiFeePct: 1.0 },
    { id: 'sk-muhana', mandiNameEn: 'Muhana Mandi, Jaipur', mandiNameHi: 'मुहाना मंडी, जयपुर', distanceKm: 98, priceFactor: 1.12, handlingPerQtl: 25, mandiFeePct: 1.0 },
  ],
  Kota: [
    { id: 'kt-bhamashah', mandiNameEn: 'Bhamashah Mandi, Kota', mandiNameHi: 'भामाशाह मंडी, कोटा', distanceKm: 19, priceFactor: 1.03, handlingPerQtl: 22, mandiFeePct: 1.0 },
    { id: 'kt-bundi', mandiNameEn: 'Bundi Mandi Yard', mandiNameHi: 'बूंदी मंडी यार्ड', distanceKm: 39, priceFactor: 0.98, handlingPerQtl: 20, mandiFeePct: 1.0 },
    { id: 'kt-baran', mandiNameEn: 'Baran Krishi Mandi', mandiNameHi: 'बारां कृषि मंडी', distanceKm: 72, priceFactor: 1.05, handlingPerQtl: 24, mandiFeePct: 1.0 },
  ],
  Indore: [
    { id: 'in-devi', mandiNameEn: 'Devi Ahilyabai Choithram Mandi', mandiNameHi: 'चोइथराम मंडी, इंदौर', distanceKm: 16, priceFactor: 1.05, handlingPerQtl: 24, mandiFeePct: 1.0 },
    { id: 'in-dewas', mandiNameEn: 'Dewas Mandi', mandiNameHi: 'देवास मंडी', distanceKm: 38, priceFactor: 0.98, handlingPerQtl: 20, mandiFeePct: 1.0 },
    { id: 'in-ujjain', mandiNameEn: 'Ujjain Krishi Mandi', mandiNameHi: 'उज्जैन कृषि मंडी', distanceKm: 56, priceFactor: 1.02, handlingPerQtl: 22, mandiFeePct: 1.0 },
  ],
  Nashik: [
    { id: 'ns-lasalgaon', mandiNameEn: 'Lasalgaon APMC, Nashik', mandiNameHi: 'लासलगांव APMC, नासिक', distanceKm: 52, priceFactor: 1.09, handlingPerQtl: 26, mandiFeePct: 1.0 },
    { id: 'ns-pimpalgaon', mandiNameEn: 'Pimpalgaon Baswant APMC', mandiNameHi: 'पिंपलगांव बसवंत APMC', distanceKm: 34, priceFactor: 1.05, handlingPerQtl: 24, mandiFeePct: 1.0 },
    { id: 'ns-nashik', mandiNameEn: 'Nashik Main APMC', mandiNameHi: 'नासिक मुख्य APMC', distanceKm: 14, priceFactor: 0.97, handlingPerQtl: 22, mandiFeePct: 1.0 },
  ],
  Agra: [
    { id: 'ag-navin', mandiNameEn: 'Navin Mandi Sthal, Agra', mandiNameHi: 'नवीन मंडी स्थल, आगरा', distanceKm: 20, priceFactor: 1.03, handlingPerQtl: 22, mandiFeePct: 1.5 },
    { id: 'ag-firozabad', mandiNameEn: 'Firozabad Sabzi Mandi', mandiNameHi: 'फिरोजाबाद सब्ज़ी मंडी', distanceKm: 44, priceFactor: 0.99, handlingPerQtl: 20, mandiFeePct: 1.5 },
    { id: 'ag-mathura', mandiNameEn: 'Mathura Krishi Mandi', mandiNameHi: 'मथुरा कृषि मंडी', distanceKm: 58, priceFactor: 1.04, handlingPerQtl: 24, mandiFeePct: 1.5 },
  ],
  Alwar: [
    { id: 'al-main', mandiNameEn: 'Alwar Krishi Upaj Mandi', mandiNameHi: 'अलवर कृषि उपज मंडी', distanceKm: 18, priceFactor: 1.02, handlingPerQtl: 22, mandiFeePct: 1.0 },
    { id: 'al-khairthal', mandiNameEn: 'Khairthal Mandi', mandiNameHi: 'खैरथल मंडी', distanceKm: 29, priceFactor: 0.98, handlingPerQtl: 20, mandiFeePct: 1.0 },
    { id: 'al-azadpur', mandiNameEn: 'Azadpur Corridor Link, NCR', mandiNameHi: 'आज़ादपुर लिंक मंडी, NCR', distanceKm: 155, priceFactor: 1.18, handlingPerQtl: 35, mandiFeePct: 1.5 },
  ],
  Udaipur: [
    { id: 'ud-savin', mandiNameEn: 'Savina Krishi Mandi, Udaipur', mandiNameHi: 'सवीना कृषि मंडी, उदयपुर', distanceKm: 15, priceFactor: 1.03, handlingPerQtl: 22, mandiFeePct: 1.0 },
    { id: 'ud-rajsamand', mandiNameEn: 'Rajsamand Mandi', mandiNameHi: 'राजसमंद मंडी', distanceKm: 64, priceFactor: 1.0, handlingPerQtl: 20, mandiFeePct: 1.0 },
    { id: 'ud-chittor', mandiNameEn: 'Chittorgarh Mandi', mandiNameHi: 'चित्तौड़गढ़ मंडी', distanceKm: 112, priceFactor: 1.07, handlingPerQtl: 25, mandiFeePct: 1.0 },
  ],
};

const CROP_BASE_PRICE_PER_QTL: Record<string, { modal: number; localOffer: number }> = {
  Tomato: { modal: 1520, localOffer: 1200 },
  Onion: { modal: 2150, localOffer: 1750 },
  Potato: { modal: 1380, localOffer: 1120 },
  Cauliflower: { modal: 1650, localOffer: 1300 },
  Mango: { modal: 4600, localOffer: 3800 },
};

export function getSuggestedLocalOffer(cropName: string): number {
  const key = Object.keys(CROP_BASE_PRICE_PER_QTL).find(
    (k) => k.toLowerCase() === cropName.trim().toLowerCase()
  );
  return key ? CROP_BASE_PRICE_PER_QTL[key].localOffer : 1200;
}

export function getDemoMandiRates(district: string, crop: string): MandiRateEntry[] {
  const districtKey =
    Object.keys(DISTRICT_MANDIS).find((d) => d.toLowerCase() === district.trim().toLowerCase()) ??
    'Jaipur';
  const cropKey =
    Object.keys(CROP_BASE_PRICE_PER_QTL).find((c) => c.toLowerCase() === crop.trim().toLowerCase()) ??
    'Tomato';

  const baseModal = CROP_BASE_PRICE_PER_QTL[cropKey].modal;
  const templates = DISTRICT_MANDIS[districtKey];

  return templates.map((tpl) => {
    const modal = Math.round((baseModal * tpl.priceFactor) / 10) * 10;
    return {
      id: tpl.id,
      mandiNameEn: tpl.mandiNameEn,
      mandiNameHi: tpl.mandiNameHi,
      district: districtKey,
      distanceKm: tpl.distanceKm,
      crop: cropKey,
      modalPricePerQtl: modal,
      minPricePerQtl: Math.round((modal * 0.88) / 10) * 10,
      maxPricePerQtl: Math.round((modal * 1.1) / 10) * 10,
      handlingPerQtl: tpl.handlingPerQtl,
      mandiFeePct: tpl.mandiFeePct,
      isDemo: true,
      sourceLabelEn: DEMO_SOURCE_EN,
      sourceLabelHi: DEMO_SOURCE_HI,
      updatedAtIso: REFERENCE_TIMESTAMP_ISO,
    };
  });
}
