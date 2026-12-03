import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kaSlope, paOf, slopeCase } from './codes.ts';
import { adopt, coreStats, paveCompare, pave } from './survey.ts';
import { CRANES, liftCheck, rated, schedule, monthEnd, monthName } from './buildable.ts';

const near = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);

test('B1-2 ランキンの主働土圧係数(傾いた地表面)', () => {
  near(kaSlope(0), 1 / 3, 1e-12); // (1 − sin30)/(1 + sin30)
  near(kaSlope(20), 0.4142, 1e-4);
  near(paOf(1 / 3), 75, 1e-9); // ½ × 1/3 × 18 × 5²
  assert.ok(slopeCase(20).ratio > 1.24 && slopeCase(20).ratio < 1.25);
  // β が φ に近づくと cos β に近づく
  near(kaSlope(30), Math.cos(Math.PI / 6), 1e-12);
});

test('B1-3 コアの強度(例題)', () => {
  const s = coreStats([21.5, 23.0, 19.8]);
  near(s.mean, 21.4333, 1e-4);
  near(s.sd, 1.6010, 1e-4);
  near(s.meanS, 20.633, 1e-3);
  assert.equal(adopt('design', [21.5, 23.0, 19.8]).unsafe, true);
  assert.equal(adopt('meanS', [21.5, 23.0, 19.8]).unsafe, false);
});

test('B1-3 舗装の厚さと死荷重の曲げ', () => {
  near(pave(0.075).w, 60 + 22.5 * 0.075 * 3);
  near(pave(0.075).M, (65.0625 * 400) / 8);
  near(paveCompare(0.15).ratio, (60 + 10.125) / 65.0625);
});

test('B1-4 クレーンの定格総荷重(例題: 20 m で 10 t)', () => {
  near(rated(20, CRANES.A), 10);
  near(rated(2, CRANES.A), 50);
  assert.equal(liftCheck(20, CRANES.A).ok, false);
  near(liftCheck(20, CRANES.A).Rmax, 200 / 12.6);
  assert.equal(liftCheck(20, CRANES.B).ok, true);
});

test('B1-4 水を止められる期間に収める', () => {
  assert.equal(schedule(6, 'plan').ok, true); // 10 月に準備 → 11 月から仮締切
  assert.equal(schedule(7, 'plan').ok, true);
  assert.equal(schedule(7.5, 'plan').ok, false);
  assert.equal(schedule(5.5, 'plan').ok, false);
  near(schedule(6, 'plan').slack, 1);
  assert.equal(schedule(6, 'big').fitsAny, false);
  assert.equal(monthName(7), '11 月の初め');
  assert.equal(monthName(11.5), '翌年 3 月の中ごろ');
  assert.equal(monthEnd(12), '翌年 3 月の終わり');
  assert.equal(monthEnd(8.5), '12 月の中ごろ');
});
