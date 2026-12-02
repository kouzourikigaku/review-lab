import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WW, XG, YG, beams, piers, stability } from './weir.ts';

const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} と ${b} の差が ${tol} を超える`);

test('堰の安定: 例題(水深 5 m・排水あり・常時)', () => {
  assert.equal(WW, 600);
  near(XG, 2.8, 1e-12);
  near(YG, 2.0, 1e-12);
  const r = stability(5, true, false);
  near(r.P, 122.5, 1e-9);
  near(r.U, 98, 1e-9);
  near(r.Fs, 2.869, 0.001);
  near(r.FsNoU, 3.429, 0.001);
  assert.ok(r.inThird);
  // 反力の合計 = W − U
  near(((r.qToe + r.qHeel) / 2) * 8, r.V, 1e-9);
});

test('堰の安定: 地震時と排水なし', () => {
  const q = stability(5, true, true);
  near(q.Hi, 90, 1e-9);
  near(q.Pd, 21.44, 0.01);
  near(q.Fs, 1.502, 0.002);
  const n = stability(5, false, false);
  near(n.U, 196, 1e-9);
  assert.ok(n.Fs < 2.4);
});

test('ゲートの主桁: 等荷重の配置はどの主桁も同じ荷重', () => {
  for (const n of [2, 3, 4]) {
    const g = beams(5, n, true);
    for (const L of g.load) near(L, g.P / n, 1e-9);
    near(g.load.reduce((a, b) => a + b, 0), g.P, 1e-9);
    // 主桁は受け持つ帯の中にある
    g.pos.forEach((p, k) => assert.ok(p > g.bnd[k] && p < g.bnd[k + 1]));
  }
  const e = beams(5, 3, false);
  near(e.load.reduce((a, b) => a + b, 0), e.P, 1e-9);
  assert.ok(e.max > e.P / 3 * 1.3);
});

test('門柱: 中の門柱は端の 2 倍、片方を開けると半分', () => {
  const a = piers(5, true);
  near(a.P, 612.5, 1e-9);
  near(a.Rp[1], 2 * a.Rp[0], 1e-9);
  const b = piers(5, false);
  near(b.Rp[1], a.Rp[0], 1e-9);
  assert.equal(b.Rp[2], 0);
});
