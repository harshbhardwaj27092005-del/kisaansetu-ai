'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, MapPin, Play, Sprout } from 'lucide-react';
import { useAppContext } from '@/context/AppContext';
import type { LiveWeatherResponse } from '@/app/api/weather/route';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import {
  AccountIcon,
  CheckCircleSvg,
  MandiIcon,
  MarketIcon,
  MicIcon,
  OfflineIcon,
  StorageIcon,
  WeatherIcon,
} from '@/components/ui/Icons';

const SAMPLE_VOICE_PHRASES = [
  {
    id: 'onion',
    text: 'मेरे पास 30 क्विंटल प्याज़ सीकर में 2200 रुपये भाव पर है',
    fieldsEn: [
      { label: 'Crop', value: 'Onion' },
      { label: 'Quantity', value: '30 qtl' },
      { label: 'District', value: 'Sikar' },
      { label: 'Expected Price', value: '₹2,200/qtl' },
    ],
    fieldsHi: [
      { label: 'फसल', value: 'प्याज़' },
      { label: 'मात्रा', value: '30 क्विंटल' },
      { label: 'ज़िला', value: 'सीकर' },
      { label: 'अपेक्षित भाव', value: '₹2,200/क्विंटल' },
    ],
    replyEn: 'Rule-based parser extracted Onion (30 qtl), Sikar at ₹2,200/qtl. Editable before submit.',
    replyHi: 'नियम-आधारित पार्सर ने सीकर में 30 क्विंटल प्याज़ (₹2,200/क्विंटल) पहचाना। सबमिट से पहले सुधार योग्य।',
  },
  {
    id: 'tomato',
    text: 'Mere paas 50 quintal tamatar hai',
    fieldsEn: [
      { label: 'Crop', value: 'Tomato' },
      { label: 'Quantity', value: '50 qtl' },
      { label: 'District', value: null },
      { label: 'Expected Price', value: null },
    ],
    fieldsHi: [
      { label: 'फसल', value: 'टमाटर' },
      { label: 'मात्रा', value: '50 क्विंटल' },
      { label: 'ज़िला', value: null },
      { label: 'अपेक्षित भाव', value: null },
    ],
    replyEn: 'Detected Tomato (50 qtl). Farmer selects District & Price in editable fields before publishing.',
    replyHi: '50 क्विंटल टमाटर पहचाना गया। पब्लिश से पहले ज़िला व भाव फ़ील्ड में चुनें।',
  },
  {
    id: 'potato',
    text: 'I have 25 quintals of potato in Agra at 1400',
    fieldsEn: [
      { label: 'Crop', value: 'Potato' },
      { label: 'Quantity', value: '25 qtl' },
      { label: 'District', value: 'Agra' },
      { label: 'Expected Price', value: '₹1,400/qtl' },
    ],
    fieldsHi: [
      { label: 'फसल', value: 'आलू' },
      { label: 'मात्रा', value: '25 क्विंटल' },
      { label: 'ज़िला', value: 'आगरा' },
      { label: 'अपेक्षित भाव', value: '₹1,400/क्विंटल' },
    ],
    replyEn: 'Extracted Potato (25 qtl) in Agra at ₹1,400/qtl. Farmer reviews and sets manual Grade A/B/C.',
    replyHi: 'आगरा में 25 क्विंटल आलू (₹1,400/क्विंटल) पहचाना गया। समीक्षा और मैन्युअल ग्रेड के लिए तैयार।',
  },
] as const;

const QTY = 20;
const MANDI_NET_INR = 29464;

export function GuestLandingShowcase({ onEnterDemo }: { onEnterDemo: () => void }) {
  const { language, isOnline } = useAppContext();
  const isHi = language === 'hi';

  const [weather, setWeather] = useState<LiveWeatherResponse | null>(null);
  const [weatherLoading, setWeatherLoading] = useState<boolean>(true);
  const [localOfferPerQtl, setLocalOfferPerQtl] = useState<number>(1200);
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>('onion');
  const [simOfflinePreview, setSimOfflinePreview] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    async function loadJaipurWeather() {
      if (!isOnline) {
        if (active) {
          setWeather(null);
          setWeatherLoading(false);
        }
        return;
      }
      try {
        const res = await fetch('/api/weather?district=Jaipur', { cache: 'no-store' });
        if (!res.ok) throw new Error('Weather failed');
        const data = (await res.json()) as LiveWeatherResponse;
        if (active && data.isLive) {
          setWeather(data);
        }
      } catch {
        if (active) setWeather(null);
      } finally {
        if (active) setWeatherLoading(false);
      }
    }
    void loadJaipurWeather();
    return () => {
      active = false;
    };
  }, [isOnline]);

  const decision = useMemo(() => {
    const localNet = localOfferPerQtl * QTY;
    const diff = MANDI_NET_INR - localNet;
    const maxVal = Math.max(MANDI_NET_INR, localNet);
    return {
      localNet,
      diff,
      mandiPct: Math.round((MANDI_NET_INR / maxVal) * 100),
      localPct: Math.round((localNet / maxVal) * 100),
    };
  }, [localOfferPerQtl]);

  const activeVoice =
    SAMPLE_VOICE_PHRASES.find((s) => s.id === selectedVoiceId) ?? SAMPLE_VOICE_PHRASES[0];

  const weatherSummaryText = weatherLoading
    ? isHi
      ? 'लोड हो रहा...'
      : 'Loading...'
    : weather
      ? `${weather.current.tempC}°C · ${weather.current.humidityPct}% RH`
      : '14.2°C · 52% RH (DEMO)';

  return (
    <div className="space-y-5">
      {/* 1. Hero + Live Plan Card */}
      <section className="rounded-lg border border-emerald-200 bg-white p-4 sm:p-6">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="softGreen">
                {isHi ? 'हैकाथॉन डेमो · इंटरैक्टिव प्रोटोटाइप' : 'Hackathon Demo · Interactive Prototype'}
              </Badge>
              {weatherLoading ? (
                <Badge variant="neutral">
                  {isHi ? 'Open-Meteo लोड हो रहा...' : 'Checking Open-Meteo...'}
                </Badge>
              ) : weather ? (
                <Badge variant="success">
                  LIVE · Open-Meteo ({weather.current.tempC}°C)
                </Badge>
              ) : (
                <Badge variant="demo">
                  {isHi ? 'सैंपल मौसम (DEMO)' : 'Sample Weather (DEMO)'}
                </Badge>
              )}
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl sm:leading-tight">
              {isHi ? (
                <>
                  आपकी फसल। <span className="text-green-700">सबसे ज़्यादा शुद्ध मुनाफा।</span> कम खराबी।
                </>
              ) : (
                <>
                  Your harvest. <span className="text-green-700">Highest net profit.</span> Lower spoilage.
                </>
              )}
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              {isHi
                ? 'किसानसेतु AI छोटे किसानों को बताता है कि फसल कब बेचें, भाड़ा काटकर किस मंडी में सबसे ज़्यादा मुनाफा मिलेगा, कोल्ड स्टोरेज कब चुनें, और खरीदारों से सीधे कैसे जुड़ें — हिंदी, वॉइस और कम नेटवर्क में भी।'
                : 'KisaanSetu AI checks live Open-Meteo weather, mandi net profit after transport deductions, cold storage tariffs, and buyer offers — in Hindi, by voice, and offline.'}
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button variant="primary" size="md" onClick={onEnterDemo}>
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>{isHi ? 'DEMO किसान डैशबोर्ड खोलें' : 'Try Instant Demo Mode'}</span>
              </Button>
              <Link
                href="/auth"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                <AccountIcon className="h-4 w-4 text-green-700" />
                <span>{isHi ? 'अकाउंट / डेमो' : 'Account / DEMO'}</span>
              </Link>
              <a
                href="#net-math-check"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-sm font-bold text-emerald-950 hover:bg-emerald-100"
              >
                <MandiIcon className="h-4 w-4 text-green-700" />
                <span>{isHi ? 'मंडी गणित जांचें' : 'Test Mandi Math'}</span>
              </a>
            </div>

            <div className="grid gap-2.5 border-t border-slate-100 pt-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                <p className="text-sm font-extrabold text-green-800">+₹5,464</p>
                <p className="text-[11px] text-slate-600">
                  {isHi ? 'स्थानीय ऑफर की तुलना में लाभ (DEMO)' : 'Sample Muhana gain vs local'}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                <p className="text-sm font-extrabold text-green-800">{weatherSummaryText}</p>
                <p className="text-[11px] text-slate-600">
                  {isHi ? 'जयपुर Open-Meteo मौसम' : 'Jaipur Open-Meteo forecast'}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                <p className="text-sm font-extrabold text-green-800">EN / हिंदी + PWA</p>
                <p className="text-[11px] text-slate-600">
                  {isHi ? 'वॉइस एंट्री व ऑफलाइन ड्राफ्ट' : 'Editable voice + offline queue'}
                </p>
              </div>
            </div>
          </div>

          {/* Live Harvest Plan Card */}
          <aside className="rounded-lg bg-emerald-950 p-3 text-white lg:col-span-5">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 text-emerald-100">
                <Sprout className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                <span>{isHi ? 'रमेश की फसल योजना' : 'Sample Farmer Action Plan'}</span>
              </span>
              <Badge variant="demo">DEMO</Badge>
            </div>

            <div className="space-y-3 rounded-lg bg-white p-4 text-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="softGreen">
                  {isHi ? 'श्रेष्ठ शुद्ध मुनाफा' : 'Best Net-Profit Route'}
                </Badge>
                <Badge variant="success">
                  {isHi ? 'मॉडल: सुरक्षित समय' : 'Model: Safe Window'}
                </Badge>
              </div>

              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  {isHi ? 'मुहाना मंडी, जयपुर (28 किमी)' : 'Muhana Mandi, Jaipur (28 km)'}
                </h2>
                <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-green-700" aria-hidden="true" />
                  <span>
                    {isHi
                      ? '20 क्विंटल ग्रेड A टमाटर (मैन्युअल ग्रेड)'
                      : '20 qtl Grade A Tomato (manual grade)'}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                <div>
                  <p className="text-[11px] font-bold uppercase text-green-900">
                    {isHi ? 'अपेक्षित शुद्ध मुनाफा (DEMO)' : 'Expected Net Profit (DEMO)'}
                  </p>
                  <p className="text-2xl font-extrabold text-emerald-950">₹29,464</p>
                </div>
                <Badge variant="success">+₹5,464 vs ₹1,200/qtl</Badge>
              </div>

              <dl className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded border border-slate-200 bg-slate-50 p-2">
                  <dt className="text-[11px] text-slate-500">
                    {isHi ? 'जयपुर मौसम' : 'Jaipur Weather'}
                  </dt>
                  <dd className="mt-0.5 font-bold text-slate-900">{weatherSummaryText}</dd>
                </div>
                <div className="rounded border border-slate-200 bg-slate-50 p-2">
                  <dt className="text-[11px] text-slate-500">
                    {isHi ? 'मॉडल समय (±20%)' : 'Model Shelf-Life (±20%)'}
                  </dt>
                  <dd className="mt-0.5 font-bold text-slate-900">
                    {isHi ? '3.6–5.4 दिन' : '3.6–5.4 days'}
                  </dd>
                </div>
                <div className="rounded border border-slate-200 bg-slate-50 p-2">
                  <dt className="text-[11px] text-slate-500">
                    {isHi ? 'भाड़ा व हैंडलिंग' : 'Mandi Deductions'}
                  </dt>
                  <dd className="mt-0.5 font-bold text-slate-900">−₹2,136</dd>
                </div>
                <div className="rounded border border-slate-200 bg-slate-50 p-2">
                  <dt className="text-[11px] text-slate-500">
                    {isHi ? 'सैंपल खरीदार ऑफर' : 'Sample Top Offer'}
                  </dt>
                  <dd className="mt-0.5 font-bold text-slate-900">
                    ₹1,550/{isHi ? 'क्विं (असत्यापित)' : 'qtl (Unverified)'}
                  </dd>
                </div>
              </dl>
            </div>

            <p className="mt-2 px-1 text-center text-[11px] text-emerald-100/80">
              {isHi
                ? 'ऑनलाइन होने पर Open-Meteo लाइव मौसम · मंडी, स्टोरेज व खरीदार डेटा DEMO हैं।'
                : 'Open-Meteo live weather when online · Mandi, storage & buyer data are DEMO.'}
            </p>
          </aside>
        </div>
      </section>

      {/* 2. Problem Breakdown + Interactive Decision Slider */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>
                {isHi ? 'असली मुनाफा बनाम सिर्फ ऊंचा भाव' : 'Highest Rate vs True Net Profit'}
              </CardTitle>
              <CardDescription>
                {isHi ? '20 क्विंटल ग्रेड A टमाटर तुलना' : '20 qtl Grade A Tomato breakdown'}
              </CardDescription>
            </div>
            <Badge variant="demo">DEMO</Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            <table className="w-full border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-[11px] uppercase text-slate-500">
                  <th className="py-1.5 font-bold">{isHi ? 'मद' : 'Item'}</th>
                  <th className="py-1.5 text-right font-bold">{isHi ? 'स्थानीय' : 'Local'}</th>
                  <th className="py-1.5 text-right font-bold text-green-800">
                    {isHi ? 'मुहाना मंडी' : 'Muhana'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2 text-slate-600">{isHi ? 'भाव / क्विंटल' : 'Rate / qtl'}</td>
                  <td className="py-2 text-right font-semibold">₹1,200</td>
                  <td className="py-2 text-right font-semibold">₹1,580</td>
                </tr>
                <tr>
                  <td className="py-2 text-slate-600">{isHi ? 'कुल बिक्री' : 'Gross Value'}</td>
                  <td className="py-2 text-right font-semibold">₹24,000</td>
                  <td className="py-2 text-right font-semibold">₹31,600</td>
                </tr>
                <tr>
                  <td className="py-2 text-slate-600">
                    {isHi ? 'भाड़ा, हैंडलिंग व शुल्क' : 'Transport & Fees'}
                  </td>
                  <td className="py-2 text-right font-semibold">₹0</td>
                  <td className="py-2 text-right font-semibold text-amber-800">−₹2,136</td>
                </tr>
                <tr className="bg-emerald-50 font-extrabold text-emerald-950">
                  <td className="rounded-l px-2 py-2.5">{isHi ? 'किसान की बचत' : 'Farmer Keeps'}</td>
                  <td className="py-2.5 text-right">₹24,000</td>
                  <td className="rounded-r px-2 py-2.5 text-right text-green-800">₹29,464</td>
                </tr>
              </tbody>
            </table>
            <p className="border-l-2 border-green-700 pl-2.5 text-xs font-semibold text-slate-700">
              {isHi
                ? '“अन्य प्लेटफॉर्म सिर्फ भाव दिखाते हैं। किसानसेतु AI बताता है कि भाड़ा काटकर जेब में कितना बचेगा।”'
                : '“Most tools show headline price. KisaanSetu AI shows what stays in the farmer’s pocket.”'}
            </p>
          </CardContent>
        </Card>

        <Card className="border-emerald-200 bg-emerald-950 text-white lg:col-span-7">
          <div id="net-math-check" className="space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="success">{isHi ? 'इंटरैक्टिव गणित जांच' : 'Interactive Math Check'}</Badge>
              <Badge variant="demo">20 qtl · DEMO</Badge>
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-white sm:text-xl">
                {isHi
                  ? 'स्थानीय खरीदार की बोली बदलें — तुरंत शुद्ध तुलना देखें'
                  : 'Adjust Local Buyer Offer — Watch the Decision Update'}
              </h2>
              <p className="mt-1 text-xs text-emerald-100/80 sm:text-sm">
                {isHi
                  ? '₹2,136 मंडी व भाड़ा खर्च घटाने के बाद मुहाना मंडी (₹29,464) से सीधी तुलना।'
                  : 'Compares against Muhana Mandi net earnings (₹29,464 after ₹2,136 transport & fees).'}
              </p>
            </div>

            <div className="rounded-lg border border-white/15 bg-white/10 p-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="guest-offer-slider" className="text-xs font-semibold text-emerald-100">
                  {isHi ? 'स्थानीय ऑफर (प्रति क्विंटल)' : 'Local Offer (per qtl)'}
                </label>
                <span className="text-lg font-extrabold text-white">
                  ₹{localOfferPerQtl.toLocaleString('en-IN')}/{isHi ? 'क्विंटल' : 'qtl'}
                </span>
              </div>
              <input
                id="guest-offer-slider"
                type="range"
                min={1200}
                max={2200}
                step={25}
                value={localOfferPerQtl}
                onChange={(e) => setLocalOfferPerQtl(Number(e.target.value))}
                className="mt-2.5 w-full cursor-pointer accent-emerald-400"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {[1200, 1500, 2000].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setLocalOfferPerQtl(val)}
                    className={`min-h-[34px] rounded-lg border px-2.5 text-xs font-bold cursor-pointer ${
                      localOfferPerQtl === val
                        ? 'border-white bg-white text-emerald-950'
                        : 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    ₹{val.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 rounded-lg bg-white p-4 text-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-green-800">
                  {decision.diff > 0
                    ? isHi
                      ? 'सिफ़ारिश: मुहाना मंडी जाएं'
                      : 'Recommendation: Go to Muhana Mandi'
                    : decision.diff < 0
                      ? isHi
                        ? 'सिफ़ारिश: स्थानीय बिक्री बेहतर है'
                        : 'Recommendation: Sell Locally'
                      : isHi
                        ? 'बराबर शुद्ध कमाई'
                        : 'Even Net Profit'}
                </span>
                <Badge variant={decision.diff >= 0 ? 'success' : 'warning'}>
                  {decision.diff > 0
                    ? `+₹${decision.diff.toLocaleString('en-IN')}`
                    : decision.diff < 0
                      ? `+₹${Math.abs(decision.diff).toLocaleString('en-IN')} ${isHi ? 'स्थानीय' : 'Local'}`
                      : '₹0'}
                </Badge>
              </div>

              <div className="space-y-2 text-xs">
                <div>
                  <div className="flex justify-between font-semibold text-slate-700">
                    <span>{isHi ? 'मुहाना मंडी (शुद्ध)' : 'Muhana Mandi (Net)'}</span>
                    <span>₹{MANDI_NET_INR.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="mt-1 h-2.5 overflow-hidden rounded bg-slate-200">
                    <div
                      className="h-full rounded bg-green-700 transition-all"
                      style={{ width: `${decision.mandiPct}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between font-semibold text-slate-700">
                    <span>{isHi ? 'स्थानीय खरीदार (बिना भाड़ा)' : 'Local Buyer (No Transport)'}</span>
                    <span>₹{decision.localNet.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="mt-1 h-2.5 overflow-hidden rounded bg-slate-200">
                    <div
                      className="h-full rounded bg-amber-500 transition-all"
                      style={{ width: `${decision.localPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* 3. Voice Parser + Offline Honesty Preview */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MicIcon active className="h-4.5 w-4.5 text-green-700" />
              <CardTitle>
                {isHi ? 'वॉइस कृषि सहायक प्रीव्यू' : 'Rule-Based Voice Parser Preview'}
              </CardTitle>
            </div>
            <Badge variant="neutral">
              {isHi ? 'सबमिट से पहले सुधार योग्य' : 'Editable Before Submit'}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-[11px] font-bold uppercase text-slate-500">
                {isHi ? 'पहचाना गया वाक्य (नियम-आधारित)' : 'Sample Recognized Speech'}
              </p>
              <p className="mt-1 text-sm font-bold text-slate-900">{activeVoice.text}</p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_VOICE_PHRASES.map((item) => (
                <Button
                  key={item.id}
                  size="sm"
                  variant={selectedVoiceId === item.id ? 'primary' : 'outline'}
                  onClick={() => setSelectedVoiceId(item.id)}
                >
                  <CheckCircleSvg active={selectedVoiceId === item.id} className="h-3.5 w-3.5" />
                  <span className="max-w-[240px] truncate">{item.text}</span>
                </Button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(isHi ? activeVoice.fieldsHi : activeVoice.fieldsEn).map((f) => (
                <div
                  key={f.label}
                  className={`rounded border p-2 text-xs ${
                    f.value
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                      : 'border-amber-200 bg-amber-50 text-amber-950'
                  }`}
                >
                  <span className="block text-[10px] font-bold uppercase opacity-75">{f.label}</span>
                  <strong className="mt-0.5 block font-bold">
                    {f.value ?? (isHi ? 'सुधार आवश्यक' : 'Needs Review')}
                  </strong>
                </div>
              ))}
            </div>

            <p className="border-l-2 border-green-700 pl-2.5 text-xs text-slate-600">
              {isHi ? activeVoice.replyHi : activeVoice.replyEn}
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <OfflineIcon active={!simOfflinePreview} className="h-4.5 w-4.5 text-green-700" />
              <CardTitle>{isHi ? 'ऑफलाइन और सिंक कतार' : 'Offline & Stale Cache Mode'}</CardTitle>
            </div>
            <Badge variant={simOfflinePreview ? 'warning' : 'success'}>
              {simOfflinePreview
                ? isHi
                  ? 'ऑफलाइन (टेस्ट)'
                  : 'Offline Test'
                : isHi
                  ? 'ऑनलाइन'
                  : 'Online'}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
              <span className="text-xs font-bold text-slate-800">
                {isHi ? 'ऑफलाइन टेस्ट टॉगल' : 'Preview Stale Cache Banner'}
              </span>
              <Button
                size="sm"
                variant={simOfflinePreview ? 'primary' : 'outline'}
                onClick={() => setSimOfflinePreview((prev) => !prev)}
              >
                {simOfflinePreview
                  ? isHi
                    ? 'ऑनलाइन देखें'
                    : 'Restore Online'
                  : isHi
                    ? 'ऑफलाइन देखें'
                    : 'Simulate Offline'}
              </Button>
            </div>

            <div
              className={`rounded-lg border p-3 text-xs ${
                simOfflinePreview
                  ? 'border-amber-200 bg-amber-50 text-amber-950'
                  : 'border-slate-200 bg-white text-slate-800'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant={simOfflinePreview ? 'warning' : weather ? 'success' : 'demo'}>
                  {simOfflinePreview
                    ? isHi
                      ? 'कैश्ड · पुराना डेटा'
                      : 'CACHED · STALE'
                    : weather
                      ? 'LIVE · Open-Meteo'
                      : 'DEMO'}
                </Badge>
                <span className="text-[11px] opacity-80">
                  {simOfflinePreview
                    ? isHi
                      ? 'अंतिम कैश · लाइव नहीं'
                      : 'Cached · Not Live'
                    : weather
                      ? weather.source
                      : 'DEMO Fallback'}
                </span>
              </div>
              <p className="mt-2 font-bold">
                {isHi ? 'जयपुर मौसम:' : 'Jaipur Weather:'} {weatherSummaryText}
              </p>
              <p className="mt-1 text-[11px]">
                {simOfflinePreview
                  ? isHi
                    ? 'सिंक कतार: 1 लंबित ड्राफ्ट (ऑनलाइन आते ही बाज़ार में जुड़ेगा)'
                    : 'Sync queue: 1 pending draft (auto-syncs to Marketplace online)'
                  : isHi
                    ? 'सिंक कतार: 0 लंबित ड्राफ्ट'
                    : 'Sync queue: 0 pending drafts'}
              </p>
            </div>

            <Link
              href="/offline"
              className="inline-flex min-h-[36px] items-center gap-1 text-xs font-bold text-green-800 hover:underline"
            >
              <span>{isHi ? 'पूर्ण ऑफलाइन व सिंक पेज खोलें' : 'Open Full Offline & Sync Module'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* 4. Quick Links to Working Modules */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          {
            href: '/weather',
            Icon: WeatherIcon,
            titleEn: 'Weather & Spoilage',
            titleHi: 'मौसम व खराबी',
            descEn: 'Open-Meteo + ±20% model',
            descHi: 'Open-Meteo + ±20% अनुमान',
          },
          {
            href: '/mandi',
            Icon: MandiIcon,
            titleEn: 'Mandi Net-Profit',
            titleHi: 'मंडी शुद्ध मुनाफा',
            descEn: 'Compare net earnings',
            descHi: 'भाड़ा काटकर तुलना',
          },
          {
            href: '/storage',
            Icon: StorageIcon,
            titleEn: 'Cold Storage',
            titleHi: 'कोल्ड स्टोरेज',
            descEn: 'Pending owner confirm',
            descHi: 'प्रदाता पुष्टि मॉडल',
          },
          {
            href: '/marketplace',
            Icon: MarketIcon,
            titleEn: 'Buyer Marketplace',
            titleHi: 'खरीदार बाज़ार',
            descEn: 'Manual Grade A/B/C & receipt',
            descHi: 'मैन्युअल ग्रेड व रसीद',
          },
          {
            href: '/assistant',
            Icon: MicIcon,
            titleEn: 'Voice Assistant',
            titleHi: 'वॉइस सहायक',
            descEn: 'Web Speech hi-IN / en-IN',
            descHi: 'हिंदी/अंग्रेज़ी वॉइस एंट्री',
          },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-3.5 transition-colors hover:border-green-700 hover:bg-emerald-50/40"
          >
            <div className="flex items-center gap-2">
              <item.Icon className="h-4.5 w-4.5 text-green-700" />
              <span className="text-sm font-bold text-slate-900">
                {isHi ? item.titleHi : item.titleEn}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600">{isHi ? item.descHi : item.descEn}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
