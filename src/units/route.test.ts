import { test } from 'node:test';
import assert from 'node:assert/strict';
import { periodT, quake, routesRC, rt } from './route.ts';

const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} と ${b} の差が ${tol} を超える`);

test('ルート: 例題(1) 70 m・(2) 20 m で偏心率 0.20', () => {
  const a = routesRC(70, true, true);
  assert.deepEqual([a.r1, a.r2, a.r3, a.th], [false, false, false, true]);
  const b = routesRC(20, true, false);
  assert.deepEqual([b.r2, b.r3], [false, true]);
  assert.ok(routesRC(31, false, true).r2);
  assert.ok(!routesRC(32, false, true).r2);
});

test('Rt: 3 つの区間がつながる', () => {
  near(rt(0.6, 0.6), 1, 1e-12);
  near(rt(1.2 - 1e-9, 0.6), 0.8, 1e-6);
  near(rt(1.2, 0.6), 0.8, 1e-12);
  near(rt(2.4, 0.6), 0.4, 1e-12);
});

test('Ai: 1 階は 1、上の階ほど大きい。例: RC 20 m・第 2 種地盤', () => {
  near(periodT(20, 'RC'), 0.4, 1e-12);
  near(periodT(20, 'S'), 0.6, 1e-12);
  const q = quake(20, 'RC', 2);
  assert.equal(q.n, 5);
  near(q.fl[0].Ai, 1, 1e-12);
  near(q.fl[4].Ai, 1 + (1 / Math.sqrt(0.2) - 0.2) * (0.8 / 2.2), 1e-12);
  near(q.fl[0].Q, 0.2 * 5 * 7000, 1e-9);
  for (let k = 1; k < q.n; k++) assert.ok(q.fl[k].Ai > q.fl[k - 1].Ai);
});
