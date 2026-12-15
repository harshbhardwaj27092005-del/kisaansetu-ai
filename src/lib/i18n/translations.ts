import type { Language, ModuleMeta } from '@/types/kisansetu';

export const MODULES_META: ModuleMeta[] = [
  {
    id: 'dashboard',
    href: '/',
    phase: 2,
    titleEn: 'Farmer Dashboard',
    titleHi: 'किसान डैशबोर्ड',
    summaryEn: 'Unified view of weather alerts, spoilage risk, best mandi, storage & buyer offers.',
    summaryHi: 'मौसम अलर्ट, खराब होने का जोखिम, श्रेष्ठ मंडी, कोल्ड स्टोरेज और खरीदार ऑफर एक जगह।',
    status: 'active',
  },
  {
    id: 'weather',
    href: '/weather',
    phase: 3,
    titleEn: 'Weather & Spoilage',
    titleHi: 'मौसम व खराबी अनुमान',
    summaryEn: 'Live Open-Meteo weather with crop-specific spoilage risk & shelf-life estimates.',
    summaryHi: 'लाइव Open-Meteo मौसम से फसल खराब होने का जोखिम व सुरक्षित समय अनुमान।',
    status: 'active',
  },
  {
    id: 'mandi',
    href: '/mandi',
    phase: 4,
    titleEn: 'Mandi Net-Profit',
    titleHi: 'मंडी शुद्ध मुनाफा',
    summaryEn: 'Compare nearby mandis after transport & handling deductions vs. local offers.',
    summaryHi: 'भाड़ा और खर्च घटाकर नज़दीकी मंडियों का असली शुद्ध मुनाफा तुलना।',
    status: 'active',
  },
  {
    id: 'storage',
    href: '/storage',
    phase: 5,
    titleEn: 'Cold Storage',
    titleHi: 'कोल्ड स्टोरेज',
    summaryEn: 'Nearby storage capacity, ₹/quintal/day cost & provider-confirmed booking requests.',
    summaryHi: 'नज़दीकी कोल्ड स्टोरेज क्षमता, दैनिक किराया और प्रदाता-पुष्ट बुकिंग अनुरोध।',
    status: 'active',
  },
  {
    id: 'marketplace',
    href: '/marketplace',
    phase: 6,
    titleEn: 'Buyer Marketplace',
    titleHi: 'सीधा खरीदार बाज़ार',
    summaryEn: '30-second harvest listing, manual Grade A/B/C, FPO/buyer bids & digital receipts.',
    summaryHi: '30 सेकंड में फसल लिस्टिंग, ग्रेड A/B/C, खरीदार बोली और डिजिटल रसीद।',
    status: 'active',
  },
  {
    id: 'assistant',
    href: '/assistant',
    phase: 7,
    titleEn: 'Voice Krishi Sahayak',
    titleHi: 'वॉइस कृषि सहायक',
    summaryEn: 'Hindi & English speech-to-text entry with editable transcript before submit.',
    summaryHi: 'हिंदी और अंग्रेज़ी में बोलकर फसल दर्ज करें (सबमिट से पहले सुधार सुविधा)।',
    status: 'active',
  },
  {
    id: 'offline',
    href: '/offline',
    phase: 8,
    titleEn: 'Offline & Sync',
    titleHi: 'ऑफलाइन व सिंक',
    summaryEn: 'PWA cache, local draft harvest listings, sync queue & stale-data timestamps.',
    summaryHi: 'कम नेटवर्क में ऑफलाइन ड्राफ्ट सेव करें और इंटरनेट आने पर सिंक करें।',
    status: 'active',
  },
];

export const COPY: Record<
  Language,
  {
    brandName: string;
    brandSub: string;
    tagline: string;
    phaseBadge: string;
    online: string;
    offline: string;
    langToggleLabel: string;
    navLabel: string;
    openMenu: string;
    closeMenu: string;
    heroTitle: string;
    heroDesc: string;
    exploreModules: string;
    uiStateTitle: string;
    uiStateDesc: string;
    stateReady: string;
    stateLoading: string;
    stateEmpty: string;
    stateError: string;
    triggerToast: string;
    toastSampleTitle: string;
    toastSampleDesc: string;
    emptyTitle: string;
    emptyDesc: string;
    emptyCta: string;
    errorTitle: string;
    errorDesc: string;
    retryBtn: string;
    scheduledLabel: string;
    activeShellLabel: string;
    openModuleBtn: string;
    backToDashboard: string;
    phaseNoticeTitle: string;
    phaseNoticeBody: string;
    integrityTitle: string;
    integrityPoints: string[];
  }
> = {
  en: {
    brandName: 'KisanSetu',
    brandSub: 'KisaanSetu AI',
    tagline: 'From Harvest to Highest Value.',
    phaseBadge: 'Phase 9 • Tested & Hardened',
    online: 'Online',
    offline: 'Offline',
    langToggleLabel: 'हिंदी',
    navLabel: 'Primary Navigation',
    openMenu: 'Open navigation menu',
    closeMenu: 'Close navigation menu',
    heroTitle: 'Post-Harvest Decision Co-Pilot for Smallholder Farmers',
    heroDesc:
      'Clean AgriTech workspace built in strict verified phases. Phase 1 establishes the responsive Green & White UI shell, bilingual navigation, and reusable accessible components before connecting live APIs and Supabase in Phases 2–8.',
    exploreModules: 'Platform Modules (Phases 2–8)',
    uiStateTitle: 'UI Feedback & Resilience Preview',
    uiStateDesc:
      'Test loading skeletons, empty states, error recovery, and toast notifications before live data hooks are wired.',
    stateReady: 'Ready View',
    stateLoading: 'Loading Skeleton',
    stateEmpty: 'Empty State',
    stateError: 'Error State',
    triggerToast: 'Show Toast',
    toastSampleTitle: 'Language & UI Ready',
    toastSampleDesc: 'Interactive feedback system is active for all upcoming modules.',
    emptyTitle: 'No harvest lots or weather records loaded yet',
    emptyDesc:
      'Phase 1 intentionally avoids fake sample numbers. Live Open-Meteo weather and Supabase/Demo harvest records connect in Phases 2–3.',
    emptyCta: 'Reset to Ready View',
    errorTitle: 'Simulated Network / API Error State',
    errorDesc:
      'When Open-Meteo or Supabase is unreachable, KisanSetu surfaces clear recovery actions without hiding stale data.',
    retryBtn: 'Recover View',
    scheduledLabel: 'Scheduled',
    activeShellLabel: 'UI Shell Ready',
    openModuleBtn: 'Open Module',
    backToDashboard: 'Back to Dashboard',
    phaseNoticeTitle: 'Module UI Shell Ready',
    phaseNoticeBody:
      'This route and its responsive layout are verified for Phase 1. Real data fetching, Supabase persistence, and business calculators will be integrated in its dedicated phase without any fabricated numbers.',
    integrityTitle: 'Engineering Honesty Commitments',
    integrityPoints: [
      'Weather spoilage risk & shelf-life shown strictly as model estimates with uncertainty.',
      'Mandi rates always display verified source & timestamp; sample rows clearly labelled DEMO.',
      'Cold storage bookings remain Pending until confirmed by the storage provider.',
      'Crop grading is manual (Grade A/B/C) unless a real vision model is integrated.',
    ],
  },
  hi: {
    brandName: 'किसानसेतु',
    brandSub: 'KisaanSetu AI',
    tagline: 'फसल कटाई से सबसे बेहतर दाम तक।',
    phaseBadge: 'चरण 9 • टेस्टेड व सुरक्षित',
    online: 'ऑनलाइन',
    offline: 'ऑफलाइन',
    langToggleLabel: 'English',
    navLabel: 'मुख्य नेविगेशन',
    openMenu: 'मेनू खोलें',
    closeMenu: 'मेनू बंद करें',
    heroTitle: 'छोटे और सीमांत किसानों के लिए स्मार्ट फसल-कटाई सहायक',
    heroDesc:
      'यह AgriTech प्लेटफॉर्म 10 सत्यापित चरणों में बन रहा है। चरण 1 में मोबाइल-फ्रेंडली हरा-सफ़ेद डिज़ाइन, हिंदी/अंग्रेज़ी नेविगेशन और सभी UI स्टेट्स तैयार किए गए हैं।',
    exploreModules: 'प्लेटफॉर्म मॉड्यूल (चरण 2–8)',
    uiStateTitle: 'लोडिंग, खाली और त्रुटि स्टेट परीक्षण',
    uiStateDesc:
      'लाइव API और डेटाबेस जोड़ने से पहले लोडिंग स्केलेटन, खाली स्टेट, एरर रिकवरी और टोस्ट अलर्ट जांचें।',
    stateReady: 'सामान्य दृश्य',
    stateLoading: 'लोडिंग स्केलेटन',
    stateEmpty: 'खाली स्टेट',
    stateError: 'त्रुटि स्टेट',
    triggerToast: 'टोस्ट दिखाएं',
    toastSampleTitle: 'UI सिस्टम तैयार है',
    toastSampleDesc: 'आगामी सभी मॉड्यूल के लिए सूचना और त्रुटि अलर्ट सक्रिय हैं।',
    emptyTitle: 'अभी कोई फसल या मौसम रिकॉर्ड लोड नहीं है',
    emptyDesc:
      'चरण 1 में कोई नकली डेटा नहीं दिखाया गया है। असली Open-Meteo मौसम और डेटाबेस चरण 2–3 में जुड़ेंगे।',
    emptyCta: 'सामान्य दृश्य पर लौटें',
    errorTitle: 'नेटवर्क / API त्रुटि का परीक्षण दृश्य',
    errorDesc:
      'इंटरनेट या सर्वर उपलब्ध न होने पर किसानसेतु साफ़ चेतावनी और दोबारा प्रयास करने का विकल्प देता है।',
    retryBtn: 'पुनः प्रयास करें',
    scheduledLabel: 'आगामी चरण',
    activeShellLabel: 'UI शेल तैयार',
    openModuleBtn: 'मॉड्यूल खोलें',
    backToDashboard: 'डैशबोर्ड पर लौटें',
    phaseNoticeTitle: 'मॉड्यूल UI शेल तैयार है',
    phaseNoticeBody:
      'इस पेज का रिस्पॉन्सिव लेआउट चरण 1 में सत्यापित है। असली API, डेटाबेस और गणना इसके निर्धारित चरण में बिना किसी नकली डेटा के जोड़ी जाएगी।',
    integrityTitle: 'ईमानदार डेटा और मॉडल नियम',
    integrityPoints: [
      'मौसम से खराबी का जोखिम और समय केवल मॉडल अनुमान के रूप में स्पष्ट दिखाया जाएगा।',
      'मंडी भाव में स्रोत और समय दर्ज होगा; सैंपल डेटा हमेशा DEMO लेबल के साथ दिखेगा।',
      'कोल्ड स्टोरेज बुकिंग प्रदाता की पुष्टि तक Pending रहेगी।',
      'फसल ग्रेडिंग (A/B/C) किसान द्वारा मैन्युअल चयनित होगी।',
    ],
  },
};
