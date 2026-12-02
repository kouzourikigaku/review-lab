import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PGA, SDOF, accelRatio, decayPerCycle, ductility, freeVibration, groundMotion, natural, respond, spectrum, tank } from './dyn.ts';

const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} と ${b} の差が ${tol} を超える`);

test('固有周期: 単元の例題(m = 100 t、k = 4.0×10⁴ kN/m で 0.31 s、質量 2 倍で √2 倍)', () => {
  const a = natural(SDOF.m, SDOF.k);
  near(a.omega, 20, 1e-12);
  near(a.T, 0.314, 0.001);
  near(natural(2 * SDOF.m, SDOF.k).T / a.T, Math.SQRT2, 1e-12);
  // (3) 慣性力 F = m a = 100 t × 5 m/s² = 500 kN
  near(SDOF.m * 5, 500, 1e-12);
});

test('自由振動: 1 周期後の山の比が exp(−2πh/√(1−h²)) と合う', () => {
  for (const h of [0.02, 0.05, 0.2]) {
    const T = 0.5;
    const Td = T / Math.sqrt(1 - h * h);
    near(freeVibration(h, T, Td) / freeVibration(h, T, 0), decayPerCycle(h), 1e-9);
  }
  near(decayPerCycle(0.05), 0.73, 0.005);
});

test('共振: β = 1 で加速度の比 ≈ 1/(2h)、β = √2 で 1、β が小さいと 1', () => {
  near(accelRatio(1, 0.05), Math.sqrt(1 + 0.01) / 0.1, 1e-9);
  near(accelRatio(Math.SQRT2, 0.05), 1, 1e-9);
  near(accelRatio(0.01, 0.05), 1, 0.001);
});

test('人工の地震動: 最大値が PGA にそろい、周期のとても短い系はほぼ地面と同じ加速度', () => {
  const ag = groundMotion();
  near(Math.max(...ag.map(Math.abs)), PGA, 1e-9);
  near(respond(0.02, 0.05).Sa, PGA, 0.1 * PGA);
});

test('数値計算の確かめ: 正弦波で揺すった定常の応答が accelRatio と合う(2%)', () => {
  const T = 0.5;
  const h = 0.05;
  for (const beta of [0.5, 1, 2]) {
    const w = ((2 * Math.PI) / T) * beta;
    const ag = Array.from({ length: 4001 }, (_, j) => Math.sin(w * j * 0.01));
    const r = respond(T, h, ag, 8);
    const tail = r.acc.slice(3000);
    near(Math.max(...tail.map(Math.abs)), accelRatio(beta, h), 0.02 * accelRatio(beta, h));
  }
});

test('応答スペクトル: 減衰が大きいほど小さく、長い周期で小さくなる', () => {
  const s2 = spectrum(0.02);
  const s5 = spectrum(0.05);
  const mx = (s: { Sa: number }[]) => Math.max(...s.map((p) => p.Sa));
  assert.ok(mx(s2) > mx(s5));
  assert.ok(s5[s5.length - 1].Sa < 0.5 * mx(s5));
  assert.ok(mx(s5) > 2 * PGA && mx(s5) < 4 * PGA);
});

test('高架水槽: 水が増えると質量と周期が増え、慣性力 = m Sa、転倒モーメント = F hg', () => {
  const a = tank(0);
  const b = tank(4);
  near(a.m, 100, 1e-12);
  near(b.m, 200, 1e-12);
  near(b.T / a.T, Math.SQRT2, 1e-12);
  near(b.F, b.m * b.Sa, 1e-9);
  near(b.M, b.F * b.hg, 1e-9);
  near(a.hg, 10, 1e-12);
});

test('塑性率: エネルギー一定則で面積が等しい、変位一定則で最大変位が弾性と同じ', () => {
  const k = 4e4;
  const e = ductility(800, 400, 'energy', k);
  // 弾性の三角形の面積 = 弾塑性の台形の面積
  near((800 * e.de) / 2, (400 * e.dy) / 2 + 400 * (e.dmax - e.dy), 1e-9);
  near(e.mu, 2.5, 1e-12);
  const d = ductility(800, 400, 'disp', k);
  near(d.dmax, d.de, 1e-12);
  near(d.mu, 2, 1e-12);
});

test('最大の応答は、間引いた点ではなく全部の時刻から求める', () => {
  const r = respond(0.08, 0.02);
  assert.ok(r.Sa >= Math.max(...r.acc.map(Math.abs)));
  assert.ok(r.Sd >= Math.max(...r.u.map(Math.abs)));
  assert.ok(Math.abs(r.aSa) === r.Sa && r.tSa > 0);
});
