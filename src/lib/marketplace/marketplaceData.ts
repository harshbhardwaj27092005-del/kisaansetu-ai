import type { CropGrade, DealStatus } from '../../types/kisansetu.ts';

export interface MarketplaceListing {
  id: string;
  farmerId: string;
  farmerName: string;
  cropName: string;
  quantityQuintals: number;
  expectedPricePerQtl: number;
  harvestDate: string;
  district: string;
  locationDetail: string;
  grade: CropGrade;
  qualityNotes: string;
  qualityNotesHi?: string;
  photoDataUrl?: string;
  status: DealStatus;
  createdAtIso: string;
  isDemo: boolean;
}

export interface MarketplaceOffer {
  id: string;
  listingId: string;
  buyerId: string;
  buyerName: string;
  buyerNameHi: string;
  buyerType: 'FPO' | 'Wholesale' | 'Processor';
  buyerVerified: boolean;
  offerPricePerQtl: number;
  counterPricePerQtl?: number;
  status: 'pending' | 'countered' | 'accepted' | 'rejected';
  note: string;
  noteHi?: string;
  createdAtIso: string;
  updatedAtIso: string;
  isDemo: boolean;
}

export interface DealReceipt {
  id: string;
  receiptCode: string;
  listingId: string;
  offerId: string;
  farmerName: string;
  buyerName: string;
  buyerVerified: boolean;
  cropName: string;
  grade: CropGrade;
  quantityQuintals: number;
  finalPricePerQtl: number;
  totalAmountInr: number;
  district: string;
  createdAtIso: string;
  isDemo: boolean;
}

export const GRADE_INFO: Record<
  CropGrade,
  { labelEn: string; labelHi: string; descEn: string; descHi: string }
> = {
  A: {
    labelEn: 'Grade A',
    labelHi: 'ग्रेड A',
    descEn: 'Uniform size, firm, minimal blemishes (manual check)',
    descHi: 'समान आकार, ताज़ा, बिना दाग (मैन्युअल जांच)',
  },
  B: {
    labelEn: 'Grade B',
    labelHi: 'ग्रेड B',
    descEn: 'Standard mandi quality, minor size mix (manual check)',
    descHi: 'सामान्य मंडी गुणवत्ता, हल्का आकार अंतर (मैन्युअल जांच)',
  },
  C: {
    labelEn: 'Grade C',
    labelHi: 'ग्रेड C',
    descEn: 'Processing / immediate sale grade (manual check)',
    descHi: 'प्रोसेसिंग या तुरंत बिक्री योग्य (मैन्युअल जांच)',
  },
};

export const DEMO_INITIAL_LISTINGS: MarketplaceListing[] = [
  {
    id: 'demo-lot-104',
    farmerId: 'demo-farmer-001',
    farmerName: 'Ramesh Choudhary',
    cropName: 'Tomato',
    quantityQuintals: 20,
    expectedPricePerQtl: 1520,
    harvestDate: '2026-12-15',
    district: 'Jaipur',
    locationDetail: 'Chomu Block, Jaipur',
    grade: 'A',
    qualityNotes: 'Fresh morning harvest in ventilated plastic crates (manual grade)',
    qualityNotesHi: 'हवादार प्लास्टिक क्रेट में सुबह की ताज़ा तुड़ाई (मैन्युअल ग्रेड)',
    status: 'open',
    createdAtIso: '2026-12-15T08:30:00+05:30',
    isDemo: true,
  },
];

export const DEMO_INITIAL_OFFERS: MarketplaceOffer[] = [
  {
    id: 'demo-offer-201',
    listingId: 'demo-lot-104',
    buyerId: 'demo-buyer-001',
    buyerName: 'FreshBasket FPO',
    buyerNameHi: 'फ्रेशबास्केट FPO',
    buyerType: 'FPO',
    buyerVerified: false,
    offerPricePerQtl: 1550,
    status: 'pending',
    note: 'Farm-gate pickup available tomorrow morning.',
    noteHi: 'कल सुबह खेत से सीधी पिकअप उपलब्ध।',
    createdAtIso: '2026-12-15T09:15:00+05:30',
    updatedAtIso: '2026-12-15T09:15:00+05:30',
    isDemo: true,
  },
  {
    id: 'demo-offer-202',
    listingId: 'demo-lot-104',
    buyerId: 'demo-buyer-002',
    buyerName: 'Jaipur Agro Traders',
    buyerNameHi: 'जयपुर एग्रो ट्रेडर्स',
    buyerType: 'Wholesale',
    buyerVerified: false,
    offerPricePerQtl: 1480,
    status: 'pending',
    note: 'Same-day weighing and payment at Chomu collection point.',
    noteHi: 'चौमू संग्रह केंद्र पर उसी दिन तौल और भुगतान।',
    createdAtIso: '2026-12-15T09:20:00+05:30',
    updatedAtIso: '2026-12-15T09:20:00+05:30',
    isDemo: true,
  },
];
