import { test } from 'node:test';
import assert from 'node:assert/strict';
import { column, columnCurve, fatigueLife, fillet, hShape, plate, plateLimit, rectMoment, slip } from './steel.ts';

const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} と ${b} の差が ${tol} を超える`);

test('柱: 単元の例題(L = 6 m、r = 75 mm)', () => {
  const c = column(6000, 75);
  near(c.lam, 80, 1e-9);
  near(c.se, 308.4, 0.1);
  near(c.lb, 0.873, 0.001);
  near(c.scr, 148.8, 0.2);
});

test('柱の曲線は、λ̄ = 0.2 と 1.0 でつながる', () => {
  near(columnCurve(0.2), 1, 1e-9);
  near(columnCurve(1 - 1e-9), columnCurve(1 + 1e-9), 1e-3);
});

test('長方形の断面: 曲率を大きくすると M は 1.5 My に近づく', () => {
  near(rectMoment(1).m, 1, 1e-12);
  near(rectMoment(2).m, 1.375, 1e-12);
  near(rectMoment(1e6).m, 1.5, 1e-9);
});

test('H 形の断面の形状係数は 1.1 程度', () => {
  near(hShape().f, 1.12, 0.01);
});

test('板: R = 0.7 の幅厚比(SM400)', () => {
  near(plateLimit('both'), 38.8, 0.1);
  near(plateLimit('free'), 12.7, 0.1);
  near(plate(plateLimit('both'), 'both').R, 0.7, 1e-9);
  // R > 0.7 では σcr = 0.5 σy / R² で、弾性座屈応力の半分(0.5 σe)
  const p = plate(60, 'both');
  near(p.scr, 0.5 * p.se, 1e-6);
});

test('ボルト・溶接・疲労', () => {
  near(slip(4), 656, 1e-9);
  const f = fillet(300, 200);
  near(f.a, 4.243, 0.001);
  near(f.tau, 176.8, 0.1);
  near(fatigueLife(100, 'D'), 2e6, 1e-6);
  near(fatigueLife(50, 'D'), 16e6, 1e-6);
});

test('板: R が 0.7 を少し超えても、耐荷力は降伏点を超えない', () => {
  for (const bt of [38.8, 38.9, 39, 39.2, 39.5]) assert.ok(plate(bt, 'both').ratio <= 1);
  near(plate(60, 'both').ratio, 0.5 / plate(60, 'both').R ** 2, 1e-12);
});
