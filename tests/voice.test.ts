import assert from 'node:assert/strict';
import { parseVoiceTranscript } from '../src/lib/voice/voiceParser.ts';

// 1. Hinglish harvest example from spec
const ex1 = parseVoiceTranscript('Mere paas 50 quintal tamatar hai');
assert.equal(ex1.crop, 'Tomato');
assert.equal(ex1.quantityQuintals, 50);
assert.equal(ex1.intent, 'listing');

// 2. Devanagari Hindi with district and expected price
const ex2 = parseVoiceTranscript('मेरे पास 30 क्विंटल प्याज़ सीकर में 2200 रुपये भाव पर है');
assert.equal(ex2.crop, 'Onion');
assert.equal(ex2.quantityQuintals, 30);
assert.equal(ex2.district, 'Sikar');
assert.equal(ex2.expectedPricePerQtl, 2200);
assert.equal(ex2.intent, 'listing');

// 3. Devanagari digits conversion
const ex3 = parseVoiceTranscript('मेरे पास २५ क्विंटल आलू आगरा में है');
assert.equal(ex3.crop, 'Potato');
assert.equal(ex3.quantityQuintals, 25);
assert.equal(ex3.district, 'Agra');

// 4. Weather and Storage intents
const ex4 = parseVoiceTranscript('Jaipur mein aaj ka mausam aur spoilage risk kya hai?');
assert.equal(ex4.intent, 'weather');
assert.equal(ex4.district, 'Jaipur');

const ex5 = parseVoiceTranscript('Show cold storage in Nashik');
assert.equal(ex5.intent, 'storage');
assert.equal(ex5.district, 'Nashik');

// 5. Empty input handling
const ex6 = parseVoiceTranscript('   ');
assert.equal(ex6.intent, 'unknown');
assert.equal(ex6.crop, null);

console.log('ALL_VOICE_PARSER_TESTS_PASSED');
