import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GS, GW, boxWeight, combos, k0, ka, kOfMove, kp, needStrength, triPressure, uplift } from './loads.ts';

const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);

test('静水圧: 深さ 4 m で底 39.2 kPa、合力 78.4 kN/m、底から 1.33 m、根元の曲げ 104.5', () => {
  const r = triPressure(GW, 4);
  near(r.p, 39.2);
  near(r.P, 78.4);
  near(r.z, 4 / 3);
  near(r.M, 104.5333333);
});

test('深さ 2 倍で合力は 4 倍、根元の曲げは 8 倍', () => {
  const a = triPressure(GW, 2);
  const b = triPressure(GW, 4);
  near(b.P / a.P, 4);
  near(b.M / a.M, 8);
});

test('土圧係数(φ = 30°): Ka = 1/3、K0 = 0.5、Kp = 3', () => {
  near(ka(30), 1 / 3);
  near(k0(30), 0.5);
  near(kp(30), 3);
  // 主働土圧・高さ 4 m: 底 24 kPa、合力 48 kN/m
  const r = triPressure(ka(30) * GS, 4);
  near(r.p, 24);
  near(r.P, 48);
});

test('揚圧力: 幅 10 m、水面まで 3 m で 29.4 kPa、294 kN/m。空の水槽(10 × 5 m、厚さ 0.35 m)は 245.2 kN/m で浮く', () => {
  const b = boxWeight(10, 5, 0.35);
  near(b.Ac, 50 - 9.3 * 4.3);
  near(b.W, 24.5 * 10.01);
  const r = uplift(10, 3, b.W);
  near(r.u, 29.4);
  near(r.U, 294);
  near(r.ratio, 245.245 / 294);
  assert.ok(r.ratio < 1);
});

test('壁の動きと土圧係数(模式): 動かなければ K0、離れると Ka、押し込むと Kp に近づく', () => {
  near(kOfMove(0).K, 0.5);
  // 主働: 0.3% 動けば、K0 から Ka までの 9 割以上
  assert.ok(kOfMove(0.6).m > 0.9);
  assert.ok(kOfMove(1).K > ka(30) && kOfMove(1).K < ka(30) + 0.01);
  // 受働: 0.3% では 2 割ほどしか出ない。4% で 9 割以上
  assert.ok(kOfMove(-0.05).m < 0.25);
  assert.ok(kOfMove(-4 / 6).m > 0.9);
  assert.ok(kOfMove(-1).K < kp(30));
});

test('組合せの例: 常時 0.81、暴風時 0.75、地震時 0.92', () => {
  const c = combos(30, 35, 25, 45);
  near(c[0].S, 65);
  near(c[0].ratio, 65 / 80);
  near(c[1].S, 90);
  near(c[1].ratio, 0.75);
  near(c[2].S, 110);
  near(c[2].ratio, 110 / 120);
});

test('例題の値: D 400・L 200 で、許容応力度設計法 600、限界状態設計法 700', () => {
  const r = needStrength(400, 200);
  near(r.Sd, 700);
  near(r.asd, 900);
  near(r.lsd, 910);
  // 活荷重の割合で、どちらが大きな強さを求めるかが入れ替わる(合計 600 kN)
  assert.ok(needStrength(600, 0).lsd < needStrength(600, 0).asd);
  assert.ok(needStrength(0, 600).lsd > needStrength(0, 600).asd);
  // 入れ替わるのは 1.3 × (1.1 × (600 − L) + 1.3L) = 858 + 0.26L が 900 になる所 → L ≈ 161.5 kN
  near((900 - 858) / 0.26, 161.5384615);
});
