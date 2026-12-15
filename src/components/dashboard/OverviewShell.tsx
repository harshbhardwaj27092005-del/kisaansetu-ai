'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  ChevronDown,
  ChevronUp,
  Clock,
  IndianRupee,
  MapPin,
  PackageCheck,
  Pencil,
  Play,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useAppContext } from '@/context/AppContext';
import { COPY } from '@/lib/i18n/translations';
import { DEMO_DASHBOARD_SNAPSHOT } from '@/lib/demo/demoData';
import {
  OFFLINE_SNAPSHOT_KEY,
  formatSyncAgeLabel,
  type CachedDashboardSnapshot,
} from '@/lib/offline/offlineStore';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import {
  AccountIcon,
  AlertSvg,
  CheckCircleSvg,
  MandiIcon,
  MarketIcon,
  MicIcon,
  StorageIcon,
  WeatherIcon,
} from '@/components/ui/Icons';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/StateFeedback';
import { estimateCropSpoilage } from '@/lib/weather/spoilageModel';
import { getDemoMandiRates, getSuggestedLocalOffer } from '@/lib/mandi/mandiData';
import { calculateMandiRankings } from '@/lib/mandi/netProfitEngine';
import { DEMO_COLD_STORAGES } from '@/lib/storage/storageData';
import { matchColdStorages } from '@/lib/storage/storageEngine';
import type {
  MarketplaceListing,
  MarketplaceOffer,
} from '@/lib/marketplace/marketplaceData';
import type { LiveWeatherResponse } from '@/app/api/weather/route';
import type {
  DashboardOfferPreview,
  HarvestListingItem,
  UiPreviewState,
  UserRole,
} from '@/types/kisansetu';

const DISTRICTS = ['Jaipur', 'Sikar', 'Kota', 'Indore', 'Nashik', 'Agra', 'Alwar', 'Udaipur'];

const CROPS: { value: string; labelEn: string; labelHi: string }[] = [
  { value: 'Tomato', labelEn: 'Tomato', labelHi: 'टमाटर' },
  { value: 'Onion', labelEn: 'Onion', labelHi: 'प्याज़' },
  { value: 'Potato', labelEn: 'Potato', labelHi: 'आलू' },
  { value: 'Cauliflower', labelEn: 'Cauliflower', labelHi: 'फूलगोभी' },
  { value: 'Mango', labelEn: 'Mango', labelHi: 'आम' },
];

function cropDisplay(cropValue: string, isHi: boolean): string {
  const found = CROPS.find((c) => c.value.toLowerCase() === cropValue.toLowerCase());
  if (!found) return cropValue;
  return isHi ? found.labelHi : found.labelEn;
}

function statusDisplay(status: string, isHi: boolean): string {
  if (!isHi) return status;
  if (status === 'open') return 'खुला';
  if (status === 'countered') return 'काउंटर ऑफर';
  if (status === 'accepted') return 'स्वीकृत';
  if (status === 'completed') return 'पूर्ण';
  return 'रद्द';
}

export function OverviewShell() {
  const {
    language,
    isOnline,
    authMode,
    authLoading,
    profile,
    enterDemoMode,
    switchDemoRole,
    updateProfileDetails,
    pushToast,
  } = useAppContext();

  const t = COPY[language];
  const isHi = language === 'hi';

  const [previewState, setPreviewState] = useState<UiPreviewState>('ready');
  const [liveListings, setLiveListings] = useState<HarvestListingItem[]>([]);
  const [loadingSupabaseRows, setLoadingSupabaseRows] = useState(false);

  const [spoilageExpanded, setSpoilageExpanded] = useState(false);
  const [shelfLifeExpanded, setShelfLifeExpanded] = useState(false);
  const [liveWeather, setLiveWeather] = useState<LiveWeatherResponse | null>(null);
  const [weatherFetched, setWeatherFetched] = useState(false);
  const [cachedSnapshot, setCachedSnapshot] = useState<CachedDashboardSnapshot | null>(null);
  const [storedListings, setStoredListings] = useState<HarvestListingItem[] | null>(null);
  const [storedOffers, setStoredOffers] = useState<DashboardOfferPreview[] | null>(null);

  const [editingProfile, setEditingProfile] = useState(false);
  const [editDistrict, setEditDistrict] = useState('Jaipur');
  const [editCrop, setEditCrop] = useState('Tomato');
  const [editLocation, setEditLocation] = useState('Chomu Block, Jaipur');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFormError, setProfileFormError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setEditDistrict(profile.district);
      setEditCrop(profile.primaryCrop);
      setEditLocation(profile.locationDetail);
    }
  }, [profile]);

  useEffect(() => {
    if (authMode !== 'supabase' || !profile) return;
    let active = true;

    async function fetchUserListings() {
      setLoadingSupabaseRows(true);
      try {
        const client = createSupabaseBrowserClient();
        if (!client) return;
        const { data } = await client
          .from('crop_listings')
          .select(
            'id, crop_name, quantity_quintals, expected_price_per_qtl, harvest_date, district, grade, status'
          )
          .order('created_at', { ascending: false })
          .limit(5);

        if (active && Array.isArray(data)) {
          setLiveListings(
            data.map((r) => ({
              id: String(r.id),
              cropName: String(r.crop_name),
              cropNameHi: cropDisplay(String(r.crop_name), true),
              quantityQuintals: Number(r.quantity_quintals),
              expectedPricePerQtl: Number(r.expected_price_per_qtl),
              harvestDate: String(r.harvest_date),
              district: String(r.district),
              grade: (r.grade as 'A' | 'B' | 'C') || 'B',
              status: (r.status as HarvestListingItem['status']) || 'open',
              isDemo: false,
            }))
          );
        }
      } finally {
        if (active) setLoadingSupabaseRows(false);
      }
    }

    void fetchUserListings();
    return () => {
      active = false;
    };
  }, [authMode, profile]);

  const handleEnterDemo = (role: UserRole = 'farmer') => {
    enterDemoMode(role);
    pushToast({
      type: 'info',
      title: isHi ? 'DEMO डैशबोर्ड सक्रिय' : 'Demo Dashboard Loaded',
      description: isHi
        ? 'सभी सैंपल आंकड़ों पर स्पष्ट DEMO बैज लगा है।'
        : 'All sample values are explicitly marked DEMO.',
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileFormError(null);
    setSavingProfile(true);
    try {
      const res = await updateProfileDetails({
        district: editDistrict,
        primaryCrop: editCrop,
        locationDetail: editLocation,
      });
      if (!res.ok) {
        setProfileFormError(res.error ?? 'Could not save profile.');
        return;
      }
      setEditingProfile(false);
      pushToast({
        type: 'success',
        title: isHi ? 'प्रोफ़ाइल अपडेट हो गई' : 'Profile Updated',
        description: isHi
          ? `${editDistrict} · ${cropDisplay(editCrop, true)} · ${editLocation}`
          : `${editDistrict} · ${editCrop} · ${editLocation}`,
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const demo = DEMO_DASHBOARD_SNAPSHOT;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('kisansetu_demo_marketplace_v1');
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        listings?: MarketplaceListing[];
        offers?: MarketplaceOffer[];
      };
      if (Array.isArray(parsed.listings) && parsed.listings.length > 0) {
        setStoredListings(
          parsed.listings.slice(0, 2).map((l) => ({
            id: l.id,
            cropName: l.cropName,
            cropNameHi: cropDisplay(l.cropName, true),
            quantityQuintals: l.quantityQuintals,
            expectedPricePerQtl: l.expectedPricePerQtl,
            harvestDate: l.harvestDate,
            district: l.district,
            grade: l.grade,
            status: l.status,
            isDemo: l.isDemo,
          }))
        );
      }
      if (Array.isArray(parsed.offers) && parsed.offers.length > 0) {
        setStoredOffers(
          parsed.offers.slice(0, 3).map((o) => ({
            id: o.id,
            buyerName: o.buyerName,
            buyerNameHi: o.buyerNameHi,
            cropName: 'Lot',
            cropNameHi: 'लॉट',
            offerPricePerQtl: o.counterPricePerQtl ?? o.offerPricePerQtl,
            quantityQuintals: 20,
            buyerVerified: o.buyerVerified,
            status: o.status,
            isDemo: o.isDemo,
          }))
        );
      }
    } catch {
      // Ignore storage errors
    }
  }, [authMode]);

  const activeListings =
    authMode === 'supabase' ? liveListings : storedListings ?? demo.listings;
  const activeOffers = storedOffers ?? demo.activeOffers;
  const activeDistrict = profile?.district || demo.weather.district;
  const activeCrop = profile?.primaryCrop || 'Tomato';
  const activeLocation = profile?.locationDetail || activeDistrict;

  useEffect(() => {
    if (authLoading || authMode === 'guest') return;
    let active = true;

    try {
      const rawSnap = window.localStorage.getItem(OFFLINE_SNAPSHOT_KEY);
      if (rawSnap) {
        setCachedSnapshot(JSON.parse(rawSnap) as CachedDashboardSnapshot);
      }
    } catch {
      // Ignore cached snapshot parse issues
    }

    async function loadLiveWeather() {
      if (!isOnline) {
        if (active) {
          setLiveWeather(null);
          setWeatherFetched(true);
        }
        return;
      }

      try {
        const res = await fetch(
          `/api/weather?district=${encodeURIComponent(activeDistrict)}`,
          { cache: 'no-store' }
        );
        if (!res.ok) return;
        const data = (await res.json()) as LiveWeatherResponse;
        if (active && data.isLive) {
          setLiveWeather(data);
          try {
            const topForCache =
              calculateMandiRankings(getDemoMandiRates(activeDistrict, activeCrop), {
                quantityQuintals: 20,
                localBuyerOfferPerQtl: getSuggestedLocalOffer(activeCrop),
                transportRatePerKmPerQtl: 2,
                extraOtherExpensesInr: 200,
              })[0] ?? null;

            const nextSnapshot: CachedDashboardSnapshot = {
              district: activeDistrict,
              crop: activeCrop,
              weatherTempC: data.current.tempC,
              weatherHumidityPct: data.current.humidityPct,
              weatherConditionEn: data.current.conditionEn,
              weatherConditionHi: data.current.conditionHi,
              weatherIsFromLiveApi: true,
              bestMandiNameEn: topForCache?.mandi.mandiNameEn ?? 'Muhana Mandi, Jaipur',
              bestMandiNameHi: topForCache?.mandi.mandiNameHi ?? 'मुहाना मंडी, जयपुर',
              bestMandiNetPerQtl: topForCache?.netPricePerQtl ?? 1450,
              cachedAtIso: new Date().toISOString(),
            };
            window.localStorage.setItem(OFFLINE_SNAPSHOT_KEY, JSON.stringify(nextSnapshot));
            if (active) setCachedSnapshot(nextSnapshot);
          } catch {
            // Ignore localStorage quota issues
          }
        }
      } catch {
        // Keep cached snapshot or honest DEMO fallback if offline/unreachable
      } finally {
        if (active) setWeatherFetched(true);
      }
    }
    void loadLiveWeather();
    return () => {
      active = false;
    };
  }, [authLoading, authMode, activeDistrict, activeCrop, isOnline]);

  if (authLoading) {
    return <LoadingSkeleton rows={6} />;
  }

  const liveSpoilage = liveWeather
    ? estimateCropSpoilage({
        crop: activeCrop,
        tempC: liveWeather.current.tempC,
        humidityPct: liveWeather.current.humidityPct,
        harvestDateIso: new Date().toISOString().slice(0, 10),
        storageCondition: 'shaded_ventilated',
      })
    : null;
  const primaryAlert = liveWeather?.alerts?.[0] ?? null;
  const localOfferForCrop = getSuggestedLocalOffer(activeCrop);
  const topMandiResult =
    calculateMandiRankings(getDemoMandiRates(activeDistrict, activeCrop), {
      quantityQuintals: 20,
      localBuyerOfferPerQtl: localOfferForCrop,
      transportRatePerKmPerQtl: 2,
      extraOtherExpensesInr: 200,
    })[0] ?? null;
  const topStorageMatch =
    matchColdStorages(DEMO_COLD_STORAGES, {
      district: activeDistrict,
      crop: activeCrop,
      quantityQuintals: 20,
      durationDays: 14,
    })[0] ?? null;
  const highestOffer = activeOffers.reduce(
    (max, o) => (o.offerPricePerQtl > max ? o.offerPricePerQtl : max),
    0
  );

  return (
    <div className="space-y-4">
      {/* Guest vs Demo vs Authenticated Top Banner */}
      {authMode === 'guest' ? (
        <section className="rounded-lg border border-emerald-200 bg-white p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="max-w-2xl space-y-2">
              <Badge variant="success">{t.phaseBadge}</Badge>
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                {t.heroTitle}
              </h1>
              <p className="text-sm leading-relaxed text-slate-600">
                {isHi
                  ? 'मुख्य किसान डैशबोर्ड देखने के लिए अपने Supabase खाते से लॉगिन करें या नीचे 1-क्लिक DEMO मोड शुरू करें।'
                  : 'Sign in with your Supabase account or launch 1-Click Instant Demo Mode to inspect the Farmer Dashboard.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" onClick={() => handleEnterDemo('farmer')}>
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>{isHi ? 'DEMO किसान डैशबोर्ड खोलें' : 'Try Instant Demo Mode'}</span>
              </Button>
              <Link
                href="/auth"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                <AccountIcon className="h-4 w-4 text-green-700" />
                <span>{isHi ? 'Supabase लॉगिन' : 'Sign In / Register'}</span>
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <section className="rounded-lg border border-emerald-200 bg-white p-4">
          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-extrabold text-slate-900 sm:text-xl">
                  {isHi ? 'मुख्य किसान डैशबोर्ड' : 'Main Farmer Dashboard'}
                </h1>
                {authMode === 'demo' ? (
                  <Badge variant="demo">DEMO</Badge>
                ) : (
                  <Badge variant="success">
                    {isHi ? 'Supabase लाइव खाता' : 'Supabase Live Auth'}
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700 sm:text-sm">
                <span className="inline-flex items-center gap-1 font-semibold text-green-800">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {activeLocation} ({activeDistrict})
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-slate-800">
                  {isHi ? 'मुख्य फसल:' : 'Crop:'} {cropDisplay(activeCrop, isHi)}
                </span>
              </div>

              <p className="text-xs text-slate-600">
                {authMode === 'demo'
                  ? isHi
                    ? 'मौसम व खराबी अनुमान लाइव Open-Meteo से जुड़ा है; मंडी, स्टोरेज व बाज़ार सैंपल DEMO हैं (चरण 4–6)।'
                    : 'Weather & spoilage model uses live Open-Meteo; Mandi, Storage & Marketplace sample cards remain DEMO (Phases 4–6).'
                  : isHi
                    ? `स्वागत है ${profile?.fullName ?? ''} — मंडी, स्टोरेज व बाज़ार कार्ड चरण 4–6 तक DEMO लेबल के साथ दिखेंगे।`
                    : `Welcome ${profile?.fullName ?? ''} — Mandi, Storage & Marketplace cards remain labelled DEMO until Phases 4–6.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {authMode === 'demo' ? (
                <div
                  className="flex flex-wrap gap-1.5"
                  role="group"
                  aria-label={isHi ? 'भूमिका बदलें' : 'Switch role'}
                >
                  {(['farmer', 'buyer', 'storage_owner'] as UserRole[]).map((r) => {
                    const isRoleActive = profile?.role === r;
                    const RoleIcon =
                      r === 'farmer'
                        ? AccountIcon
                        : r === 'buyer'
                          ? MarketIcon
                          : StorageIcon;
                    return (
                      <Button
                        key={r}
                        size="sm"
                        variant={isRoleActive ? 'primary' : 'outline'}
                        onClick={() => switchDemoRole(r)}
                      >
                        <RoleIcon active={isRoleActive} className="h-3.5 w-3.5" />
                        <span>
                          {r === 'farmer'
                            ? isHi
                              ? 'किसान'
                              : 'Farmer'
                            : r === 'buyer'
                              ? isHi
                                ? 'खरीदार'
                                : 'Buyer'
                              : isHi
                                ? 'स्टोरेज'
                                : 'Storage'}
                        </span>
                      </Button>
                    );
                  })}
                </div>
              ) : null}

              <Button
                size="sm"
                variant={editingProfile ? 'primary' : 'secondary'}
                onClick={() => setEditingProfile((prev) => !prev)}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isHi ? 'प्रोफ़ाइल बदलें' : 'Edit Profile'}</span>
              </Button>

              <Link
                href="/assistant"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 sm:text-sm"
              >
                <MicIcon className="h-3.5 w-3.5 text-green-700" />
                <span>{isHi ? 'वॉइस सहायक' : 'Voice Assistant'}</span>
              </Link>
            </div>
          </div>

          {/* Inline Farmer Profile Editor (no redundant nested box) */}
          {editingProfile ? (
            <form
              onSubmit={handleSaveProfile}
              className="mt-3 border-t border-slate-100 pt-3"
            >
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                  {isHi
                    ? 'किसान प्रोफ़ाइल अपडेट करें (ज़िला, फसल, स्थान)'
                    : 'Edit Farmer Profile (District, Crop & Location)'}
                </h2>
                <Badge variant={authMode === 'demo' ? 'demo' : 'success'}>
                  {authMode === 'demo' ? 'DEMO' : 'Supabase'}
                </Badge>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <div>
                  <label htmlFor="dash-district" className="block text-xs font-semibold text-slate-700">
                    {isHi ? 'ज़िला चुनें' : 'District'}
                  </label>
                  <select
                    id="dash-district"
                    value={editDistrict}
                    onChange={(e) => setEditDistrict(e.target.value)}
                    className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                  >
                    {DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="dash-crop" className="block text-xs font-semibold text-slate-700">
                    {isHi ? 'मुख्य फसल' : 'Primary Crop'}
                  </label>
                  <select
                    id="dash-crop"
                    value={editCrop}
                    onChange={(e) => setEditCrop(e.target.value)}
                    className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                  >
                    {CROPS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {isHi ? c.labelHi : c.labelEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="dash-location" className="block text-xs font-semibold text-slate-700">
                    {isHi ? 'गाँव / ब्लॉक / स्थान' : 'Village / Block / Location'}
                  </label>
                  <input
                    id="dash-location"
                    type="text"
                    required
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    placeholder={isHi ? 'जैसे: चौमू ब्लॉक, जयपुर' : 'e.g. Chomu Block, Jaipur'}
                    className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                  />
                </div>
              </div>

              {profileFormError ? (
                <p role="alert" className="mt-2 text-xs font-medium text-red-700">
                  {profileFormError}
                </p>
              ) : null}

              <div className="mt-2.5 flex flex-wrap gap-2">
                <Button type="submit" size="sm" disabled={savingProfile}>
                  <CheckCircleSvg active className="h-3.5 w-3.5" />
                  <span>
                    {savingProfile
                      ? isHi
                        ? 'सेव हो रहा है...'
                        : 'Saving...'
                      : isHi
                        ? 'प्रोफ़ाइल सेव करें'
                        : 'Save Profile'}
                  </span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setEditingProfile(false)}
                >
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </Button>
              </div>
            </form>
          ) : null}
        </section>
      )}

      {/* Main Farmer Dashboard Grid */}
      {authMode !== 'guest' && previewState === 'ready' ? (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {/* 1. Current Weather */}
          <Card>
            <CardHeader className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <WeatherIcon
                  active={Boolean(isOnline && liveWeather)}
                  className="h-4.5 w-4.5 text-green-700"
                />
                <CardTitle>{isHi ? 'वर्तमान मौसम' : 'Current Weather'}</CardTitle>
              </div>
              {isOnline && liveWeather ? (
                <Badge variant="success">LIVE · Open-Meteo</Badge>
              ) : cachedSnapshot ? (
                <Badge variant="warning">
                  {isHi ? 'कैश्ड · पुराना डेटा' : 'CACHED · STALE'}
                </Badge>
              ) : (
                <Badge variant="demo">DEMO</Badge>
              )}
            </CardHeader>
            <CardContent className="space-y-1.5">
              <p className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                {isOnline && liveWeather
                  ? liveWeather.current.tempC
                  : cachedSnapshot
                    ? cachedSnapshot.weatherTempC
                    : demo.weather.tempC}
                °C ·{' '}
                {isOnline && liveWeather
                  ? liveWeather.current.humidityPct
                  : cachedSnapshot
                    ? cachedSnapshot.weatherHumidityPct
                    : demo.weather.humidityPct}
                % RH
              </p>
              <p className="text-xs leading-relaxed text-slate-700">
                {isOnline && liveWeather
                  ? isHi
                    ? liveWeather.current.conditionHi
                    : liveWeather.current.conditionEn
                  : cachedSnapshot
                    ? isHi
                      ? cachedSnapshot.weatherConditionHi
                      : cachedSnapshot.weatherConditionEn
                    : isHi
                      ? demo.weather.conditionHi
                      : demo.weather.conditionEn}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] font-medium text-slate-500">
                <span>
                  {isOnline && liveWeather ? (
                    <>
                      {activeDistrict} · {liveWeather.source}
                    </>
                  ) : cachedSnapshot ? (
                    <>
                      {cachedSnapshot.district} ·{' '}
                      {formatSyncAgeLabel(cachedSnapshot.cachedAtIso, language)} (
                      {isHi ? 'लाइव नहीं' : 'Not Live'})
                    </>
                  ) : weatherFetched ? (
                    <>
                      {activeDistrict} ·{' '}
                      {isHi ? demo.weather.sourceLabelHi : demo.weather.sourceLabelEn}
                    </>
                  ) : isHi ? (
                    'मौसम लोड हो रहा...'
                  ) : (
                    'Loading weather...'
                  )}
                </span>
                <Link
                  href={!isOnline && cachedSnapshot ? '/offline' : '/weather'}
                  className="font-bold text-green-700 hover:underline"
                >
                  {!isOnline && cachedSnapshot
                    ? isHi
                      ? 'ऑफलाइन सिंक'
                      : 'Offline Sync'
                    : isHi
                      ? 'विस्तार'
                      : 'Details'}
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* 2. Crop Spoilage Risk + Expandable Assumptions & Uncertainty */}
          <Card>
            <CardHeader className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4.5 w-4.5 text-amber-600" aria-hidden="true" />
                <CardTitle>{isHi ? 'फसल खराबी जोखिम' : 'Crop Spoilage Risk'}</CardTitle>
              </div>
              <Badge variant={liveSpoilage ? 'info' : 'demo'}>
                {liveSpoilage ? (isHi ? 'मॉडल अनुमान' : 'Model Estimate') : 'DEMO'}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={
                    (liveSpoilage?.riskLevel ?? demo.spoilage.riskLevel) === 'high'
                      ? 'danger'
                      : (liveSpoilage?.riskLevel ?? demo.spoilage.riskLevel) === 'medium'
                        ? 'warning'
                        : 'success'
                  }
                >
                  {(liveSpoilage?.riskLevel ?? demo.spoilage.riskLevel) === 'high'
                    ? isHi
                      ? 'उच्च'
                      : 'HIGH'
                    : (liveSpoilage?.riskLevel ?? demo.spoilage.riskLevel) === 'medium'
                      ? isHi
                        ? 'मध्यम'
                        : 'MEDIUM'
                      : isHi
                        ? 'कम'
                        : 'LOW'}{' '}
                  (~{liveSpoilage ? liveSpoilage.riskPctEstimate : demo.spoilage.riskPctEstimate}%{' '}
                  {isHi ? 'अनुमान' : 'est.'})
                </Badge>
                <span className="text-xs font-semibold text-slate-800">
                  {cropDisplay(activeCrop, isHi)} ({isHi ? 'ग्रेड A · 20 क्विंटल' : 'Grade A · 20 qtl'})
                </span>
              </div>

              <p className="text-xs leading-relaxed text-slate-600">
                {liveSpoilage
                  ? isHi
                    ? liveSpoilage.reasonHi
                    : liveSpoilage.reasonEn
                  : isHi
                    ? demo.spoilage.assumptionNoteHi
                    : demo.spoilage.assumptionNoteEn}
              </p>

              <button
                type="button"
                aria-expanded={spoilageExpanded}
                onClick={() => setSpoilageExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-bold text-green-800 hover:underline cursor-pointer"
              >
                {spoilageExpanded ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {spoilageExpanded
                    ? isHi
                      ? 'मॉडल मान्यताएं छुपाएं'
                      : 'Hide Model Assumptions & Uncertainty'
                    : isHi
                      ? 'मॉडल मान्यताएं व अनिश्चितता देखें'
                      : 'View Model Assumptions & Uncertainty'}
                </span>
              </button>

              {spoilageExpanded ? (
                <ul className="space-y-1 border-l-2 border-amber-400 pl-2.5 text-[11px] leading-relaxed text-slate-700">
                  {(liveSpoilage
                    ? isHi
                      ? liveSpoilage.assumptionsHi
                      : liveSpoilage.assumptionsEn
                    : isHi
                      ? demo.spoilage.assumptionsListHi
                      : demo.spoilage.assumptionsListEn
                  ).map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              ) : null}
            </CardContent>
          </Card>

          {/* 3. Safe Shelf-Life Estimate + Calculation Explanation */}
          <Card>
            <CardHeader className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4.5 w-4.5 text-green-700" aria-hidden="true" />
                <CardTitle>{isHi ? 'सुरक्षित भंडारण समय' : 'Safe Shelf-Life'}</CardTitle>
              </div>
              <Badge variant={liveSpoilage ? 'info' : 'demo'}>
                {liveSpoilage ? (isHi ? 'मॉडल अनुमान' : 'Model Estimate') : 'DEMO'}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-lg font-extrabold text-slate-900 sm:text-xl">
                {liveSpoilage
                  ? isHi
                    ? liveSpoilage.shelfLifeRangeHi
                    : liveSpoilage.shelfLifeRangeEn
                  : isHi
                    ? demo.spoilage.shelfLifeDaysRangeHi
                    : demo.spoilage.shelfLifeDaysRangeEn}
              </p>
              <Badge
                variant={
                  (liveSpoilage?.recommendation ?? demo.spoilage.recommendation) === 'SELL_NOW'
                    ? 'warning'
                    : 'success'
                }
              >
                {(liveSpoilage?.recommendation ?? demo.spoilage.recommendation) === 'SELL_NOW'
                  ? isHi
                    ? 'सिफ़ारिश: अभी बेचें (SELL NOW)'
                    : 'Action: SELL NOW'
                  : isHi
                    ? 'सिफ़ारिश: स्टोर व प्रतीक्षा करें'
                    : 'Action: STORE & WAIT'}
              </Badge>

              <button
                type="button"
                aria-expanded={shelfLifeExpanded}
                onClick={() => setShelfLifeExpanded((prev) => !prev)}
                className="block text-left text-xs font-bold text-green-800 hover:underline cursor-pointer"
              >
                <span className="inline-flex items-center gap-1">
                  {shelfLifeExpanded ? (
                    <ChevronUp className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {shelfLifeExpanded
                      ? isHi
                        ? 'गणना विधि छुपाएं'
                        : 'Hide Calculation Formula'
                      : isHi
                        ? 'यह अनुमान कैसे निकलता है?'
                        : 'How is shelf-life calculated?'}
                  </span>
                </span>
              </button>

              {shelfLifeExpanded ? (
                <p className="border-l-2 border-green-600 pl-2.5 text-[11px] leading-relaxed text-slate-700">
                  {liveSpoilage
                    ? isHi
                      ? liveSpoilage.formulaHi
                      : liveSpoilage.formulaEn
                    : isHi
                      ? demo.spoilage.shelfLifeCalcHi
                      : demo.spoilage.shelfLifeCalcEn}
                </p>
              ) : null}
            </CardContent>
          </Card>

          {/* 4. Best Mandi Recommendation */}
          <Card>
            <CardHeader className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MandiIcon active className="h-4.5 w-4.5 text-green-700" />
                <CardTitle>{isHi ? 'श्रेष्ठ मंडी सुझाव' : 'Best Mandi'}</CardTitle>
              </div>
              <Badge variant="demo">DEMO</Badge>
            </CardHeader>
            <CardContent className="space-y-1.5">
              <p className="text-base font-extrabold text-slate-900">
                {topMandiResult
                  ? isHi
                    ? topMandiResult.mandi.mandiNameHi
                    : topMandiResult.mandi.mandiNameEn
                  : isHi
                    ? demo.mandi.mandiNameHi
                    : demo.mandi.mandiNameEn}
              </p>
              <p className="text-sm font-bold text-green-700">
                ₹{topMandiResult ? topMandiResult.netPricePerQtl : demo.mandi.netPricePerQtl}/
                {isHi ? 'क्विंटल शुद्ध' : 'qtl net'} (
                {topMandiResult ? topMandiResult.mandi.distanceKm : demo.mandi.distanceKm}{' '}
                {isHi ? 'किमी' : 'km'})
              </p>
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
                <span>
                  {isHi ? demo.mandi.sourceLabelHi : demo.mandi.sourceLabelEn} ·{' '}
                  {isHi ? demo.mandi.updatedAtLabelHi : demo.mandi.updatedAtLabelEn}
                </span>
                <Link href="/mandi" className="shrink-0 font-bold text-green-700 hover:underline">
                  {isHi ? 'तुलना करें' : 'Compare'}
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* 5. Net Profit Overview Card (Formula Breakdown) */}
          <Card className="border-emerald-200">
            <CardHeader className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <IndianRupee className="h-4.5 w-4.5 text-green-700" aria-hidden="true" />
                <CardTitle>{isHi ? 'शुद्ध मुनाफा सारांश' : 'Net Profit Overview'}</CardTitle>
              </div>
              <Badge variant="demo">DEMO</Badge>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-xl font-extrabold text-green-800 sm:text-2xl">
                ₹{(topMandiResult?.netProfitInr ?? demo.mandi.expectedNetProfitInr).toLocaleString('en-IN')}
              </p>
              <p className="text-xs font-semibold text-emerald-800">
                {(topMandiResult?.deltaVsLocalInr ?? demo.mandi.localOfferDeltaInr) >= 0 ? '+' : '−'}
                ₹
                {Math.abs(
                  topMandiResult?.deltaVsLocalInr ?? demo.mandi.localOfferDeltaInr
                ).toLocaleString('en-IN')}{' '}
                {isHi
                  ? `स्थानीय ऑफर (₹${localOfferForCrop}/क्विंटल) से अंतर`
                  : `vs. local buyer offer (₹${localOfferForCrop}/qtl)`}
              </p>
              <div className="space-y-0.5 border-t border-slate-100 pt-2 text-[11px] text-slate-700">
                <p>
                  {isHi ? 'कुल बिक्री' : 'Gross Revenue'} (20 {isHi ? 'क्विंटल' : 'qtl'}): ₹
                  {(topMandiResult?.totalRevenueInr ?? demo.mandi.grossRevenueInr).toLocaleString(
                    'en-IN'
                  )}
                </p>
                <p>
                  {isHi ? 'भाड़ा, हैंडलिंग व अन्य खर्च:' : 'Transport, Handling & Other:'} −₹
                  {(
                    topMandiResult?.totalDeductionsInr ?? demo.mandi.totalDeductionsInr
                  ).toLocaleString('en-IN')}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* 6. Nearby Cold Storage */}
          <Card>
            <CardHeader className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <StorageIcon active className="h-4.5 w-4.5 text-sky-700" />
                <CardTitle>{isHi ? 'नज़दीकी कोल्ड स्टोरेज' : 'Nearby Cold Storage'}</CardTitle>
              </div>
              <Badge variant="demo">DEMO</Badge>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-base font-bold text-slate-900">
                {topStorageMatch
                  ? isHi
                    ? topStorageMatch.facility.nameHi
                    : topStorageMatch.facility.nameEn
                  : isHi
                    ? demo.coldStorage.facilityNameHi
                    : demo.coldStorage.facilityNameEn}
              </p>
              <p className="text-xs text-slate-700">
                {topStorageMatch ? topStorageMatch.distanceKm : demo.coldStorage.distanceKm}{' '}
                {isHi ? 'किमी' : 'km'} ·{' '}
                {topStorageMatch
                  ? topStorageMatch.facility.availableCrates
                  : demo.coldStorage.availableCrates}{' '}
                {isHi ? 'क्रेट उपलब्ध' : 'crates free'} · ₹
                {topStorageMatch
                  ? topStorageMatch.facility.ratePerQtlPerDay
                  : demo.coldStorage.ratePerQtlPerDay}
                /{isHi ? 'क्विंटल/दिन' : 'qtl/day'}
              </p>
              <div className="flex items-center justify-between gap-2">
                <Badge variant="warning">
                  {isHi ? 'प्रदाता पुष्टि आवश्यक' : 'Provider Confirm Required'}
                </Badge>
                <Link href="/storage" className="text-xs font-bold text-green-700 hover:underline">
                  {isHi ? 'स्टोरेज खोजें' : 'Find Storage'}
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* 7. Buyer Offers Summary */}
          <Card>
            <CardHeader className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MarketIcon className="h-4.5 w-4.5 text-green-700" />
                <CardTitle>{isHi ? 'खरीदार ऑफर सारांश' : 'Buyer Offers Summary'}</CardTitle>
              </div>
              <Badge variant="demo">DEMO</Badge>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 text-xs">
                <span className="font-semibold text-slate-800">
                  {activeOffers.length} {isHi ? 'सक्रिय ऑफर' : 'Active Offers'}
                </span>
                <span className="font-extrabold text-green-800">
                  {isHi ? 'सर्वोच्च:' : 'Top:'} ₹{highestOffer}/{isHi ? 'क्विंटल' : 'qtl'}
                </span>
              </div>

              <div className="space-y-1.5">
                {activeOffers.map((offer) => (
                  <div
                    key={offer.id}
                    className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5 last:border-b-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900">
                        {isHi ? offer.buyerNameHi : offer.buyerName}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        ₹{offer.offerPricePerQtl}/{isHi ? 'क्विंटल' : 'qtl'} ·{' '}
                        {isHi ? offer.cropNameHi : offer.cropName}
                      </p>
                    </div>
                    <Badge variant="neutral">
                      {offer.buyerVerified
                        ? isHi
                          ? 'सत्यापित'
                          : 'Verified'
                        : isHi
                          ? 'असत्यापित KYC'
                          : 'Unverified KYC'}
                    </Badge>
                  </div>
                ))}
              </div>

              <Link
                href="/marketplace"
                className="inline-flex items-center gap-1 text-xs font-bold text-green-800 hover:underline"
              >
                <span>{isHi ? 'सीधा खरीदार बाज़ार खोलें' : 'Open Marketplace'}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>

          {/* 8. Harvest Listing Status */}
          <Card>
            <CardHeader className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PackageCheck className="h-4.5 w-4.5 text-green-700" aria-hidden="true" />
                <CardTitle>{isHi ? 'फसल लिस्टिंग स्थिति' : 'Harvest Listing Status'}</CardTitle>
              </div>
              <Badge variant={authMode === 'supabase' ? 'success' : 'demo'}>
                {authMode === 'supabase' ? 'Supabase' : 'DEMO'}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {loadingSupabaseRows ? (
                <p className="text-xs text-slate-500">
                  {isHi
                    ? 'Supabase से लिस्टिंग लोड हो रही हैं...'
                    : 'Loading listings from Supabase...'}
                </p>
              ) : activeListings.length === 0 ? (
                <p className="text-xs leading-relaxed text-slate-600">
                  {isHi
                    ? 'अभी आपके Supabase खाते में कोई फसल लिस्टिंग नहीं है। चरण 6 में लिस्टिंग जोड़ें।'
                    : 'No crop listings in your Supabase account yet. Listing creation connects in Phase 6.'}
                </p>
              ) : (
                activeListings.map((lot) => (
                  <div key={lot.id} className="space-y-1">
                    <p className="text-sm font-bold text-slate-900">
                      {isHi ? lot.cropNameHi : lot.cropName} · {lot.quantityQuintals}{' '}
                      {isHi ? 'क्विंटल' : 'qtl'} ({isHi ? 'ग्रेड' : 'Grade'} {lot.grade})
                    </p>
                    <p className="text-xs text-slate-600">
                      {isHi ? 'अपेक्षित:' : 'Ask:'} ₹{lot.expectedPricePerQtl}/
                      {isHi ? 'क्विंटल' : 'qtl'} · {activeDistrict} ·{' '}
                      {isHi ? 'स्थिति:' : 'Status:'} {statusDisplay(lot.status, isHi)}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* 9. Weather Alerts */}
          <Card
            className={
              (primaryAlert?.severity ?? demo.weatherAlert.severity) === 'warning'
                ? 'border-amber-200 bg-amber-50/40'
                : 'border-emerald-200 bg-emerald-50/30'
            }
          >
            <CardHeader className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertSvg
                  active={(primaryAlert?.severity ?? demo.weatherAlert.severity) === 'warning'}
                  className="h-4.5 w-4.5 text-amber-700"
                />
                <CardTitle>{isHi ? 'मौसम अलर्ट' : 'Weather Alerts'}</CardTitle>
              </div>
              <Badge variant={primaryAlert ? 'success' : 'demo'}>
                {primaryAlert ? 'LIVE · Open-Meteo' : 'DEMO'}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-1.5">
              <p className="text-sm font-bold text-slate-900">
                {primaryAlert
                  ? isHi
                    ? primaryAlert.titleHi
                    : primaryAlert.titleEn
                  : isHi
                    ? demo.weatherAlert.titleHi
                    : demo.weatherAlert.titleEn}
              </p>
              <p className="text-xs leading-relaxed text-slate-700">
                {primaryAlert
                  ? isHi
                    ? primaryAlert.detailHi
                    : primaryAlert.detailEn
                  : isHi
                    ? demo.weatherAlert.detailHi
                    : demo.weatherAlert.detailEn}
              </p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Preserved Phase 1 UI Resilience Preview */}
      <Card>
        <CardHeader>
          <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
            <div>
              <CardTitle>{t.uiStateTitle}</CardTitle>
              <CardDescription>{t.uiStateDesc}</CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Button
                size="sm"
                variant={previewState === 'ready' ? 'primary' : 'outline'}
                onClick={() => setPreviewState('ready')}
              >
                <CheckCircleSvg active={previewState === 'ready'} className="h-3.5 w-3.5" />
                <span>{t.stateReady}</span>
              </Button>
              <Button
                size="sm"
                variant={previewState === 'loading' ? 'primary' : 'outline'}
                onClick={() => setPreviewState('loading')}
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.stateLoading}</span>
              </Button>
              <Button
                size="sm"
                variant={previewState === 'empty' ? 'primary' : 'outline'}
                onClick={() => setPreviewState('empty')}
              >
                <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.stateEmpty}</span>
              </Button>
              <Button
                size="sm"
                variant={previewState === 'error' ? 'primary' : 'outline'}
                onClick={() => setPreviewState('error')}
              >
                <AlertSvg active={previewState === 'error'} className="h-3.5 w-3.5" />
                <span>{t.stateError}</span>
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  pushToast({
                    type: 'success',
                    title: t.toastSampleTitle,
                    description: t.toastSampleDesc,
                  })
                }
              >
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.triggerToast}</span>
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {previewState === 'loading' ? (
            <LoadingSkeleton rows={3} />
          ) : previewState === 'empty' ? (
            <EmptyState
              title={t.emptyTitle}
              description={t.emptyDesc}
              actionLabel={t.emptyCta}
              onAction={() => setPreviewState('ready')}
            />
          ) : previewState === 'error' ? (
            <ErrorState
              title={t.errorTitle}
              description={t.errorDesc}
              retryLabel={t.retryBtn}
              onRetry={() => setPreviewState('ready')}
            />
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 sm:text-sm">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-green-700" aria-hidden="true" />
                <span>
                  {isHi
                    ? 'चरण 3 सक्रिय: लाइव Open-Meteo मौसम API और फसल खराबी मॉडल जुड़ा है।'
                    : 'Phase 3 active: Live Open-Meteo Weather API & Crop Spoilage Estimator connected.'}
                </span>
              </div>
              <Link
                href="/weather"
                className="inline-flex items-center gap-1 font-semibold text-green-700 hover:underline"
              >
                <span>{isHi ? 'मौसम व खराबी मॉड्यूल खोलें' : 'Open Weather & Spoilage'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
