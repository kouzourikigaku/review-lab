import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distribute, loadPath, pileForces, seatNeed } from './bridge.ts';

const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} と ${b} の差が ${tol} を超える`);

test('荷重の流れ: 例題(w 50・L 30)', () => {
  const r = loadPath(30);
  near(r.R, 750, 1e-9);
  near(r.top, 7500, 1e-9);
  near(r.base, 12500, 1e-9);
  near(r.q, 12500 / 64, 1e-9);
});

test('支承: 可動は 0、固定 1 か所なら全部、合計は H', () => {
  const a = distribute(['mov', 'fix', 'mov', 'mov']);
  near(a.Hi[1], a.H, 1e-9);
  assert.deepEqual([a.Hi[0], a.Hi[2], a.Hi[3]], [0, 0, 0]);
  const b = distribute(['rub', 'rub', 'rub', 'rub']);
  near(b.Hi.reduce((s, v) => s + v, 0), b.H, 1e-9);
  assert.ok(b.Hi[1] > b.Hi[2]); // 低い橋脚ほど多く受ける
  const c = distribute(['mov', 'mov', 'mov', 'mov']);
  assert.equal(c.sum, 0);
  assert.deepEqual(c.Hi, [0, 0, 0, 0]);
});

test('杭: 合計は V、中心なら等分、曲げで端の杭が増減', () => {
  const a = pileForces(12500, 0);
  for (const p of a.P) near(p, 12500 / 9, 1e-9);
  const b = pileForces(12500, 1);
  near(b.P.reduce((s, v) => s + v, 0) * 3, 12500, 1e-9);
  near(b.P[2] - b.P[1], (12500 * 2.5) / 37.5, 1e-9);
  assert.ok(b.ok);
  assert.ok(!pileForces(12500, 3).ok);
});

test('桁かかり長', () => {
  near(seatNeed(40), 0.9, 1e-12);
  near(seatNeed(60), 1.0, 1e-12);
});
