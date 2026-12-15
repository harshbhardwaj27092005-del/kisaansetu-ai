export type Language = 'en' | 'hi';

export type UserRole = 'farmer' | 'buyer' | 'storage_owner';

export type AuthMode = 'guest' | 'demo' | 'supabase';

export type RiskLevel = 'low' | 'medium' | 'high';

export type CropGrade = 'A' | 'B' | 'C';

export type StorageCondition = 'ambient_open' | 'shaded_ventilated' | 'cold_storage';

export type BookingStatus = 'pending_provider_confirmation' | 'confirmed' | 'rejected';

export type DealStatus = 'open' | 'countered' | 'accepted' | 'completed' | 'cancelled';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  district: string;
  primaryCrop: string;
  locationDetail: string;
  preferredLanguage: Language;
  buyerVerified: boolean;
  isDemo: boolean;
}

export interface HarvestListingItem {
  id: string;
  cropName: string;
  cropNameHi: string;
  quantityQuintals: number;
  expectedPricePerQtl: number;
  harvestDate: string;
  district: string;
  grade: CropGrade;
  status: DealStatus;
  isDemo: boolean;
}

export interface DashboardOfferPreview {
  id: string;
  buyerName: string;
  buyerNameHi: string;
  cropName: string;
  cropNameHi: string;
  offerPricePerQtl: number;
  quantityQuintals: number;
  buyerVerified: boolean;
  status: 'pending' | 'countered' | 'accepted' | 'rejected';
  isDemo: boolean;
}

export interface DashboardSnapshot {
  isDemo: boolean;
  lastSyncedIso: string;
  weather: {
    district: string;
    tempC: number;
    humidityPct: number;
    conditionEn: string;
    conditionHi: string;
    sourceLabelEn: string;
    sourceLabelHi: string;
    isDemo: boolean;
  };
  spoilage: {
    cropEn: string;
    cropHi: string;
    riskLevel: RiskLevel;
    riskPctEstimate: number;
    shelfLifeDaysRangeEn: string;
    shelfLifeDaysRangeHi: string;
    recommendation: 'SELL_NOW' | 'STORE_AND_WAIT';
    assumptionNoteEn: string;
    assumptionNoteHi: string;
    assumptionsListEn: string[];
    assumptionsListHi: string[];
    shelfLifeCalcEn: string;
    shelfLifeCalcHi: string;
    isDemo: boolean;
  };
  mandi: {
    mandiNameEn: string;
    mandiNameHi: string;
    distanceKm: number;
    quantityQuintals: number;
    grossPricePerQtl: number;
    transportCostPerQtl: number;
    handlingCostPerQtl: number;
    estimatedCostPerQtl: number;
    netPricePerQtl: number;
    grossRevenueInr: number;
    totalDeductionsInr: number;
    expectedNetProfitInr: number;
    localBuyerOfferPerQtl: number;
    localOfferDeltaInr: number;
    sourceLabelEn: string;
    sourceLabelHi: string;
    updatedAtLabelEn: string;
    updatedAtLabelHi: string;
    isDemo: boolean;
  };
  coldStorage: {
    facilityNameEn: string;
    facilityNameHi: string;
    distanceKm: number;
    availableCrates: number;
    ratePerQtlPerDay: number;
    bookingStatus: BookingStatus;
    isDemo: boolean;
  };
  weatherAlert: {
    severity: 'warning' | 'info';
    titleEn: string;
    titleHi: string;
    detailEn: string;
    detailHi: string;
    isDemo: boolean;
  };
  listings: HarvestListingItem[];
  activeOffers: DashboardOfferPreview[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  description?: string;
}

export interface ModuleMeta {
  id: string;
  href: string;
  phase: number;
  titleEn: string;
  titleHi: string;
  summaryEn: string;
  summaryHi: string;
  status: 'active' | 'scheduled';
}

export type UiPreviewState = 'ready' | 'loading' | 'empty' | 'error';
