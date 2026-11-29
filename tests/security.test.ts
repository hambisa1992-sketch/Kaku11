import assert from 'node:assert/strict';
import test from 'node:test';
import { getSafeRedirectUrl, isPublicIpAddress, isSafeHttpUrl, sanitizeUntrustedText, sha256, slugify } from '../src/lib/security.ts';
import { shouldPromoteExistingUserToAdmin } from '../src/lib/adminBootstrap.ts';

test('accepts ordinary public HTTP and HTTPS URLs', () => {
  assert.equal(isSafeHttpUrl('https://www.worldbank.org/'), true);
  assert.equal(isSafeHttpUrl('http://example.org/feed.xml'), true);
  assert.equal(isSafeHttpUrl('https://8.8.8.8/'), true);
});

test('rejects non-HTTP schemes, credentials, malformed and oversized URLs', () => {
  assert.equal(isSafeHttpUrl('file:///etc/passwd'), false);
  assert.equal(isSafeHttpUrl('ftp://example.org/feed'), false);
  assert.equal(isSafeHttpUrl('https://user:pass@example.org/'), false);
  assert.equal(isSafeHttpUrl('not a URL'), false);
  assert.equal(isSafeHttpUrl('https://example.org/' + 'a'.repeat(2050)), false);
});

test('rejects private, loopback, link-local, reserved and multicast IPv4 addresses', () => {
  for (const address of ['0.0.0.0','10.0.0.1','100.64.0.1','127.0.0.1','169.254.169.254','172.16.0.1','172.31.255.254','192.168.1.1','198.18.0.1','224.0.0.1','240.0.0.1']) {
    assert.equal(isSafeHttpUrl('http://' + address + '/'), false, address);
  }
});

test('rejects private, loopback, link-local and mapped IPv6 addresses', () => {
  for (const address of ['[::]','[::1]','[fc00::1]','[fe80::1]','[ff02::1]','[::ffff:127.0.0.1]']) {
    assert.equal(isSafeHttpUrl('http://' + address + '/'), false, address);
  }
});

test('rejects local-only hostnames and accepts ordinary public hostnames', () => {
  for (const host of ['localhost','api.localhost','router.local','db.internal','printer.home.arpa','test.test']) {
    assert.equal(isSafeHttpUrl('http://' + host + '/'), false, host);
  }
  assert.equal(isSafeHttpUrl('https://ethiopia.example.org/'), true);
});

test('sanitizes untrusted text and caps its length', () => {
  assert.equal(sanitizeUntrustedText('Hello<script>alert(1)</script> world'), 'Helloalert(1) world');
  assert.equal(sanitizeUntrustedText('abcdef', 3), 'abc');
});

test('hashing and slug generation are deterministic', () => {
  assert.equal(sha256('kaku'), sha256('kaku'));
  assert.equal(slugify('Ethiopia National Data!'), 'ethiopia-national-data');
});

import { isInitialAdminCandidate } from '../src/lib/adminBootstrap.ts';

test('administrator bootstrap requires an explicitly configured verified owner', () => {
  assert.equal(
    isInitialAdminCandidate({ email: 'owner@example.org', email_verified: true }, 'owner@example.org'),
    true
  );
  assert.equal(
    isInitialAdminCandidate({ email: 'attacker@example.org', email_verified: true }, 'owner@example.org'),
    false
  );
  assert.equal(
    isInitialAdminCandidate({ email: 'owner@example.org', email_verified: false }, 'owner@example.org'),
    false
  );
  assert.equal(
    isInitialAdminCandidate({ email: 'owner@example.org', email_verified: true }, undefined),
    false
  );
  assert.equal(
    isInitialAdminCandidate({ email: 'owner@example.org', email_verified: true }, '   '),
    false
  );
  assert.equal(
    isInitialAdminCandidate({ email: ' OWNER@example.org ', email_verified: true }, 'owner@example.org'),
    true
  );
});

test('resolves only safe public HTTP redirect destinations', () => {
  assert.equal(
    getSafeRedirectUrl('https://feeds.example.org/rss.xml', '/latest.xml'),
    'https://feeds.example.org/latest.xml'
  );
  assert.equal(
    getSafeRedirectUrl('https://feeds.example.org/rss.xml', 'https://other.example.org/feed'),
    'https://other.example.org/feed'
  );
  assert.equal(
    getSafeRedirectUrl('https://feeds.example.org/rss.xml', 'http://127.0.0.1/admin'),
    null
  );
  assert.equal(
    getSafeRedirectUrl('https://feeds.example.org/rss.xml', 'http://169.254.169.254/latest/meta-data/'),
    null
  );
  assert.equal(getSafeRedirectUrl('https://feeds.example.org/rss.xml', null), null);
});

test('public IP validation rejects private, loopback, link-local and invalid addresses', () => {
  assert.equal(isPublicIpAddress('8.8.8.8'), true);
  assert.equal(isPublicIpAddress('1.1.1.1'), true);
  assert.equal(isPublicIpAddress('127.0.0.1'), false);
  assert.equal(isPublicIpAddress('10.10.0.1'), false);
  assert.equal(isPublicIpAddress('169.254.169.254'), false);
  assert.equal(isPublicIpAddress('::1'), false);
  assert.equal(isPublicIpAddress('fc00::1'), false);
  assert.equal(isPublicIpAddress('::ffff:127.0.0.1'), false);
  assert.equal(isPublicIpAddress('not-an-ip'), false);
});

test('existing administrator promotion requires the explicit verified owner identity', () => {
  assert.equal(
    shouldPromoteExistingUserToAdmin({ email: 'owner@example.org', email_verified: true }, 'public', 'owner@example.org'),
    true
  );
  assert.equal(
    shouldPromoteExistingUserToAdmin({ email: 'attacker@example.org', email_verified: true }, 'public', 'owner@example.org'),
    false
  );
  assert.equal(
    shouldPromoteExistingUserToAdmin({ email: 'owner@example.org', email_verified: false }, 'public', 'owner@example.org'),
    false
  );
  assert.equal(
    shouldPromoteExistingUserToAdmin({ email: 'owner@example.org', email_verified: true }, 'admin', 'owner@example.org'),
    false
  );
  assert.equal(
    shouldPromoteExistingUserToAdmin({ email: 'owner@example.org', email_verified: true }, 'public', undefined),
    false
  );
});
