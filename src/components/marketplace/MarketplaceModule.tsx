'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Download,
  FileText,
  ImagePlus,
  Plus,
  Receipt,
  Trash2,
} from 'lucide-react';
import { useAppContext } from '@/context/AppContext';
import { DISTRICT_NAMES } from '@/lib/weather/districts';
import { CROP_PROFILES } from '@/lib/weather/spoilageModel';
import { getSuggestedLocalOffer } from '@/lib/mandi/mandiData';
import {
  DEMO_INITIAL_LISTINGS,
  DEMO_INITIAL_OFFERS,
  GRADE_INFO,
  type DealReceipt,
  type MarketplaceListing,
  type MarketplaceOffer,
} from '@/lib/marketplace/marketplaceData';
import {
  acceptOfferAndGenerateReceipt,
  applyCounterOffer,
  createBuyerOffer,
  createHarvestListing,
  formatDealReceiptText,
} from '@/lib/marketplace/marketplaceEngine';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { AccountIcon, CheckCircleSvg, MarketIcon } from '@/components/ui/Icons';
import { EmptyState } from '@/components/ui/StateFeedback';
import type { CropGrade } from '@/types/kisansetu';

const MARKET_STORAGE_KEY = 'kisansetu_demo_marketplace_v1';

function cropLabel(cropName: string, isHi: boolean): string {
  const match = Object.values(CROP_PROFILES).find(
    (c) => c.id.toLowerCase() === cropName.toLowerCase()
  );
  return match ? (isHi ? match.labelHi : match.labelEn) : cropName;
}

function lotStatusLabel(status: string, isHi: boolean): string {
  if (!isHi) return status;
  if (status === 'open') return 'खुला';
  if (status === 'countered') return 'काउंटर';
  if (status === 'accepted') return 'स्वीकृत';
  if (status === 'completed') return 'पूर्ण';
  return 'रद्द';
}

function offerStatusLabel(status: string, isHi: boolean): string {
  if (!isHi) return status;
  if (status === 'pending') return 'लंबित';
  if (status === 'countered') return 'काउंटर';
  if (status === 'accepted') return 'स्वीकृत';
  return 'अस्वीकृत';
}

function buyerTypeLabel(buyerType: string, isHi: boolean): string {
  if (!isHi) return buyerType;
  if (buyerType === 'Wholesale') return 'थोक व्यापारी';
  if (buyerType === 'Processor') return 'प्रोसेसर';
  return buyerType;
}

interface StoredMarketState {
  listings: MarketplaceListing[];
  offers: MarketplaceOffer[];
  receipts: DealReceipt[];
}

function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function MarketplaceModule() {
  const { language, authMode, profile, enterDemoMode, switchDemoRole, pushToast } =
    useAppContext();
  const isHi = language === 'hi';

  // Listing Form State
  const [cropName, setCropName] = useState<string>(profile?.primaryCrop || 'Tomato');
  const [quantityQtl, setQuantityQtl] = useState<number>(20);
  const [expectedPrice, setExpectedPrice] = useState<number>(() =>
    getSuggestedLocalOffer(profile?.primaryCrop || 'Tomato') + 300
  );
  const [harvestDate, setHarvestDate] = useState<string>(todayIso());
  const [district, setDistrict] = useState<string>(profile?.district || 'Jaipur');
  const [locationDetail, setLocationDetail] = useState<string>(
    profile?.locationDetail || 'Chomu Block, Jaipur'
  );
  const [grade, setGrade] = useState<CropGrade>('A');
  const [qualityNotes, setQualityNotes] = useState<string>('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);

  // Marketplace State
  const [listings, setListings] = useState<MarketplaceListing[]>(DEMO_INITIAL_LISTINGS);
  const [offers, setOffers] = useState<MarketplaceOffer[]>(DEMO_INITIAL_OFFERS);
  const [receipts, setReceipts] = useState<DealReceipt[]>([]);

  // Counter-offer & Buyer bid inline states
  const [counterDrafts, setCounterDrafts] = useState<Record<string, number>>({});
  const [openCounterId, setOpenCounterId] = useState<string | null>(null);
  const [buyerBidPrice, setBuyerBidPrice] = useState<Record<string, number>>({});
  const [buyerBidNote, setBuyerBidNote] = useState<Record<string, string>>({});
  const [expandedReceiptId, setExpandedReceiptId] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.district) setDistrict(profile.district);
    if (profile?.locationDetail) setLocationDetail(profile.locationDetail);
    if (profile?.primaryCrop) setCropName(profile.primaryCrop);
  }, [profile?.district, profile?.locationDetail, profile?.primaryCrop]);

  // Support pre-filled params from Voice Assistant (?crop=...&qty=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const qCrop = params.get('crop');
    const qQty = params.get('qty');
    if (qCrop && Object.keys(CROP_PROFILES).some((k) => k.toLowerCase() === qCrop.toLowerCase())) {
      const matched = Object.keys(CROP_PROFILES).find(
        (k) => k.toLowerCase() === qCrop.toLowerCase()
      );
      if (matched) setCropName(matched);
    }
    if (qQty && Number(qQty) > 0) {
      setQuantityQtl(Number(qQty));
    }
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(MARKET_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredMarketState;
        if (Array.isArray(parsed.listings)) setListings(parsed.listings);
        if (Array.isArray(parsed.offers)) setOffers(parsed.offers);
        if (Array.isArray(parsed.receipts)) setReceipts(parsed.receipts);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const persistMarket = (
    nextListings: MarketplaceListing[],
    nextOffers: MarketplaceOffer[],
    nextReceipts: DealReceipt[]
  ) => {
    setListings(nextListings);
    setOffers(nextOffers);
    setReceipts(nextReceipts);
    try {
      window.localStorage.setItem(
        MARKET_STORAGE_KEY,
        JSON.stringify({
          listings: nextListings,
          offers: nextOffers,
          receipts: nextReceipts,
        } satisfies StoredMarketState)
      );
    } catch {
      // Ignore storage quota errors
    }
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      setFormError(
        isHi
          ? 'कृपया केवल JPG, PNG या WebP इमेज फ़ाइल चुनें।'
          : 'Please upload a valid JPG, PNG, or WebP image file.'
      );
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setFormError(isHi ? 'फोटो का आकार 2 MB से कम रखें।' : 'Photo must be smaller than 2 MB.');
      return;
    }
    setFormError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateListing = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!profile) enterDemoMode('farmer');

    const result = createHarvestListing({
      farmerId: profile?.id ?? 'demo-farmer-001',
      farmerName: profile?.fullName ?? 'Ramesh Choudhary',
      cropName,
      quantityQuintals: quantityQtl,
      expectedPricePerQtl: expectedPrice,
      harvestDate,
      district,
      locationDetail,
      grade,
      qualityNotes,
      photoDataUrl,
      isDemo: authMode !== 'supabase',
    });

    if (!result.ok) {
      setFormError(result.error);
      return;
    }

    persistMarket([result.listing, ...listings], offers, receipts);
    setQualityNotes('');
    setPhotoDataUrl(undefined);

    pushToast({
      type: 'success',
      title: isHi ? 'फसल लॉट लिस्ट हो गया' : 'Harvest Lot Listed',
      description: isHi
        ? `${result.listing.cropName} · ${result.listing.quantityQuintals} क्विंटल (ग्रेड ${result.listing.grade})`
        : `${result.listing.cropName} · ${result.listing.quantityQuintals} qtl (Grade ${result.listing.grade})`,
    });
  };

  const handleCounterOffer = (offerId: string) => {
    const price = counterDrafts[offerId];
    const res = applyCounterOffer(listings, offers, offerId, price);
    if (!res.ok) {
      pushToast({ type: 'warning', title: res.error });
      return;
    }
    persistMarket(res.listings, res.offers, receipts);
    setOpenCounterId(null);
    pushToast({
      type: 'info',
      title: isHi ? 'काउंटर ऑफर भेजा गया' : 'Counter Offer Sent',
      description: `₹${price}/${isHi ? 'क्विंटल' : 'qtl'}`,
    });
  };

  const handleAcceptOffer = (offerId: string) => {
    const res = acceptOfferAndGenerateReceipt({ listings, offers, offerId });
    if (!res.ok) {
      pushToast({ type: 'error', title: res.error });
      return;
    }
    persistMarket(res.listings, res.offers, [res.receipt, ...receipts]);
    setExpandedReceiptId(res.receipt.id);
    pushToast({
      type: 'success',
      title: isHi ? 'सौदा पक्का! डिजिटल रसीद तैयार' : 'Deal Accepted! Digital Receipt Ready',
      description: res.receipt.receiptCode,
    });
  };

  const handlePlaceBuyerOffer = (listing: MarketplaceListing) => {
    const price = buyerBidPrice[listing.id] ?? listing.expectedPricePerQtl;
    const note = buyerBidNote[listing.id] ?? '';
    const res = createBuyerOffer({
      listing,
      buyerId: profile?.id ?? 'demo-buyer-001',
      buyerName: profile?.fullName ?? 'FreshBasket FPO',
      buyerType: 'FPO',
      buyerVerified: Boolean(profile?.buyerVerified),
      offerPricePerQtl: price,
      note,
      isDemo: authMode !== 'supabase',
    });

    if (!res.ok) {
      pushToast({ type: 'warning', title: res.error });
      return;
    }

    persistMarket(listings, [res.offer, ...offers], receipts);
    setBuyerBidNote((prev) => ({ ...prev, [listing.id]: '' }));
    pushToast({
      type: 'success',
      title: isHi ? 'खरीदार ऑफर सबमिट हुआ' : 'Buyer Offer Submitted',
      description: `₹${res.offer.offerPricePerQtl}/${isHi ? 'क्विंटल' : 'qtl'}`,
    });
  };

  const handleDownloadReceipt = (receipt: DealReceipt) => {
    const content = formatDealReceiptText(receipt);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${receipt.receiptCode}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const isBuyerView = profile?.role === 'buyer';

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{isHi ? 'डैशबोर्ड पर लौटें' : 'Back to Dashboard'}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="demo">DEMO</Badge>
          {authMode !== 'supabase' ? (
            <Button
              size="sm"
              variant={isBuyerView ? 'primary' : 'outline'}
              onClick={() => {
                if (authMode === 'guest') {
                  enterDemoMode('buyer');
                } else {
                  switchDemoRole(isBuyerView ? 'farmer' : 'buyer');
                }
              }}
            >
              <MarketIcon active={isBuyerView} className="h-3.5 w-3.5" />
              <span>
                {isBuyerView
                  ? isHi
                    ? 'किसान दृश्य पर लौटें'
                    : 'Switch to Farmer View'
                  : isHi
                    ? 'खरीदार दृश्य (बोली लगाएं)'
                    : 'Buyer / FPO View'}
              </span>
            </Button>
          ) : null}
        </div>
      </div>

      {/* 30-Second Harvest Lot Listing + Manual Grade A/B/C (Farmer View) */}
      {!isBuyerView ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MarketIcon active className="h-5 w-5 text-green-700" />
              <span>
                {isHi
                  ? '30-सेकंड फसल लॉट लिस्टिंग व मैन्युअल ग्रेडिंग'
                  : '30-Second Harvest Lot Listing & Manual Grading'}
              </span>
            </CardTitle>
            <CardDescription>
              {isHi
                ? 'सीधे खरीदारों और FPO से बोली प्राप्त करें। गुणवत्ता ग्रेड (A/B/C) किसान द्वारा मैन्युअल चुनी जाती है।'
                : 'Publish your harvest lot to buyers & FPOs. Grading (A/B/C) is manually declared (no automatic AI image recognition).'}
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleCreateListing} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label htmlFor="mp-crop" className="block text-xs font-semibold text-slate-700">
                    {isHi ? 'फसल' : 'Crop Name'}
                  </label>
                  <select
                    id="mp-crop"
                    value={cropName}
                    onChange={(e) => setCropName(e.target.value)}
                    className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                  >
                    {Object.values(CROP_PROFILES).map((c) => (
                      <option key={c.id} value={c.id}>
                        {isHi ? c.labelHi : c.labelEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="mp-qty" className="block text-xs font-semibold text-slate-700">
                    {isHi ? 'मात्रा (क्विंटल)' : 'Quantity (Quintals)'}
                  </label>
                  <input
                    id="mp-qty"
                    type="number"
                    min={1}
                    max={50000}
                    required
                    value={quantityQtl}
                    onChange={(e) => setQuantityQtl(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label htmlFor="mp-price" className="block text-xs font-semibold text-slate-700">
                    {isHi ? 'अपेक्षित भाव (₹/क्विंटल)' : 'Expected Price (₹/qtl)'}
                  </label>
                  <input
                    id="mp-price"
                    type="number"
                    min={1}
                    required
                    value={expectedPrice}
                    onChange={(e) => setExpectedPrice(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label htmlFor="mp-date" className="block text-xs font-semibold text-slate-700">
                    {isHi ? 'कटाई तारीख' : 'Harvest Date'}
                  </label>
                  <input
                    id="mp-date"
                    type="date"
                    required
                    value={harvestDate}
                    onChange={(e) => setHarvestDate(e.target.value)}
                    className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="mp-district" className="block text-xs font-semibold text-slate-700">
                    {isHi ? 'ज़िला' : 'District'}
                  </label>
                  <select
                    id="mp-district"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                  >
                    {DISTRICT_NAMES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="mp-location" className="block text-xs font-semibold text-slate-700">
                    {isHi ? 'गाँव / स्थान' : 'Village / Location'}
                  </label>
                  <input
                    id="mp-location"
                    type="text"
                    required
                    value={locationDetail}
                    onChange={(e) => setLocationDetail(e.target.value)}
                    className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                  />
                </div>
              </div>

              {/* Manual Quality Grading (Module 7) */}
              <div className="border-t border-slate-100 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-800">
                    {isHi
                      ? 'मैन्युअल गुणवत्ता ग्रेड चुनें (Grade A / B / C)'
                      : 'Manual Harvest Quality Grade (No AI Auto-Grading)'}
                  </p>
                  <Badge variant="neutral">
                    {isHi ? 'मैन्युअल ग्रेडिंग' : 'Manual Self-Grading'}
                  </Badge>
                </div>

                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  {(['A', 'B', 'C'] as CropGrade[]).map((g) => {
                    const isActive = grade === g;
                    const info = GRADE_INFO[g];
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGrade(g)}
                        className={`flex items-start gap-2 rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                          isActive
                            ? 'border-green-700 bg-green-700 text-white'
                            : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                        }`}
                      >
                        <CheckCircleSvg active={isActive} className="mt-0.5 h-4 w-4 shrink-0" />
                        <div>
                          <p className="text-xs font-bold">
                            {isHi ? info.labelHi : info.labelEn}
                          </p>
                          <p
                            className={`mt-0.5 text-[11px] ${
                              isActive ? 'text-emerald-100' : 'text-slate-600'
                            }`}
                          >
                            {isHi ? info.descHi : info.descEn}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Photo Upload + Quality Notes */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="mp-notes" className="block text-xs font-semibold text-slate-700">
                    {isHi ? 'गुणवत्ता विवरण (वैकल्पिक)' : 'Quality Notes (Optional)'}
                  </label>
                  <input
                    id="mp-notes"
                    type="text"
                    value={qualityNotes}
                    onChange={(e) => setQualityNotes(e.target.value)}
                    placeholder={
                      isHi ? 'जैसे: सुबह की ताज़ा कटाई, क्रेट पैक' : 'e.g. Fresh harvest, crate packed'
                    }
                    className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label htmlFor="mp-photo" className="block text-xs font-semibold text-slate-700">
                    {isHi ? 'फसल की फोटो अपलोड करें (वैकल्पिक)' : 'Upload Crop Photo (Optional)'}
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <label
                      htmlFor="mp-photo"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                    >
                      <ImagePlus className="h-4 w-4 text-green-700" aria-hidden="true" />
                      <span>{isHi ? 'फोटो चुनें' : 'Choose Image'}</span>
                    </label>
                    <input
                      id="mp-photo"
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoSelect}
                      className="sr-only"
                    />
                    {photoDataUrl ? (
                      <div className="flex items-center gap-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photoDataUrl}
                          alt="Crop preview"
                          className="h-9 w-9 rounded border border-slate-200 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setPhotoDataUrl(undefined)}
                          aria-label="Remove photo"
                          className="rounded p-1 text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>

              {formError ? (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {formError}
                </p>
              ) : null}

              <Button type="submit" variant="primary">
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{isHi ? 'फसल लॉट प्रकाशित करें' : 'Publish Harvest Lot'}</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Harvest Listings & Incoming Buyer/FPO Offers */}
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>
              {isBuyerView
                ? isHi
                  ? 'खरीदार बोली बोर्ड (उपलब्ध किसान लॉट)'
                  : 'Buyer Bidding Board (Available Farmer Lots)'
                : isHi
                  ? 'मेरी फसल लिस्टिंग व खरीदार ऑफर'
                  : 'Harvest Lots & Buyer / FPO Offers'}
            </CardTitle>
            <CardDescription>
              {isHi
                ? 'खरीदार KYC स्थिति स्पष्ट दिखाई जाती है। ऑफर स्वीकार करते ही डिजिटल रसीद बनती है।'
                : 'Buyer KYC verification is honestly indicated. Accepting an offer generates a digital deal receipt.'}
            </CardDescription>
          </div>
          <Badge variant="neutral">
            {listings.length} {isHi ? 'लॉट' : 'Lots'}
          </Badge>
        </CardHeader>

        <CardContent className="space-y-3.5">
          {listings.length === 0 ? (
            <EmptyState
              title={isHi ? 'कोई फसल लॉट उपलब्ध नहीं है' : 'No harvest listings yet'}
              description={
                isHi
                  ? 'ऊपर दिए फॉर्म से अपना पहला फसल लॉट जोड़ें।'
                  : 'Publish your first harvest lot above to receive buyer offers.'
              }
            />
          ) : (
            listings.map((lot) => {
              const lotOffers = offers.filter((o) => o.listingId === lot.id);
              const isClosed = lot.status === 'completed' || lot.status === 'accepted';

              return (
                <div
                  key={lot.id}
                  className="space-y-3 rounded-lg border border-slate-200 bg-white p-3.5"
                >
                  <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-start">
                    <div className="flex items-start gap-3">
                      {lot.photoDataUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={lot.photoDataUrl}
                          alt={`${lot.cropName} lot`}
                          className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 object-cover"
                        />
                      ) : null}
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
                            {cropLabel(lot.cropName, isHi)} · {lot.quantityQuintals}{' '}
                            {isHi ? 'क्विंटल' : 'qtl'}
                          </h3>
                          <Badge variant="info">
                            {isHi ? `ग्रेड ${lot.grade}` : `Grade ${lot.grade}`}
                          </Badge>
                          <Badge variant={isClosed ? 'success' : 'warning'}>
                            {lotStatusLabel(lot.status, isHi)}
                          </Badge>
                          {lot.isDemo ? <Badge variant="demo">DEMO</Badge> : null}
                        </div>
                        <p className="text-xs text-slate-600">
                          {lot.farmerName} · {lot.locationDetail} ({lot.district}) ·{' '}
                          {isHi ? 'अपेक्षित:' : 'Ask:'} ₹{lot.expectedPricePerQtl}/
                          {isHi ? 'क्विंटल' : 'qtl'}
                        </p>
                        {lot.qualityNotes ? (
                          <p className="text-[11px] text-slate-500">
                            {isHi ? lot.qualityNotesHi ?? lot.qualityNotes : lot.qualityNotes}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {/* Buyer Place Bid Form (Buyer View on Open Lots) */}
                  {isBuyerView && !isClosed ? (
                    <div className="flex flex-wrap items-end gap-2 border-t border-slate-100 pt-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700">
                          {isHi ? 'आपकी बोली (₹/क्विंटल)' : 'Your Bid (₹/qtl)'}
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={buyerBidPrice[lot.id] ?? lot.expectedPricePerQtl}
                          onChange={(e) =>
                            setBuyerBidPrice((prev) => ({
                              ...prev,
                              [lot.id]: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="mt-0.5 min-h-[36px] w-32 rounded-lg border border-slate-300 px-2.5 text-sm"
                        />
                      </div>
                      <div className="min-w-[180px] flex-1">
                        <label className="block text-[11px] font-semibold text-slate-700">
                          {isHi ? 'संदेश / पिकअप नोट' : 'Pickup / Payment Note'}
                        </label>
                        <input
                          type="text"
                          value={buyerBidNote[lot.id] ?? ''}
                          onChange={(e) =>
                            setBuyerBidNote((prev) => ({ ...prev, [lot.id]: e.target.value }))
                          }
                          placeholder={isHi ? 'जैसे: कल सुबह पिकअप' : 'e.g. Pickup tomorrow'}
                          className="mt-0.5 min-h-[36px] w-full rounded-lg border border-slate-300 px-2.5 text-sm"
                        />
                      </div>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handlePlaceBuyerOffer(lot)}
                      >
                        <AccountIcon active className="h-3.5 w-3.5" />
                        <span>{isHi ? 'ऑफर भेजें' : 'Submit Offer'}</span>
                      </Button>
                    </div>
                  ) : null}

                  {/* Offers List for this Lot */}
                  <div className="space-y-2 border-t border-slate-100 pt-2.5">
                    {lotOffers.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        {isHi ? 'अभी कोई खरीदार ऑफर नहीं आया है।' : 'No buyer offers received yet.'}
                      </p>
                    ) : (
                      lotOffers.map((offer) => {
                        const effectivePrice = offer.counterPricePerQtl ?? offer.offerPricePerQtl;
                        const canAct =
                          !isBuyerView &&
                          !isClosed &&
                          (offer.status === 'pending' || offer.status === 'countered');

                        return (
                          <div
                            key={offer.id}
                            className="flex flex-col justify-between gap-2 border-l-2 border-emerald-500 pl-3 sm:flex-row sm:items-center"
                          >
                            <div className="space-y-0.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs font-bold text-slate-900 sm:text-sm">
                                  {isHi ? offer.buyerNameHi : offer.buyerName}
                                </span>
                                <Badge variant="neutral">{buyerTypeLabel(offer.buyerType, isHi)}</Badge>
                                <Badge variant={offer.buyerVerified ? 'success' : 'neutral'}>
                                  {offer.buyerVerified
                                    ? isHi
                                      ? 'सत्यापित KYC'
                                      : 'Verified KYC'
                                    : isHi
                                      ? 'असत्यापित KYC'
                                      : 'Unverified KYC'}
                                </Badge>
                                <Badge
                                  variant={
                                    offer.status === 'accepted'
                                      ? 'success'
                                      : offer.status === 'rejected'
                                        ? 'danger'
                                        : 'warning'
                                  }
                                >
                                  {offerStatusLabel(offer.status, isHi)}
                                </Badge>
                              </div>

                              <p className="text-xs font-semibold text-green-800">
                                {isHi ? 'बोली:' : 'Offer:'} ₹{offer.offerPricePerQtl}/
                                {isHi ? 'क्विंटल' : 'qtl'}
                                {offer.counterPricePerQtl
                                  ? ` · ${isHi ? 'काउंटर:' : 'Counter:'} ₹${offer.counterPricePerQtl}/${
                                      isHi ? 'क्विंटल' : 'qtl'
                                    }`
                                  : ''}{' '}
                                · {isHi ? 'कुल:' : 'Total:'} ₹
                                {(effectivePrice * lot.quantityQuintals).toLocaleString('en-IN')}
                              </p>
                              {offer.note ? (
                                <p className="text-[11px] text-slate-600">
                                  {isHi ? offer.noteHi ?? offer.note : offer.note}
                                </p>
                              ) : null}
                            </div>

                            {canAct ? (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {openCounterId === offer.id ? (
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      type="number"
                                      min={1}
                                      value={counterDrafts[offer.id] ?? offer.offerPricePerQtl + 50}
                                      onChange={(e) =>
                                        setCounterDrafts((prev) => ({
                                          ...prev,
                                          [offer.id]: Math.max(0, Number(e.target.value) || 0),
                                        }))
                                      }
                                      aria-label="Counter price per quintal"
                                      className="min-h-[34px] w-24 rounded-lg border border-slate-300 px-2 text-xs"
                                    />
                                    <Button
                                      size="sm"
                                      variant="secondary"
                                      onClick={() => handleCounterOffer(offer.id)}
                                    >
                                      {isHi ? 'भेजें' : 'Send'}
                                    </Button>
                                  </div>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setCounterDrafts((prev) => ({
                                        ...prev,
                                        [offer.id]: offer.offerPricePerQtl + 50,
                                      }));
                                      setOpenCounterId(offer.id);
                                    }}
                                  >
                                    {isHi ? 'काउंटर ऑफर' : 'Counter Offer'}
                                  </Button>
                                )}

                                <Button
                                  size="sm"
                                  variant="primary"
                                  onClick={() => handleAcceptOffer(offer.id)}
                                >
                                  <CheckCircleSvg active className="h-3.5 w-3.5" />
                                  <span>{isHi ? 'स्वीकार करें' : 'Accept Offer'}</span>
                                </Button>
                              </div>
                            ) : null}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      {/* Transaction History & Downloadable Digital Deal Receipts */}
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Receipt className="h-4.5 w-4.5 text-green-700" aria-hidden="true" />
            <CardTitle>
              {isHi
                ? 'लेन-देन इतिहास व डिजिटल रसीद'
                : 'Transaction History & Digital Deal Receipts'}
            </CardTitle>
          </div>
          <Badge variant="neutral">
            {receipts.length} {isHi ? 'सौदे' : 'Deals'}
          </Badge>
        </CardHeader>

        <CardContent>
          {receipts.length === 0 ? (
            <EmptyState
              title={isHi ? 'अभी कोई पक्का सौदा नहीं हुआ है' : 'No completed deals yet'}
              description={
                isHi
                  ? 'किसी खरीदार ऑफर पर "स्वीकार करें" दबाते ही डाउनलोड करने योग्य डिजिटल रसीद यहाँ दिखेगी।'
                  : 'Accept any buyer offer above to generate a downloadable digital deal receipt.'
              }
            />
          ) : (
            <div className="space-y-3">
              {receipts.map((rec) => {
                const isExpanded = expandedReceiptId === rec.id;
                return (
                  <div
                    key={rec.id}
                    className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50/30 p-3"
                  >
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-extrabold text-slate-900">
                            {rec.receiptCode}
                          </span>
                          <Badge variant="success">{isHi ? 'पूर्ण' : 'Accepted'}</Badge>
                          {rec.isDemo ? <Badge variant="demo">DEMO</Badge> : null}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-700">
                          {rec.cropName} ({isHi ? 'ग्रेड' : 'Grade'} {rec.grade}) ·{' '}
                          {rec.quantityQuintals} {isHi ? 'क्विंटल' : 'qtl'} @ ₹
                          {rec.finalPricePerQtl}/{isHi ? 'क्विंटल' : 'qtl'} ={' '}
                          <strong className="text-green-800">
                            ₹{rec.totalAmountInr.toLocaleString('en-IN')}
                          </strong>
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant={isExpanded ? 'primary' : 'outline'}
                          onClick={() =>
                            setExpandedReceiptId(isExpanded ? null : rec.id)
                          }
                        >
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isHi ? 'रसीद देखें' : 'View Receipt'}</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => handleDownloadReceipt(rec)}
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isHi ? 'डाउनलोड रसीद' : 'Download Receipt'}</span>
                        </Button>
                      </div>
                    </div>

                    {isExpanded ? (
                      <pre className="overflow-x-auto rounded border border-slate-200 bg-white p-2.5 text-[11px] leading-relaxed text-slate-800">
                        {formatDealReceiptText(rec)}
                      </pre>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
