import assert from 'node:assert/strict';
import { estimateCropSpoilage } from '../src/lib/weather/spoilageModel.ts';
import { getDistrictCoord } from '../src/lib/weather/districts.ts';

// 1. District coordinates lookup
const jaipur = getDistrictCoord('jaipur');
assert.equal(jaipur.name, 'Jaipur');
assert.ok(jaipur.lat > 26 && jaipur.lon > 75);

const fallback = getDistrictCoord('UnknownCity');
assert.equal(fallback.name, 'Jaipur');

// 2. High-heat open-ambient Tomato -> HIGH risk & SELL_NOW
const hotTomato = estimateCropSpoilage({
  crop: 'Tomato',
  tempC: 36,
  humidityPct: 82,
  harvestDateIso: '2026-12-13',
  storageCondition: 'ambient_open',
  referenceDateIso: '2026-12-15',
});
assert.equal(hotTomato.riskLevel, 'high');
assert.equal(hotTomato.recommendation, 'SELL_NOW');
assert.equal(hotTomato.uncertaintyPct, 20);
assert.ok(hotTomato.remainingDaysMax > hotTomato.remainingDaysMin);

// 3. Cold-storage Onion harvested today -> LOW risk & STORE_AND_WAIT
const coldOnion = estimateCropSpoilage({
  crop: 'Onion',
  tempC: 24,
  humidityPct: 55,
  harvestDateIso: '2026-12-15',
  storageCondition: 'cold_storage',
  referenceDateIso: '2026-12-15',
});
assert.equal(coldOnion.riskLevel, 'low');
assert.equal(coldOnion.recommendation, 'STORE_AND_WAIT');
assert.ok(coldOnion.remainingDaysMin > hotTomato.remainingDaysMax);

console.log('ALL_SPOILAGE_MODEL_TESTS_PASSED');
