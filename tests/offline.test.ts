import assert from 'node:assert/strict';
import {
  createOfflineDraft,
  formatSyncAgeLabel,
  isSnapshotStale,
  syncPendingDraftsPure,
} from '../src/lib/offline/offlineStore.ts';
import { DEMO_INITIAL_LISTINGS } from '../src/lib/marketplace/marketplaceData.ts';

function run() {
  const nowMs = Date.parse('2026-12-15T12:00:00.000Z');
  const fiveMinAgoIso = '2026-12-15T11:55:00.000Z';
  const twoHoursAgoIso = '2026-12-15T10:00:00.000Z';

  // 1. Stale detection: offline ALWAYS forces stale so cached data is never presented as live
  assert.equal(
    isSnapshotStale(fiveMinAgoIso, false, nowMs),
    true,
    'Offline snapshot must always be marked stale'
  );
  assert.equal(
    isSnapshotStale(twoHoursAgoIso, true, nowMs),
    true,
    'Snapshot older than 30 mins must be marked stale even online'
  );
  assert.equal(
    isSnapshotStale(fiveMinAgoIso, true, nowMs),
    false,
    'Fresh snapshot online within 30 mins should not be stale'
  );

  // 2. Bilingual age labels
  assert.equal(formatSyncAgeLabel(fiveMinAgoIso, 'en', nowMs), '5 min ago');
  assert.equal(formatSyncAgeLabel(fiveMinAgoIso, 'hi', nowMs), '5 मिनट पहले सिंक');

  // 3. Draft creation & sanitization
  const badDraft = createOfflineDraft({
    cropName: 'T',
    quantityQuintals: 0,
    expectedPricePerQtl: 1500,
    district: 'Jaipur',
    locationDetail: 'Bassi',
    grade: 'A',
    qualityNotes: 'Fresh',
  });
  assert.equal(badDraft.ok, false);

  const created = createOfflineDraft({
    cropName: 'Tomato',
    quantityQuintals: 40,
    expectedPricePerQtl: 1650,
    district: 'Jaipur',
    locationDetail: '<script>Chomu</script>',
    grade: 'B',
    qualityNotes: 'Dry ventilated crates',
  });
  assert.equal(created.ok, true);
  if (!created.ok) throw new Error('Expected valid draft');
  assert.equal(created.draft.syncStatus, 'pending_sync');
  assert.equal(created.draft.locationDetail.includes('<'), false);

  // 4. Sync behavior: refused while offline, completes once online
  const offlineSyncAttempt = syncPendingDraftsPure([created.draft], DEMO_INITIAL_LISTINGS, {
    isOnline: false,
    farmerId: 'demo-farmer-001',
    farmerName: 'Ramesh Choudhary',
    isDemo: true,
  });
  assert.equal(offlineSyncAttempt.syncedCount, 0);
  assert.equal(offlineSyncAttempt.drafts[0].syncStatus, 'pending_sync');
  assert.equal(offlineSyncAttempt.listings.length, DEMO_INITIAL_LISTINGS.length);

  const onlineSync = syncPendingDraftsPure([created.draft], DEMO_INITIAL_LISTINGS, {
    isOnline: true,
    farmerId: 'demo-farmer-001',
    farmerName: 'Ramesh Choudhary',
    isDemo: true,
  });
  assert.equal(onlineSync.syncedCount, 1);
  assert.equal(onlineSync.drafts[0].syncStatus, 'synced');
  assert.ok(onlineSync.drafts[0].syncedAtIso);
  assert.equal(onlineSync.listings.length, DEMO_INITIAL_LISTINGS.length + 1);
  assert.equal(onlineSync.listings[0].grade, 'B');
  assert.equal(onlineSync.listings[0].cropName, 'Tomato');

  // 5. Already synced draft should not duplicate on second run
  const secondSync = syncPendingDraftsPure(onlineSync.drafts, onlineSync.listings, {
    isOnline: true,
    farmerId: 'demo-farmer-001',
    farmerName: 'Ramesh Choudhary',
    isDemo: true,
  });
  assert.equal(secondSync.syncedCount, 0);
  assert.equal(secondSync.listings.length, onlineSync.listings.length);

  console.log('ALL OFFLINE PWA UNIT TESTS PASSED');
}

run();
