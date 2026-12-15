'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, IndianRupee, RefreshCw, Truck } from 'lucide-react';
import { useAppContext } from '@/context/AppContext';
import { DISTRICT_NAMES } from '@/lib/weather/districts';
import { CROP_PROFILES } from '@/lib/weather/spoilageModel';
import { getSuggestedLocalOffer, type MandiRateEntry } from '@/lib/mandi/mandiData';
import { calculateMandiRankings } from '@/lib/mandi/netProfitEngine';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { AlertSvg, CheckCircleSvg, MandiIcon } from '@/components/ui/Icons';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/StateFeedback';

interface MandiApiPayload {
  isDemo: boolean;
  source: string;
  district: string;
  crop: string;
  fetchedAtIso: string;
  rates: MandiRateEntry[];
}

const QUICK_QUANTITIES = [10, 20, 50, 100];

export function MandiAdvisorModule() {
  const { language, profile } = useAppContext();
  const isHi = language === 'hi';

  const [district, setDistrict] = useState<string>(profile?.district || 'Jaipur');
  const [crop, setCrop] = useState<string>(profile?.primaryCrop || 'Tomato');
  const [quantityQtl, setQuantityQtl] = useState<number>(20);
  const [localOfferPerQtl, setLocalOfferPerQtl] = useState<number>(() =>
    getSuggestedLocalOffer(profile?.primaryCrop || 'Tomato')
  );
  const [transportRatePerKmQtl, setTransportRatePerKmQtl] = useState<number>(2);
  const [otherExpensesInr, setOtherExpensesInr] = useState<number>(200);

  const [rates, setRates] = useState<MandiRateEntry[]>([]);
  const [isDemoSource, setIsDemoSource] = useState<boolean>(true);
  const [sourceTimestamp, setSourceTimestamp] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.district) setDistrict(profile.district);
    if (profile?.primaryCrop) {
      setCrop(profile.primaryCrop);
      setLocalOfferPerQtl(getSuggestedLocalOffer(profile.primaryCrop));
    }
  }, [profile?.district, profile?.primaryCrop]);

  const loadMandiRates = useCallback(async (targetDistrict: string, targetCrop: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/mandi?district=${encodeURIComponent(targetDistrict)}&crop=${encodeURIComponent(
          targetCrop
        )}`,
        { cache: 'no-store' }
      );
      if (!res.ok) {
        setErrorMsg(isHi ? 'मंडी भाव लोड नहीं हो सके।' : 'Failed to load mandi rates.');
        return;
      }
      const data = (await res.json()) as MandiApiPayload;
      setRates(data.rates ?? []);
      setIsDemoSource(Boolean(data.isDemo));
      setSourceTimestamp(data.fetchedAtIso ?? '');
    } catch {
      setErrorMsg(
        isHi
          ? 'मंडी सेवा से संपर्क नहीं हो सका। कृपया पुनः प्रयास करें।'
          : 'Unable to reach mandi rate endpoint. Please retry.'
      );
    } finally {
      setLoading(false);
    }
  }, [isHi]);

  useEffect(() => {
    void loadMandiRates(district, crop);
  }, [district, crop, loadMandiRates]);

  const handleCropChange = (nextCrop: string) => {
    setCrop(nextCrop);
    setLocalOfferPerQtl(getSuggestedLocalOffer(nextCrop));
  };

  const rankings = useMemo(
    () =>
      calculateMandiRankings(rates, {
        quantityQuintals: quantityQtl,
        localBuyerOfferPerQtl: localOfferPerQtl,
        transportRatePerKmPerQtl: transportRatePerKmQtl,
        extraOtherExpensesInr: otherExpensesInr,
      }),
    [rates, quantityQtl, localOfferPerQtl, transportRatePerKmQtl, otherExpensesInr]
  );

  const topMandi = rankings[0] ?? null;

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

        <div className="flex items-center gap-2">
          <Badge variant={isDemoSource ? 'demo' : 'success'}>
            {isDemoSource ? 'DEMO' : 'LIVE · Agmarknet'}
          </Badge>
          <Button
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => void loadMandiRates(district, crop)}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{isHi ? 'ताज़ा करें' : 'Refresh'}</span>
          </Button>
        </div>
      </div>

      {/* Calculator Inputs Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MandiIcon active className="h-5 w-5 text-green-700" />
            <span>
              {isHi
                ? 'स्मार्ट मंडी शुद्ध मुनाफा सलाहकार'
                : 'Smart Mandi Net-Profit Advisor'}
            </span>
          </CardTitle>
          <CardDescription>
            {isHi
              ? 'शुद्ध मुनाफा = कुल बिक्री − परिवहन भाड़ा − हैंडलिंग − मंडी शुल्क व अन्य खर्च।'
              : 'Net Profit = Total Selling Revenue − Transport Cost − Handling Cost − Other Expenses.'}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="m-district" className="block text-xs font-semibold text-slate-700">
                {isHi ? 'ज़िला' : 'District'}
              </label>
              <select
                id="m-district"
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
              <label htmlFor="m-crop" className="block text-xs font-semibold text-slate-700">
                {isHi ? 'फसल' : 'Crop'}
              </label>
              <select
                id="m-crop"
                value={crop}
                onChange={(e) => handleCropChange(e.target.value)}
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
              <label htmlFor="m-local-offer" className="block text-xs font-semibold text-slate-700">
                {isHi ? 'स्थानीय खरीदार ऑफर (₹/क्विंटल)' : 'Local Buyer Offer (₹/qtl)'}
              </label>
              <input
                id="m-local-offer"
                type="number"
                min={0}
                step={10}
                value={localOfferPerQtl}
                onChange={(e) => setLocalOfferPerQtl(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="m-transport-rate" className="block text-xs font-semibold text-slate-700">
                {isHi ? 'भाड़ा दर (₹/किमी/क्विंटल)' : 'Transport Rate (₹/km/qtl)'}
              </label>
              <input
                id="m-transport-rate"
                type="number"
                min={0}
                step={0.5}
                value={transportRatePerKmQtl}
                onChange={(e) =>
                  setTransportRatePerKmQtl(Math.max(0, Number(e.target.value) || 0))
                }
                className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="m-qty" className="block text-xs font-semibold text-slate-700">
                {isHi ? 'मात्रा (क्विंटल में)' : 'Quantity (Quintals)'}
              </label>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <input
                  id="m-qty"
                  type="number"
                  min={1}
                  max={5000}
                  value={quantityQtl}
                  onChange={(e) => setQuantityQtl(Math.max(0, Number(e.target.value) || 0))}
                  className="min-h-[38px] w-28 rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                />
                {QUICK_QUANTITIES.map((q) => {
                  const isActive = quantityQtl === q;
                  return (
                    <Button
                      key={q}
                      size="sm"
                      variant={isActive ? 'primary' : 'outline'}
                      onClick={() => setQuantityQtl(q)}
                    >
                      <CheckCircleSvg active={isActive} className="h-3.5 w-3.5" />
                      <span>
                        {q} {isHi ? 'क्विंटल' : 'qtl'}
                      </span>
                    </Button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="m-other-exp" className="block text-xs font-semibold text-slate-700">
                {isHi ? 'अन्य खर्च — पैकिंग/टोल (₹ कुल)' : 'Other Expenses — Crates/Toll (₹ Total)'}
              </label>
              <input
                id="m-other-exp"
                type="number"
                min={0}
                step={50}
                value={otherExpensesInr}
                onChange={(e) => setOtherExpensesInr(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Content Area */}
      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : errorMsg ? (
        <ErrorState
          title={isHi ? 'मंडी भाव लोड त्रुटि' : 'Failed to Load Mandi Data'}
          description={errorMsg}
          retryLabel={isHi ? 'पुनः प्रयास करें' : 'Retry'}
          onRetry={() => void loadMandiRates(district, crop)}
        />
      ) : !topMandi ? (
        <EmptyState
          title={isHi ? 'मात्रा 0 से अधिक दर्ज करें' : 'Enter a quantity above 0 quintals'}
          description={
            isHi
              ? 'शुद्ध मुनाफा तुलना देखने के लिए कम से कम 1 क्विंटल मात्रा चुनें।'
              : 'Select at least 1 quintal to rank nearby mandis by expected net profit.'
          }
          actionLabel={isHi ? '20 क्विंटल सेट करें' : 'Set 20 Quintals'}
          onAction={() => setQuantityQtl(20)}
        />
      ) : (
        <>
          {/* #1 Recommended Mandi Card */}
          <Card className="border-emerald-300">
            <CardHeader className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <IndianRupee className="h-5 w-5 text-green-700" aria-hidden="true" />
                <CardTitle>
                  {isHi ? '#1 सर्वाधिक शुद्ध मुनाफा मंडी' : '#1 Highest Net-Profit Mandi'}
                </CardTitle>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={topMandi.mandi.isDemo ? 'demo' : 'success'}>
                  {topMandi.mandi.isDemo ? 'DEMO' : 'LIVE'}
                </Badge>
                <Badge variant="success">
                  {isHi ? 'रैंक #1' : 'Rank #1'} · {topMandi.mandi.distanceKm}{' '}
                  {isHi ? 'किमी' : 'km'}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-3">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                <div>
                  <p className="text-lg font-extrabold text-slate-900 sm:text-xl">
                    {isHi ? topMandi.mandi.mandiNameHi : topMandi.mandi.mandiNameEn}
                  </p>
                  <p className="text-xs text-slate-600">
                    {isHi ? topMandi.mandi.sourceLabelHi : topMandi.mandi.sourceLabelEn} ·{' '}
                    {sourceTimestamp
                      ? new Date(sourceTimestamp).toLocaleString('en-IN', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })
                      : ''}
                  </p>
                </div>

                <div className="sm:text-right">
                  <p className="text-2xl font-extrabold text-green-800">
                    ₹{topMandi.netProfitInr.toLocaleString('en-IN')}
                  </p>
                  <p className="text-xs font-bold text-slate-700">
                    ₹{topMandi.netPricePerQtl}/{isHi ? 'क्विंटल शुद्ध' : 'qtl net'}
                  </p>
                </div>
              </div>

              {/* Delta vs Local Buyer Offer */}
              <div
                className={`flex items-center gap-2 border-l-2 pl-2.5 text-xs font-semibold ${
                  topMandi.deltaVsLocalInr >= 0
                    ? 'border-green-600 text-green-900'
                    : 'border-amber-500 text-amber-900'
                }`}
              >
                {topMandi.deltaVsLocalInr >= 0 ? (
                  <CheckCircleSvg active className="h-4 w-4 shrink-0 text-green-700" />
                ) : (
                  <AlertSvg active className="h-4 w-4 shrink-0 text-amber-600" />
                )}
                <span>
                  {topMandi.deltaVsLocalInr >= 0
                    ? isHi
                      ? `स्थानीय खरीदार ऑफर (₹${topMandi.localOfferTotalInr.toLocaleString('en-IN')}) से +₹${topMandi.deltaVsLocalInr.toLocaleString('en-IN')} अतिरिक्त शुद्ध लाभ`
                      : `+₹${topMandi.deltaVsLocalInr.toLocaleString('en-IN')} more than local buyer offer (₹${topMandi.localOfferTotalInr.toLocaleString('en-IN')})`
                    : isHi
                      ? `स्थानीय खरीदार ऑफर ₹${Math.abs(topMandi.deltaVsLocalInr).toLocaleString('en-IN')} बेहतर है — मंडी भाड़ा मुनाफा कम कर रहा है`
                      : `Local buyer offer is better by ₹${Math.abs(topMandi.deltaVsLocalInr).toLocaleString('en-IN')} after transport & mandi costs`}
                </span>
              </div>

              {/* Formula Breakdown */}
              <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-2.5 text-xs sm:grid-cols-4">
                <div>
                  <p className="text-slate-500">{isHi ? 'कुल बिक्री' : 'Gross Revenue'}</p>
                  <p className="font-bold text-slate-900">
                    ₹{topMandi.totalRevenueInr.toLocaleString('en-IN')}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">{isHi ? 'परिवहन भाड़ा' : 'Transport Cost'}</p>
                  <p className="font-bold text-red-700">
                    −₹{topMandi.transportCostInr.toLocaleString('en-IN')}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">{isHi ? 'हैंडलिंग/मज़दूरी' : 'Handling Cost'}</p>
                  <p className="font-bold text-red-700">
                    −₹{topMandi.handlingCostInr.toLocaleString('en-IN')}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">
                    {isHi ? 'शुल्क व अन्य खर्च' : 'Mandi Fee & Other'}
                  </p>
                  <p className="font-bold text-red-700">
                    −₹{topMandi.otherExpensesInr.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* All Nearby Mandis Ranked Comparison */}
          <Card>
            <CardHeader className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>
                  {isHi
                    ? `${district} की नज़दीकी मंडियों की तुलना`
                    : `Ranked Mandi Comparison (${district})`}
                </CardTitle>
                <CardDescription>
                  {isHi
                    ? 'अधिकतम शुद्ध किसान कमाई के क्रम में (स्रोत व समय सहित)'
                    : 'Sorted by highest expected farmer net earnings, with source and timestamp'}
                </CardDescription>
              </div>
              <Badge variant={isDemoSource ? 'demo' : 'success'}>
                {isDemoSource ? 'DEMO' : 'LIVE'}
              </Badge>
            </CardHeader>

            <CardContent className="space-y-3">
              {rankings.map((item) => {
                const isBest = item.rank === 1;
                return (
                  <div
                    key={item.mandi.id}
                    className={`rounded-lg border p-3 ${
                      isBest
                        ? 'border-green-300 bg-emerald-50/40'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={isBest ? 'success' : 'neutral'}>
                            #{item.rank}
                          </Badge>
                          <p className="text-sm font-bold text-slate-900">
                            {isHi ? item.mandi.mandiNameHi : item.mandi.mandiNameEn}
                          </p>
                          <Badge variant={item.mandi.isDemo ? 'demo' : 'success'}>
                            {item.mandi.isDemo ? 'DEMO' : 'LIVE'}
                          </Badge>
                        </div>

                        <p className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                            {item.mandi.distanceKm} {isHi ? 'किमी' : 'km'}
                          </span>
                          <span>·</span>
                          <span>
                            {isHi ? 'भाव:' : 'Modal:'} ₹{item.mandi.modalPricePerQtl}/
                            {isHi ? 'क्विंटल' : 'qtl'} ({item.mandi.minPricePerQtl}–
                            {item.mandi.maxPricePerQtl})
                          </span>
                        </p>
                      </div>

                      <div className="sm:text-right">
                        <p className="text-base font-extrabold text-green-800">
                          ₹{item.netProfitInr.toLocaleString('en-IN')}{' '}
                          <span className="text-xs font-semibold text-slate-600">
                            (₹{item.netPricePerQtl}/{isHi ? 'क्विंटल' : 'qtl'})
                          </span>
                        </p>
                        <p
                          className={`text-xs font-semibold ${
                            item.deltaVsLocalInr >= 0 ? 'text-green-700' : 'text-amber-700'
                          }`}
                        >
                          {item.deltaVsLocalInr >= 0 ? '+' : '−'}₹
                          {Math.abs(item.deltaVsLocalInr).toLocaleString('en-IN')}{' '}
                          {isHi ? 'बनाम स्थानीय ऑफर' : 'vs. local offer'}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-1.5 text-[11px] text-slate-500">
                      <span>
                        {isHi ? 'कुल कटौती:' : 'Total Deductions:'} −₹
                        {item.totalDeductionsInr.toLocaleString('en-IN')} (
                        {isHi ? 'भाड़ा' : 'Trans'} ₹{item.transportCostInr} +{' '}
                        {isHi ? 'हैंडलिंग' : 'Hand'} ₹{item.handlingCostInr} +{' '}
                        {isHi ? 'अन्य' : 'Other'} ₹{item.otherExpensesInr})
                      </span>
                      <span>
                        {isHi ? item.mandi.sourceLabelHi : item.mandi.sourceLabelEn}
                      </span>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
