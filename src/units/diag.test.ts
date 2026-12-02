import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IS0, cForIs0, isIndex, storyIs, wallsNeeded } from './diag.ts';

const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} と ${b} の差が ${tol} を超える`);

test('Is: 例題(E0 0.80、SD 0.90、T 0.95)', () => {
  const r = isIndex(0.8, 1.0);
  near(r.E0, 0.8, 1e-12);
  near(r.Is, 0.684, 1e-9);
  assert.ok(r.ok);
});

test('Is0 の曲線の上で Is = Is0', () => {
  for (const F of [1, 2, 3]) near(isIndex(cForIs0(F), F).Is, IS0, 1e-12);
});

test('粘りが大きくても、強度が小さすぎれば CTU·SD で不足', () => {
  const r = isIndex(0.3, 3.0);
  assert.ok(r.okIs && !r.okC);
});

test('上の階ほど (n+1)/(n+i) で E0 が小さくなる', () => {
  const s = storyIs([0, 0, 0, 0]);
  near(s[0].phi, 1, 1e-12);
  near(s[3].phi, 5 / 8, 1e-12);
  near(s[0].Is, 0.4 * 0.855, 1e-9);
  assert.deepEqual(wallsNeeded(), [4, 3, 2, 1]);
  const w = wallsNeeded();
  const t = storyIs(w);
  assert.ok(t.every((x) => x.Is >= IS0 - 1e-12));
  assert.ok(w.every((n, k) => n === 0 || storyIs(w.map((m, j) => (j === k ? m - 1 : m)))[k].Is < IS0));
});
