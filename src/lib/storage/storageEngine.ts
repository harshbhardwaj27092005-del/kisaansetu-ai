import { getDistrictCoord } from '../weather/districts.ts';
import type { BookingStatus, UserRole } from '../../types/kisansetu.ts';
import type { ColdStorageFacility, StorageBookingRecord } from './storageData.ts';

export interface StorageMatchResult {
  facility: ColdStorageFacility;
  distanceKm: number;
  supportsCrop: boolean;
  hasEnoughCapacity: boolean;
  costPerDayInr: number;
  estimatedTotalCostInr: number;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Haversine distance multiplied by 1.22 rural road routing factor */
export function calculateRoadDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const roadKm = R * c * 1.22;
  return Number(Math.max(1.5, roadKm).toFixed(1));
}

export function calculateStorageCost(
  quantityQuintals: number,
  durationDays: number,
  ratePerQtlPerDay: number
) {
  const qty = Math.max(0, Number(quantityQuintals) || 0);
  const days = Math.max(0, Math.floor(Number(durationDays) || 0));
  const rate = Math.max(0, Number(ratePerQtlPerDay) || 0);
  const costPerDayInr = Math.round(qty * rate);
  const estimatedTotalCostInr = Math.round(qty * days * rate);
  return { costPerDayInr, estimatedTotalCostInr };
}

export function matchColdStorages(
  facilities: ColdStorageFacility[],
  params: {
    district: string;
    crop: string;
    quantityQuintals: number;
    durationDays: number;
  }
): StorageMatchResult[] {
  const origin = getDistrictCoord(params.district);
  const cropLower = params.crop.trim().toLowerCase();

  return facilities
    .map((facility) => {
      const distanceKm = calculateRoadDistanceKm(
        origin.lat,
        origin.lon,
        facility.lat,
        facility.lon
      );
      const supportsCrop = facility.supportedCrops.some(
        (c) => c.toLowerCase() === cropLower
      );
      const hasEnoughCapacity = facility.availableQuintals >= params.quantityQuintals;
      const { costPerDayInr, estimatedTotalCostInr } = calculateStorageCost(
        params.quantityQuintals,
        params.durationDays,
        facility.ratePerQtlPerDay
      );

      return {
        facility,
        distanceKm,
        supportsCrop,
        hasEnoughCapacity,
        costPerDayInr,
        estimatedTotalCostInr,
      };
    })
    .sort((a, b) => {
      // Prioritize same-district / crop-compatible / capacity-fitting facilities, then nearest distance
      const aDistrictMatch = a.facility.district.toLowerCase() === origin.name.toLowerCase() ? 0 : 1;
      const bDistrictMatch = b.facility.district.toLowerCase() === origin.name.toLowerCase() ? 0 : 1;
      if (aDistrictMatch !== bDistrictMatch) return aDistrictMatch - bDistrictMatch;
      if (a.supportsCrop !== b.supportsCrop) return a.supportsCrop ? -1 : 1;
      return a.distanceKm - b.distanceKm;
    });
}

/**
 * Always creates reservation in 'pending_provider_confirmation' status.
 * Never returns 'confirmed' at request creation time.
 */
export function buildNewBookingRequest(params: {
  facility: ColdStorageFacility;
  farmerId: string;
  farmerName: string;
  cropName: string;
  quantityQuintals: number;
  durationDays: number;
  isDemo: boolean;
}): StorageBookingRecord {
  const { estimatedTotalCostInr } = calculateStorageCost(
    params.quantityQuintals,
    params.durationDays,
    params.facility.ratePerQtlPerDay
  );
  const nowIso = new Date().toISOString();

  return {
    id: `bk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    storageId: params.facility.id,
    storageNameEn: params.facility.nameEn,
    storageNameHi: params.facility.nameHi,
    district: params.facility.district,
    farmerId: params.farmerId,
    farmerName: params.farmerName,
    cropName: params.cropName,
    quantityQuintals: params.quantityQuintals,
    durationDays: params.durationDays,
    estimatedTotalCostInr,
    status: 'pending_provider_confirmation',
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
    isDemo: params.isDemo,
  };
}

/**
 * Enforces role-based authorization: ONLY 'storage_owner' can confirm or reject a booking.
 */
export function transitionBookingStatus(
  booking: StorageBookingRecord,
  actorRole: UserRole,
  nextStatus: Extract<BookingStatus, 'confirmed' | 'rejected'>
): { ok: true; booking: StorageBookingRecord } | { ok: false; error: string } {
  if (actorRole !== 'storage_owner') {
    return {
      ok: false,
      error: 'Unauthorized: Only a Cold Storage Provider can confirm or reject a reservation.',
    };
  }
  return {
    ok: true,
    booking: {
      ...booking,
      status: nextStatus,
      updatedAtIso: new Date().toISOString(),
    },
  };
}

export function canViewOwnerContact(
  actorRole: UserRole | undefined,
  bookingStatus: BookingStatus | undefined
): boolean {
  return actorRole === 'storage_owner' || bookingStatus === 'confirmed';
}
