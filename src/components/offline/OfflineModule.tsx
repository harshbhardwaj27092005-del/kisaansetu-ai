'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, RefreshCw, Trash2, UploadCloud } from 'lucide-react';
import { useAppContext } from '@/context/AppContext';
import { DISTRICT_NAMES } from '@/lib/weather/districts';
import { CROP_PROFILES } from '@/lib/weather/spoilageModel';
import { getDemoMandiRates, getSuggestedLocalOffer } from '@/lib/mandi/mandiData';
import { calculateMandiRankings } from '@/lib/mandi/netProfitEngine';
import {
  DEMO_INITIAL_LISTINGS,
  DEMO_INITIAL_OFFERS,
  type DealReceipt,
  type MarketplaceListing,
  type MarketplaceOffer,
} from '@/lib/marketplace/marketplaceData';
import {
  OFFLINE_DRAFTS_KEY,
  OFFLINE_SNAPSHOT_KEY,
  createOfflineDraft,
  formatSyncAgeLabel,
  isSnapshotStale,
  syncPendingDraftsPure,
  type CachedDashboardSnapshot,
  type OfflineDraftListing,
} from '@/lib/offline/offlineStore';
import type { LiveWeatherResponse } from '@/app/api/weather/route';
import type { CropGrade } from '@/types/kisansetu';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import {
  AlertSvg,
  CheckCircleSvg,
  MandiIcon,
  MarketIcon,
  OfflineIcon,
  WeatherIcon,
} from '@/components/ui/Icons';

const MARKETPLACE_STORAGE_KEY = 'kisansetu_demo_marketplace_v1';

function readMarketplaceState(): {
  listings: MarketplaceListing[];
  offers: MarketplaceOffer[];
  receipts: DealReceipt[];
} {
  try {
    const raw = window.localStorage.getItem(MARKETPLACE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<{
        listings: MarketplaceListing[];
        offers: MarketplaceOffer[];
        receipts: DealReceipt[];
      }>;
      if (Array.isArray(parsed.listings)) {
        return {
          listings: parsed.listings,
          offers: Array.isArray(parsed.offers) ? parsed.offers : DEMO_INITIAL_OFFERS,
          receipts: Array.isArray(parsed.receipts) ? parsed.receipts : [],
        };
      }
    }
  } catch {
    // Ignore storage read failure
  }
  return {
    listings: DEMO_INITIAL_LISTINGS,
    offers: DEMO_INITIAL_OFFERS,
    receipts: [],
  };
}

export function OfflineModule() {
  const {
    language,
    isOnline,
    simulatedOffline,
    setSimulatedOffline,
    profile,
    authMode,
    enterDemoMode,
    pushToast,
  } = useAppContext();
  const isHi = language === 'hi';

  const [snapshot, setSnapshot] = useState<CachedDashboardSnapshot | null>(null);
  const [drafts, setDrafts] = useState<OfflineDraftListing[]>([]);
  const [swStatus, setSwStatus] = useState<'checking' | 'registered' | 'unsupported'>('checking');
  const [syncingSnapshot, setSyncingSnapshot] = useState<boolean>(false);

  // Offline Draft Form State
  const [cropName, setCropName] = useState<string>(profile?.primaryCrop || 'Tomato');
  const [quantityQtl, setQuantityQtl] = useState<number>(35);
  const [expectedPrice, setExpectedPrice] = useState<number>(
    getSuggestedLocalOffer(profile?.primaryCrop || 'Tomato') + 250
  );
  const [district, setDistrict] = useState<string>(profile?.district || 'Jaipur');
  const [locationDetail, setLocationDetail] = useState<string>(
    profile?.locationDetail || 'Chomu Block'
  );
  const [grade, setGrade] = useState<CropGrade>('A');
  const [qualityNotes, setQualityNotes] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  // Load persisted offline snapshot + drafts & check Service Worker registration
  useEffect(() => {
    try {
      const rawSnap = window.localStorage.getItem(OFFLINE_SNAPSHOT_KEY);
      if (rawSnap) {
        setSnapshot(JSON.parse(rawSnap) as CachedDashboardSnapshot);
      }
      const rawDrafts = window.localStorage.getItem(OFFLINE_DRAFTS_KEY);
      if (rawDrafts) {
        const parsed = JSON.parse(rawDrafts) as OfflineDraftListing[];
        if (Array.isArray(parsed)) setDrafts(parsed);
      }
    } catch {
      // Ignore invalid JSON
    }

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistration('/sw.js')
        .then((reg) => {
          setSwStatus(reg ? 'registered' : 'checking');
          if (!reg) {
            navigator.serviceWorker
              .register('/sw.js', { scope: '/' })
              .then(() => setSwStatus('registered'))
              .catch(() => setSwStatus('unsupported'));
          }
        })
        .catch(() => setSwStatus('unsupported'));
    } else {
      setSwStatus('unsupported');
    }
  }, []);

  const persistDrafts = useCallback((nextDrafts: OfflineDraftListing[]) => {
    setDrafts(nextDrafts);
    try {
      window.localStorage.setItem(OFFLINE_DRAFTS_KEY, JSON.stringify(nextDrafts));
    } catch {
      // Ignore quota errors
    }
  }, []);

  const syncPendingDrafts = useCallback(
    (source: 'manual' | 'auto') => {
      const hasPending = drafts.some((d) => d.syncStatus === 'pending_sync');
      if (!hasPending) {
        if (source === 'manual') {
          pushToast({
            type: 'info',
            title: isHi ? 'कोई लंबित ड्राफ्ट नहीं है' : 'No pending drafts to sync',
          });
        }
        return;
      }

      if (!isOnline) {
        pushToast({
          type: 'warning',
          title: isHi ? 'अभी ऑफलाइन है — सिंक रुका है' : 'Still offline — sync paused',
          description: isHi
            ? 'इंटरनेट वापस आने पर आपके ड्राफ्ट अपने आप सिंक हो जाएंगे।'
            : 'Pending drafts stay safely saved locally until internet returns.',
        });
        return;
      }

      const market = readMarketplaceState();
      const result = syncPendingDraftsPure(drafts, market.listings, {
        isOnline,
        farmerId: profile?.id ?? 'demo-farmer-001',
        farmerName: profile?.fullName ?? 'Ramesh Choudhary',
        isDemo: authMode !== 'supabase',
      });

      if (result.syncedCount > 0) {
        persistDrafts(result.drafts);
        try {
          window.localStorage.setItem(
            MARKETPLACE_STORAGE_KEY,
            JSON.stringify({
              listings: result.listings,
              offers: market.offers,
              receipts: market.receipts,
            })
          );
        } catch {
          // Ignore storage errors
        }

        pushToast({
          type: 'success',
          title: isHi
            ? `${result.syncedCount} ऑफलाइन ड्राफ्ट मंडी बाज़ार में सिंक हुए`
            : `Synced ${result.syncedCount} offline draft(s) to Marketplace`,
          description: isHi
            ? 'किसान-खरीदार बाज़ार पृष्ठ पर लिस्टिंग देखें।'
            : 'View your published lot(s) in the Marketplace.',
        });
      }
    },
    [authMode, drafts, isHi, isOnline, persistDrafts, profile?.fullName, profile?.id, pushToast]
  );

  // Auto-sync queued pending drafts as soon as connectivity is restored
  useEffect(() => {
    if (!isOnline) return;
    const hasPending = drafts.some((d) => d.syncStatus === 'pending_sync');
    if (hasPending) {
      syncPendingDrafts('auto');
    }
  }, [isOnline, drafts, syncPendingDrafts]);

  const handleSyncLiveSnapshot = async () => {
    if (!isOnline) {
      pushToast({
        type: 'warning',
        title: isHi ? 'ऑफलाइन होने के कारण लाइव सिंक संभव नहीं' : 'Cannot fetch live snapshot while offline',
        description: isHi
          ? 'पुराना कैश्ड डेटा नीचे सुरक्षित है।'
          : 'Previously cached snapshot remains viewable below.',
      });
      return;
    }

    setSyncingSnapshot(true);
    try {
      const res = await fetch(`/api/weather?district=${encodeURIComponent(district)}`, {
        cache: 'no-store',
      });
      const weatherData = (await res.json()) as LiveWeatherResponse & { error?: string };
      if (!res.ok || !weatherData.isLive) {
        throw new Error(weatherData.error || 'Weather fetch failed');
      }

      const mandis = getDemoMandiRates(district, cropName);
      const ranked = calculateMandiRankings(mandis, {
        quantityQuintals: quantityQtl || 20,
        localBuyerOfferPerQtl: getSuggestedLocalOffer(cropName),
        transportRatePerKmPerQtl: 2.2,
        extraOtherExpensesInr: 150,
      });
      const top = ranked[0];

      const nextSnapshot: CachedDashboardSnapshot = {
        district,
        crop: cropName,
        weatherTempC: weatherData.current.tempC,
        weatherHumidityPct: weatherData.current.humidityPct,
        weatherConditionEn: weatherData.current.conditionEn,
        weatherConditionHi: weatherData.current.conditionHi,
        weatherIsFromLiveApi: true,
        bestMandiNameEn: top?.mandi.mandiNameEn ?? 'Muhana Mandi, Jaipur',
        bestMandiNameHi: top?.mandi.mandiNameHi ?? 'मुहाना मंडी, जयपुर',
        bestMandiNetPerQtl: top?.netPricePerQtl ?? 1450,
        cachedAtIso: new Date().toISOString(),
      };

      setSnapshot(nextSnapshot);
      window.localStorage.setItem(OFFLINE_SNAPSHOT_KEY, JSON.stringify(nextSnapshot));
      pushToast({
        type: 'success',
        title: isHi ? 'डैशबोर्ड स्नैपशॉट ऑफलाइन उपयोग के लिए सेव हुआ' : 'Dashboard snapshot cached offline',
        description: `${nextSnapshot.district} · ${nextSnapshot.weatherTempC}°C`,
      });
    } catch {
      pushToast({
        type: 'error',
        title: isHi ? 'स्नैपशॉट अपडेट विफल रहा' : 'Snapshot sync failed',
      });
    } finally {
      setSyncingSnapshot(false);
    }
  };

  const handleSaveDraft = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!profile) enterDemoMode('farmer');

    const res = createOfflineDraft({
      cropName,
      quantityQuintals: quantityQtl,
      expectedPricePerQtl: expectedPrice,
      district,
      locationDetail,
      grade,
      qualityNotes: qualityNotes || 'Saved locally via Offline Queue',
    });

    if (!res.ok) {
      setFormError(res.error);
      return;
    }

    const updated = [res.draft, ...drafts];
    persistDrafts(updated);
    setQualityNotes('');

    pushToast({
      type: 'success',
      title: isHi ? 'ऑफलाइन ड्राफ्ट स्थानीय रूप से सेव हुआ' : 'Draft listing saved locally',
      description: isHi
        ? isOnline
          ? 'ऑनलाइन होने पर यह कतार तुरंत सिंक हो जाएगी।'
          : 'इंटरनेट लौटने पर यह बाज़ार में सिंक होगा।'
        : isOnline
          ? 'Auto-sync will publish pending items when triggered.'
          : 'Will sync to Marketplace automatically when internet returns.',
    });
  };

  const handleDeleteDraft = (id: string) => {
    persistDrafts(drafts.filter((d) => d.id !== id));
  };

  const pendingCount = useMemo(
    () => drafts.filter((d) => d.syncStatus === 'pending_sync').length,
    [drafts]
  );

  const snapshotIsStale = snapshot ? isSnapshotStale(snapshot.cachedAtIso, isOnline) : false;

  return (
    <div className="space-y-4">
      {/* Top Navigation & PWA Status */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{isHi ? 'डैशबोर्ड पर लौटें' : 'Back to Dashboard'}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={isOnline ? 'success' : 'warning'}>
            {isOnline
              ? isHi
                ? 'नेटवर्क: ऑनलाइन'
                : 'Network: Online'
              : simulatedOffline
                ? isHi
                  ? 'ऑफलाइन (टेस्ट मोड)'
                  : 'Offline (Simulated Test)'
                : isHi
                  ? 'नेटवर्क: ऑफलाइन'
                  : 'Network: Offline'}
          </Badge>
          <Badge variant={swStatus === 'registered' ? 'info' : 'neutral'}>
            {swStatus === 'registered'
              ? isHi
                ? 'PWA सर्विस वर्कर सक्रिय'
                : 'PWA Service Worker Active'
              : isHi
                ? 'PWA कैश तैयार'
                : 'PWA Cache Ready'}
          </Badge>
          <Badge variant={pendingCount > 0 ? 'warning' : 'success'}>
            {isHi ? `${pendingCount} सिंक बाकी` : `${pendingCount} Pending Sync`}
          </Badge>
        </div>
      </div>

      {/* Header + Low-Network Controls */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <OfflineIcon active={!isOnline} className="h-5 w-5 text-green-700" />
                <span>
                  {isHi
                    ? 'ऑफलाइन / कम-नेटवर्क मोड व PWA सिंक'
                    : 'Offline / Low-Network Mode & PWA Sync'}
                </span>
              </CardTitle>
              <CardDescription className="mt-1">
                {isHi
                  ? 'कम इंटरनेट में सेव किया गया डैशबोर्ड डेटा देखें और फसल ड्राफ्ट सुरक्षित रखें। पुराना कैश्ड डेटा कभी लाइव नहीं दिखाया जाता।'
                  : 'Access cached dashboard snapshots in low network and queue draft harvest listings locally. Stale cached data is never presented as live.'}
              </CardDescription>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant={simulatedOffline ? 'primary' : 'outline'}
                onClick={() => setSimulatedOffline(!simulatedOffline)}
              >
                <OfflineIcon active={simulatedOffline} className="h-4 w-4" />
                <span>
                  {simulatedOffline
                    ? isHi
                      ? 'ऑफलाइन टेस्ट बंद करें (ऑनलाइन हों)'
                      : 'Restore Online Connection'
                    : isHi
                      ? 'ऑफलाइन टेस्ट चालू करें'
                      : 'Simulate Offline Mode'}
                </span>
              </Button>

              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={!isOnline || syncingSnapshot}
                onClick={() => void handleSyncLiveSnapshot()}
              >
                <RefreshCw
                  className={`h-4 w-4 ${syncingSnapshot ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {syncingSnapshot
                    ? isHi
                      ? 'सिंक हो रहा है...'
                      : 'Syncing...'
                    : isHi
                      ? 'लाइव स्नैपशॉट सेव करें'
                      : 'Cache Live Snapshot'}
                </span>
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <span>
            {isHi
              ? 'PWA मेनिफेस्ट और ऐप शेल कैश (/sw.js) सक्रिय हैं — मोबाइल पर "Add to Home Screen" संभव है।'
              : 'PWA Manifest & Service Worker shell cache (/sw.js) active — installable on mobile.'}
          </span>
          <a
            href="/manifest.webmanifest"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-green-700 hover:underline"
          >
            manifest.webmanifest
          </a>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Cached Dashboard Snapshot (Explicit Stale Marker) */}
        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>
                {isHi ? 'कैश्ड डैशबोर्ड स्नैपशॉट' : 'Saved Dashboard Snapshot'}
              </CardTitle>
              <CardDescription>
                {isHi
                  ? 'ऑफलाइन होने पर अंतिम सिंक किया गया मौसम व मंडी डेटा'
                  : 'Last synced weather & top mandi rate for offline access'}
              </CardDescription>
            </div>
            {snapshot ? (
              <Badge variant={snapshotIsStale ? 'warning' : 'info'}>
                {snapshotIsStale
                  ? isHi
                    ? 'कैश्ड · पुराना डेटा'
                    : 'CACHED · STALE'
                  : isHi
                    ? 'कैश्ड स्नैपशॉट'
                    : 'CACHED SNAPSHOT'}
              </Badge>
            ) : (
              <Badge variant="neutral">{isHi ? 'कोई कैश नहीं' : 'NOT CACHED'}</Badge>
            )}
          </CardHeader>

          <CardContent className="space-y-3">
            {!snapshot ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center">
                <p className="text-sm font-semibold text-slate-800">
                  {isHi ? 'अभी तक कोई ऑफलाइन स्नैपशॉट सेव नहीं है' : 'No offline snapshot cached yet'}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {isHi
                    ? 'इंटरनेट चालू होने पर ऊपर "लाइव स्नैपशॉट सेव करें" बटन दबाएं या डैशबोर्ड खोलें।'
                    : 'Click "Cache Live Snapshot" above while online or open the main Dashboard.'}
                </p>
              </div>
            ) : (
              <>
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-950">
                  <div className="flex items-start gap-2">
                    <AlertSvg active className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                    <div>
                      <p className="font-bold">
                        {isHi ? 'कैश समय:' : 'Snapshot cached:'}{' '}
                        {formatSyncAgeLabel(snapshot.cachedAtIso, language)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-amber-900">
                        {isHi ? 'अंतिम सिंक समय:' : 'Last synced at:'}{' '}
                        {new Date(snapshot.cachedAtIso).toLocaleString(isHi ? 'hi-IN' : 'en-IN')} ·{' '}
                        {isHi
                          ? 'इसे लाइव डेटा न मानें।'
                          : 'Not live — verify before dispatch.'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <WeatherIcon className="h-4 w-4 text-green-700" />
                        {isHi ? 'कैश्ड मौसम' : 'Cached Weather'}
                      </span>
                      <span>{snapshot.district}</span>
                    </div>
                    <p className="mt-1 text-lg font-extrabold text-slate-900">
                      {snapshot.weatherTempC}°C · {snapshot.weatherHumidityPct}% RH
                    </p>
                    <p className="text-xs text-slate-600">
                      {isHi ? snapshot.weatherConditionHi : snapshot.weatherConditionEn}
                    </p>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <MandiIcon className="h-4 w-4 text-green-700" />
                        {isHi ? 'कैश्ड मंडी (DEMO)' : 'Cached Mandi (DEMO)'}
                      </span>
                      <span>
                        {isHi
                          ? CROP_PROFILES[snapshot.crop]?.labelHi ?? snapshot.crop
                          : snapshot.crop}
                      </span>
                    </div>
                    <p className="mt-1 text-lg font-extrabold text-green-800">
                      ₹{snapshot.bestMandiNetPerQtl.toLocaleString('en-IN')}/
                      {isHi ? 'क्विंटल' : 'qtl'}
                    </p>
                    <p className="text-xs text-slate-600">
                      {isHi ? snapshot.bestMandiNameHi : snapshot.bestMandiNameEn}
                    </p>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Right: Offline Draft Harvest Form & Sync Queue */}
        <div className="space-y-4 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>
                {isHi ? 'ऑफलाइन फसल ड्राफ्ट सेव करें' : 'Save Harvest Listing Draft Locally'}
              </CardTitle>
              <CardDescription>
                {isHi
                  ? 'बिना इंटरनेट के भी ड्राफ्ट फ़ोन में सेव होगा और नेटवर्क आते ही किसान बाज़ार में जुड़ जाएगा।'
                  : 'Works even with zero signal — saves locally and syncs to the Marketplace queue when internet returns.'}
              </CardDescription>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSaveDraft} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label htmlFor="off-crop" className="block text-xs font-semibold text-slate-700">
                      {isHi ? 'फसल' : 'Crop'}
                    </label>
                    <select
                      id="off-crop"
                      value={cropName}
                      onChange={(e) => {
                        setCropName(e.target.value);
                        setExpectedPrice(getSuggestedLocalOffer(e.target.value) + 250);
                      }}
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
                    <label htmlFor="off-qty" className="block text-xs font-semibold text-slate-700">
                      {isHi ? 'मात्रा (क्विंटल)' : 'Quantity (Quintals)'}
                    </label>
                    <input
                      id="off-qty"
                      type="number"
                      min={1}
                      max={10000}
                      value={quantityQtl}
                      onChange={(e) => setQuantityQtl(Number(e.target.value))}
                      className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label htmlFor="off-price" className="block text-xs font-semibold text-slate-700">
                      {isHi ? 'अपेक्षित भाव (₹/क्विंटल)' : 'Expected Price (₹/qtl)'}
                    </label>
                    <input
                      id="off-price"
                      type="number"
                      min={100}
                      value={expectedPrice}
                      onChange={(e) => setExpectedPrice(Number(e.target.value))}
                      className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label htmlFor="off-dist" className="block text-xs font-semibold text-slate-700">
                      {isHi ? 'ज़िला' : 'District'}
                    </label>
                    <select
                      id="off-dist"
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
                    <label htmlFor="off-loc" className="block text-xs font-semibold text-slate-700">
                      {isHi ? 'गाँव / ब्लॉक' : 'Village / Block'}
                    </label>
                    <input
                      id="off-loc"
                      type="text"
                      value={locationDetail}
                      onChange={(e) => setLocationDetail(e.target.value)}
                      className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label htmlFor="off-grade" className="block text-xs font-semibold text-slate-700">
                      {isHi ? 'मैनुअल ग्रेड' : 'Manual Grade'}
                    </label>
                    <select
                      id="off-grade"
                      value={grade}
                      onChange={(e) => setGrade(e.target.value as CropGrade)}
                      className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                    >
                      <option value="A">Grade A</option>
                      <option value="B">Grade B</option>
                      <option value="C">Grade C</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="off-notes" className="block text-xs font-semibold text-slate-700">
                    {isHi ? 'गुणवत्ता नोट (वैकल्पिक)' : 'Quality Notes (Optional)'}
                  </label>
                  <input
                    id="off-notes"
                    type="text"
                    value={qualityNotes}
                    onChange={(e) => setQualityNotes(e.target.value)}
                    placeholder={
                      isHi ? 'जैसे: सुबह की ताज़ा तुड़ाई, सूखे क्रेट' : 'e.g. Morning harvest, dry ventilated crates'
                    }
                    className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                  />
                </div>

                {formError ? (
                  <p role="alert" className="text-xs font-semibold text-red-700">
                    {formError}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button type="submit" size="md">
                    <CheckCircleSvg active className="h-4 w-4" />
                    <span>
                      {isHi ? 'ड्राफ्ट स्थानीय सेव करें' : 'Save Draft Offline'}
                    </span>
                  </Button>

                  <Button
                    type="button"
                    size="md"
                    variant="secondary"
                    disabled={pendingCount === 0}
                    onClick={() => syncPendingDrafts('manual')}
                  >
                    <UploadCloud className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {isHi ? 'लंबित ड्राफ्ट अभी सिंक करें' : 'Sync Pending Drafts Now'}
                    </span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Draft Sync Queue */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle>
                  {isHi ? 'ऑफलाइन सिंक कतार' : 'Offline Draft Sync Queue'} ({drafts.length})
                </CardTitle>
                <CardDescription>
                  {isHi
                    ? 'ऑनलाइन होते ही "सिंक बाकी" ड्राफ्ट बाज़ार में प्रकाशित हो जाते हैं'
                    : 'Pending drafts publish to the Farmer-Buyer Marketplace once online'}
                </CardDescription>
              </div>
              <Link
                href="/marketplace"
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-green-800 hover:bg-green-50"
              >
                <MarketIcon className="h-3.5 w-3.5" />
                <span>{isHi ? 'बाज़ार देखें' : 'Open Marketplace'}</span>
              </Link>
            </CardHeader>

            <CardContent>
              {drafts.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-600">
                  {isHi
                    ? 'कतार खाली है। ऊपर से नया ऑफलाइन फसल ड्राफ्ट जोड़ें।'
                    : 'Queue is empty. Add a draft harvest lot above — even while offline.'}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {drafts.map((d) => (
                    <div
                      key={d.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-slate-900">
                            {isHi ? CROP_PROFILES[d.cropName]?.labelHi ?? d.cropName : d.cropName} ·{' '}
                            {d.quantityQuintals} {isHi ? 'क्विंटल' : 'qtl'}
                          </span>
                          <Badge variant={d.syncStatus === 'synced' ? 'success' : 'warning'}>
                            {d.syncStatus === 'synced'
                              ? isHi
                                ? 'सिंक हो गया'
                                : 'Synced'
                              : isHi
                                ? 'सिंक बाकी'
                                : 'Pending Sync'}
                          </Badge>
                          <Badge variant="neutral">
                            {isHi ? `ग्रेड ${d.grade}` : `Grade ${d.grade}`}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-600">
                          ₹{d.expectedPricePerQtl.toLocaleString('en-IN')}/
                          {isHi ? 'क्विंटल' : 'qtl'} · {d.district} ({d.locationDetail}) ·{' '}
                          {new Date(d.createdAtIso).toLocaleTimeString(isHi ? 'hi-IN' : 'en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeleteDraft(d.id)}
                        aria-label={isHi ? 'ड्राफ्ट हटाएं' : 'Remove draft'}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                        <span>{isHi ? 'हटाएं' : 'Remove'}</span>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
