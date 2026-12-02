import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crane, erect, nearZone, sheet } from './construct.ts';

const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} と ${b} の差が ${tol} を超える`);

test('張出し: 支間の半分で完成時と同じ曲げ', () => {
  const r = erect(20);
  near(r.Mc, r.Mf, 1e-9);
  near(r.Mf, 10000, 1e-9);
  near(erect(40).ratio, 4, 1e-12);
});

test('自立式の土留め: 例題(3 m・4 m)', () => {
  near(sheet(3).Pa, 27, 1e-9);
  near(sheet(3).M, 27, 1e-9);
  near(sheet(4).Pa, 48, 1e-9);
  near(sheet(4).M, 64, 1e-9);
  assert.ok(sheet(3).ok);
  assert.ok(!sheet(4).ok);
  near(sheet(sheet(1).Hlim).M, 50, 1e-9);
});

test('クレーン: 反力の合計、許容に届く半径、転倒の限界', () => {
  const a = crane(10);
  near(a.Rb + a.Rf, 460, 1e-9);
  const b = crane(crane(5).Rq);
  near(b.q, 80, 1e-9);
  near(crane(5).Rq, 37 / 3, 1e-9);
  near(crane(crane(5).Rtip).Rb, 0, 1e-9);
  near(crane(20).Rb, 380 / 6, 1e-9);
});

test('近接施工: 影響範囲の幅', () => {
  near(nearZone(0).zone, 6 / Math.sqrt(3), 1e-9);
  near(nearZone(0).zoneDf, (6 / Math.sqrt(3)) * 0.75, 1e-9);
  assert.ok(nearZone(2.5).inZone);
  assert.ok(!nearZone(2.7).inZone);
});
