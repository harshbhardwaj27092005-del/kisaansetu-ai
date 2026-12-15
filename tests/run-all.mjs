import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const suites = [
  'spoilage.test.ts',
  'mandi.test.ts',
  'storage.test.ts',
  'marketplace.test.ts',
  'voice.test.ts',
  'offline.test.ts',
  'security.test.ts',
  'overlay.test.ts',
];

for (const file of suites) {
  console.log(`==> Running ${file}`);
  execFileSync(process.execPath, [path.join(__dirname, file)], { stdio: 'inherit' });
}
console.log(`\nALL ${suites.length} TEST SUITES PASSED`);
