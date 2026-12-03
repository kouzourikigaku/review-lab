import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MESH, colAt, cutNeed, decay, effMass, factorPlace, incremental, kirsch, kirschAvg, mohr, offset, period, perry, resist, richardson, rotSpring, sFit, sensFit, sensLimit, thermal, uFit, uOf, waterWays, westergaard } from './b3calc.ts';

const near = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);

test('B3-1 境界の乱れの減衰', () => {
  near(decay(0), 1);
  near(decay(cutNeed(0.05)), 0.05, 1e-12);
});

test('B3-2 メッシュの収束と、オフセット', () => {
  const r = richardson(MESH.u);
  assert.ok(r.p > 1.8 && r.p < 2.0);
  near(uFit(25), 4.86, 1e-9);
  near(uFit(50), 4.81, 1e-9);
  near(sFit(25).s, 330);
  near(sFit(50).s, 245, 1e-9);
  assert.ok(sFit(12.5).s > 400); // 増え続ける
  near(offset(825).ratio, 1);
  assert.ok(offset(0).ratio > 3);
});

test('B3-3 回転ばねと温度の軸力(例題)', () => {
  near(rotSpring(Infinity).Mmid, 15);
  near(rotSpring(0).Mmid, 45);
  near(thermal(30, Infinity).N, 720, 1e-9);
  near(thermal(30, Infinity).sig, 72, 1e-9);
  near(thermal(30, 0).N, 0);
});

test('B3-4 主応力とミーゼス応力(例題)、キルシュの解', () => {
  const m = mohr(120, -40, 30);
  near(m.vm, Math.sqrt(23500));
  near(m.s1, 40 + Math.hypot(80, 30));
  near(m.s2, 40 - Math.hypot(80, 30));
  near(kirsch(1), 3);
  near(kirschAvg(1e-6), 3, 1e-5);
  // 平均は数値積分と一致
  const e = 30;
  let sum = 0;
  const n = 20000;
  for (let i = 0; i < n; i++) sum += kirsch(1 + ((i + 0.5) / n) * (e / 50));
  near(kirschAvg(e), sum / n, 1e-6);
});

test('B3-5 増分と材料係数(例題)', () => {
  near(resist(uOf(100)), 100);
  const it = incremental(20, 180, true);
  it.forEach((p) => near(p.R, 0, 1e-9));
  const ex = incremental(20, 180, false);
  assert.ok(Math.abs(ex[ex.length - 1].R) > 1);
  const f = factorPlace(1.3);
  near(f.base, 297.8, 0.2);
  near(f.inMat, 292.8, 0.2);
  near(f.onCap, 229.1, 0.1);
});

test('B3-6 固有値と設計曲線・初期不整(例題)', () => {
  const c = colAt(80);
  near(c.se, 308.4, 0.1);
  near(c.scr, 148.8, 0.1);
  near(c.fEig, 2.57, 0.01);
  near(c.fCurve, 1.24, 0.01);
  assert.ok(perry(0).su > 234.9 && perry(0).su <= 235 + 1e-9); // 不整なしなら min(σy, σe)
  assert.ok(perry(6).su < perry(0).su);
});

test('B3-7 周期と有効質量(例題)', () => {
  near(period(1, 1), 0.6);
  near(period(9.8, 1), 0.6 * Math.sqrt(9.8));
  near(effMass('shear').reduce((a, b) => a + b, 0), 1, 0.04);
  near(effMass('shear')[0], 0.8106, 1e-4);
});

test('B3-8 動水圧(例題)', () => {
  const w = westergaard(20, 0.2);
  near(w.p, 34.3, 1e-9);
  near(w.P, 457.33, 0.01);
  near(w.Ps, 1960);
  assert.equal(waterWays(true, true).double, true);
  near(waterWays(true, false).total, waterWays(false, true).total);
});

test('B3-9 感度(例題)', () => {
  near(sensFit(0.5), 1.05, 1e-12);
  near(sensFit(1), 0.85, 1e-12);
  near(sensFit(2), 0.78, 1e-12);
  near(sensFit(sensLimit()), 1, 1e-12);
  assert.ok(sensLimit() > 0.5 && sensLimit() < 0.6);
});
