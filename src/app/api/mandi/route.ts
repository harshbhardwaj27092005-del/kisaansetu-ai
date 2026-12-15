import { NextResponse } from 'next/server';
import { getDemoMandiRates, type MandiRateEntry } from '@/lib/mandi/mandiData';
import { sanitizeText } from '@/lib/validation/auth';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const district = sanitizeText(searchParams.get('district'), 60) || 'Jaipur';
  const crop = sanitizeText(searchParams.get('crop'), 60) || 'Tomato';

  const apiKey = process.env.DATA_GOV_AGMARKNET_API_KEY?.trim();

  if (apiKey) {
    try {
      const url =
        `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070` +
        `?api-key=${encodeURIComponent(apiKey)}` +
        `&format=json&limit=10` +
        `&filters[district]=${encodeURIComponent(district)}` +
        `&filters[commodity]=${encodeURIComponent(crop)}`;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(url, { signal: controller.signal, next: { revalidate: 900 } });
      clearTimeout(timer);

      if (res.ok) {
        const raw = (await res.json()) as {
          records?: Array<{
            market?: string;
            district?: string;
            commodity?: string;
            modal_price?: string;
            min_price?: string;
            max_price?: string;
            arrival_date?: string;
          }>;
        };

        if (raw.records && raw.records.length > 0) {
          const liveEntries: MandiRateEntry[] = raw.records
            .map((rec, i) => {
              const modal = Number(rec.modal_price ?? 0);
              if (!Number.isFinite(modal) || modal <= 0) return null;
              return {
                id: `agmarknet-${i}-${rec.market ?? 'mandi'}`,
                mandiNameEn: `${rec.market ?? 'Mandi'}, ${rec.district ?? district}`,
                mandiNameHi: `${rec.market ?? 'मंडी'}, ${rec.district ?? district}`,
                district: rec.district ?? district,
                distanceKm: 25 + i * 14,
                crop: rec.commodity ?? crop,
                modalPricePerQtl: modal,
                minPricePerQtl: Number(rec.min_price ?? modal),
                maxPricePerQtl: Number(rec.max_price ?? modal),
                handlingPerQtl: 25,
                mandiFeePct: 1.0,
                isDemo: false,
                sourceLabelEn: 'data.gov.in Agmarknet Live API',
                sourceLabelHi: 'data.gov.in एगमार्कनेट लाइव API',
                updatedAtIso: rec.arrival_date || new Date().toISOString(),
              };
            })
            .filter((x): x is MandiRateEntry => x !== null);

          if (liveEntries.length > 0) {
            return NextResponse.json({
              isDemo: false,
              source: 'data.gov.in Agmarknet Live API',
              district,
              crop,
              fetchedAtIso: new Date().toISOString(),
              rates: liveEntries,
            });
          }
        }
      }
    } catch {
      // Fall through cleanly to clearly labelled DEMO reference dataset
    }
  }

  const demoRates = getDemoMandiRates(district, crop);
  return NextResponse.json({
    isDemo: true,
    source: 'DEMO Reference Mandi Dataset (Not Live)',
    district,
    crop,
    fetchedAtIso: demoRates[0]?.updatedAtIso ?? new Date().toISOString(),
    rates: demoRates,
  });
}
