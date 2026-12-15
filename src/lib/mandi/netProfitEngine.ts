import type { MandiRateEntry } from './mandiData';

export interface NetProfitInput {
  quantityQuintals: number;
  localBuyerOfferPerQtl: number;
  transportRatePerKmPerQtl: number;
  extraOtherExpensesInr: number;
}

export interface RankedMandiResult {
  rank: number;
  mandi: MandiRateEntry;
  quantityQuintals: number;
  totalRevenueInr: number;
  transportCostInr: number;
  handlingCostInr: number;
  mandiFeeInr: number;
  otherExpensesInr: number;
  totalDeductionsInr: number;
  netProfitInr: number;
  netPricePerQtl: number;
  localOfferTotalInr: number;
  deltaVsLocalInr: number;
}

/**
 * Computes exact farmer net profit using:
 * Net Profit = Total Selling Revenue - Transport Cost - Handling Cost - Other Expenses
 */
export function calculateMandiRankings(
  mandis: MandiRateEntry[],
  input: NetProfitInput
): RankedMandiResult[] {
  const qty = Math.max(0, Number(input.quantityQuintals) || 0);
  if (qty <= 0 || mandis.length === 0) return [];

  const localOffer = Math.max(0, Number(input.localBuyerOfferPerQtl) || 0);
  const transportRate = Math.max(0, Number(input.transportRatePerKmPerQtl) || 0);
  const extraOther = Math.max(0, Number(input.extraOtherExpensesInr) || 0);
  const localOfferTotalInr = Math.round(localOffer * qty);

  const computed = mandis.map((mandi) => {
    const totalRevenueInr = Math.round(mandi.modalPricePerQtl * qty);
    const transportCostInr = Math.round(mandi.distanceKm * transportRate * qty);
    const handlingCostInr = Math.round(mandi.handlingPerQtl * qty);
    const mandiFeeInr = Math.round(totalRevenueInr * (mandi.mandiFeePct / 100));
    const otherExpensesInr = mandiFeeInr + Math.round(extraOther);
    const totalDeductionsInr = transportCostInr + handlingCostInr + otherExpensesInr;
    const netProfitInr = totalRevenueInr - totalDeductionsInr;
    const netPricePerQtl = Math.round(netProfitInr / qty);
    const deltaVsLocalInr = netProfitInr - localOfferTotalInr;

    return {
      rank: 0,
      mandi,
      quantityQuintals: qty,
      totalRevenueInr,
      transportCostInr,
      handlingCostInr,
      mandiFeeInr,
      otherExpensesInr,
      totalDeductionsInr,
      netProfitInr,
      netPricePerQtl,
      localOfferTotalInr,
      deltaVsLocalInr,
    };
  });

  computed.sort((a, b) => b.netProfitInr - a.netProfitInr);

  return computed.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));
}
