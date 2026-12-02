import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HWL, clearance, coverCheck, freeboard } from './civil.ts';

test('余裕高: 計画高水流量の区分の境目', () => {
  assert.equal(freeboard(199).dh, 0.6);
  assert.equal(freeboard(200).dh, 0.8);
  assert.equal(freeboard(1999).dh, 1.0);
  assert.equal(freeboard(2000).dh, 1.2);
  assert.equal(freeboard(9999).dh, 1.5);
  assert.equal(freeboard(10000).dh, 2.0);
  assert.equal(freeboard(50000).dh, 2.0);
});

test('桁下の高さ: 計画高水位 + 余裕高 と比べる', () => {
  const r = clearance(1500, 5.2);
  assert.equal(r.need, HWL + 1.0);
  assert.ok(Math.abs(r.margin - 0.2) < 1e-12);
  assert.ok(clearance(12000, 5.2).margin < 0);
});

test('二つの文書のかぶり: 厳しい方で決まる', () => {
  assert.equal(coverCheck(40).gov, 50);
  assert.equal(coverCheck(40).ok, false);
  assert.deepEqual(
    coverCheck(40).each.map((x) => x.ok),
    [true, false],
  );
  assert.equal(coverCheck(50).ok, true);
});
