import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  isValidEmail,
  sanitizeText,
  validateRole,
  validateSignInInput,
  validateSignUpInput,
} from '../src/lib/validation/auth.ts';
import { createHarvestListing } from '../src/lib/marketplace/marketplaceEngine.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function walkFiles(dir: string, exts: string[]): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

function run() {
  // 1. Auth input sanitization & validation checks
  assert.equal(sanitizeText('<script>alert(1)</script>Jaipur   Block', 80), 'scriptalert(1)/scriptJaipur Block');
  assert.equal(isValidEmail('farmer@kisansetu.in'), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(validateRole('admin'), 'farmer');
  assert.equal(validateRole('storage_owner'), 'storage_owner');

  const weakSignup = validateSignUpInput({
    email: 'farmer@kisansetu.in',
    password: '123',
    fullName: 'Ramesh',
    district: 'Jaipur',
  });
  assert.equal(weakSignup.valid, false);

  const validSignup = validateSignUpInput({
    email: '  FARMER@KisanSetu.IN ',
    password: 'StrongPassword#2026',
    fullName: '<b>Ramesh</b> Choudhary',
    district: 'Jaipur',
    role: 'superuser',
    preferredLanguage: 'hi',
  });
  assert.equal(validSignup.valid, true);
  assert.equal(validSignup.sanitized?.email, 'farmer@kisansetu.in');
  assert.equal(validSignup.sanitized?.role, 'farmer');
  assert.equal(validSignup.sanitized?.fullName.includes('<'), false);

  const badLogin = validateSignInInput({ email: 'bad', password: 'abc' });
  assert.equal(badLogin.valid, false);

  // 2. Raster-only photo URL enforcement (blocks SVG script payloads / javascript: URIs)
  const svgAttack = createHarvestListing({
    farmerId: 'f1',
    farmerName: 'Farmer',
    cropName: 'Tomato',
    quantityQuintals: 20,
    expectedPricePerQtl: 1600,
    harvestDate: '2026-12-15',
    district: 'Jaipur',
    locationDetail: 'Bassi',
    grade: 'A',
    qualityNotes: 'Clean',
    photoDataUrl: 'data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+',
    isDemo: true,
  });
  assert.equal(svgAttack.ok, true);
  if (svgAttack.ok) {
    assert.equal(svgAttack.listing.photoDataUrl, undefined, 'SVG data URLs must be stripped');
  }

  const validPng = createHarvestListing({
    farmerId: 'f1',
    farmerName: 'Farmer',
    cropName: 'Tomato',
    quantityQuintals: 20,
    expectedPricePerQtl: 1600,
    harvestDate: '2026-12-15',
    district: 'Jaipur',
    locationDetail: 'Bassi',
    grade: 'A',
    qualityNotes: 'Clean',
    photoDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==',
    isDemo: true,
  });
  assert.equal(validPng.ok, true);
  if (validPng.ok) {
    assert.ok(validPng.listing.photoDataUrl?.startsWith('data:image/png;base64,'));
  }

  // 3. Static secret & unsafe DOM audit across src/
  const srcFiles = walkFiles(path.join(ROOT, 'src'), ['.ts', '.tsx']);
  assert.ok(srcFiles.length > 10, 'Expected source files to scan');
  for (const file of srcFiles) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(/NEXT_PUBLIC_.*(SECRET|SERVICE_ROLE|PRIVATE)/i.test(content), false, `Exposed secret env name in ${file}`);
    assert.equal(/SUPABASE_SERVICE_ROLE_KEY/.test(content), false, `Service role key referenced in ${file}`);
    assert.equal(/dangerouslySetInnerHTML/.test(content), false, `dangerouslySetInnerHTML found in ${file}`);
    assert.equal(/\beval\s*\(/.test(content), false, `eval() found in ${file}`);
    assert.equal(/new Function\s*\(/.test(content), false, `new Function() found in ${file}`);
  }

  // 4. Verify RLS is enabled on all 7 Supabase tables in schema.sql
  const schema = fs.readFileSync(path.join(ROOT, 'supabase', 'schema.sql'), 'utf8');
  const requiredTables = [
    'public.profiles',
    'public.crop_listings',
    'public.buyer_offers',
    'public.cold_storages',
    'public.storage_bookings',
    'public.cold_storage_contacts',
    'public.deal_records',
  ];
  for (const tbl of requiredTables) {
    assert.ok(
      schema.includes(`alter table ${tbl} enable row level security;`),
      `RLS must be enabled for ${tbl}`
    );
  }
  assert.ok(schema.includes('and role = (select p.role from public.profiles p where p.id = auth.uid())'));
  assert.ok(schema.includes("and bo.status = 'accepted'"));

  console.log('ALL_SECURITY_AND_RLS_AUDIT_TESTS_PASSED');
}

run();
