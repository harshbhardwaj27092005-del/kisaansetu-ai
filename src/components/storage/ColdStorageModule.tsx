'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Lock, MapPin, Phone, ShieldCheck, XCircle } from 'lucide-react';
import { useAppContext } from '@/context/AppContext';
import { DISTRICT_NAMES } from '@/lib/weather/districts';
import { CROP_PROFILES } from '@/lib/weather/spoilageModel';
import {
  DEMO_COLD_STORAGES,
  type ColdStorageFacility,
  type StorageBookingRecord,
} from '@/lib/storage/storageData';
import {
  buildNewBookingRequest,
  canViewOwnerContact,
  matchColdStorages,
  transitionBookingStatus,
} from '@/lib/storage/storageEngine';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { CheckCircleSvg, StorageIcon } from '@/components/ui/Icons';
import { EmptyState } from '@/components/ui/StateFeedback';

const BOOKINGS_STORAGE_KEY = 'kisansetu_demo_storage_bookings';
const QUICK_DAYS = [7, 14, 30];

export function ColdStorageModule() {
  const { language, authMode, profile, enterDemoMode, switchDemoRole, pushToast } =
    useAppContext();
  const isHi = language === 'hi';

  const [district, setDistrict] = useState<string>(profile?.district || 'Jaipur');
  const [crop, setCrop] = useState<string>(profile?.primaryCrop || 'Tomato');
  const [quantityQtl, setQuantityQtl] = useState<number>(20);
  const [durationDays, setDurationDays] = useState<number>(14);
  const [facilities] = useState<ColdStorageFacility[]>(DEMO_COLD_STORAGES);
  const [bookings, setBookings] = useState<StorageBookingRecord[]>([]);

  useEffect(() => {
    if (profile?.district) setDistrict(profile.district);
    if (profile?.primaryCrop) setCrop(profile.primaryCrop);
  }, [profile?.district, profile?.primaryCrop]);

  // Load persisted bookings (localStorage for Demo/Guest, Supabase when live)
  useEffect(() => {
    let active = true;

    async function loadBookings() {
      if (authMode === 'supabase' && profile) {
        try {
          const client = createSupabaseBrowserClient();
          if (client) {
            const { data } = await client
              .from('storage_bookings')
              .select('id, storage_id, farmer_id, crop_name, quantity_quintals, duration_days, estimated_total_cost, status, created_at, updated_at')
              .order('created_at', { ascending: false });

            if (active && Array.isArray(data) && data.length > 0) {
              setBookings(
                data.map((r) => {
                  const fac = facilities.find((f) => f.id === r.storage_id);
                  return {
                    id: String(r.id),
                    storageId: String(r.storage_id),
                    storageNameEn: fac?.nameEn ?? 'Cold Storage Facility',
                    storageNameHi: fac?.nameHi ?? 'कोल्ड स्टोरेज सुविधा',
                    district: fac?.district ?? district,
                    farmerId: String(r.farmer_id),
                    farmerName: profile.fullName,
                    cropName: String(r.crop_name),
                    quantityQuintals: Number(r.quantity_quintals),
                    durationDays: Number(r.duration_days),
                    estimatedTotalCostInr: Number(r.estimated_total_cost),
                    status: r.status as StorageBookingRecord['status'],
                    createdAtIso: String(r.created_at),
                    updatedAtIso: String(r.updated_at),
                    isDemo: false,
                  };
                })
              );
              return;
            }
          }
        } catch {
          // Fall back to local storage safely
        }
      }

      try {
        const raw = window.localStorage.getItem(BOOKINGS_STORAGE_KEY);
        if (raw && active) {
          const parsed = JSON.parse(raw) as StorageBookingRecord[];
          if (Array.isArray(parsed)) setBookings(parsed);
        }
      } catch {
        // Ignore storage errors
      }
    }

    void loadBookings();
    return () => {
      active = false;
    };
  }, [authMode, profile, facilities, district]);

  const persistDemoBookings = (next: StorageBookingRecord[]) => {
    setBookings(next);
    try {
      window.localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const matches = useMemo(
    () =>
      matchColdStorages(facilities, {
        district,
        crop,
        quantityQuintals: quantityQtl,
        durationDays,
      }),
    [facilities, district, crop, quantityQtl, durationDays]
  );

  const handleRequestBooking = (facility: ColdStorageFacility) => {
    if (quantityQtl <= 0 || durationDays <= 0) {
      pushToast({
        type: 'warning',
        title: isHi ? 'सही मात्रा व दिन चुनें' : 'Enter valid quantity & days',
      });
      return;
    }

    const activeProfile =
      profile ??
      (() => {
        enterDemoMode('farmer');
        return null;
      })();

    const record = buildNewBookingRequest({
      facility,
      farmerId: activeProfile?.id ?? 'demo-farmer-001',
      farmerName: activeProfile?.fullName ?? 'Ramesh Choudhary',
      cropName: crop,
      quantityQuintals: quantityQtl,
      durationDays,
      isDemo: authMode !== 'supabase',
    });

    persistDemoBookings([record, ...bookings]);

    pushToast({
      type: 'info',
      title: isHi
        ? 'बुकिंग अनुरोध भेजा गया (प्रदाता पुष्टि लंबित)'
        : 'Reservation Requested (Pending Confirmation)',
      description: isHi
        ? `${facility.nameHi} की पुष्टि के बाद ही बुकिंग पक्की होगी और संपर्क दिखेगा।`
        : `Awaiting confirmation from ${facility.nameEn}. Contact unlocks after confirmation.`,
    });
  };

  const handleProviderDecision = (
    bookingId: string,
    decision: 'confirmed' | 'rejected'
  ) => {
    const actorRole = profile?.role ?? 'farmer';
    const target = bookings.find((b) => b.id === bookingId);
    if (!target) return;

    const result = transitionBookingStatus(target, actorRole, decision);
    if (!result.ok) {
      pushToast({
        type: 'error',
        title: isHi ? 'अनधिकृत कार्रवाई' : 'Unauthorized Action',
        description: result.error,
      });
      return;
    }

    const next = bookings.map((b) => (b.id === bookingId ? result.booking : b));
    persistDemoBookings(next);

    pushToast({
      type: decision === 'confirmed' ? 'success' : 'warning',
      title:
        decision === 'confirmed'
          ? isHi
            ? 'कोल्ड स्टोरेज बुकिंग पुष्ट हुई'
            : 'Reservation Confirmed by Provider'
          : isHi
            ? 'बुकिंग अनुरोध अस्वीकृत'
            : 'Reservation Rejected by Provider',
    });
  };

  const isStorageProvider = profile?.role === 'storage_owner';

  return (
    <div className="space-y-4">
      {/* Header Navigation */}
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
              variant={isStorageProvider ? 'primary' : 'outline'}
              onClick={() => {
                if (authMode === 'guest') {
                  enterDemoMode('storage_owner');
                } else {
                  switchDemoRole(isStorageProvider ? 'farmer' : 'storage_owner');
                }
              }}
            >
              <StorageIcon active={isStorageProvider} className="h-3.5 w-3.5" />
              <span>
                {isStorageProvider
                  ? isHi
                    ? 'किसान दृश्य पर लौटें'
                    : 'Switch to Farmer View'
                  : isHi
                    ? 'प्रदाता दृश्य (पुष्टि टेस्ट)'
                    : 'Storage Provider View'}
              </span>
            </Button>
          ) : null}
        </div>
      </div>

      {/* Search & Storage Cost Calculator */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <StorageIcon active className="h-5 w-5 text-green-700" />
            <span>
              {isHi
                ? 'कोल्ड स्टोरेज मैचर व बुकिंग अनुरोध'
                : 'Cold Storage Matcher & Reservation'}
            </span>
          </CardTitle>
          <CardDescription>
            {isHi
              ? 'क्षमता, दूरी, ₹/क्विंटल/दिन किराया देखें। प्रदाता की पुष्टि तक कोई बुकिंग पक्की नहीं मानी जाती।'
              : 'Compare nearby capacity, distance & ₹/quintal/day tariff. Bookings stay Pending until provider confirmation.'}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="s-district" className="block text-xs font-semibold text-slate-700">
                {isHi ? 'ज़िला' : 'District'}
              </label>
              <select
                id="s-district"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              >
                {DISTRICT_NAMES.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="s-crop" className="block text-xs font-semibold text-slate-700">
                {isHi ? 'फसल' : 'Crop'}
              </label>
              <select
                id="s-crop"
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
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
              <label htmlFor="s-qty" className="block text-xs font-semibold text-slate-700">
                {isHi ? 'मात्रा (क्विंटल)' : 'Quantity (Quintals)'}
              </label>
              <input
                id="s-qty"
                type="number"
                min={1}
                max={2000}
                value={quantityQtl}
                onChange={(e) => setQuantityQtl(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              />
            </div>
          </div>

          <div>
            <label htmlFor="s-days" className="block text-xs font-semibold text-slate-700">
              {isHi ? 'भंडारण अवधि (दिन)' : 'Storage Duration (Days)'}
            </label>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <input
                id="s-days"
                type="number"
                min={1}
                max={365}
                value={durationDays}
                onChange={(e) => setDurationDays(Math.max(0, Number(e.target.value) || 0))}
                className="min-h-[38px] w-24 rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              />
              {QUICK_DAYS.map((d) => {
                const isActive = durationDays === d;
                return (
                  <Button
                    key={d}
                    size="sm"
                    variant={isActive ? 'primary' : 'outline'}
                    onClick={() => setDurationDays(d)}
                  >
                    <CheckCircleSvg active={isActive} className="h-3.5 w-3.5" />
                    <span>
                      {d} {isHi ? 'दिन' : 'days'}
                    </span>
                  </Button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bookings & Provider Confirmation Queue */}
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>
              {isStorageProvider
                ? isHi
                  ? 'प्रदाता बुकिंग कतार (पुष्टि / अस्वीकृत करें)'
                  : 'Provider Confirmation Queue'
                : isHi
                  ? 'मेरे कोल्ड स्टोरेज अनुरोध'
                  : 'My Reservation Requests'}
            </CardTitle>
            <CardDescription>
              {isHi
                ? 'प्रदाता द्वारा Confirm करने के बाद ही मालिक का संपर्क नंबर दिखता है।'
                : 'Owner contact details stay hidden until the storage provider confirms the request.'}
            </CardDescription>
          </div>
          <Badge variant="neutral">
            {bookings.length} {isHi ? 'अनुरोध' : 'Requests'}
          </Badge>
        </CardHeader>

        <CardContent>
          {bookings.length === 0 ? (
            <EmptyState
              title={isHi ? 'अभी कोई बुकिंग अनुरोध नहीं है' : 'No reservation requests yet'}
              description={
                isHi
                  ? 'नीचे किसी नज़दीकी कोल्ड स्टोरेज पर "बुकिंग अनुरोध भेजें" क्लिक करें।'
                  : 'Select a nearby cold storage below and click "Request Reservation".'
              }
            />
          ) : (
            <div className="space-y-2.5">
              {bookings.map((bk) => {
                const fac = facilities.find((f) => f.id === bk.storageId);
                const contactVisible = canViewOwnerContact(profile?.role, bk.status);
                const statusBadge =
                  bk.status === 'confirmed'
                    ? { variant: 'success' as const, en: 'Confirmed', hi: 'पुष्ट (Confirmed)' }
                    : bk.status === 'rejected'
                      ? { variant: 'danger' as const, en: 'Rejected', hi: 'अस्वीकृत (Rejected)' }
                      : {
                          variant: 'warning' as const,
                          en: 'Pending Provider Confirmation',
                          hi: 'प्रदाता पुष्टि लंबित',
                        };

                return (
                  <div
                    key={bk.id}
                    className="flex flex-col justify-between gap-2.5 rounded-lg border border-slate-200 p-3 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-slate-900">
                          {isHi ? bk.storageNameHi : bk.storageNameEn}
                        </p>
                        <Badge variant={statusBadge.variant}>
                          {isHi ? statusBadge.hi : statusBadge.en}
                        </Badge>
                        {bk.isDemo ? <Badge variant="demo">DEMO</Badge> : null}
                      </div>

                      <p className="text-xs text-slate-600">
                        {bk.cropName} · {bk.quantityQuintals} {isHi ? 'क्विंटल' : 'qtl'} ·{' '}
                        {bk.durationDays} {isHi ? 'दिन' : 'days'} ·{' '}
                        {isHi ? 'अनुमानित किराया:' : 'Est. Cost:'} ₹
                        {bk.estimatedTotalCostInr.toLocaleString('en-IN')}
                      </p>

                      {contactVisible && fac ? (
                        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-800">
                          <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {isHi ? 'संपर्क:' : 'Authorized Contact:'} {fac.ownerContactName} ·{' '}
                            {fac.ownerContactPhone}
                          </span>
                        </p>
                      ) : (
                        <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                          <Lock className="h-3 w-3" aria-hidden="true" />
                          <span>
                            {isHi
                              ? 'प्रदाता पुष्टि के बाद संपर्क विवरण दिखेगा'
                              : 'Contact hidden until provider confirms'}
                          </span>
                        </p>
                      )}
                    </div>

                    {isStorageProvider && bk.status === 'pending_provider_confirmation' ? (
                      <div className="flex shrink-0 gap-2">
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => handleProviderDecision(bk.id, 'confirmed')}
                        >
                          <CheckCircleSvg active className="h-3.5 w-3.5" />
                          <span>{isHi ? 'पुष्टि करें' : 'Confirm'}</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => handleProviderDecision(bk.id, 'rejected')}
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isHi ? 'अस्वीकार' : 'Reject'}</span>
                        </Button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Nearby Cold Storage Facilities List */}
      {quantityQtl <= 0 || durationDays <= 0 ? (
        <EmptyState
          title={isHi ? 'मात्रा व दिन 0 से अधिक रखें' : 'Quantity and duration must exceed 0'}
          description={
            isHi
              ? 'कोल्ड स्टोरेज किराया और क्षमता मिलान देखने के लिए कम से कम 1 क्विंटल व 1 दिन दर्ज करें।'
              : 'Enter at least 1 quintal and 1 day to calculate storage cost and match facilities.'
          }
          actionLabel={isHi ? '20 क्विंटल / 14 दिन सेट करें' : 'Reset to 20 qtl / 14 days'}
          onAction={() => {
            setQuantityQtl(20);
            setDurationDays(14);
          }}
        />
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2">
          {matches.slice(0, 6).map((item) => {
            const { facility } = item;
            const confirmedForThisFacility = bookings.find(
              (b) => b.storageId === facility.id && b.status === 'confirmed'
            );
            const contactUnlocked = canViewOwnerContact(
              profile?.role,
              confirmedForThisFacility?.status
            );

            return (
              <Card
                key={facility.id}
                className={
                  facility.district.toLowerCase() === district.toLowerCase()
                    ? 'border-emerald-200'
                    : ''
                }
              >
                <CardHeader className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle>{isHi ? facility.nameHi : facility.nameEn}</CardTitle>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
                      <MapPin className="h-3.5 w-3.5 text-green-700" aria-hidden="true" />
                      <span>
                        {facility.district} · {item.distanceKm} {isHi ? 'किमी' : 'km'}
                      </span>
                    </p>
                  </div>
                  <Badge variant={facility.isDemo ? 'demo' : 'success'}>
                    {facility.isDemo ? 'DEMO' : 'Supabase'}
                  </Badge>
                </CardHeader>

                <CardContent className="space-y-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant={item.supportsCrop ? 'success' : 'warning'}>
                      {item.supportsCrop
                        ? isHi
                          ? `${CROP_PROFILES[crop]?.labelHi ?? crop} उपयुक्त`
                          : `${crop} Supported`
                        : isHi
                          ? 'अन्य फसल उपयुक्त'
                          : 'Other Crops Only'}
                    </Badge>
                    <Badge variant={item.hasEnoughCapacity ? 'info' : 'danger'}>
                      {facility.availableQuintals} {isHi ? 'क्विंटल' : 'qtl'} (
                      {facility.availableCrates} {isHi ? 'क्रेट' : 'crates'})
                    </Badge>
                  </div>

                  <div className="flex items-baseline justify-between border-t border-slate-100 pt-2 text-xs">
                    <span className="text-slate-600">
                      {isHi ? 'दर:' : 'Tariff:'} ₹{facility.ratePerQtlPerDay}/
                      {isHi ? 'क्विंटल/दिन' : 'qtl/day'}
                    </span>
                    <span className="text-base font-extrabold text-green-800">
                      ₹{item.estimatedTotalCostInr.toLocaleString('en-IN')}{' '}
                      <span className="text-[11px] font-semibold text-slate-600">
                        ({durationDays} {isHi ? 'दिन' : 'd'})
                      </span>
                    </span>
                  </div>

                  {contactUnlocked ? (
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-green-800">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {facility.ownerContactName} · {facility.ownerContactPhone}
                      </span>
                    </p>
                  ) : (
                    <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      <span>
                        {isHi
                          ? 'बुकिंग पुष्टि के बाद ही संपर्क नंबर दिखेगा'
                          : 'Owner contact unlocks only after provider confirms'}
                      </span>
                    </p>
                  )}

                  <Button
                    fullWidth
                    size="sm"
                    variant="primary"
                    disabled={!item.hasEnoughCapacity}
                    onClick={() => handleRequestBooking(facility)}
                  >
                    <StorageIcon active className="h-3.5 w-3.5" />
                    <span>
                      {item.hasEnoughCapacity
                        ? isHi
                          ? 'बुकिंग अनुरोध भेजें (Pending)'
                          : 'Request Reservation'
                        : isHi
                          ? 'पर्याप्त क्षमता उपलब्ध नहीं'
                          : 'Insufficient Capacity'}
                    </span>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
