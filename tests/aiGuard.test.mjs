// Run with: npm test   (plain Node 22.18+ or newer, no extra packages)
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_DAILY_CALL_CAP, MAX_TOPIC_CHARS, callsUsedToday, cleanTopicInput,
  dailyCallCap, reserveCalls, resetForTests,
} from '../lib/aiGuard.ts';

beforeEach(() => resetForTests());

test('the cap comes from AI_DAILY_CALL_CAP, with a safe default', () => {
  assert.equal(dailyCallCap(undefined), DEFAULT_DAILY_CALL_CAP);
  assert.equal(dailyCallCap(''), DEFAULT_DAILY_CALL_CAP);
  assert.equal(dailyCallCap('20'), 20);
  assert.equal(dailyCallCap('0'), 0);            // 0 switches the AI routes off
  assert.equal(dailyCallCap('lots'), DEFAULT_DAILY_CALL_CAP);
  assert.equal(dailyCallCap('-5'), DEFAULT_DAILY_CALL_CAP);
});

test('calls are allowed up to the cap, then refused', () => {
  const now = new Date('2026-11-28T12:00:00Z');
  for (let i = 0; i < 6; i++) assert.equal(reserveCalls(9, 60, now), true, `session ${i + 1}`);
  assert.equal(callsUsedToday(), 54);
  assert.equal(reserveCalls(9, 60, now), false);   // a 7th session would be 63 calls
  assert.equal(callsUsedToday(), 54);              // a refused request uses nothing
  assert.equal(reserveCalls(2, 60, now), true);    // a smaller job still fits
});

test('the count starts over on a new day', () => {
  assert.equal(reserveCalls(60, 60, new Date('2026-11-28T23:59:00Z')), true);
  assert.equal(reserveCalls(1, 60, new Date('2026-11-28T23:59:30Z')), false);
  assert.equal(reserveCalls(9, 60, new Date('2026-11-29T00:00:10Z')), true);
});

test('a cap of 0 refuses everything', () => {
  assert.equal(reserveCalls(1, 0), false);
});

test('a good topic is trimmed and passed through', () => {
  assert.deepEqual(cleanTopicInput({ topic: '  pricing for DipperAI  ', project: ' DipperAI ' }),
    { ok: true, topic: 'pricing for DipperAI', project: 'DipperAI' });
  assert.deepEqual(cleanTopicInput({ topic: 'x' }), { ok: true, topic: 'x', project: undefined });
});

test('missing, wrong-type and oversized input is refused', () => {
  assert.equal(cleanTopicInput(null).ok, false);
  assert.equal(cleanTopicInput('hello').ok, false);
  assert.equal(cleanTopicInput({}).ok, false);
  assert.equal(cleanTopicInput({ topic: '   ' }).ok, false);
  assert.equal(cleanTopicInput({ topic: 42 }).ok, false);
  assert.equal(cleanTopicInput({ topic: 'ok', project: { a: 1 } }).ok, false);
  assert.equal(cleanTopicInput({ topic: 'a'.repeat(MAX_TOPIC_CHARS) }).ok, true);
  const tooLong = cleanTopicInput({ topic: 'a'.repeat(MAX_TOPIC_CHARS + 1) });
  assert.equal(tooLong.ok, false);
  assert.match(tooLong.error, /too long/);
});
