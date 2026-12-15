import type { CropGrade } from '../../types/kisansetu.ts';
import type { MarketplaceListing } from '../marketplace/marketplaceData.ts';

export interface CachedDashboardSnapshot {
  district: string;
  crop: string;
  weatherTempC: number;
  weatherHumidityPct: number;
  weatherConditionEn: string;
  weatherConditionHi: string;
  weatherIsFromLiveApi: boolean;
  bestMandiNameEn: string;
  bestMandiNameHi: string;
  bestMandiNetPerQtl: number;
  cachedAtIso: string;
}

export interface OfflineDraftListing {
  id: string;
  cropName: string;
  quantityQuintals: number;
  expectedPricePerQtl: number;
  district: string;
  locationDetail: string;
  grade: CropGrade;
  qualityNotes: string;
  createdAtIso: string;
  syncStatus: 'pending_sync' | 'synced';
  syncedAtIso?: string;
}

export const OFFLINE_SNAPSHOT_KEY = 'kisansetu_offline_snapshot_v1';
export const OFFLINE_DRAFTS_KEY = 'kisansetu_offline_drafts_v1';

function clean(input: string, maxLen: number): string {
  return input.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

export function isSnapshotStale(
  cachedAtIso: string,
  isOnline: boolean,
  nowMs = Date.now(),
  maxAgeMinutes = 30
): boolean {
  if (!isOnline) return true;
  const ts = Date.parse(cachedAtIso);
  if (Number.isNaN(ts)) return true;
  const ageMin = (nowMs - ts) / (1000 * 60);
  return ageMin >= maxAgeMinutes;
}

export function formatSyncAgeLabel(
  cachedAtIso: string,
  lang: 'en' | 'hi',
  nowMs = Date.now()
): string {
  const ts = Date.parse(cachedAtIso);
  if (Number.isNaN(ts)) return lang === 'hi' ? 'अज्ञात समय' : 'Unknown sync time';
  const diffMin = Math.max(0, Math.floor((nowMs - ts) / (1000 * 60)));
  if (diffMin < 1) return lang === 'hi' ? 'अभी सिंक हुआ' : 'Just now';
  if (diffMin < 60) {
    return lang === 'hi' ? `${diffMin} मिनट पहले सिंक` : `${diffMin} min ago`;
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return lang === 'hi' ? `${diffHours} घंटे पहले सिंक` : `${diffHours} hr ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  return lang === 'hi' ? `${diffDays} दिन पहले सिंक` : `${diffDays} day(s) ago`;
}

export function createOfflineDraft(params: {
  cropName: string;
  quantityQuintals: number;
  expectedPricePerQtl: number;
  district: string;
  locationDetail: string;
  grade: CropGrade;
  qualityNotes: string;
}): { ok: true; draft: OfflineDraftListing } | { ok: false; error: string } {
  const cropName = clean(params.cropName, 60);
  const district = clean(params.district, 80);
  const locationDetail = clean(params.locationDetail, 120) || district;
  const qty = Number(params.quantityQuintals);
  const price = Number(params.expectedPricePerQtl);

  if (cropName.length < 2 || district.length < 2) {
    return { ok: false, error: 'Valid crop name and district are required.' };
  }
  if (!Number.isFinite(qty) || qty <= 0) {
    return { ok: false, error: 'Quantity must be greater than 0 quintals.' };
  }
  if (!Number.isFinite(price) || price <= 0) {
    return { ok: false, error: 'Expected price must be greater than ₹0/qtl.' };
  }

  return {
    ok: true,
    draft: {
      id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      cropName,
      quantityQuintals: qty,
      expectedPricePerQtl: Math.round(price),
      district,
      locationDetail,
      grade: params.grade,
      qualityNotes: clean(params.qualityNotes, 200),
      createdAtIso: new Date().toISOString(),
      syncStatus: 'pending_sync',
    },
  };
}

export function syncPendingDraftsPure(
  drafts: OfflineDraftListing[],
  existingListings: MarketplaceListing[],
  params: {
    isOnline: boolean;
    farmerId: string;
    farmerName: string;
    isDemo: boolean;
  }
): {
  syncedCount: number;
  drafts: OfflineDraftListing[];
  listings: MarketplaceListing[];
} {
  if (!params.isOnline) {
    return { syncedCount: 0, drafts, listings: existingListings };
  }

  const nowIso = new Date().toISOString();
  const newlyPublished: MarketplaceListing[] = [];
  let syncedCount = 0;

  const updatedDrafts = drafts.map((d) => {
    if (d.syncStatus !== 'pending_sync') return d;
    syncedCount += 1;
    newlyPublished.push({
      id: `lot-sync-${d.id}`,
      farmerId: params.farmerId,
      farmerName: params.farmerName,
      cropName: d.cropName,
      quantityQuintals: d.quantityQuintals,
      expectedPricePerQtl: d.expectedPricePerQtl,
      harvestDate: nowIso.slice(0, 10),
      district: d.district,
      locationDetail: d.locationDetail,
      grade: d.grade,
      qualityNotes: d.qualityNotes || 'Synced from offline draft queue',
      status: 'open',
      createdAtIso: nowIso,
      isDemo: params.isDemo,
    });
    return {
      ...d,
      syncStatus: 'synced' as const,
      syncedAtIso: nowIso,
    };
  });

  return {
    syncedCount,
    drafts: updatedDrafts,
    listings: [...newlyPublished, ...existingListings],
  };
}
