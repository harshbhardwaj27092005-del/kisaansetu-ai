import type { CropGrade } from '../../types/kisansetu.ts';
import type {
  DealReceipt,
  MarketplaceListing,
  MarketplaceOffer,
} from './marketplaceData.ts';

function cleanText(val: string, maxLen: number): string {
  return val.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

const SAFE_RASTER_DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i;

function sanitizePhotoDataUrl(url?: string): string | undefined {
  if (!url || typeof url !== 'string') return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  return SAFE_RASTER_DATA_URL_RE.test(trimmed) ? trimmed : undefined;
}

export function createHarvestListing(params: {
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
  photoDataUrl?: string;
  isDemo: boolean;
}): { ok: true; listing: MarketplaceListing } | { ok: false; error: string } {
  const cropName = cleanText(params.cropName, 60);
  const district = cleanText(params.district, 80);
  const locationDetail = cleanText(params.locationDetail, 120) || district;
  const qty = Number(params.quantityQuintals);
  const price = Number(params.expectedPricePerQtl);

  if (cropName.length < 2 || district.length < 2) {
    return { ok: false, error: 'Valid crop name and district are required.' };
  }
  if (!Number.isFinite(qty) || qty <= 0 || qty > 50000) {
    return { ok: false, error: 'Quantity must be greater than 0 quintals.' };
  }
  if (!Number.isFinite(price) || price <= 0) {
    return { ok: false, error: 'Expected price must be greater than ₹0/qtl.' };
  }

  return {
    ok: true,
    listing: {
      id: `lot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      farmerId: params.farmerId,
      farmerName: cleanText(params.farmerName, 100) || 'Farmer',
      cropName,
      quantityQuintals: qty,
      expectedPricePerQtl: Math.round(price),
      harvestDate: params.harvestDate || new Date().toISOString().slice(0, 10),
      district,
      locationDetail,
      grade: params.grade,
      qualityNotes: cleanText(params.qualityNotes, 200),
      photoDataUrl: sanitizePhotoDataUrl(params.photoDataUrl),
      status: 'open',
      createdAtIso: new Date().toISOString(),
      isDemo: params.isDemo,
    },
  };
}

export function createBuyerOffer(params: {
  listing: MarketplaceListing;
  buyerId: string;
  buyerName: string;
  buyerType: 'FPO' | 'Wholesale' | 'Processor';
  buyerVerified: boolean;
  offerPricePerQtl: number;
  note: string;
  isDemo: boolean;
}): { ok: true; offer: MarketplaceOffer } | { ok: false; error: string } {
  if (params.listing.status !== 'open' && params.listing.status !== 'countered') {
    return { ok: false, error: 'Offers can only be placed on open or countered listings.' };
  }
  const price = Number(params.offerPricePerQtl);
  if (!Number.isFinite(price) || price <= 0) {
    return { ok: false, error: 'Offer price must be greater than ₹0/qtl.' };
  }
  const nowIso = new Date().toISOString();
  const cleanBuyer = cleanText(params.buyerName, 100) || 'Buyer';

  return {
    ok: true,
    offer: {
      id: `offer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      listingId: params.listing.id,
      buyerId: params.buyerId,
      buyerName: cleanBuyer,
      buyerNameHi: cleanBuyer,
      buyerType: params.buyerType,
      buyerVerified: Boolean(params.buyerVerified),
      offerPricePerQtl: Math.round(price),
      status: 'pending',
      note: cleanText(params.note, 200),
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      isDemo: params.isDemo,
    },
  };
}

export function applyCounterOffer(
  listings: MarketplaceListing[],
  offers: MarketplaceOffer[],
  offerId: string,
  counterPricePerQtl: number
):
  | { ok: true; listings: MarketplaceListing[]; offers: MarketplaceOffer[] }
  | { ok: false; error: string } {
  const price = Number(counterPricePerQtl);
  if (!Number.isFinite(price) || price <= 0) {
    return { ok: false, error: 'Counter price must be greater than ₹0/qtl.' };
  }
  const target = offers.find((o) => o.id === offerId);
  if (!target) {
    return { ok: false, error: 'Offer not found.' };
  }

  const nowIso = new Date().toISOString();
  const nextOffers = offers.map((o) =>
    o.id === offerId
      ? {
          ...o,
          counterPricePerQtl: Math.round(price),
          status: 'countered' as const,
          updatedAtIso: nowIso,
        }
      : o
  );
  const nextListings = listings.map((l) =>
    l.id === target.listingId ? { ...l, status: 'countered' as const } : l
  );

  return { ok: true, listings: nextListings, offers: nextOffers };
}

export function acceptOfferAndGenerateReceipt(params: {
  listings: MarketplaceListing[];
  offers: MarketplaceOffer[];
  offerId: string;
}):
  | {
      ok: true;
      listings: MarketplaceListing[];
      offers: MarketplaceOffer[];
      receipt: DealReceipt;
    }
  | { ok: false; error: string } {
  const offer = params.offers.find((o) => o.id === params.offerId);
  if (!offer) return { ok: false, error: 'Offer not found.' };

  const listing = params.listings.find((l) => l.id === offer.listingId);
  if (!listing) return { ok: false, error: 'Listing not found.' };

  if (listing.status === 'completed' || listing.status === 'accepted') {
    return { ok: false, error: 'A deal has already been accepted for this listing.' };
  }

  const finalPrice = offer.counterPricePerQtl ?? offer.offerPricePerQtl;
  const totalAmountInr = Math.round(finalPrice * listing.quantityQuintals);
  const nowIso = new Date().toISOString();
  const codeSuffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  const receiptCode = `KS-${nowIso.slice(0, 10).replace(/-/g, '')}-${codeSuffix}`;

  const nextOffers = params.offers.map((o) => {
    if (o.id === offer.id) {
      return { ...o, status: 'accepted' as const, updatedAtIso: nowIso };
    }
    if (o.listingId === listing.id && (o.status === 'pending' || o.status === 'countered')) {
      return { ...o, status: 'rejected' as const, updatedAtIso: nowIso };
    }
    return o;
  });

  const nextListings = params.listings.map((l) =>
    l.id === listing.id ? { ...l, status: 'completed' as const } : l
  );

  const receipt: DealReceipt = {
    id: `deal-${Date.now()}-${codeSuffix}`,
    receiptCode,
    listingId: listing.id,
    offerId: offer.id,
    farmerName: listing.farmerName,
    buyerName: offer.buyerName,
    buyerVerified: offer.buyerVerified,
    cropName: listing.cropName,
    grade: listing.grade,
    quantityQuintals: listing.quantityQuintals,
    finalPricePerQtl: finalPrice,
    totalAmountInr,
    district: listing.district,
    createdAtIso: nowIso,
    isDemo: listing.isDemo || offer.isDemo,
  };

  return { ok: true, listings: nextListings, offers: nextOffers, receipt };
}

export function formatDealReceiptText(receipt: DealReceipt): string {
  return [
    '====================================================',
    '        KISANSETU DIGITAL DEAL RECEIPT',
    receipt.isDemo ? '           [DEMO TRANSACTION RECORD]' : '         [VERIFIED PLATFORM RECORD]',
    '====================================================',
    `Receipt Code   : ${receipt.receiptCode}`,
    `Date           : ${new Date(receipt.createdAtIso).toLocaleString('en-IN')}`,
    `District       : ${receipt.district}`,
    '----------------------------------------------------',
    `Farmer         : ${receipt.farmerName}`,
    `Buyer / FPO    : ${receipt.buyerName} (${receipt.buyerVerified ? 'Verified KYC' : 'Unverified KYC'})`,
    '----------------------------------------------------',
    `Crop           : ${receipt.cropName}`,
    `Manual Grade   : Grade ${receipt.grade} (Farmer-declared)`,
    `Quantity       : ${receipt.quantityQuintals} quintals`,
    `Agreed Rate    : INR ${receipt.finalPricePerQtl}/qtl`,
    `Total Value    : INR ${receipt.totalAmountInr.toLocaleString('en-IN')}`,
    '====================================================',
    'KisanSetu — From Harvest to Highest Value.',
  ].join('\n');
}
