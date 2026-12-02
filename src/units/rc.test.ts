import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BAR, EY, SEC, anchorage, balancedAs, carbYears, crackMoment, effDepth, flexure, shear, steelStress } from './rc.ts';

const near = (a: number, b: number, tol = 1e-3) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);

test('例題: 3-D25(1520 mm²)で a ≈ 64 mm、Mu ≈ 298 kN·m、鉄筋が先に降伏する', () => {
  const r = flexure(1520);
  near(r.a, 524400 / 8160);
  near(r.T, 524.4);
  near(r.Mu, 524.4 * (600 - 524400 / 8160 / 2) / 1000);
  assert.ok(r.yield);
  assert.ok(r.es > 0.02 && r.es < 0.025);
});

test('釣合い鉄筋量: 鉄筋のひずみが εy、コンクリートが εcu に同時に届く', () => {
  const b = balancedAs();
  near(b.xb, (0.0035 / (0.0035 + EY)) * 600);
  // 釣合いのすぐ下では降伏、すぐ上では降伏しない
  assert.ok(flexure(b.As * 0.99).yield);
  assert.ok(!flexure(b.As * 1.01).yield);
  // 降伏しない側でも、つり合い(圧縮 = 引張)が成り立つ
  const r = flexure(b.As * 1.5);
  near(0.85 * 24 * 400 * r.a / 1000, r.T);
  near(r.es, (0.0035 * (600 - r.x)) / r.x);
  // 境目で Mu が連続
  near(flexure(b.As * 0.9999).Mu, flexure(b.As * 1.0001).Mu, 1e-3);
});

test('ひび割れ曲げモーメント ≈ 57 kN·m。鉄筋がとても少ないと Mu < Mcr', () => {
  const c = crackMoment();
  near(c.ft, 0.23 * 24 ** (2 / 3));
  near(c.Mcr, (c.ft * 400 * 670 ** 2) / 6 / 1e6);
  assert.ok(c.Mcr > 56 && c.Mcr < 58);
  assert.ok(flexure(200).Mu < c.Mcr);
  assert.ok(flexure(BAR.D25.A).Mu > c.Mcr);
});

test('鉄筋の応力の概算: 例の断面で M = 200 kN·m なら約 250 N/mm²(降伏前)', () => {
  near(steelStress(200, 1520), 200e6 / (1520 * 525));
});

test('せん断: Vc ≈ 135 kN、s = 250 mm で Vs ≈ 182 kN', () => {
  const r = shear(250);
  near(r.fvc, 0.2 * 24 ** (1 / 3));
  near(r.Vc, ((1000 / 600) ** 0.25 * (100 * 1520 / 240000) ** (1 / 3) * 0.2 * 24 ** (1 / 3) * 240000) / 1000);
  assert.ok(r.Vc > 134 && r.Vc < 136);
  near(r.Vs, (253.4 * 345 * (600 / 1.15)) / 250 / 1000);
  // 間隔を半分にすると Vs は 2 倍
  near(shear(125).Vs, 2 * r.Vs);
});

test('かぶり・有効高さ・中性化・定着', () => {
  near(effDepth(670, 45), 670 - 45 - 12.7 - 12.7);
  near(carbYears(45, 4), 126.5625);
  const a = anchorage(1000, 2);
  near(a.Ty, 506.7 * 345 / 1000);
  near(a.ld, (506.7 * 345) / (2 * Math.PI * 25.4));
  assert.ok(a.ld > 1090 && a.ld < 1100);
  assert.ok(a.Tb < a.Ty);
  assert.ok(anchorage(1100, 2).Tb > a.Ty);
  void SEC;
});
