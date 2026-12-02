import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARB, CL, CRACK, carbB, carbDepth, carbYears, chloride, chlorideYears, crackAt, crackCycles, cyclesToYears, erf, erfinv, etaLimit, rcResidual } from './deg.ts';

const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} と ${b} の差が ${tol} を超える`);

test('単元の例題: 20 年で 15 mm → b ≈ 3.35、かぶり 40 mm に届くのは約 142 年', () => {
  near(carbB(), 3.354, 0.001);
  near(carbYears(CARB.cover), 142.2, 0.1);
  near(carbDepth(CARB.t0), CARB.x0, 1e-12);
  // 最小のかぶり 30 mm なら 80 年(かぶりの 2 乗に比例)
  near(carbYears(CARB.coverMin), 80, 1e-9);
});

test('誤差関数と逆関数', () => {
  near(erf(0), 0, 1e-7);
  near(erf(0.5), 0.5204999, 2e-7);
  near(erf(1), 0.8427008, 2e-7);
  near(erf(-1), -0.8427008, 2e-7);
  near(erf(erfinv(0.7)), 0.7, 1e-9);
});

test('塩害: 表面は C0、深いほど小さく、年数とともに増える。届く年数で Clim', () => {
  near(chloride(0, 10, 0.2), CL.C0, 1e-9);
  assert.ok(chloride(30, 10, 0.2) < chloride(10, 10, 0.2));
  assert.ok(chloride(30, 50, 0.2) > chloride(30, 10, 0.2));
  const t = chlorideYears(CL.cover, CL.Dlow);
  near(chloride(CL.cover, t, CL.Dlow), CL.Clim, 1e-6);
  near(t, 50.6, 0.3);
  // 拡散係数が 3 倍なら年数は 1/3
  near(chlorideYears(CL.cover, CL.Dhigh), t / 3, 1e-9);
});

test('疲労き裂: 閉じた形の回数と、少しずつ足した回数が合う。応力範囲 2 倍で 1/8', () => {
  const ds = 50;
  const N = crackCycles(ds);
  // 数値積分(da/dN = C ΔK³)
  let a = CRACK.ai;
  let n = 0;
  const da = 0.001;
  while (a < CRACK.ac) {
    const am = a + da / 2;
    n += da / (CRACK.C * (ds * Math.sqrt(Math.PI * am)) ** 3);
    a += da;
  }
  near(n / N, 1, 1e-4);
  near(crackCycles(100) / N, 1 / 8, 1e-12);
  near(crackAt(ds, N), CRACK.ac, 1e-6);
  near(cyclesToYears(N), 2.31, 0.01);
});

test('鉄筋の腐食: 断面が減ると曲げ耐力が減り、限界の減少率で必要な耐力と等しい', () => {
  const r0 = rcResidual(0);
  near(r0.Mu, 297.8, 0.1);
  assert.ok(rcResidual(0.2).Mu < r0.Mu);
  const e = etaLimit();
  near(rcResidual(e).Mu, 230, 1e-6);
  assert.ok(e > 0.2 && e < 0.3);
});
