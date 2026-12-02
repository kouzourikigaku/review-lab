import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baseFix, bMin, braceJoint, depthRange } from './kinds.ts';

const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} と ${b} の差が ${tol} を超える`);

test('梁せいの目安: 例題(L = 8 m)', () => {
  const r = depthRange(8);
  near(r.S[0], 400, 1e-9);
  near(r.S[1], 533.3, 0.1);
  near(r.RC[0], 666.7, 0.1);
  near(r.RC[1], 800, 1e-9);
});

test('柱脚の固定度: 固定とピンの両端', () => {
  const f = baseFix(1);
  near(f.Mb, 100, 1e-9);
  near(f.Mt, 100, 1e-9);
  near(f.drift, 1, 1e-12);
  const p = baseFix(0);
  near(p.Mb, 0, 1e-12);
  near(p.Mt, 200, 1e-9);
  near(p.drift, 4, 1e-12);
  // 柱の両端の曲げの和 = V h(せん断のつり合い)
  for (const b of [0, 0.3, 0.7, 1]) {
    const r = baseFix(b);
    near(r.Mb + r.Mt, r.Vh, 1e-9);
  }
});

test('柱脚の固定度: たわみ角法の剛性と一致', () => {
  // kθ = β/(1 − β) · EI/h のとき、V h = 12 κ ψ (k + κ)/(4κ + k)(κ = EI/h、ψ = δ/h)
  for (const beta of [0.2, 0.5, 0.8]) {
    const kappa = 1;
    const k = (beta / (1 - beta)) * kappa;
    const stiff = (12 * kappa * (k + kappa)) / (4 * kappa + k); // V h / ψ
    near(12 / stiff, baseFix(beta).drift, 1e-9);
  }
});

test('筋かいの保有耐力接合', () => {
  near(bMin(), 18 / (1 - 0.705), 1e-9);
  const a = braceJoint(65);
  near(a.Ny, 137.475, 1e-9);
  near(a.Nu, 169.2, 1e-9);
  assert.ok(a.ok);
  assert.ok(!braceJoint(50).ok);
  assert.ok(braceJoint(bMin() + 0.01).ok && !braceJoint(bMin() - 0.01).ok);
});
