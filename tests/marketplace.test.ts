import assert from 'node:assert/strict';
import {
  DEMO_INITIAL_LISTINGS,
  DEMO_INITIAL_OFFERS,
} from '../src/lib/marketplace/marketplaceData.ts';
import {
  acceptOfferAndGenerateReceipt,
  applyCounterOffer,
  createBuyerOffer,
  createHarvestListing,
  formatDealReceiptText,
} from '../src/lib/marketplace/marketplaceEngine.ts';

// 1. Create listing with manual Grade B and XSS sanitization
const created = createHarvestListing({
  farmerId: 'farmer-1',
  farmerName: '<script>Ramesh</script>',
  cropName: 'Onion',
  quantityQuintals: 30,
  expectedPricePerQtl: 2200,
  harvestDate: '2026-12-15',
  district: 'Sikar',
  locationDetail: 'Reengus',
  grade: 'B',
  qualityNotes: 'Cured dry bulbs',
  isDemo: true,
});
assert.equal(created.ok, true);
if (!created.ok) throw new Error('Listing creation failed');
assert.equal(created.listing.grade, 'B');
assert.equal(created.listing.farmerName.includes('<'), false);

// 2. Reject invalid 0 quantity
const badListing = createHarvestListing({
  farmerId: 'farmer-1',
  farmerName: 'Ramesh',
  cropName: 'Onion',
  quantityQuintals: 0,
  expectedPricePerQtl: 2200,
  harvestDate: '2026-12-15',
  district: 'Sikar',
  locationDetail: 'Reengus',
  grade: 'A',
  qualityNotes: '',
  isDemo: true,
});
assert.equal(badListing.ok, false);

// 3. Buyer offer respects buyerVerified = false
const bid = createBuyerOffer({
  listing: created.listing,
  buyerId: 'buyer-1',
  buyerName: 'Sikar FPO',
  buyerType: 'FPO',
  buyerVerified: false,
  offerPricePerQtl: 2100,
  note: 'Pickup ready',
  isDemo: true,
});
assert.equal(bid.ok, true);
if (!bid.ok) throw new Error('Buyer offer failed');
assert.equal(bid.offer.buyerVerified, false);

// 4. Counter-offer + Accept + Digital Receipt
const listings = [created.listing, ...DEMO_INITIAL_LISTINGS];
const offers = [bid.offer, ...DEMO_INITIAL_OFFERS];

const countered = applyCounterOffer(listings, offers, bid.offer.id, 2180);
assert.equal(countered.ok, true);
if (!countered.ok) throw new Error('Counter offer failed');

const accepted = acceptOfferAndGenerateReceipt({
  listings: countered.listings,
  offers: countered.offers,
  offerId: bid.offer.id,
});
assert.equal(accepted.ok, true);
if (!accepted.ok) throw new Error('Accept failed');

assert.equal(accepted.receipt.finalPricePerQtl, 2180);
assert.equal(accepted.receipt.totalAmountInr, 2180 * 30);
assert.equal(accepted.receipt.buyerVerified, false);
assert.ok(accepted.receipt.receiptCode.startsWith('KS-'));

const receiptTxt = formatDealReceiptText(accepted.receipt);
assert.ok(receiptTxt.includes('KISANSETU DIGITAL DEAL RECEIPT'));
assert.ok(receiptTxt.includes('Manual Grade   : Grade B'));
assert.ok(receiptTxt.includes('Unverified KYC'));

console.log('ALL_MARKETPLACE_TESTS_PASSED');
