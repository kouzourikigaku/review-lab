import { test } from 'node:test';
import assert from 'node:assert/strict';
import { B1, hoop, loosen, wall } from './tunnel.ts';

const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} と ${b} の差が ${tol} を超える`);

test('圧力水路: 例題(p 0.3・r 1500・t 300)', () => {
  const h = hoop(0.3, 0);
  near(h.N, 450, 1e-9);
  near(h.sig, 1.5, 1e-12);
  near(h.head, 30.6, 0.1);
  assert.ok(!h.crack);
  near(hoop(0.3, 0.5).sig, 0.75, 1e-12);
  assert.ok(hoop(0.6, 0).crack);
});

test('緩み土圧: 浅いと土の重さに近く、深いと上限に近づく', () => {
  near(B1, 3 * Math.sqrt(3), 1e-9);
  const a = loosen(10);
  near(a.sv, 108.7, 0.2);
  assert.ok(a.sv < a.full);
  near(loosen(2).ratio, 0.89, 0.02);
  near(loosen(40).sv, a.limit, 3);
  for (let H = 1; H < 40; H++) assert.ok(loosen(H + 1).sv > loosen(H).sv);
});

test('開水路の側壁: 空水時と満水時で引張の面が入れ替わる', () => {
  near(wall(0, true).M, 27, 1e-9);
  near(wall(3, true).M, 27 - 44.1, 1e-9);
  near(wall(3, false).M, -44.1, 1e-9);
});
