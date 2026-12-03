import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAP, bestLevel, coverage, feasible, force, lifeCheck, limitOf, perf, rOf, CURVES, tlimOf, verify } from './scope.ts';

const near = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);

test('水準ごとの変位の制限値', () => {
  near(limitOf(1), 25);
  near(limitOf(2), 75); // 25 + 125/2.5
  near(limitOf(3), 25 + 125 / 1.2); // 129.17
  assert.ok(limitOf(1) < limitOf(2) && limitOf(2) < limitOf(3) && limitOf(3) < CAP.du);
});

test('水平力のバイリニア', () => {
  near(force(0), 0);
  near(force(12.5), 400);
  near(force(25), 800);
  near(force(100), 800);
});

test('照査の判定と、満たせる水準', () => {
  assert.equal(verify(60, 2).ok, true);
  near(verify(60, 2).ratio, 0.8);
  assert.equal(verify(80, 2).ok, false);
  assert.equal(bestLevel(20), 1);
  assert.equal(bestLevel(75), 2);
  assert.equal(bestLevel(100), 3);
  assert.equal(bestLevel(140), 0);
});

test('制約条件で案が絞られる', () => {
  assert.deepEqual(feasible(45, 1.5).ok.map((o) => o.id), ['A']);
  assert.deepEqual(feasible(60, 1.6).ok.map((o) => o.id), ['A', 'B', 'C']);
  assert.equal(feasible(10, 5).n, 0);
  assert.equal(feasible(150, 4).n, 5);
});

test('項目表の網羅', () => {
  const c = coverage(['done', 'done', 'miss', 'miss', 'reason', 'done']);
  assert.equal(c.done, 3);
  assert.equal(c.reason, 1);
  assert.equal(c.miss, 2);
  near(c.ratio, 4 / 6);
});

test('目的ごとの性能の経年と、要求を下回る時', () => {
  near(rOf(40, CURVES.keep), 0.84);
  near(tlimOf('keep'), 57.5);
  near(tlimOf('repair'), 100);
  near(tlimOf('renew'), 145);
  near(perf(39, 'repair'), rOf(39, CURVES.keep)); // いまより前は既設のまま
  near(perf(45, 'repair'), 1);
  // 要求を下回る時には、性能の比がちょうど rmin
  for (const p of ['keep', 'repair', 'renew'] as const) near(perf(tlimOf(p), p), 0.7, 1e-12);
  assert.equal(lifeCheck(70, 'keep').ok, false);
  assert.equal(lifeCheck(70, 'repair').ok, true);
  near(lifeCheck(70, 'keep').rest, 17.5);
  near(perf(150, 'keep'), 0); // 0 で打ち切る
});
