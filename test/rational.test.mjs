import assert from 'node:assert/strict';
import test from 'node:test';
import { frameTimes } from '../src/export.mjs';
import { rational as q } from '../src/rational.mjs';

test('rational arithmetic preserves decimal literals and reduces signs', () => {
  assert.equal(q.format(q.add(q.from('0.1'), q.from('.2'))), '3/10');
  assert.equal(q.format(q.sub(q.from('10000000000000001'), q.from('10000000000000000'))), '1');
  assert.equal(q.format(q.from('6/-12')), '-1/2');
  assert.equal(q.format(q.from(1e-10)), '1/10000000000');
  assert.throws(() => q.div(q.one, q.zero), /zero/);
});

test('rational projection rounds binary64 halfway cases and subnormals', () => {
  assert.equal(q.toNumber(q.from('9007199254740993')), 9007199254740992);
  assert.equal(q.toNumber(q.from('9007199254740995')), 9007199254740996);
  const denominator = 2n ** 1075n;
  assert.equal(q.toNumber(q.from({ n: 1n, d: denominator })), 0);
  assert.equal(q.toNumber(q.from({ n: 3n, d: denominator })), 2 * Number.MIN_VALUE);
  assert.equal(q.toNumber(q.from({ n: -1n, d: denominator })), -0);
  assert.equal(q.toNumber(q.from(2n ** 1024n)), Infinity);
  assert.equal(q.toNumber(q.from('0.' + '3'.repeat(400))), 1 / 3);
});

test('exact frame schedules distinguish times that project to the same binary64 value', () => {
  const approximate = 1 / 3;
  assert.deepEqual([...frameTimes(approximate, 3, '1/3')], ['0/3']);
  assert.deepEqual([...frameTimes(approximate, 3, '0.33333333333333333333333333333334')], ['0/3', '1/3']);
  assert.deepEqual([...frameTimes(0, 3, '0')], ['0/3']);
});
