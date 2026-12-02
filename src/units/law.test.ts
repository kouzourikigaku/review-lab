import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FACT, need, usable, ym } from './law.ts';

const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} と ${b} の差が ${tol} を超える`);

test('版と経過措置: 施行の後 1 年は前の版も使える', () => {
  assert.deepEqual(usable(2014), ['2012年版']);
  assert.deepEqual(usable(2017.5), ['2017年版', '2012年版']);
  assert.deepEqual(usable(2018.25), ['2017年版']);
  assert.deepEqual(usable(2024.3), ['2024年版', '2017年版']);
  assert.deepEqual(usable(2026), ['2024年版']);
  assert.deepEqual(usable(2010), []);
});

test('年月の表示', () => {
  assert.equal(ym(2017.25), '2017年4月');
  assert.equal(ym(2018.25 - 1 / 12), '2018年3月');
  assert.equal(ym(2020), '2020年1月');
  assert.equal(ym(2020 + 11.6 / 12), '2021年1月');
});

test('基準を混ぜた時の必要な強さ: 二重に見込むと大きすぎ、係数を落とすと足りない', () => {
  // A1-2 と同じ係数
  assert.deepEqual(FACT, { Fs: 1.5, gD: 1.1, gL: 1.3, gm: 1.3 });
  const a = need(0);
  near(a.lsd, 1.43, 1e-12);
  near(a.double, 1.65, 1e-12);
  const b = need(1);
  near(b.lsd, 1.69, 1e-12);
  near(b.double, 1.95, 1e-12);
  for (const r of [0, 0.3, 0.7, 1]) {
    const n = need(r);
    assert.ok(n.double > n.asd && n.double > n.lsd);
    assert.ok(n.short < n.asd && n.short < n.lsd);
  }
});
