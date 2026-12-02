import { test } from 'node:test';
import assert from 'node:assert/strict';
import { capacity, eccentric, feOf, fsOf, stiffRatio } from './seisb.ts';

const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} と ${b} の差が ${tol} を超える`);

test('剛性率: 例題(1/400・1/300・1/150)', () => {
  const r = stiffRatio([400, 300, 150]);
  near(r[0].mean, 850 / 3, 1e-9);
  near(r[0].Rs, 1.41, 0.01);
  near(r[1].Rs, 1.06, 0.01);
  near(r[2].Rs, 0.53, 0.01);
  assert.deepEqual(r.map((x) => x.okRs), [true, true, false]);
  assert.deepEqual(r.map((x) => x.okDrift), [true, true, false]);
  near(r[2].Fs, 2 - r[2].Rs / 0.6, 1e-12);
});

test('Fs・Fe はつながる', () => {
  near(fsOf(0.6), 1, 1e-12);
  near(fsOf(0.6 - 1e-9), 1, 1e-6);
  near(feOf(0.15), 1, 1e-12);
  near(feOf(0.3 - 1e-9), 1.5, 1e-6);
  near(feOf(0.5), 1.5, 1e-12);
});

test('偏心率: 壁が中央なら 0、端ほど大きい', () => {
  near(eccentric(12).Re, 0, 1e-12);
  const a = eccentric(10);
  near(a.xr, 10.8, 1e-9);
  near(a.KR, 473.6 * 20, 1e-6);
  near(a.Re, 1.2 / Math.sqrt(473.6 / 10), 1e-9);
  assert.ok(eccentric(0).Re > eccentric(8).Re && eccentric(8).Re > a.Re);
});

test('保有水平耐力', () => {
  const c = capacity(12000, 0.3, 1.0);
  near(c.Qun, 10500, 1e-9);
  assert.ok(c.ok);
  assert.ok(!capacity(12000, 0.45, 1.0).ok);
});
