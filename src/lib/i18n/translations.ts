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
    titleHi: 'खरीदार बाज़ार',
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
    phaseBadge: 'Hackathon Demo · Interactive Prototype',
    online: 'Online',
    offline: 'Offline',
    langToggleLabel: 'हिंदी',
    navLabel: 'Primary Navigation',
    openMenu: 'Open navigation menu',
    closeMenu: 'Close navigation menu',
    heroTitle: 'Post-Harvest Decision Co-Pilot for Smallholder Farmers',
    heroDesc:
      'Interactive AgriTech prototype using live Open-Meteo weather with transparent spoilage modeling, net-profit mandi comparison, storage matching, marketplace workflows, voice entry, and offline draft sync.',
    exploreModules: 'Platform Modules',
    uiStateTitle: 'Demo Tools: UI State & Resilience Preview',
    uiStateDesc:
      'Optional prototype controls to preview loading skeletons, empty states, error recovery, and toasts.',
    stateReady: 'Ready View',
    stateLoading: 'Loading Skeleton',
    stateEmpty: 'Empty State',
    stateError: 'Error State',
    triggerToast: 'Show Toast',
    toastSampleTitle: 'Language & UI Ready',
    toastSampleDesc: 'Interactive feedback system is active for this session.',
    emptyTitle: 'No harvest lots or weather records loaded yet',
    emptyDesc:
      'Simulated empty state for UI inspection. Click Reset to return to the active prototype view.',
    emptyCta: 'Reset to Ready View',
    errorTitle: 'Simulated Network / API Error State',
    errorDesc:
      'When Open-Meteo is unreachable, KisanSetu marks cached data as stale instead of displaying old readings as live.',
    retryBtn: 'Recover View',
    scheduledLabel: 'Scheduled',
    activeShellLabel: 'Demo Active',
    openModuleBtn: 'Open Module',
    backToDashboard: 'Back to Dashboard',
    phaseNoticeTitle: 'Prototype Module',
    phaseNoticeBody:
      'Uses live Open-Meteo weather when online and clearly labelled DEMO sample records for mandi rates, storages, and marketplace entries.',
    integrityTitle: 'Engineering Honesty Commitments',
    integrityPoints: [
      'Weather spoilage risk & shelf-life are model estimates with ±20% uncertainty, never exact guarantees.',
      'Mandi rates, cold storages & marketplace lots are DEMO sample records unless live feeds are configured.',
      'Cold storage bookings remain Pending until confirmed by a Storage Owner in the demo flow.',
      'Crop grading is strictly manual (Grade A/B/C) with no fake AI photo grading claims.',
    ],
  },
  hi: {
    brandName: 'किसानसेतु',
    brandSub: 'KisaanSetu AI',
    tagline: 'फसल कटाई से सबसे बेहतर दाम तक।',
    phaseBadge: 'हैकाथॉन डेमो · इंटरैक्टिव प्रोटोटाइप',
    online: 'ऑनलाइन',
    offline: 'ऑफलाइन',
    langToggleLabel: 'English',
    navLabel: 'मुख्य नेविगेशन',
    openMenu: 'मेनू खोलें',
    closeMenu: 'मेनू बंद करें',
    heroTitle: 'छोटे और सीमांत किसानों के लिए स्मार्ट फसल-कटाई सहायक',
    heroDesc:
      'लाइव Open-Meteo मौसम, फसल खराबी मॉडल अनुमान, शुद्ध-मुनाफा मंडी तुलना, कोल्ड स्टोरेज मिलान, खरीदार बाज़ार, वॉइस एंट्री और ऑफलाइन ड्राफ्ट सिंक के साथ इंटरैक्टिव प्रोटोटाइप।',
    exploreModules: 'प्लेटफॉर्म मॉड्यूल',
    uiStateTitle: 'डेमो टूल्स: UI स्टेट और रीज़िलिएंस प्रीव्यू',
    uiStateDesc:
      'लोडिंग स्केलेटन, खाली स्टेट, एरर रिकवरी और टोस्ट अलर्ट जांचने के लिए वैकल्पिक प्रोटोटाइप टूल्स।',
    stateReady: 'सामान्य दृश्य',
    stateLoading: 'लोडिंग स्केलेटन',
    stateEmpty: 'खाली स्टेट',
    stateError: 'त्रुटि स्टेट',
    triggerToast: 'टोस्ट दिखाएं',
    toastSampleTitle: 'भाषा व UI सिस्टम सक्रिय',
    toastSampleDesc: 'इंटरैक्टिव सूचना और त्रुटि अलर्ट इस सत्र में सक्रिय हैं।',
    emptyTitle: 'अभी कोई फसल या मौसम रिकॉर्ड लोड नहीं है',
    emptyDesc:
      'UI निरीक्षण के लिए सिम्युलेटेड खाली स्टेट। सक्रिय डेमो पर लौटने के लिए रीसेट दबाएं।',
    emptyCta: 'सामान्य दृश्य पर लौटें',
    errorTitle: 'नेटवर्क / API त्रुटि का परीक्षण दृश्य',
    errorDesc:
      'Open-Meteo उपलब्ध न होने पर किसानसेतु पुराने कैश्ड डेटा को लाइव दिखाने के बजाय स्पष्ट चेतावनी देता है।',
    retryBtn: 'सामान्य दृश्य पर लौटें',
    scheduledLabel: 'आगामी',
    activeShellLabel: 'डेमो सक्रिय',
    openModuleBtn: 'मॉड्यूल खोलें',
    backToDashboard: 'डैशबोर्ड पर लौटें',
    phaseNoticeTitle: 'प्रोटोटाइप मॉड्यूल',
    phaseNoticeBody:
      'ऑनलाइन होने पर लाइव Open-Meteo मौसम उपयोग होता है; मंडी, कोल्ड स्टोरेज और बाज़ार सैंपल स्पष्ट DEMO लेबल के साथ दिखते हैं।',
    integrityTitle: 'ईमानदार डेटा और मॉडल नियम',
    integrityPoints: [
      'मौसम से खराबी का जोखिम और सुरक्षित समय ±20% अनिश्चितता के साथ केवल मॉडल अनुमान हैं।',
      'मंडी, कोल्ड स्टोरेज व बाज़ार लॉट सैंपल DEMO डेटा हैं (नकली लाइव मंडी या KYC दावा नहीं)।',
      'कोल्ड स्टोरेज बुकिंग स्टोरेज मालिक की पुष्टि तक Pending रहती है।',
      'फसल ग्रेडिंग (A/B/C) पूरी तरह मैन्युअल है (नकली AI फोटो जांच नहीं)।',
    ],
  },
};
