import assert from 'node:assert/strict';
import { getDemoMandiRates, getSuggestedLocalOffer } from '../src/lib/mandi/mandiData.ts';
import { calculateMandiRankings } from '../src/lib/mandi/netProfitEngine.ts';

const jaipurTomatoes = getDemoMandiRates('Jaipur', 'Tomato');
assert.ok(jaipurTomatoes.length >= 3);
assert.equal(jaipurTomatoes[0].isDemo, true);
assert.ok(jaipurTomatoes[0].sourceLabelEn.includes('DEMO'));
assert.ok(jaipurTomatoes[0].updatedAtIso.length > 0);

// Verify exact formula on 20 quintals
const ranked = calculateMandiRankings(jaipurTomatoes, {
  quantityQuintals: 20,
  localBuyerOfferPerQtl: 1200,
  transportRatePerKmPerQtl: 2,
  extraOtherExpensesInr: 200,
});

assert.equal(ranked.length, jaipurTomatoes.length);
for (let i = 0; i < ranked.length; i++) {
  const r = ranked[i];
  assert.equal(r.rank, i + 1);
  assert.equal(
    r.netProfitInr,
    r.totalRevenueInr - r.transportCostInr - r.handlingCostInr - r.otherExpensesInr
  );
  if (i > 0) {
    assert.ok(ranked[i - 1].netProfitInr >= r.netProfitInr);
  }
}

// High transport rate should favor closer Bassi/Muhana over distant Dausa
const highTransport = calculateMandiRankings(jaipurTomatoes, {
  quantityQuintals: 20,
  localBuyerOfferPerQtl: getSuggestedLocalOffer('Tomato'),
  transportRatePerKmPerQtl: 10,
  extraOtherExpensesInr: 0,
});
assert.notEqual(highTransport[0].mandi.id, 'jp-dausa');

// Zero quantity returns empty list
const empty = calculateMandiRankings(jaipurTomatoes, {
  quantityQuintals: 0,
  localBuyerOfferPerQtl: 1200,
  transportRatePerKmPerQtl: 2,
  extraOtherExpensesInr: 0,
});
assert.equal(empty.length, 0);

console.log('ALL_MANDI_ENGINE_TESTS_PASSED');
