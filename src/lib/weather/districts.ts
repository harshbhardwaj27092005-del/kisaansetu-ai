export interface DistrictCoord {
  name: string;
  nameHi: string;
  state: string;
  lat: number;
  lon: number;
}

export const DISTRICTS_MAP: Record<string, DistrictCoord> = {
  Jaipur: { name: 'Jaipur', nameHi: 'जयपुर', state: 'Rajasthan', lat: 26.9124, lon: 75.7873 },
  Sikar: { name: 'Sikar', nameHi: 'सीकर', state: 'Rajasthan', lat: 27.6094, lon: 75.1398 },
  Kota: { name: 'Kota', nameHi: 'कोटा', state: 'Rajasthan', lat: 25.2138, lon: 75.8648 },
  Indore: { name: 'Indore', nameHi: 'इंदौर', state: 'Madhya Pradesh', lat: 22.7196, lon: 75.8577 },
  Nashik: { name: 'Nashik', nameHi: 'नासिक', state: 'Maharashtra', lat: 19.9975, lon: 73.7898 },
  Agra: { name: 'Agra', nameHi: 'आगरा', state: 'Uttar Pradesh', lat: 27.1767, lon: 78.0081 },
  Alwar: { name: 'Alwar', nameHi: 'अलवर', state: 'Rajasthan', lat: 27.553, lon: 76.6346 },
  Udaipur: { name: 'Udaipur', nameHi: 'उदयपुर', state: 'Rajasthan', lat: 24.5854, lon: 73.7125 },
};

export function getDistrictCoord(districtName: string): DistrictCoord {
  const normalized = districtName.trim().toLowerCase();
  const match = Object.values(DISTRICTS_MAP).find(
    (d) => d.name.toLowerCase() === normalized
  );
  return match ?? DISTRICTS_MAP.Jaipur;
}

export const DISTRICT_NAMES = Object.keys(DISTRICTS_MAP);
