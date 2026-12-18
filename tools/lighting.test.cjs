'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveLight, validStarts } = require('../web/lighting.js');

const defaults = [300, 480, 1020, 1200];

function localDate(clock) {
  const [hour, minute] = clock.split(':').map(Number);
  return new Date(2026, 11, 18, hour, minute);
}

function checkAuto(starts, rows) {
  for (const [clock, period, next, at] of rows) {
    assert.deepEqual(resolveLight('auto', starts, localDate(clock)), { period, next, at }, clock);
  }
}

test('default lighting changes at each local start minute and wraps overnight', () => {
  assert.equal(validStarts(defaults), true);
  checkAuto(defaults, [
    ['00:00', 'night', 'dawn', '05:00'],
    ['04:59', 'night', 'dawn', '05:00'],
    ['05:00', 'dawn', 'day', '08:00'],
    ['07:59', 'dawn', 'day', '08:00'],
    ['08:00', 'day', 'dusk', '17:00'],
    ['16:59', 'day', 'dusk', '17:00'],
    ['17:00', 'dusk', 'night', '20:00'],
    ['19:59', 'dusk', 'night', '20:00'],
    ['20:00', 'night', 'dawn', '05:00'],
    ['23:59', 'night', 'dawn', '05:00'],
  ]);
});

test('custom starts allow midnight, one-minute periods and the last minute of the day', () => {
  const starts = [0, 1, 1087, 1439];
  assert.equal(validStarts(starts), true);
  checkAuto(starts, [
    ['00:00', 'dawn', 'day', '00:01'],
    ['00:01', 'day', 'dusk', '18:07'],
    ['18:06', 'day', 'dusk', '18:07'],
    ['18:07', 'dusk', 'night', '23:59'],
    ['23:58', 'dusk', 'night', '23:59'],
    ['23:59', 'night', 'dawn', '00:00'],
  ]);
});

test('manual lighting stays locked and has no scheduled change', () => {
  for (const period of ['dawn', 'day', 'dusk', 'night']) {
    for (const clock of ['00:00', '05:00', '08:00', '17:00', '20:00']) {
      assert.deepEqual(resolveLight(period, defaults, localDate(clock)), { period, next: null, at: null });
    }
  }
});

test('invalid starts fall back to the full default schedule', () => {
  for (const starts of [
    undefined, null, '00:00', [], [0, 1, 2], [0, 1, 2, 3, 4],
    [-1, 1, 2, 3], [0, 1, 2, 1440], [0, 1, 1, 3], [0, 2, 1, 3],
    [0, 1.5, 2, 3], [0, '1', 2, 3], [0, NaN, 2, 3],
  ]) {
    assert.equal(validStarts(starts), false, String(starts));
    checkAuto(starts, [
      ['00:00', 'night', 'dawn', '05:00'],
      ['05:00', 'dawn', 'day', '08:00'],
      ['08:00', 'day', 'dusk', '17:00'],
      ['17:00', 'dusk', 'night', '20:00'],
    ]);
  }
});
