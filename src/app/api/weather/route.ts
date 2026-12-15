import { NextResponse } from 'next/server';
import { getDistrictCoord } from '@/lib/weather/districts';

export interface DailyForecastItem {
  date: string;
  tempMaxC: number;
  tempMinC: number;
  precipitationMm: number;
  humidityMeanPct: number;
  weatherCode: number;
}

export interface WeatherAlertItem {
  severity: 'warning' | 'info';
  titleEn: string;
  titleHi: string;
  detailEn: string;
  detailHi: string;
}

export interface LiveWeatherResponse {
  isLive: true;
  source: 'Open-Meteo Forecast API';
  district: string;
  districtHi: string;
  state: string;
  latitude: number;
  longitude: number;
  fetchedAtIso: string;
  current: {
    tempC: number;
    apparentTempC: number;
    humidityPct: number;
    precipitationMm: number;
    windSpeedKmh: number;
    weatherCode: number;
    conditionEn: string;
    conditionHi: string;
  };
  daily: DailyForecastItem[];
  alerts: WeatherAlertItem[];
}

function describeWmoCode(code: number): { en: string; hi: string } {
  if (code === 0) return { en: 'Clear sky', hi: 'साफ़ आसमान' };
  if (code <= 3) return { en: 'Partly cloudy', hi: 'आंशिक बादल' };
  if (code <= 48) return { en: 'Fog / mist', hi: 'कोहरा / धुंध' };
  if (code <= 67) return { en: 'Rain / drizzle', hi: 'बारिश / बूंदाबांदी' };
  if (code <= 77) return { en: 'Cold / sleet', hi: 'ठंड / ओले' };
  if (code <= 82) return { en: 'Rain showers', hi: 'तेज़ बौछारें' };
  return { en: 'Thunderstorm risk', hi: 'आंधी-तूफ़ान की संभावना' };
}

function buildAlerts(
  currentTemp: number,
  currentHumidity: number,
  daily: DailyForecastItem[]
): WeatherAlertItem[] {
  const alerts: WeatherAlertItem[] = [];
  const maxUpcomingTemp = daily.reduce((m, d) => Math.max(m, d.tempMaxC), currentTemp);
  const maxRain = daily.reduce((m, d) => Math.max(m, d.precipitationMm), 0);

  if (maxUpcomingTemp >= 33) {
    alerts.push({
      severity: 'warning',
      titleEn: `High Heat Alert (up to ${Math.round(maxUpcomingTemp)}°C)`,
      titleHi: `उच्च तापमान चेतावनी (${Math.round(maxUpcomingTemp)}°C तक)`,
      detailEn:
        'High daytime heat accelerates leafy and tomato moisture loss. Harvest early morning and keep produce shaded.',
      detailHi:
        'दिन की तेज़ गर्मी से टमाटर व सब्ज़ियों में नमी जल्दी घटती है। सुबह कटाई करें और छाया में रखें।',
    });
  }

  if (currentHumidity >= 75) {
    alerts.push({
      severity: 'warning',
      titleEn: `High Humidity Fungal Risk (${Math.round(currentHumidity)}% RH)`,
      titleHi: `उच्च नमी व फफूंद जोखिम (${Math.round(currentHumidity)}% RH)`,
      detailEn:
        'Elevated humidity increases rot risk in closed sacks. Ensure ventilated crates or cold storage.',
      detailHi:
        'अधिक नमी में बंद बोरों में सड़न बढ़ती है। हवादार क्रेट या कोल्ड स्टोरेज का उपयोग करें।',
    });
  }

  if (maxRain >= 2) {
    alerts.push({
      severity: 'warning',
      titleEn: `Rain Forecast (${maxRain.toFixed(1)} mm max/day)`,
      titleHi: `बारिश का पूर्वानुमान (${maxRain.toFixed(1)} मिमी/दिन)`,
      detailEn:
        'Cover harvested lots during transit and avoid damp ground storage to prevent spoilage.',
      detailHi:
        'परिवहन के समय फसल को ढककर रखें और गीली ज़मीन पर भंडारण से बचें।',
    });
  }

  if (alerts.length === 0) {
    alerts.push({
      severity: 'info',
      titleEn: 'Moderate Post-Harvest Weather Window',
      titleHi: 'फसल भंडारण व परिवहन के लिए सामान्य मौसम',
      detailEn:
        'No extreme heat or heavy rain forecast in the next 5 days. Standard shaded ventilation remains helpful.',
      detailHi:
        'अगले 5 दिनों में अत्यधिक गर्मी या भारी बारिश की चेतावनी नहीं है। छायादार व हवादार भंडारण बनाए रखें।',
    });
  }

  return alerts;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const districtParam = searchParams.get('district') ?? 'Jaipur';
  const coord = getDistrictCoord(districtParam);

  const openMeteoUrl =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${coord.lat}&longitude=${coord.lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,relative_humidity_2m_mean,weather_code` +
    `&forecast_days=5&timezone=Asia%2FKolkata`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    const res = await fetch(openMeteoUrl, {
      signal: controller.signal,
      next: { revalidate: 300 },
    });
    clearTimeout(timer);

    if (!res.ok) {
      return NextResponse.json(
        {
          isLive: false,
          error: `Open-Meteo returned HTTP ${res.status}`,
        },
        { status: 502 }
      );
    }

    const raw = (await res.json()) as {
      current?: {
        temperature_2m?: number;
        apparent_temperature?: number;
        relative_humidity_2m?: number;
        precipitation?: number;
        wind_speed_10m?: number;
        weather_code?: number;
      };
      daily?: {
        time?: string[];
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
        precipitation_sum?: number[];
        relative_humidity_2m_mean?: number[];
        weather_code?: number[];
      };
    };

    if (!raw.current || !raw.daily?.time?.length) {
      return NextResponse.json(
        { isLive: false, error: 'Incomplete forecast data from Open-Meteo.' },
        { status: 502 }
      );
    }

    const daily: DailyForecastItem[] = raw.daily.time.map((date, idx) => ({
      date,
      tempMaxC: Number(raw.daily?.temperature_2m_max?.[idx] ?? 0),
      tempMinC: Number(raw.daily?.temperature_2m_min?.[idx] ?? 0),
      precipitationMm: Number(raw.daily?.precipitation_sum?.[idx] ?? 0),
      humidityMeanPct: Number(raw.daily?.relative_humidity_2m_mean?.[idx] ?? 50),
      weatherCode: Number(raw.daily?.weather_code?.[idx] ?? 0),
    }));

    const tempC = Number(raw.current.temperature_2m ?? 0);
    const humidityPct = Number(raw.current.relative_humidity_2m ?? 50);
    const wmo = describeWmoCode(Number(raw.current.weather_code ?? 0));

    const payload: LiveWeatherResponse = {
      isLive: true,
      source: 'Open-Meteo Forecast API',
      district: coord.name,
      districtHi: coord.nameHi,
      state: coord.state,
      latitude: coord.lat,
      longitude: coord.lon,
      fetchedAtIso: new Date().toISOString(),
      current: {
        tempC,
        apparentTempC: Number(raw.current.apparent_temperature ?? tempC),
        humidityPct,
        precipitationMm: Number(raw.current.precipitation ?? 0),
        windSpeedKmh: Number(raw.current.wind_speed_10m ?? 0),
        weatherCode: Number(raw.current.weather_code ?? 0),
        conditionEn: wmo.en,
        conditionHi: wmo.hi,
      },
      daily,
      alerts: buildAlerts(tempC, humidityPct, daily),
    };

    return NextResponse.json(payload);
  } catch {
    return NextResponse.json(
      {
        isLive: false,
        error: 'Unable to reach Open-Meteo Weather API right now. Check network connectivity.',
      },
      { status: 503 }
    );
  }
}
