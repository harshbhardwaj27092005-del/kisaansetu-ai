import assert from 'node:assert/strict';
import { DEMO_COLD_STORAGES } from '../src/lib/storage/storageData.ts';
import {
  buildNewBookingRequest,
  calculateStorageCost,
  canViewOwnerContact,
  matchColdStorages,
  transitionBookingStatus,
} from '../src/lib/storage/storageEngine.ts';

// 1. Storage cost math
const cost = calculateStorageCost(20, 14, 35);
assert.equal(cost.costPerDayInr, 700);
assert.equal(cost.estimatedTotalCostInr, 9800);

// 2. Facility matching sorts same district first
const matched = matchColdStorages(DEMO_COLD_STORAGES, {
  district: 'Jaipur',
  crop: 'Tomato',
  quantityQuintals: 20,
  durationDays: 14,
});
assert.ok(matched.length >= 2);
assert.equal(matched[0].facility.district, 'Jaipur');
assert.ok(matched[0].distanceKm > 0);
assert.equal(matched[0].supportsCrop, true);
assert.equal(matched[0].hasEnoughCapacity, true);

// 3. New booking ALWAYS starts pending_provider_confirmation
const booking = buildNewBookingRequest({
  facility: matched[0].facility,
  farmerId: 'farmer-1',
  farmerName: 'Ramesh',
  cropName: 'Tomato',
  quantityQuintals: 20,
  durationDays: 14,
  isDemo: true,
});
assert.equal(booking.status, 'pending_provider_confirmation');
assert.equal(booking.estimatedTotalCostInr, matched[0].estimatedTotalCostInr);

// 4. Contact hidden for farmer while pending
assert.equal(canViewOwnerContact('farmer', booking.status), false);

// 5. Farmer and Buyer CANNOT confirm booking
const farmerAttempt = transitionBookingStatus(booking, 'farmer', 'confirmed');
assert.equal(farmerAttempt.ok, false);
const buyerAttempt = transitionBookingStatus(booking, 'buyer', 'confirmed');
assert.equal(buyerAttempt.ok, false);

// 6. Storage Owner CAN confirm booking, unlocking authorized contact
const ownerConfirm = transitionBookingStatus(booking, 'storage_owner', 'confirmed');
assert.equal(ownerConfirm.ok, true);
if (ownerConfirm.ok) {
  assert.equal(ownerConfirm.booking.status, 'confirmed');
  assert.equal(canViewOwnerContact('farmer', ownerConfirm.booking.status), true);
}

console.log('ALL_STORAGE_ENGINE_TESTS_PASSED');
