import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expansion, rcGo } from './bldglaw.ts';

test('RC 造の号の目安', () => {
  assert.equal(rcGo(70), 1);
  assert.equal(rcGo(60), 2);
  assert.equal(rcGo(21), 2);
  assert.equal(rcGo(20), 3);
});

test('増築の規模の区分(既存 2,000 m²)', () => {
  assert.equal(expansion(40).small, 50);
  assert.equal(expansion(50).cls, 'small');
  assert.equal(expansion(51).cls, 'mid');
  assert.equal(expansion(1000).cls, 'mid');
  assert.equal(expansion(1001).cls, 'large');
  assert.equal(expansion(10, 600).small, 30); // 1/20 のほうが小さい
});
