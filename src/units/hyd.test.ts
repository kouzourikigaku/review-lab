import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GW, PIPE_D, PIPE_Q, circle, manning, pipeline, seepage, uplift, venturi, wallPressure } from './hyd.ts';

const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} と ${b} の差が ${tol} を超える`);

test('単元の例題: 水深 5 m の静水圧 122.5 kN/m(底から 1.67 m)、内径 1.2 m・2.0 m³/s の流速 1.77 m/s', () => {
  const w = wallPressure(5, 0);
  near(w.P, 122.5, 1e-9);
  near(w.yP, 5 / 3, 1e-12);
  near(PIPE_Q / circle(PIPE_D), 1.77, 0.005);
});

test('連続式とベルヌーイ: 流量は同じ、全水頭は同じ、しぼると圧力水頭が下がる', () => {
  const a = venturi(1.2);
  near(a.p2, 10, 1e-12);
  const b = venturi(0.6);
  near(b.v2 * b.A2, b.v1 * b.A1, 1e-12);
  near(b.v2 / b.v1, 4, 1e-12); // 直径半分で流速 4 倍
  near(b.p2 + b.hv2, a.H, 1e-12);
  assert.ok(b.p2 < 10);
});

test('管路の損失: 流量が同じなら摩擦損失は直径の 5 乗に反比例', () => {
  const a = pipeline(1.2);
  const b = pipeline(0.6);
  near(b.hf / a.hf, 32, 1e-9);
  near(a.hf, 0.02 * (1000 / 1.2) * (a.v * a.v) / (2 * 9.8), 1e-12);
  near(a.total, a.hf + 1.5 * a.hv, 1e-12);
});

test('開水路(マニング): 水深 1 m で v ≈ 1.50 m/s、Q ≈ 4.5 m³/s、常流', () => {
  const m = manning(1);
  near(m.R, 0.6, 1e-12);
  near(m.v, 1.5, 0.01);
  near(m.Q, 4.5, 0.03);
  assert.ok(m.Fr < 1);
  assert.ok(manning(2).Q > 2 * m.Q); // 水深 2 倍で流量は 2 倍より多い
});

test('動水圧(ウェスターガード): 合力 7/12 kh γw h²、底から 0.4h。分布を積分して合う', () => {
  const h = 5;
  const kh = 0.2;
  const w = wallPressure(h, kh);
  near(w.Pd, (7 / 12) * 0.2 * GW * 25, 1e-9);
  // 数値積分で合力と作用位置を確かめる
  const N = 20000;
  let P = 0;
  let M = 0;
  for (let j = 0; j < N; j++) {
    const y = ((j + 0.5) * h) / N;
    const p = (7 / 8) * kh * GW * Math.sqrt(h * y);
    P += (p * h) / N;
    M += ((p * h) / N) * (h - y);
  }
  near(P, w.Pd, 1e-3);
  near(M / P, w.yPd, 1e-3);
});

test('浸透: 限界動水勾配 ic = γ\'/γw ≈ 0.94、そこで底の有効応力が 0', () => {
  const s = seepage(0);
  near(s.ic, 9.2 / 9.8, 1e-12);
  near(seepage(s.ic).sBottom, 0, 1e-9);
  assert.ok(seepage(0.5).sBottom > 0);
});

test('揚圧力: 排水孔なしは台形、排水孔で合力が減り、合力 × 作用位置が分布と合う', () => {
  const a = uplift(6, false);
  near(a.U, ((GW * 6 + GW * 1) / 2) * 10, 1e-9);
  const b = uplift(6, true);
  assert.ok(b.U < a.U);
  // 台形の重心: 一様なら中央
  near(uplift(1, false).x, 5, 1e-12);
  // 数値積分で確かめる
  for (const r of [a, b]) {
    const N = 10000;
    let U = 0;
    let M = 0;
    for (let j = 0; j < N; j++) {
      const x = ((j + 0.5) * 10) / N;
      const pts = r.pts;
      let u = 0;
      for (let k = 0; k < pts.length - 1; k++) if (x >= pts[k][0] && x <= pts[k + 1][0]) u = pts[k][1] + ((pts[k + 1][1] - pts[k][1]) * (x - pts[k][0])) / (pts[k + 1][0] - pts[k][0]);
      U += (u * 10) / N;
      M += ((u * 10) / N) * x;
    }
    near(U, r.U, 1e-6 * r.U);
    near(M / U, r.x, 1e-4);
  }
});
