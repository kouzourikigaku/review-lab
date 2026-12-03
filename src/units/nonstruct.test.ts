import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CRANE, anchor, craneAbsMax, craneAt, isolation, transmissibility } from './nonstruct.ts';

const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} と ${b} の差が ${tol} を超える`);

test('アンカーボルト: 例題(KH 1.0、W 20、h 1.0、l 1.2)', () => {
  const r = anchor(1.0);
  near(r.Mo, 20, 1e-12);
  near(r.Mr, 12, 1e-12);
  near(r.T, 20 / 3, 1e-9);
  near(r.Tb, 10 / 3, 1e-9);
  assert.ok(r.uplift);
  near(r.KHtip, 0.6, 1e-12);
  assert.equal(anchor(0.5).T, 0);
  assert.ok(!anchor(0.5).uplift);
});

test('防振: r = √2 で伝達率 1、それより大きいと 1 未満', () => {
  near(transmissibility(Math.SQRT2), 1, 1e-12);
  assert.ok(transmissibility(3) < 1);
  assert.ok(transmissibility(1) > 5);
  const a = isolation(5);
  near(a.r, 5, 1e-12);
  near(a.dst, (9.81 / (2 * Math.PI * 5) ** 2) * 1000, 1e-9);
  assert.ok(a.ok && !isolation(20).ok);
});

test('クレーン: 車輪の位置を動かした最大と、絶対最大の式', () => {
  const abs = craneAbsMax();
  near(abs.M, 290.4688, 1e-3);
  let best = 0;
  for (let x = -CRANE.a; x <= CRANE.L; x += 0.001) best = Math.max(best, craneAt(x).Mmax);
  near(best, abs.M, 0.01);
  near(craneAt(abs.x).Mmax, abs.M, 1e-9);
  // 反力の和 = 載っている車輪の荷重の和
  const r = craneAt(1);
  near(r.RA + r.RB, 2 * CRANE.P * CRANE.imp, 1e-9);
  near(r.M(CRANE.L), 0, 1e-9);
});
