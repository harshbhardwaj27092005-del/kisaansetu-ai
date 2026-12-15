export type VoiceIntent = 'listing' | 'mandi' | 'weather' | 'storage' | 'unknown';

export interface ParsedVoiceCommand {
  normalizedText: string;
  intent: VoiceIntent;
  crop: string | null;
  quantityQuintals: number | null;
  district: string | null;
  expectedPricePerQtl: number | null;
  replyEn: string;
  replyHi: string;
}

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

function normalizeDigits(text: string): string {
  return text.replace(/[०-९]/g, (d) => DEVANAGARI_DIGITS[d] ?? d);
}

const CROP_KEYWORDS: { crop: string; labelHi: string; patterns: string[] }[] = [
  { crop: 'Tomato', labelHi: 'टमाटर', patterns: ['tomato', 'tomatoes', 'tamatar', 'टमाटर'] },
  { crop: 'Onion', labelHi: 'प्याज़', patterns: ['onion', 'onions', 'pyaaz', 'pyaz', 'kanda', 'प्याज', 'प्याज़'] },
  { crop: 'Potato', labelHi: 'आलू', patterns: ['potato', 'potatoes', 'aaloo', 'aloo', 'alu', 'आलू'] },
  {
    crop: 'Cauliflower',
    labelHi: 'फूलगोभी',
    patterns: ['cauliflower', 'phoolgobhi', 'gobhi', 'gobi', 'फूलगोभी', 'गोभी'],
  },
  { crop: 'Mango', labelHi: 'आम', patterns: ['mango', 'mangoes', 'aam', 'आम'] },
];

const DISTRICT_KEYWORDS: { district: string; patterns: string[] }[] = [
  { district: 'Jaipur', patterns: ['jaipur', 'जयपुर'] },
  { district: 'Sikar', patterns: ['sikar', 'सीकर'] },
  { district: 'Kota', patterns: ['kota', 'कोटा'] },
  { district: 'Indore', patterns: ['indore', 'इंदौर'] },
  { district: 'Nashik', patterns: ['nashik', 'nasik', 'नासिक'] },
  { district: 'Agra', patterns: ['agra', 'आगरा'] },
  { district: 'Alwar', patterns: ['alwar', 'अलवर'] },
  { district: 'Udaipur', patterns: ['udaipur', 'उदयपुर'] },
];

export function parseVoiceTranscript(rawTranscript: string): ParsedVoiceCommand {
  const cleaned = normalizeDigits(rawTranscript).replace(/[<>]/g, '').trim();
  const lower = cleaned.toLowerCase();

  if (!cleaned) {
    return {
      normalizedText: '',
      intent: 'unknown',
      crop: null,
      quantityQuintals: null,
      district: null,
      expectedPricePerQtl: null,
      replyEn: 'Speak or type your harvest details (for example: "Mere paas 50 quintal tamatar hai").',
      replyHi: 'अपनी फसल का विवरण बोलें या लिखें (जैसे: "मेरे पास 50 क्विंटल टमाटर है")।',
    };
  }

  let crop: string | null = null;
  let cropHi = '';
  for (const entry of CROP_KEYWORDS) {
    if (entry.patterns.some((p) => lower.includes(p))) {
      crop = entry.crop;
      cropHi = entry.labelHi;
      break;
    }
  }

  let district: string | null = null;
  for (const entry of DISTRICT_KEYWORDS) {
    if (entry.patterns.some((p) => lower.includes(p))) {
      district = entry.district;
      break;
    }
  }

  // Extract quantity near quintal/qtl/क्विंटल, or fallback first plausible number <= 5000
  let quantityQuintals: number | null = null;
  const qtyMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:quintals?|qtl|qt|क्विंटल|किवंटल)/i);
  if (qtyMatch?.[1]) {
    const n = Number(qtyMatch[1]);
    if (Number.isFinite(n) && n > 0 && n <= 50000) quantityQuintals = n;
  }

  // Extract expected price near ₹ / rupaye / rate / bhav / भाव
  let expectedPricePerQtl: number | null = null;
  const priceMatch =
    lower.match(/(?:₹|rs\.?|rupaye|rupees|रुपये|रुपए|rate|bhav|भाव|at)\s*(\d{2,6})/i) ??
    lower.match(/(\d{3,6})\s*(?:₹|rs\.?|rupaye|rupees|रुपये|रुपए|per\s*quintal|\/qtl)/i);
  if (priceMatch?.[1]) {
    const p = Number(priceMatch[1]);
    if (Number.isFinite(p) && p > 0) expectedPricePerQtl = p;
  }

  // Fallback quantity if user only typed a single small number alongside a crop
  if (quantityQuintals === null && crop) {
    const nums = [...lower.matchAll(/\b(\d{1,4})\b/g)]
      .map((m) => Number(m[1]))
      .filter((n) => n > 0 && n !== expectedPricePerQtl);
    if (nums.length > 0) {
      quantityQuintals = nums[0];
    }
  }

  let intent: VoiceIntent = 'unknown';
  if (
    lower.includes('weather') ||
    lower.includes('mausam') ||
    lower.includes('मौसम') ||
    lower.includes('spoil') ||
    lower.includes('kharab') ||
    lower.includes('खराब')
  ) {
    intent = 'weather';
  } else if (
    lower.includes('cold storage') ||
    lower.includes('storage') ||
    lower.includes('कोल्ड स्टोरेज') ||
    lower.includes('स्टोरेज')
  ) {
    intent = 'storage';
  } else if (
    lower.includes('mandi') ||
    lower.includes('मंडी') ||
    lower.includes('rate') ||
    lower.includes('bhav') ||
    lower.includes('भाव') ||
    lower.includes('profit')
  ) {
    intent = crop && quantityQuintals ? 'listing' : 'mandi';
  } else if (crop || quantityQuintals) {
    intent = 'listing';
  }

  const partsEn: string[] = [];
  const partsHi: string[] = [];
  if (crop) {
    partsEn.push(`Crop: ${crop}`);
    partsHi.push(`फसल: ${cropHi}`);
  }
  if (quantityQuintals !== null) {
    partsEn.push(`Quantity: ${quantityQuintals} qtl`);
    partsHi.push(`मात्रा: ${quantityQuintals} क्विंटल`);
  }
  if (district) {
    partsEn.push(`District: ${district}`);
    partsHi.push(`ज़िला: ${district}`);
  }
  if (expectedPricePerQtl !== null) {
    partsEn.push(`Expected Price: ₹${expectedPricePerQtl}/qtl`);
    partsHi.push(`अपेक्षित भाव: ₹${expectedPricePerQtl}/क्विंटल`);
  }

  const replyEn =
    partsEn.length > 0
      ? `Detected (${partsEn.join(', ')}). Review or edit the fields below before submitting.`
      : 'Could not detect crop or quantity automatically. Please edit the transcript or fill the fields below.';

  const replyHi =
    partsHi.length > 0
      ? `पहचाना गया (${partsHi.join(', ')})। सबमिट करने से पहले नीचे जांचें या सुधारें।`
      : 'फसल या मात्रा स्वतः नहीं पहचानी जा सकी। कृपया ऊपर टेक्स्ट सुधारें या नीचे विवरण चुनें।';

  return {
    normalizedText: cleaned,
    intent,
    crop,
    quantityQuintals,
    district,
    expectedPricePerQtl,
    replyEn,
    replyHi,
  };
}
