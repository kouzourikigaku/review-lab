import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extremes, solveBeam } from './beam.ts';
import type { Load, Support } from './beam.ts';
import { deflection, supportDerive } from './beamDerive.ts';

const L = 6;
const EI = 2.0e4;
const sups: Support[] = ['simple', 'cantilever', 'fixed'];
const loads: Load[] = [{ kind: 'udl', w: 10 }, ...[0.5, 1.5, 3, 4, 5.5].map((a): Load => ({ kind: 'point', P: 60, a }))];

test('最大たわみの公式が、図の数値積分と合う(1% 以内)', () => {
  for (const sup of sups)
    for (const load of loads) {
      const r = solveBeam(sup, load, L, EI, 1200);
      const e = extremes(r.xs, r.v);
      const d = deflection({ sup, load, L, EI, RA: r.RA, RB: r.RB, MA: r.M[0], MB: r.M[r.M.length - 1] });
      assert.ok(Math.abs(d.value - e.max) / e.max < 0.01, `${sup} ${JSON.stringify(load)}: ${d.value} ≠ ${e.max}`);
    }
});

test('両端固定・集中荷重の公式の反力と固定端の曲げが、solveBeam と合う', () => {
  for (const a of [0.5, 1.5, 3, 4, 5.5]) {
    const load: Load = { kind: 'point', P: 60, a };
    const r = solveBeam('fixed', load, L, EI);
    const b = L - a;
    const MB = r.M[r.M.length - 1];
    assert.ok(Math.abs(MB - (-60 * a * a * b) / 36) < 1e-9);
    assert.ok(Math.abs(r.RA - (60 * b * b * (L + 2 * a)) / 216) < 1e-9);
    const how = supportDerive({ sup: 'fixed', load, L, EI, RA: r.RA, RB: r.RB, MA: r.M[0], MB });
    assert.equal(how.lines.length, 4);
  }
});
