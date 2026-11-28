// Run with: npm test   (plain Node 22.18 or newer, no extra packages)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkBasicAuth, safeEqual } from '../lib/basicAuth.ts';

const header = (user, pass) => 'Basic ' + btoa(`${user}:${pass}`);
const USER = 'owner';
const PASS = 'made-up:test value';     // has a colon on purpose

test('safeEqual matches only identical text', () => {
  assert.equal(safeEqual('abc', 'abc'), true);
  assert.equal(safeEqual('abc', 'abd'), false);
  assert.equal(safeEqual('abc', 'abcd'), false);
  assert.equal(safeEqual('', ''), true);
  assert.equal(safeEqual('', 'a'), false);
});

test('the right user and password get in', () => {
  assert.equal(checkBasicAuth(header(USER, PASS), USER, PASS), true);
});

test('a wrong user or wrong password is refused', () => {
  assert.equal(checkBasicAuth(header(USER, 'nope'), USER, PASS), false);
  assert.equal(checkBasicAuth(header('someone', PASS), USER, PASS), false);
  assert.equal(checkBasicAuth(header(USER, PASS + 'x'), USER, PASS), false);
  assert.equal(checkBasicAuth(header(USER, ''), USER, PASS), false);
});

test('missing or broken headers are refused', () => {
  assert.equal(checkBasicAuth(null, USER, PASS), false);
  assert.equal(checkBasicAuth('', USER, PASS), false);
  assert.equal(checkBasicAuth('Bearer abc', USER, PASS), false);
  assert.equal(checkBasicAuth('Basic !!!not-base64!!!', USER, PASS), false);
  assert.equal(checkBasicAuth('Basic ' + btoa('no-colon-here'), USER, PASS), false);
});

test('if the server has no login set, nobody gets in', () => {
  assert.equal(checkBasicAuth(header('', ''), '', ''), false);
  assert.equal(checkBasicAuth(header(USER, PASS), USER, ''), false);
});
