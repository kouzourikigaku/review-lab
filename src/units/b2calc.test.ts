import { test } from 'node:test';
import assert from 'node:assert/strict';
import { asPerM, balance, beamAt, beamMax, bounds, boxCheck, hProps, ltb, mcr, pattern, rebarQty, threeSpan, trib, wallP } from './b2calc.ts';

const near = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);

test('B2-1 土圧と水圧(例題)', () => {
  const r = wallP(0);
  near(r.soilOk, 18.4, 1e-9);
  near(r.water, 39.2, 1e-9);
  near(r.ok, 57.6, 1e-9);
  near(r.ng, 77.2, 1e-9);
  near(wallP(4).ratio, 1); // 地下水がなければ同じ
});

test('B2-1 水槽: 照査ごとに支配的な水位が違う', () => {
  assert.equal(boxCheck(0.3).upOk, false); // 高い水位で浮き上がりが不足
  assert.equal(boxCheck(4.5).upOk, true);
  assert.equal(boxCheck(4.5).qOk, false); // 低い水位で地盤の反力が超える
  assert.equal(boxCheck(0.3).qOk, true);
  near(boxCheck(0).U, 294, 1e-9);
});

test('B2-2 上限・下限と、3 径間の連続桁', () => {
  near(bounds().upper, 2000);
  near(bounds().lower, 2000 / 3);
  near(pattern('mid').MB, -0.05 * 40 * 400, 1e-9);
  near(pattern('mid').mid, 0.075 * 40 * 400, 1e-9); // 1200
  near(pattern('all').MB, -0.1 * 40 * 400, 1e-9);
  near(pattern('all').mid, 0.025 * 40 * 400, 1e-9); // 400(下限を下回る)
  // 対称でない荷重でも、支点の式を満たす
  const t = threeSpan(10, 0, 30);
  near(4 * t.MB + t.MC, (-(10 + 0) * 400) / 4, 1e-9);
});

test('B2-2 負担面積', () => {
  near(trib(0, 0).N, 12 * 3 * 2.5 * 4); // 360
  near(trib(1, 1).N, 12 * 30 * 4); // 1440
  near(trib(0, 1).ratio, 0.5); // 短辺の側の柱の計算書の値は半分
});

test('B2-3 釣り合いと、梁の公式', () => {
  near(balance([true, true, true, true]).diff, 360);
  near(balance([true, true, true, false]).diff, 0);
  near(beamAt(0, 'fixpin').M, -250);
  near(beamAt(10, 'fixpin').M, 0, 1e-9);
  near(beamAt(10, 'fixpin').v, 0, 1e-12);
  near(beamAt(2.5, 'fixpin').M, 0, 1e-9); // 反曲点 L/4
  near(beamMax('fixpin').Mpos, beamAt(6.25, 'fixpin').M, 1e-9);
  near(beamMax('fixpin').vmax, (0.0054161 * 20 * 1e4) / 2e5, 1e-6); // ≒ wL⁴/185EI
  near(beamMax('pinpin').vmax, (5 * 20 * 1e4) / (384 * 2e5), 1e-9);
  // 曲げをたわみの式の 2 階微分から確かめる(M = −EI v'')
  const h = 1e-3;
  for (const s of ['fixpin', 'pinpin'] as const)
    for (const x of [1, 3.3, 7]) {
      const d2 = (beamAt(x + h, s).v - 2 * beamAt(x, s).v + beamAt(x - h, s).v) / (h * h);
      near(-2e5 * d2, beamAt(x, s).M, 1e-3); // 下向きのたわみを正、下側が引張の曲げを正とする
    }
});

test('B2-4 H 形鋼の断面と横ねじれ座屈', () => {
  const p = hProps();
  near(p.Ix, (200 * 400 ** 3 - 192 * 374 ** 3) / 12);
  near(p.My, (235 * p.Ix) / 200 / 1e6);
  assert.ok(mcr(6) > 240 && mcr(6) < 250);
  assert.ok(mcr(2) > p.My); // 短いと降伏が先
  assert.equal(ltb(10).okNo, true);
  assert.equal(ltb(10).okLtb, false);
});

test('B2-5 鉄筋量と数量(例題)', () => {
  near(asPerM('D22', 150), 2580.67, 0.01);
  near(asPerM('D22', 200), 1935.5, 0.01);
  assert.equal(rebarQty('D22', 200).n, 61);
  near(rebarQty('D22', 200).mass, 61 * 4.9 * 3.04, 1e-9); // 908.6 → 数量計算書 909
  assert.equal(rebarQty('D22', 150).n, 81);
});
