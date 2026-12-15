import type { BookingStatus } from '@/types/kisansetu';

export interface ColdStorageFacility {
  id: string;
  nameEn: string;
  nameHi: string;
  district: string;
  lat: number;
  lon: number;
  availableQuintals: number;
  availableCrates: number;
  ratePerQtlPerDay: number;
  supportedCrops: string[];
  ownerContactName: string;
  ownerContactPhone: string;
  isDemo: boolean;
}

export interface StorageBookingRecord {
  id: string;
  storageId: string;
  storageNameEn: string;
  storageNameHi: string;
  district: string;
  farmerId: string;
  farmerName: string;
  cropName: string;
  quantityQuintals: number;
  durationDays: number;
  estimatedTotalCostInr: number;
  status: BookingStatus;
  createdAtIso: string;
  updatedAtIso: string;
  isDemo: boolean;
}

export const DEMO_COLD_STORAGES: ColdStorageFacility[] = [
  {
    id: 'cs-jp-agrocool',
    nameEn: 'AgroCool Cold Storage, Bassi',
    nameHi: 'एग्रोकूल कोल्ड स्टोरेज, बस्सी',
    district: 'Jaipur',
    lat: 26.835,
    lon: 76.042,
    availableQuintals: 210,
    availableCrates: 420,
    ratePerQtlPerDay: 35,
    supportedCrops: ['Tomato', 'Potato', 'Onion', 'Cauliflower', 'Mango'],
    ownerContactName: 'Mahendra Sharma [DEMO]',
    ownerContactPhone: '+91-98290-00101 (DEMO)',
    isDemo: true,
  },
  {
    id: 'cs-jp-chomu',
    nameEn: 'Shekhawati FreshVault Cold Chain, Chomu',
    nameHi: 'शेखावाटी फ्रेशवॉल्ट कोल्ड चेन, चौमू',
    district: 'Jaipur',
    lat: 27.163,
    lon: 75.722,
    availableQuintals: 340,
    availableCrates: 680,
    ratePerQtlPerDay: 32,
    supportedCrops: ['Tomato', 'Onion', 'Potato', 'Cauliflower'],
    ownerContactName: 'Rajeshwari Cold Chain [DEMO]',
    ownerContactPhone: '+91-98290-00102 (DEMO)',
    isDemo: true,
  },
  {
    id: 'cs-sk-ringas',
    nameEn: 'Reengus Agro Chillers, Sikar',
    nameHi: 'रींगस एग्रो चिलर्स, सीकर',
    district: 'Sikar',
    lat: 27.367,
    lon: 75.565,
    availableQuintals: 280,
    availableCrates: 560,
    ratePerQtlPerDay: 30,
    supportedCrops: ['Onion', 'Potato', 'Tomato'],
    ownerContactName: 'Kishan Lal Yadav [DEMO]',
    ownerContactPhone: '+91-98290-00103 (DEMO)',
    isDemo: true,
  },
  {
    id: 'cs-kt-hadoti',
    nameEn: 'Hadoti Cold Logistics Hub, Kota',
    nameHi: 'हाड़ौती कोल्ड लॉजिस्टिक्स हब, कोटा',
    district: 'Kota',
    lat: 25.182,
    lon: 75.839,
    availableQuintals: 400,
    availableCrates: 800,
    ratePerQtlPerDay: 31,
    supportedCrops: ['Tomato', 'Potato', 'Onion', 'Cauliflower'],
    ownerContactName: 'Devendra Singh [DEMO]',
    ownerContactPhone: '+91-98290-00104 (DEMO)',
    isDemo: true,
  },
  {
    id: 'cs-in-malwa',
    nameEn: 'Malwa Multi-Chamber Cold Store, Indore',
    nameHi: 'मालवा मल्टी-चैंबर कोल्ड स्टोर, इंदौर',
    district: 'Indore',
    lat: 22.742,
    lon: 75.901,
    availableQuintals: 520,
    availableCrates: 1040,
    ratePerQtlPerDay: 34,
    supportedCrops: ['Potato', 'Onion', 'Tomato', 'Mango'],
    ownerContactName: 'Anil Patidar [DEMO]',
    ownerContactPhone: '+91-98290-00105 (DEMO)',
    isDemo: true,
  },
  {
    id: 'cs-ns-sahayadri',
    nameEn: 'Sahyadri Grape & Onion Cold Hub, Nashik',
    nameHi: 'सह्याद्रि अंगूर व प्याज़ कोल्ड हब, नासिक',
    district: 'Nashik',
    lat: 20.068,
    lon: 73.924,
    availableQuintals: 460,
    availableCrates: 920,
    ratePerQtlPerDay: 38,
    supportedCrops: ['Onion', 'Tomato', 'Mango'],
    ownerContactName: 'Prakash Deshmukh [DEMO]',
    ownerContactPhone: '+91-98290-00106 (DEMO)',
    isDemo: true,
  },
  {
    id: 'cs-ag-yamuna',
    nameEn: 'Yamuna Potato Cold Storage, Agra',
    nameHi: 'यमुना आलू कोल्ड स्टोरेज, आगरा',
    district: 'Agra',
    lat: 27.211,
    lon: 78.042,
    availableQuintals: 650,
    availableCrates: 1300,
    ratePerQtlPerDay: 28,
    supportedCrops: ['Potato', 'Onion', 'Cauliflower'],
    ownerContactName: 'Suresh Verma [DEMO]',
    ownerContactPhone: '+91-98290-00107 (DEMO)',
    isDemo: true,
  },
  {
    id: 'cs-al-mewat',
    nameEn: 'Aravalli Cold Vault, Alwar',
    nameHi: 'अरावली कोल्ड वॉल्ट, अलवर',
    district: 'Alwar',
    lat: 27.581,
    lon: 76.682,
    availableQuintals: 300,
    availableCrates: 600,
    ratePerQtlPerDay: 33,
    supportedCrops: ['Onion', 'Tomato', 'Cauliflower'],
    ownerContactName: 'Harish Meena [DEMO]',
    ownerContactPhone: '+91-98290-00108 (DEMO)',
    isDemo: true,
  },
  {
    id: 'cs-ud-mewar',
    nameEn: 'Mewar Agri Cold Chamber, Udaipur',
    nameHi: 'मेवाड़ एग्रो कोल्ड चैंबर, उदयपुर',
    district: 'Udaipur',
    lat: 24.599,
    lon: 73.765,
    availableQuintals: 240,
    availableCrates: 480,
    ratePerQtlPerDay: 36,
    supportedCrops: ['Tomato', 'Mango', 'Potato'],
    ownerContactName: 'Bhupendra Jain [DEMO]',
    ownerContactPhone: '+91-98290-00109 (DEMO)',
    isDemo: true,
  },
];
