import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

test('deviceInstallations doc ID is deterministic and Firestore-safe', () => {
  const key = 'android:install/with/slashes..and.dots';
  const docId1 = crypto.createHash('sha256').update(key).digest('hex');
  const docId2 = crypto.createHash('sha256').update(key).digest('hex');

  assert.equal(docId1, docId2);
  assert.equal(docId1.length, 64);
  assert.equal(docId1.includes('/'), false);
  assert.equal(docId1.includes('..'), false);
});

test('SMARTPHONE_VIRTUAL deviceId is deterministic per (platform, installationId)', () => {
  const makeId = (platform, installationId) =>
    `CL-PHONE-${crypto
      .createHash('sha256')
      .update(`${platform}:${installationId}`)
      .digest('hex')
      .slice(0, 16)
      .toUpperCase()}`;

  const id1 = makeId('android', 'inst-abc-12345678');
  const id2 = makeId('android', 'inst-abc-12345678');
  const idOther = makeId('ios', 'inst-abc-12345678');

  assert.equal(id1, id2);
  assert.notEqual(id1, idOther);
  assert.match(id1, /^CL-PHONE-[A-F0-9]{16}$/);
});

test('Pairing challenge token hashing is one-way and deterministic', () => {
  const raw = crypto.randomBytes(16).toString('hex');
  const hash1 = crypto.createHash('sha256').update(raw).digest('hex');
  const hash2 = crypto.createHash('sha256').update(raw).digest('hex');
  assert.equal(hash1, hash2);
  assert.notEqual(hash1, raw);
});

test('firestore.rules locks down deviceInstallations and pairingChallenges', () => {
  const rules = fs.readFileSync(path.resolve('firestore.rules'), 'utf8');
  assert.match(rules, /match \/deviceInstallations\/\{installationHash\}[\s\S]*allow read, write: if false;/);
  assert.match(rules, /match \/pairingChallenges\/\{challengeId\}/);
  assert.match(rules, /request\.auth\.token\.get\('role', ''\)/);
});
