import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cutAt, extremes, sharePair, solveBeam } from './beam.ts';
import type { Load } from './beam.ts';

const L = 6;
const EI = 2.0e4; // kN·m²
const near = (a: number, b: number, tol = 1e-3) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
const mid = (r: { xs: number[] }) => Math.round((r.xs.length - 1) / 2);

test('単純梁・等分布: 反力 wL/2、最大曲げ wL²/8、中央のたわみ 5wL⁴/384EI', () => {
  const r = solveBeam('simple', { kind: 'udl', w: 10 }, L, EI);
  near(r.RA, 30);
  near(r.RB, 30);
  near(extremes(r.xs, r.M).max, 45);
  near(r.v[mid(r)], (5 * 10 * L ** 4) / (384 * EI));
  near(r.v[0], 0);
  near(r.v[r.v.length - 1], 0);
});

test('両端固定・等分布: 端 −wL²/12、中央 wL²/24、中央のたわみ wL⁴/384EI、右端も変位・傾き 0', () => {
  const r = solveBeam('fixed', { kind: 'udl', w: 10 }, L, EI);
  near(r.M[0], -30);
  near(r.M[r.M.length - 1], -30);
  near(r.M[mid(r)], 15);
  near(r.v[mid(r)], (10 * L ** 4) / (384 * EI));
  assert.ok(Math.abs(r.v[r.v.length - 1]) < 1e-6);
});

test('片持梁・等分布: 固定端の曲げ −wL²/2、先端のたわみ wL⁴/8EI', () => {
  const r = solveBeam('cantilever', { kind: 'udl', w: 10 }, L, EI);
  near(r.RA, 60);
  near(r.M[0], -180);
  near(r.v[r.v.length - 1], (10 * L ** 4) / (8 * EI));
});

test('集中荷重: 単純梁 PL/4、両端固定は端 −PL/8・中央 PL/8、片持梁 −Pa', () => {
  const P = 60;
  near(extremes(solveBeam('simple', { kind: 'point', P, a: 3 }, L, EI).xs, solveBeam('simple', { kind: 'point', P, a: 3 }, L, EI).M).max, (P * L) / 4);
  const f = solveBeam('fixed', { kind: 'point', P, a: 3 }, L, EI);
  near(f.M[0], (-P * L) / 8);
  near(f.M[mid(f)], (P * L) / 8);
  const c = solveBeam('cantilever', { kind: 'point', P, a: 4 }, L, EI);
  near(c.M[0], -P * 4);
});

test('両端固定・偏った集中荷重: 右端の曲げ −Pa²b/L²、反力の合計 = P、右端の変位 0', () => {
  const P = 60;
  const a = 2;
  const b = L - a;
  const f = solveBeam('fixed', { kind: 'point', P, a }, L, EI);
  near(f.M[0], (-P * a * b * b) / (L * L));
  near(f.M[f.M.length - 1], (-P * a * a * b) / (L * L));
  near(f.RA + f.RB, P);
  assert.ok(Math.abs(f.v[f.v.length - 1]) < 1e-5);
});

test('2本の柱の分担: 剛性比 3 なら柱1 が 3/4、柱1 の耐力 60 で全体 80、粘りがあれば 120', () => {
  const s = sharePair(3, 60);
  near(s.s1, 0.75);
  near(s.Hy, 80);
  near(s.Hu, 120);
});

test('切り口より左のつり合いで求めた V・M が、梁全体の解と合う', () => {
  const loads: Load[] = [
    { kind: 'udl', w: 10 },
    { kind: 'point', P: 60, a: 2 },
  ];
  for (const s of ['simple', 'cantilever', 'fixed'] as const) {
    for (const ld of loads) {
      const r = solveBeam(s, ld, 6, 2e4);
      for (const x of [0.75, 1.75, 3.25, 5.25]) {
        const i = Math.round((x / 6) * (r.xs.length - 1));
        const c = cutAt(r.RA, r.M[0], ld, r.xs[i]);
        assert.ok(Math.abs(c.V - r.V[i]) < 1e-6, `${s} V x=${x}`);
        assert.ok(Math.abs(c.M - r.M[i]) < 1e-6, `${s} M x=${x}`);
      }
    }
  }
  const c = cutAt(30, 0, { kind: 'udl', w: 10 }, 1.75);
  assert.equal(c.F, 17.5);
  assert.equal(c.V, 12.5);
  assert.ok(Math.abs(c.M - 37.1875) < 1e-9);
});
