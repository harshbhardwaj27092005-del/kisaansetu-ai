'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Plus, Volume2 } from 'lucide-react';
import { useAppContext } from '@/context/AppContext';
import { DISTRICT_NAMES } from '@/lib/weather/districts';
import { CROP_PROFILES } from '@/lib/weather/spoilageModel';
import { getSuggestedLocalOffer } from '@/lib/mandi/mandiData';
import {
  DEMO_INITIAL_LISTINGS,
  DEMO_INITIAL_OFFERS,
  type DealReceipt,
  type MarketplaceListing,
  type MarketplaceOffer,
} from '@/lib/marketplace/marketplaceData';
import { createHarvestListing } from '@/lib/marketplace/marketplaceEngine';
import { parseVoiceTranscript } from '@/lib/voice/voiceParser';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { CheckCircleSvg, MicIcon } from '@/components/ui/Icons';
import type { CropGrade } from '@/types/kisansetu';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const SAMPLE_PHRASES = [
  'Mere paas 50 quintal tamatar hai',
  'मेरे पास 30 क्विंटल प्याज़ सीकर में 2200 रुपये भाव पर है',
  'I have 25 quintals of potato in Agra at 1400',
  'Jaipur mein aaj ka mausam aur spoilage risk kya hai?',
];

export function VoiceAssistantModule() {
  const router = useRouter();
  const { language, authMode, profile, enterDemoMode, pushToast } = useAppContext();
  const isHi = language === 'hi';

  const [speechLang, setSpeechLang] = useState<'hi-IN' | 'en-IN'>(isHi ? 'hi-IN' : 'en-IN');
  const [speechSupported, setSpeechSupported] = useState<boolean>(false);
  const [listening, setListening] = useState<boolean>(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<string>('Mere paas 50 quintal tamatar hai');

  // Editable confirmation fields before submission
  const [cropName, setCropName] = useState<string>('Tomato');
  const [quantityQtl, setQuantityQtl] = useState<number>(50);
  const [district, setDistrict] = useState<string>(profile?.district || 'Jaipur');
  const [expectedPrice, setExpectedPrice] = useState<number>(
    getSuggestedLocalOffer('Tomato') + 300
  );
  const [grade, setGrade] = useState<CropGrade>('A');

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    setSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const parsed = useMemo(() => parseVoiceTranscript(transcript), [transcript]);

  // Sync newly parsed non-null values into the editable confirmation fields
  useEffect(() => {
    if (parsed.crop) {
      setCropName(parsed.crop);
      if (parsed.expectedPricePerQtl === null) {
        setExpectedPrice(getSuggestedLocalOffer(parsed.crop) + 300);
      }
    }
    if (parsed.quantityQuintals !== null) {
      setQuantityQtl(parsed.quantityQuintals);
    }
    if (parsed.district) {
      setDistrict(parsed.district);
    }
    if (parsed.expectedPricePerQtl !== null) {
      setExpectedPrice(parsed.expectedPricePerQtl);
    }
  }, [parsed.crop, parsed.quantityQuintals, parsed.district, parsed.expectedPricePerQtl]);

  const handleToggleMic = () => {
    setSpeechError(null);

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!Ctor) {
      setSpeechError(
        isHi
          ? 'इस ब्राउज़र में Web Speech API उपलब्ध नहीं है — नीचे टेक्स्ट बॉक्स में सीधे लिखें या सैंपल चुनें।'
          : 'Web Speech API is not supported in this browser — type directly in the editable transcript box or select a sample phrase below.'
      );
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = speechLang;
      rec.continuous = false;
      rec.interimResults = true;

      rec.onresult = (event) => {
        const textParts: string[] = [];
        for (let i = 0; i < event.results.length; i += 1) {
          const item = event.results[i];
          if (item?.[0]?.transcript) {
            textParts.push(item[0].transcript);
          }
        }
        const combined = textParts.join(' ').trim();
        if (combined) setTranscript(combined);
      };

      rec.onerror = (ev) => {
        setListening(false);
        setSpeechError(
          isHi
            ? `माइक त्रुटि (${ev.error || 'denied'}) — आप नीचे टेक्स्ट सुधार कर सबमिट कर सकते हैं।`
            : `Microphone error (${ev.error || 'denied'}) — you can type or edit the transcript directly below.`
        );
      };

      rec.onend = () => {
        setListening(false);
      };

      recognitionRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      setSpeechError(
        isHi
          ? 'माइक्रोफ़ोन शुरू नहीं हो सका। कृपया टेक्स्ट बॉक्स उपयोग करें।'
          : 'Could not start microphone. Use the editable transcript box below.'
      );
    }
  };

  const handleSpeakReply = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      pushToast({
        type: 'warning',
        title: isHi ? 'स्पीकर उपलब्ध नहीं है' : 'Speech output unavailable',
      });
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(isHi ? parsed.replyHi : parsed.replyEn);
    utter.lang = isHi ? 'hi-IN' : 'en-IN';
    window.speechSynthesis.speak(utter);
  };

  const handlePublishFromVoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) enterDemoMode('farmer');

    const res = createHarvestListing({
      farmerId: profile?.id ?? 'demo-farmer-001',
      farmerName: profile?.fullName ?? 'Ramesh Choudhary',
      cropName,
      quantityQuintals: quantityQtl,
      expectedPricePerQtl: expectedPrice,
      harvestDate: new Date().toISOString().slice(0, 10),
      district,
      locationDetail: profile?.locationDetail || district,
      grade,
      qualityNotes: `Voice-assisted entry: "${transcript.trim().slice(0, 80)}"`,
      isDemo: authMode !== 'supabase',
    });

    if (!res.ok) {
      pushToast({ type: 'warning', title: res.error });
      return;
    }

    try {
      const raw = window.localStorage.getItem('kisansetu_demo_marketplace_v1');
      const existing = raw
        ? (JSON.parse(raw) as {
            listings?: MarketplaceListing[];
            offers?: MarketplaceOffer[];
            receipts?: DealReceipt[];
          })
        : {};
      const nextListings = [res.listing, ...(existing.listings ?? DEMO_INITIAL_LISTINGS)];
      const nextOffers = existing.offers ?? DEMO_INITIAL_OFFERS;
      const nextReceipts = existing.receipts ?? [];
      window.localStorage.setItem(
        'kisansetu_demo_marketplace_v1',
        JSON.stringify({ listings: nextListings, offers: nextOffers, receipts: nextReceipts })
      );
    } catch {
      // Ignore storage errors
    }

    pushToast({
      type: 'success',
      title: isHi ? 'वॉइस से फसल लिस्टिंग सेव हुई' : 'Harvest Listing Published from Voice',
      description: `${res.listing.cropName} · ${res.listing.quantityQuintals} qtl (${res.listing.district})`,
    });

    router.push('/marketplace');
  };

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

        <div className="flex items-center gap-2">
          <Badge variant={speechSupported ? 'success' : 'neutral'}>
            {speechSupported
              ? 'Web Speech API Ready'
              : isHi
                ? 'टेक्स्ट / माइक फॉलबैक'
                : 'Manual Text Fallback'}
          </Badge>
          <Badge variant="neutral">
            {isHi ? 'नियम-आधारित पार्सर' : 'Rule-Based Extractor (No Fake LLM)'}
          </Badge>
        </div>
      </div>

      {/* Voice Input Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MicIcon active className="h-5 w-5 text-green-700" />
            <span>
              {isHi
                ? 'वॉइस कृषि सहायक (हिंदी व अंग्रेज़ी)'
                : 'Voice Krishi Assistant (Hindi & English)'}
            </span>
          </CardTitle>
          <CardDescription>
            {isHi
              ? 'ब्राउज़र Web Speech API से बोलकर फसल और मात्रा भरें — सबमिट करने से पहले टेक्स्ट और फ़ील्ड सुधार सकते हैं।'
              : 'Uses browser Web Speech API for speech-to-text and a rule-based Hindi/English parser. Edit the transcript before submitting.'}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          {/* Speech Recognition Language + Mic Button */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap gap-1.5">
              <Button
                size="sm"
                variant={speechLang === 'hi-IN' ? 'primary' : 'outline'}
                onClick={() => setSpeechLang('hi-IN')}
              >
                <CheckCircleSvg active={speechLang === 'hi-IN'} className="h-3.5 w-3.5" />
                <span>{isHi ? 'हिंदी (hi-IN)' : 'Hindi (hi-IN)'}</span>
              </Button>
              <Button
                size="sm"
                variant={speechLang === 'en-IN' ? 'primary' : 'outline'}
                onClick={() => setSpeechLang('en-IN')}
              >
                <CheckCircleSvg active={speechLang === 'en-IN'} className="h-3.5 w-3.5" />
                <span>{isHi ? 'अंग्रेज़ी (en-IN)' : 'English (en-IN)'}</span>
              </Button>
            </div>

            <Button
              size="md"
              variant={listening ? 'danger' : 'primary'}
              onClick={handleToggleMic}
            >
              <MicIcon active={listening} className="h-4 w-4" />
              <span>
                {listening
                  ? isHi
                    ? 'सुनना बंद करें'
                    : 'Stop Listening'
                  : isHi
                    ? 'माइक से बोलें'
                    : 'Start Voice Input'}
              </span>
            </Button>
          </div>

          {speechError ? (
            <p role="alert" className="border-l-2 border-amber-500 pl-2.5 text-xs text-amber-900">
              {speechError}
            </p>
          ) : null}

          {/* Editable Transcript Box */}
          <div>
            <label htmlFor="voice-transcript" className="block text-xs font-bold text-slate-800">
              {isHi
                ? 'पहचाना गया टेक्स्ट (सबमिट से पहले यहाँ सुधार करें)'
                : 'Recognized Speech Transcript (Editable Before Submission)'}
            </label>
            <textarea
              id="voice-transcript"
              rows={2}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder={
                isHi
                  ? 'उदाहरण: Mere paas 50 quintal tamatar hai'
                  : 'Example: Mere paas 50 quintal tamatar hai'
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-slate-900"
            />
          </div>

          {/* Sample Test Phrases */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-600">
              {isHi ? 'त्वरित परीक्षण वाक्य (क्लिक करें):' : 'Sample Phrases for Quick Testing:'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_PHRASES.map((phrase) => {
                const isSelected = transcript.trim() === phrase;
                return (
                  <button
                    key={phrase}
                    type="button"
                    onClick={() => setTranscript(phrase)}
                    className={`rounded border px-2 py-1 text-xs font-medium cursor-pointer ${
                      isSelected
                        ? 'border-green-700 bg-emerald-50 text-green-900'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {phrase}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Assistant Simple Response */}
          <div className="flex flex-col justify-between gap-2 border-t border-slate-100 pt-2.5 sm:flex-row sm:items-center">
            <p className="text-xs font-medium text-slate-800">
              <strong className="text-green-800">
                {isHi ? 'सहायक उत्तर: ' : 'Assistant: '}
              </strong>
              {isHi ? parsed.replyHi : parsed.replyEn}
            </p>
            <Button size="sm" variant="outline" onClick={handleSpeakReply}>
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isHi ? 'सुनें' : 'Speak'}</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Editable Confirmation Form Pre-Filled from Voice */}
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>
              {isHi
                ? 'जांचें और फसल लिस्टिंग सबमिट करें'
                : 'Review & Confirm Harvest Details'}
            </CardTitle>
            <CardDescription>
              {isHi
                ? 'आवाज़ से भरे गए विवरण में किसी भी बदलाव के बाद सीधे बाज़ार में प्रकाशित करें।'
                : 'Verify or edit any extracted value below before publishing to the Farmer–Buyer Marketplace.'}
            </CardDescription>
          </div>
          {parsed.intent === 'weather' ? (
            <Link
              href="/weather"
              className="inline-flex items-center gap-1 text-xs font-bold text-green-700 hover:underline"
            >
              <span>{isHi ? 'मौसम मॉड्यूल खोलें' : 'Open Weather Module'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : parsed.intent === 'mandi' ? (
            <Link
              href="/mandi"
              className="inline-flex items-center gap-1 text-xs font-bold text-green-700 hover:underline"
            >
              <span>{isHi ? 'मंडी तुलना खोलें' : 'Open Mandi Advisor'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : parsed.intent === 'storage' ? (
            <Link
              href="/storage"
              className="inline-flex items-center gap-1 text-xs font-bold text-green-700 hover:underline"
            >
              <span>{isHi ? 'कोल्ड स्टोरेज खोलें' : 'Open Cold Storage'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </CardHeader>

        <CardContent>
          <form onSubmit={handlePublishFromVoice} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="v-crop" className="block text-xs font-semibold text-slate-700">
                  {isHi ? 'फसल' : 'Crop'}
                </label>
                <select
                  id="v-crop"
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
                <label htmlFor="v-qty" className="block text-xs font-semibold text-slate-700">
                  {isHi ? 'मात्रा (क्विंटल)' : 'Quantity (Quintals)'}
                </label>
                <input
                  id="v-qty"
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
                <label htmlFor="v-district" className="block text-xs font-semibold text-slate-700">
                  {isHi ? 'ज़िला' : 'District'}
                </label>
                <select
                  id="v-district"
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
                <label htmlFor="v-price" className="block text-xs font-semibold text-slate-700">
                  {isHi ? 'अपेक्षित भाव (₹/क्विंटल)' : 'Expected Price (₹/qtl)'}
                </label>
                <input
                  id="v-price"
                  type="number"
                  min={1}
                  required
                  value={expectedPrice}
                  onChange={(e) => setExpectedPrice(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-700">
                {isHi ? 'मैन्युअल ग्रेड:' : 'Manual Grade:'}
              </span>
              {(['A', 'B', 'C'] as CropGrade[]).map((g) => (
                <Button
                  key={g}
                  size="sm"
                  variant={grade === g ? 'primary' : 'outline'}
                  onClick={() => setGrade(g)}
                >
                  <CheckCircleSvg active={grade === g} className="h-3.5 w-3.5" />
                  <span>
                    {isHi ? `ग्रेड ${g}` : `Grade ${g}`}
                  </span>
                </Button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <Button type="submit" variant="primary">
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isHi ? 'बाज़ार में लॉट प्रकाशित करें' : 'Publish Lot to Marketplace'}
                </span>
              </Button>
              <Link
                href={`/marketplace?crop=${encodeURIComponent(cropName)}&qty=${quantityQtl}`}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                <span>{isHi ? 'फोटो/विस्तृत फॉर्म खोलें' : 'Open Full Marketplace Form'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
