import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Weq, Wp, capacity, dRa, mua, seismicStatic, siteClass, soilColumn } from './seis.ts';

const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} と ${b} の差が ${tol} を超える`);

test('震度法: 例題(kh 0.2・W 5000・8 m)と柱の重さ', () => {
  near(Wp, 830.06, 0.01);
  const r = seismicStatic(0.2);
  near(r.Hs, 1000, 1e-9);
  near(r.Ms, 8000, 1e-9);
  near(r.H, 1166.0, 0.1);
  near(r.M, 8581.0, 0.1);
});

test('保有水平耐力法: khe W ≤ Pa と μR ≤ μa は同じ条件', () => {
  near(mua, 1 + 160 / 60, 1e-12);
  near(Weq, 5000 + 0.5 * Wp, 1e-9);
  for (const khc of [0.2, 0.35, 0.5, 0.8, 0.9, 1.0, 1.2]) {
    const r = capacity(khc);
    assert.equal(r.okP, r.okMu, `khc = ${khc}`);
  }
  const a = capacity(0.9);
  assert.ok(a.okP && a.okD);
  near(a.muR, 3.469, 0.001);
  near(a.dR, 59.3, 0.1);
  const b = capacity(1.0);
  assert.ok(!b.okP && b.okD);
  near(b.dR, 75.96, 0.05);
  assert.equal(dRa, 80);
  // 弾性の範囲
  const c = capacity(0.3);
  assert.ok(c.elastic && c.dR === 0);
});

test('地盤種別: 粘土が厚いほど TG が大きい', () => {
  const s0 = siteClass(soilColumn(0));
  near(s0.TG, 0.134, 0.001);
  assert.equal(s0.cls, 'I種');
  const s5 = siteClass(soilColumn(5));
  near(s5.TG, 0.293, 0.001);
  assert.equal(s5.cls, 'II種');
  assert.equal(siteClass(soilColumn(15)).cls, 'III種');
});
