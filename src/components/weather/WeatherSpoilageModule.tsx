'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Clock,
  Droplets,
  RefreshCw,
  Thermometer,
  Wind,
} from 'lucide-react';
import { useAppContext } from '@/context/AppContext';
import { DISTRICT_NAMES } from '@/lib/weather/districts';
import { CROP_PROFILES, estimateCropSpoilage } from '@/lib/weather/spoilageModel';
import {
  OFFLINE_SNAPSHOT_KEY,
  formatSyncAgeLabel,
  type CachedDashboardSnapshot,
} from '@/lib/offline/offlineStore';
import type { LiveWeatherResponse } from '@/app/api/weather/route';
import type { StorageCondition } from '@/types/kisansetu';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import {
  AlertSvg,
  CheckCircleSvg,
  StorageIcon,
  WeatherIcon,
} from '@/components/ui/Icons';
import { ErrorState, LoadingSkeleton } from '@/components/ui/StateFeedback';

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function WeatherSpoilageModule() {
  const { language, isOnline, profile, pushToast } = useAppContext();
  const isHi = language === 'hi';

  const [district, setDistrict] = useState<string>(profile?.district || 'Jaipur');
  const [crop, setCrop] = useState<string>(profile?.primaryCrop || 'Tomato');
  const [harvestDate, setHarvestDate] = useState<string>(todayIsoDate());
  const [storageCondition, setStorageCondition] = useState<StorageCondition>('shaded_ventilated');

  const [weather, setWeather] = useState<LiveWeatherResponse | null>(null);
  const [cachedWeather, setCachedWeather] = useState<CachedDashboardSnapshot | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [usingDemoFallback, setUsingDemoFallback] = useState<boolean>(false);
  const [showFormula, setShowFormula] = useState<boolean>(true);

  useEffect(() => {
    if (profile?.district) setDistrict(profile.district);
    if (profile?.primaryCrop) setCrop(profile.primaryCrop);
  }, [profile?.district, profile?.primaryCrop]);

  const fetchWeather = useCallback(async (targetDistrict: string) => {
    setLoading(true);
    setErrorMsg(null);
    setUsingDemoFallback(false);

    try {
      const rawSnap = window.localStorage.getItem(OFFLINE_SNAPSHOT_KEY);
      if (rawSnap) {
        setCachedWeather(JSON.parse(rawSnap) as CachedDashboardSnapshot);
      }
    } catch {
      // Ignore cached snapshot parse issues
    }

    if (!isOnline) {
      setWeather(null);
      setErrorMsg(
        isHi
          ? 'नेटवर्क ऑफलाइन है — लाइव Open-Meteo मौसम उपलब्ध नहीं।'
          : 'Network is offline — live Open-Meteo weather unavailable.'
      );
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`/api/weather?district=${encodeURIComponent(targetDistrict)}`, {
        cache: 'no-store',
      });
      const data = (await res.json()) as LiveWeatherResponse & { error?: string };
      if (!res.ok || !data.isLive) {
        setWeather(null);
        setErrorMsg(data.error ?? 'Failed to fetch live weather from Open-Meteo.');
        return;
      }
      setWeather(data);
      try {
        const prevRaw = window.localStorage.getItem(OFFLINE_SNAPSHOT_KEY);
        const prev = prevRaw ? (JSON.parse(prevRaw) as Partial<CachedDashboardSnapshot>) : {};
        const nextSnap: CachedDashboardSnapshot = {
          district: targetDistrict,
          crop,
          weatherTempC: data.current.tempC,
          weatherHumidityPct: data.current.humidityPct,
          weatherConditionEn: data.current.conditionEn,
          weatherConditionHi: data.current.conditionHi,
          weatherIsFromLiveApi: true,
          bestMandiNameEn: prev.bestMandiNameEn || 'Muhana Mandi, Jaipur',
          bestMandiNameHi: prev.bestMandiNameHi || 'मुहाना मंडी, जयपुर',
          bestMandiNetPerQtl: prev.bestMandiNetPerQtl || 1450,
          cachedAtIso: new Date().toISOString(),
        };
        window.localStorage.setItem(OFFLINE_SNAPSHOT_KEY, JSON.stringify(nextSnap));
        setCachedWeather(nextSnap);
      } catch {
        // Ignore storage errors
      }
    } catch {
      setWeather(null);
      setErrorMsg(
        isHi
          ? 'Open-Meteo मौसम API से संपर्क नहीं हो सका। इंटरनेट जांचें या पुनः प्रयास करें।'
          : 'Unable to connect to Open-Meteo Weather API. Check connectivity and retry.'
      );
    } finally {
      setLoading(false);
    }
  }, [crop, isHi, isOnline]);

  useEffect(() => {
    void fetchWeather(district);
  }, [district, fetchWeather]);

  type WeatherFreshness = 'live' | 'cached' | 'loading' | 'unavailable';
  const freshness: WeatherFreshness = loading
    ? 'loading'
    : isOnline && weather
      ? 'live'
      : cachedWeather && !usingDemoFallback
        ? 'cached'
        : 'unavailable';

  const activeTempC =
    freshness === 'live' && weather
      ? weather.current.tempC
      : freshness === 'cached' && cachedWeather
        ? cachedWeather.weatherTempC
        : usingDemoFallback
          ? 29
          : null;
  const activeHumidityPct =
    freshness === 'live' && weather
      ? weather.current.humidityPct
      : freshness === 'cached' && cachedWeather
        ? cachedWeather.weatherHumidityPct
        : usingDemoFallback
          ? 58
          : null;

  const spoilage = useMemo(() => {
    if (activeTempC === null || activeHumidityPct === null) return null;
    return estimateCropSpoilage({
      crop,
      tempC: activeTempC,
      humidityPct: activeHumidityPct,
      harvestDateIso: harvestDate,
      storageCondition,
    });
  }, [activeTempC, activeHumidityPct, crop, harvestDate, storageCondition]);

  const handleDistrictChange = (nextDistrict: string) => {
    setDistrict(nextDistrict);
  };

  const handleUseDemoWeather = () => {
    setUsingDemoFallback(true);
    setErrorMsg(null);
    pushToast({
      type: 'warning',
      title: isHi ? 'DEMO मौसम उपयोग में' : 'Using DEMO Reference Weather',
      description: isHi
        ? 'यह लाइव मौसम नहीं है (29°C / 58% RH सैंपल)।'
        : 'Not live weather — using 29°C / 58% RH DEMO reference values.',
    });
  };

  const riskBadgeVariant =
    spoilage?.riskLevel === 'high'
      ? 'danger'
      : spoilage?.riskLevel === 'medium'
        ? 'warning'
        : 'success';

  const riskLabel =
    spoilage?.riskLevel === 'high'
      ? isHi
        ? 'उच्च जोखिम (HIGH)'
        : 'HIGH RISK'
      : spoilage?.riskLevel === 'medium'
        ? isHi
          ? 'मध्यम जोखिम (MEDIUM)'
          : 'MEDIUM RISK'
        : isHi
          ? 'कम जोखिम (LOW)'
          : 'LOW RISK';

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
          {freshness === 'live' ? (
            <Badge variant="success">LIVE · Open-Meteo</Badge>
          ) : freshness === 'cached' ? (
            <Badge variant="warning">
              {isHi ? 'कैश्ड · पुराना डेटा' : 'CACHED · STALE'}
            </Badge>
          ) : usingDemoFallback ? (
            <Badge variant="demo">DEMO</Badge>
          ) : null}
          <Button
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => void fetchWeather(district)}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{isHi ? 'ताज़ा करें' : 'Refresh'}</span>
          </Button>
        </div>
      </div>

      {/* Parameter Controls */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <WeatherIcon active className="h-5 w-5 text-green-700" />
                <span>
                  {isHi
                    ? 'लाइव मौसम व फसल खराबी अनुमानक'
                    : 'Live Weather & Crop Spoilage Estimator'}
                </span>
              </CardTitle>
              <CardDescription>
                {isHi
                  ? 'असली Open-Meteo मौसम डेटा के साथ फसल-आधारित खराबी जोखिम और सुरक्षित समय मॉडल।'
                  : 'Real Open-Meteo forecast combined with crop-specific spoilage & shelf-life model estimates.'}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="w-district" className="block text-xs font-semibold text-slate-700">
                {isHi ? 'ज़िला / स्थान' : 'District / Location'}
              </label>
              <Select
                id="w-district"
                wrapperClassName="mt-1"
                value={district}
                onChange={(e) => handleDistrictChange(e.target.value)}
              >
                {DISTRICT_NAMES.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label htmlFor="w-crop" className="block text-xs font-semibold text-slate-700">
                {isHi ? 'फसल चुनें' : 'Select Crop'}
              </label>
              <Select
                id="w-crop"
                wrapperClassName="mt-1"
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
              >
                {Object.values(CROP_PROFILES).map((c) => (
                  <option key={c.id} value={c.id}>
                    {isHi ? c.labelHi : c.labelEn}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label htmlFor="w-harvest-date" className="block text-xs font-semibold text-slate-700">
                {isHi ? 'कटाई की तारीख' : 'Harvest Date'}
              </label>
              <input
                id="w-harvest-date"
                type="date"
                value={harvestDate}
                max={todayIsoDate()}
                onChange={(e) => setHarvestDate(e.target.value)}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
              />
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-700">
              {isHi ? 'वर्तमान भंडारण स्थिति' : 'Current Storage Condition'}
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  {
                    id: 'ambient_open',
                    en: 'Open Ambient',
                    hi: 'खुला तापमान',
                  },
                  {
                    id: 'shaded_ventilated',
                    en: 'Shaded Ventilated',
                    hi: 'छायादार हवादार',
                  },
                  {
                    id: 'cold_storage',
                    en: 'Cold Storage',
                    hi: 'कोल्ड स्टोरेज',
                  },
                ] as { id: StorageCondition; en: string; hi: string }[]
              ).map((cond) => {
                const isActive = storageCondition === cond.id;
                return (
                  <Button
                    key={cond.id}
                    size="sm"
                    variant={isActive ? 'primary' : 'outline'}
                    onClick={() => setStorageCondition(cond.id)}
                  >
                    {cond.id === 'cold_storage' ? (
                      <StorageIcon active={isActive} className="h-3.5 w-3.5" />
                    ) : (
                      <CheckCircleSvg active={isActive} className="h-3.5 w-3.5" />
                    )}
                    <span>{isHi ? cond.hi : cond.en}</span>
                  </Button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Loading / Error / Data States */}
      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : errorMsg && freshness === 'unavailable' && !usingDemoFallback ? (
        <div className="space-y-3">
          <ErrorState
            title={isHi ? 'Open-Meteo मौसम लोड नहीं हो सका' : 'Could Not Load Live Weather'}
            description={errorMsg}
            retryLabel={isHi ? 'पुनः प्रयास करें' : 'Retry'}
            onRetry={() => void fetchWeather(district)}
          />
          <div className="flex justify-end">
            <Button size="sm" variant="secondary" onClick={handleUseDemoWeather}>
              {isHi
                ? 'DEMO संदर्भ तापमान (29°C) से मॉडल जांचें'
                : 'Preview Model with DEMO Reference (29°C)'}
            </Button>
          </div>
        </div>
      ) : (
        <>
          {/* Live Weather + Spoilage Estimate Grid */}
          <div className="grid gap-3.5 lg:grid-cols-2">
            {/* Weather Card */}
            <Card>
              <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <WeatherIcon
                    active={freshness === 'live'}
                    className="h-4.5 w-4.5 text-green-700"
                  />
                  <CardTitle>
                    {freshness === 'live' && weather
                      ? `${isHi ? weather.districtHi : weather.district}, ${weather.state}`
                      : freshness === 'cached' && cachedWeather
                        ? `${cachedWeather.district} (${isHi ? 'कैश्ड' : 'Cached'})`
                        : `${district} (${isHi ? 'संदर्भ' : 'Reference'})`}
                  </CardTitle>
                </div>
                <Badge
                  variant={
                    freshness === 'live'
                      ? 'success'
                      : freshness === 'cached'
                        ? 'warning'
                        : 'demo'
                  }
                >
                  {freshness === 'live'
                    ? 'LIVE · Open-Meteo'
                    : freshness === 'cached'
                      ? isHi
                        ? 'कैश्ड · पुराना डेटा'
                        : 'CACHED · STALE'
                      : 'DEMO'}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-3xl font-extrabold text-slate-900">
                    {activeTempC}°C · {activeHumidityPct}% RH
                  </p>
                  {freshness === 'live' && weather ? (
                    <span className="text-xs font-semibold text-green-800">
                      {isHi ? weather.current.conditionHi : weather.current.conditionEn}
                    </span>
                  ) : freshness === 'cached' && cachedWeather ? (
                    <span className="text-xs font-semibold text-amber-800">
                      {isHi ? cachedWeather.weatherConditionHi : cachedWeather.weatherConditionEn}
                    </span>
                  ) : null}
                </div>

                {weather ? (
                  <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-700">
                    <div className="flex items-center gap-1.5">
                      <Thermometer className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                      <span>
                        {isHi ? 'महसूस:' : 'Feels:'} {weather.current.apparentTempC}°C
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Droplets className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                      <span>
                        {isHi ? 'वर्षा:' : 'Rain:'} {weather.current.precipitationMm} mm
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Wind className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                      <span>
                        {isHi ? 'हवा:' : 'Wind:'} {weather.current.windSpeedKmh} km/h
                      </span>
                    </div>
                  </div>
                ) : null}

                <p className="text-[11px] text-slate-500">
                  {freshness === 'live' && weather
                    ? `${isHi ? 'स्रोत:' : 'Source:'} ${weather.source} · ${new Date(
                        weather.fetchedAtIso
                      ).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                    : freshness === 'cached' && cachedWeather
                      ? `${isHi ? 'अंतिम कैश:' : 'Cached:'} ${formatSyncAgeLabel(
                          cachedWeather.cachedAtIso,
                          language
                        )} (${isHi ? 'ऑफलाइन / लाइव नहीं' : 'Offline / Not Live'})`
                      : isHi
                        ? 'DEMO संदर्भ डेटा (लाइव मौसम उपलब्ध नहीं)'
                        : 'DEMO Reference Data (Live weather unavailable)'}
                </p>

                {/* Weather Alerts */}
                {weather?.alerts?.length ? (
                  <div className="space-y-1.5 border-t border-slate-100 pt-2.5">
                    {weather.alerts.map((al, i) => (
                      <div
                        key={i}
                        className={`flex items-start gap-2 border-l-2 pl-2.5 text-xs ${
                          al.severity === 'warning'
                            ? 'border-amber-500 text-amber-950'
                            : 'border-green-600 text-slate-700'
                        }`}
                      >
                        <AlertSvg
                          active={al.severity === 'warning'}
                          className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        />
                        <div>
                          <p className="font-bold">{isHi ? al.titleHi : al.titleEn}</p>
                          <p className="text-[11px] opacity-90">
                            {isHi ? al.detailHi : al.detailEn}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </CardContent>
            </Card>

            {/* Spoilage Risk & Safe Shelf-Life Model Card */}
            {spoilage ? (
              <Card>
                <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4.5 w-4.5 text-green-700" aria-hidden="true" />
                    <CardTitle>
                      {isHi
                        ? 'खराबी जोखिम व सुरक्षित समय (मॉडल)'
                        : 'Spoilage Risk & Shelf-Life'}
                    </CardTitle>
                  </div>
                  <Badge variant="info">{isHi ? 'मॉडल अनुमान' : 'Model Estimate'}</Badge>
                </CardHeader>

                <CardContent className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={riskBadgeVariant}>
                      {riskLabel} (~{spoilage.riskPctEstimate}% ±{spoilage.uncertaintyPct}%)
                    </Badge>
                    <Badge
                      variant={spoilage.recommendation === 'SELL_NOW' ? 'warning' : 'success'}
                    >
                      {spoilage.recommendation === 'SELL_NOW'
                        ? isHi
                          ? 'सिफ़ारिश: अभी बेचें (SELL NOW)'
                          : 'SELL NOW'
                        : isHi
                          ? 'सिफ़ारिश: स्टोर व प्रतीक्षा (STORE & WAIT)'
                          : 'STORE & WAIT'}
                    </Badge>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-600">
                      {isHi ? 'अनुमानित सुरक्षित भंडारण समय:' : 'Estimated Safe Shelf-Life:'}
                    </p>
                    <p className="text-lg font-extrabold text-slate-900 sm:text-xl">
                      {isHi ? spoilage.shelfLifeRangeHi : spoilage.shelfLifeRangeEn}
                    </p>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-700">
                    <span className="font-bold text-slate-900">
                      {isHi ? 'कारण: ' : 'Why: '}
                    </span>
                    {isHi ? spoilage.reasonHi : spoilage.reasonEn}
                  </p>

                  <button
                    type="button"
                    aria-expanded={showFormula}
                    onClick={() => setShowFormula((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-green-800 hover:underline cursor-pointer"
                  >
                    {showFormula ? (
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>
                      {showFormula
                        ? isHi
                          ? 'मॉडल मान्यताएं व अनिश्चितता छुपाएं'
                          : 'Hide Model Assumptions & Uncertainty'
                        : isHi
                          ? 'मॉडल मान्यताएं व अनिश्चितता देखें'
                          : 'Show Model Assumptions & Uncertainty'}
                    </span>
                  </button>

                  {showFormula ? (
                    <div className="space-y-1.5 border-l-2 border-amber-400 pl-2.5 text-[11px] leading-relaxed text-slate-700">
                      <p className="font-semibold text-slate-900">
                        {isHi ? spoilage.formulaHi : spoilage.formulaEn}
                      </p>
                      <ul className="space-y-0.5">
                        {(isHi ? spoilage.assumptionsHi : spoilage.assumptionsEn).map((a, i) => (
                          <li key={i}>· {a}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ) : null}
          </div>

          {/* 5-Day Live Forecast */}
          {freshness === 'live' && weather?.daily?.length ? (
            <Card>
              <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>
                  {isHi ? '5-दिवसीय मौसम पूर्वानुमान' : '5-Day Open-Meteo Forecast'}
                </CardTitle>
                <Badge variant="success">LIVE · Open-Meteo</Badge>
              </CardHeader>
              <CardContent>
                <div className="grid gap-2.5 sm:grid-cols-5">
                  {weather.daily.map((day) => (
                    <div
                      key={day.date}
                      className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-xs"
                    >
                      <p className="font-bold text-slate-900">{day.date}</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {Math.round(day.tempMinC)}° – {Math.round(day.tempMaxC)}°C
                      </p>
                      <p className="text-[11px] text-slate-600">
                        {isHi ? 'नमी:' : 'RH:'} {Math.round(day.humidityMeanPct)}%
                      </p>
                      <p className="text-[11px] text-slate-600">
                        {isHi ? 'वर्षा:' : 'Rain:'} {day.precipitationMm.toFixed(1)} mm
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}
