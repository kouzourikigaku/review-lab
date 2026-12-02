import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLAY, SAND, bearing, bearingFactors, consolidation, csr, effStress, infiniteSlope, meanN, pileCapacity, rd, slipSurface, voidRatio } from './geo.ts';

const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} と ${b} の差が ${tol} を超える`);

test('有効応力: 単元の例題(水位 GL−2 m、GL−6 m)', () => {
  const e = effStress(6, 2);
  near(e.sv, 112, 1e-9);
  near(e.u, 39.2, 1e-9);
  near(e.s, 72.8, 1e-9);
});

test('有効応力: 水位が深ければ u = 0、地表なら σ\'v は水中の重さだけ', () => {
  near(effStress(6, 8).u, 0, 1e-12);
  near(effStress(6, 8).s, 108, 1e-9);
  near(effStress(6, 0).s, 6 * (19 - 9.8), 1e-9);
});

test('N 値の平均', () => {
  const a = meanN(2.5, 8.5);
  assert.equal(a.pts.length, 6);
  near(a.mean, 11, 1e-12);
  near(meanN(8.5, 12.5).mean, 2.5, 1e-12);
});

test('支持力係数: φ = 30° と φ = 0', () => {
  const f = bearingFactors(30);
  near(f.Nq, 18.40, 0.01);
  near(f.Nc, 30.14, 0.01);
  near(f.Ng, 22.40, 0.01);
  near(bearingFactors(0).Nc, 5.14, 0.01);
  // φ → 0 で Nc は π + 2 に近づく
  near(bearingFactors(1e-6).Nc, Math.PI + 2, 1e-4);
});

test('支持力: 砂は幅で増え、粘土(φ = 0)は幅で変わらない', () => {
  const s = bearing(SAND, 2);
  near(s.qu, 18 * 18.40 + 0.5 * 18 * 2 * 22.40, 0.5);
  near(bearing(CLAY, 1).qu, bearing(CLAY, 3).qu, 1e-9);
  near(bearing(CLAY, 2).qu, 40 * (Math.PI + 2) + 17, 1e-9);
});

test('すべり面は地表(深さ 0)で終わり、φ = 0 では基礎の幅の 3/2 倍の所に出る', () => {
  const p = slipSurface(0, 2);
  const last = p[p.length - 1];
  near(last[1], 0, 1e-9);
  near(last[0], 2, 1e-9); // 端から 2b = B
  near(slipSurface(30, 2).at(-1)![1], 0, 1e-9);
});

test('圧密沈下: 過圧密と正規圧密', () => {
  const oc = consolidation(60, 80);
  near(oc.S, (4 / 2.2) * (0.05 * Math.log10(80 / 50) + 0.5 * Math.log10(110 / 80)), 1e-12);
  near(oc.S, 0.1443, 0.0005);
  const nc = consolidation(60, 50);
  near(nc.S, 0.3113, 0.0005);
  // pc を超えなければ Cs だけ
  near(consolidation(20, 80).S, (4 / 2.2) * 0.05 * Math.log10(70 / 50), 1e-12);
  // e–log p の線と沈下量は合う
  near(voidRatio(50, 80) - voidRatio(110, 80), oc.de, 1e-12);
});

test('無限長斜面: 水が流れると安全率は約半分', () => {
  near(infiniteSlope(35, false).Fs, 1, 1e-12);
  near(infiniteSlope(20, false).Fs, Math.tan((35 * Math.PI) / 180) / Math.tan((20 * Math.PI) / 180), 1e-12);
  near(infiniteSlope(20, true).Fs / infiniteSlope(20, false).Fs, 9.2 / 19, 1e-12);
});

test('液状化: rd は 9.15 m でつながる、CSR の例', () => {
  near(rd(9.15 - 1e-9), rd(9.15 + 1e-9), 2e-3);
  const c = csr(5, 0.3);
  // σv = 18×1.5 + 19×3.5 = 93.5、σ'v = 93.5 − 9.8×3.5 = 59.2
  near(c.sv, 93.5, 1e-9);
  near(c.s, 59.2, 1e-9);
  near(c.CSR, 0.65 * 0.3 * (93.5 / 59.2) * (1 - 0.00765 * 5), 1e-12);
});

test('杭: 支持層に入ると先端の支持が大きく増える', () => {
  const a = pileCapacity(15);
  near(a.Rf, Math.PI * 0.8 * (20 * 10 + 50 * 4 + 100 * 1), 1e-9);
  near(a.Rp, 7500 * Math.PI * 0.16, 1e-9);
  near(a.Ru, 5027, 1);
  assert.equal(pileCapacity(10).tipLayer.name, '軟らかい粘土');
  assert.ok(pileCapacity(14.5).Ru > 1.8 * pileCapacity(13.5).Ru);
});
